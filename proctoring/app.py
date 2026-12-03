import base64
import os
import time
from datetime import datetime, timezone

import requests
from dotenv import load_dotenv
from flask import Flask, jsonify, request
from flask_cors import CORS

from detector import detect_faces_from_image_bytes

load_dotenv()

PROCTOR_PORT = int(os.getenv('PROCTOR_PORT', '5001'))
BACKEND_ALERT_URL = os.getenv(
    'BACKEND_ALERT_URL', 'http://127.0.0.1:5000/api/proctoring/alerts'
)
PROCTOR_SERVICE_SECRET = os.getenv('PROCTOR_SERVICE_SECRET', '')
CLIENT_ORIGIN = os.getenv('CLIENT_ORIGIN', 'http://localhost:5173')
ALERT_COOLDOWN_SECONDS = float(os.getenv('ALERT_COOLDOWN_SECONDS', '5'))

app = Flask(__name__)
CORS(app, resources={r'/*': {'origins': [CLIENT_ORIGIN, 'http://127.0.0.1:5173']}})

# Track per-(student, exam) consecutive absence count & alert cooldowns in memory
session_state = {}


def _get_session_key(student_id, exam_id):
    return f'{student_id or "anon"}:{exam_id or "unknown"}'


def _forward_alert_to_backend(alert_payload):
    if not PROCTOR_SERVICE_SECRET:
        return False, 'PROCTOR_SERVICE_SECRET is not configured.'

    try:
        resp = requests.post(
            BACKEND_ALERT_URL,
            json=alert_payload,
            headers={'x-proctor-key': PROCTOR_SERVICE_SECRET},
            timeout=3,
        )
        return resp.ok, None if resp.ok else resp.text
    except requests.RequestException as exc:
        return False, str(exc)


@app.get('/health')
def health():
    return jsonify({'status': 'ok', 'service': 'python-opencv-proctoring'})


@app.post('/analyze-frame')
def analyze_frame():
    data = request.get_json(silent=True) or {}
    raw_image = data.get('image', '')
    student_id = data.get('studentId')
    exam_id = data.get('examId')

    if not raw_image:
        return jsonify({'message': 'image field (base64) is required.'}), 400

    try:
        if ',' in raw_image:
            raw_image = raw_image.split(',', 1)[1]
        image_bytes = base64.b64decode(raw_image)
        detection = detect_faces_from_image_bytes(image_bytes)
    except Exception as exc:
        return jsonify({'message': f'Invalid frame data: {exc}'}), 400

    face_count = detection['faceCount']
    status = detection['status']

    key = _get_session_key(student_id, exam_id)
    state = session_state.setdefault(
        key, {'missing_streak': 0, 'last_alert_ts': {}}
    )

    event_type = None
    severity = 'Medium'
    message = ''

    if face_count == 0:
        state['missing_streak'] += 1
        # Require 2 consecutive missing-face checks (~3-4s) before flagging
        if state['missing_streak'] >= 2:
            event_type = 'NO_FACE'
            severity = 'Medium'
            message = 'No face visible in webcam frame (flagged for admin review).'
    elif face_count > 1:
        state['missing_streak'] = 0
        event_type = 'MULTIPLE_FACES'
        severity = 'High'
        message = (
            f'Multiple faces ({face_count}) detected in webcam frame '
            '(flagged for admin review).'
        )
    else:
        state['missing_streak'] = 0

    alert_triggered = False
    alert_record = None
    backend_synced = False
    backend_error = None

    if event_type:
        now = time.time()
        last_sent = state['last_alert_ts'].get(event_type, 0)
        if now - last_sent >= ALERT_COOLDOWN_SECONDS:
            state['last_alert_ts'][event_type] = now
            captured_at = datetime.now(timezone.utc).isoformat()
            alert_record = {
                'studentId': student_id,
                'examId': exam_id,
                'eventType': event_type,
                'faceCount': face_count,
                'severity': severity,
                'message': message,
                'reviewStatus': 'Needs Review',
                'capturedAt': captured_at,
            }
            alert_triggered = True
            if student_id and exam_id:
                backend_synced, backend_error = _forward_alert_to_backend(alert_record)

    return jsonify(
        {
            'faceCount': face_count,
            'status': status,
            'faces': detection['faces'],
            'alertTriggered': alert_triggered,
            'alert': alert_record,
            'backendSynced': backend_synced,
            'backendError': backend_error,
        }
    )


if __name__ == '__main__':
    print(f'Python OpenCV Proctoring Service running on http://127.0.0.1:{PROCTOR_PORT}')
    app.run(host='127.0.0.1', port=PROCTOR_PORT, debug=False)
