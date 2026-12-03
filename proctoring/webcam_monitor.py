"""
Standalone OpenCV webcam test utility.
Run directly (`python webcam_monitor.py`) to verify local webcam access and face detection.
Press 'q' in the preview window to quit.
"""

import cv2
from detector import detect_faces_from_frame


def main():
    cap = cv2.VideoCapture(0)
    if not cap.isOpened():
        print(
            'Error: Unable to access webcam. Please check camera permissions and ensure no other app is using it.'
        )
        return

    print('Webcam connected. Press "q" to exit.')
    try:
        while True:
            ret, frame = cap.read()
            if not ret:
                print('Warning: Failed to read frame from webcam.')
                break

            result = detect_faces_from_frame(frame)
            for face in result['faces']:
                x, y, w, h = face['x'], face['y'], face['w'], face['h']
                color = (0, 200, 0) if result['faceCount'] == 1 else (0, 140, 255)
                cv2.rectangle(frame, (x, y), (x + w, y + h), color, 2)

            label = f"Faces: {result['faceCount']} ({result['status']})"
            cv2.putText(
                frame,
                label,
                (16, 34),
                cv2.FONT_HERSHEY_SIMPLEX,
                0.8,
                (255, 255, 255),
                2,
            )
            cv2.imshow('ProctorGuard OpenCV Monitor', frame)

            if cv2.waitKey(1) & 0xFF == ord('q'):
                break
    finally:
        cap.release()
        cv2.destroyAllWindows()


if __name__ == '__main__':
    main()
