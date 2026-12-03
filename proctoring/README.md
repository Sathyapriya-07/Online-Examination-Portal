# Proctoring Service — Python + OpenCV

Real-time webcam face detection service for the Online Examination Portal.

## Setup

```powershell
cd proctoring
python -m venv .venv
.\.venv\Scripts\Activate.ps1
pip install -r requirements.txt
```

Copy `.env.example` to `.env` if needed and verify `PROCTOR_SERVICE_SECRET` matches `backend/.env`.

## Run the Proctoring API Service

```powershell
.\.venv\Scripts\python.exe app.py
```

Runs on `http://127.0.0.1:5001` and exposes:
- `GET /health`
- `POST /analyze-frame` (detects `face_detected`, `no_face`, `multiple_faces` and forwards timestamped review alerts to Node.js backend)

## Optional Standalone Webcam Test

```powershell
.\.venv\Scripts\python.exe webcam_monitor.py
```
