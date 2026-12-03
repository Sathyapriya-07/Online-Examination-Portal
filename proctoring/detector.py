import cv2
import numpy as np


CASCADE_PATH = cv2.data.haarcascades + 'haarcascade_frontalface_default.xml'
face_cascade = cv2.CascadeClassifier(CASCADE_PATH)
print("Face detector loaded:", not face_cascade.empty())

if face_cascade.empty():
    raise RuntimeError(f'Failed to load Haar Cascade classifier from {CASCADE_PATH}')


def detect_faces_from_frame(frame):
    """Detect faces in an OpenCV BGR frame and return counts and bounding boxes."""
    if frame is None or frame.size == 0:
        raise ValueError('Empty video frame provided.')

    gray = cv2.cvtColor(frame, cv2.COLOR_BGR2GRAY)
    gray = cv2.equalizeHist(gray)

    faces = face_cascade.detectMultiScale(
        gray,
        scaleFactor=1.1,
        minNeighbors=5,
        minSize=(50, 50),
    )

    face_list = [
        {'x': int(x), 'y': int(y), 'w': int(w), 'h': int(h)}
        for (x, y, w, h) in faces
    ]
    face_count = len(face_list)

    if face_count == 0:
        status = 'no_face'
    elif face_count == 1:
        status = 'face_detected'
    else:
        status = 'multiple_faces'

    return {
        'faceCount': face_count,
        'status': status,
        'faces': face_list,
    }


def detect_faces_from_image_bytes(image_bytes):
    """Decode JPEG/PNG bytes into a BGR image and run OpenCV face detection."""
    np_buffer = np.frombuffer(image_bytes, dtype=np.uint8)
    frame = cv2.imdecode(np_buffer, cv2.IMREAD_COLOR)
    if frame is None:
        raise ValueError('Unable to decode image frame.')
    return detect_faces_from_frame(frame)
