A full-stack web application designed to conduct online examinations securely with webcam-based monitoring and automated proctoring alerts.
The Online Examination Portal allows students to participate in online examinations while administrators manage examination activities. The system uses webcam monitoring and OpenCV-based face detection to support examination supervision.
Traditional online examinations face challenges in maintaining examination security and preventing malpractice. This project aims to provide an online examination platform with webcam-based monitoring and automated alerts.
- Provide an online platform for conducting examinations.
- Support student and administrator access.
- Manage examinations and results.
- Integrate webcam-based face detection.
- Identify potential suspicious examination activity through proctoring alerts.
Component	Technology
Frontend	React, Vite
Backend	Node.js, Express.js
Database	MongoDB
Proctoring	Python, OpenCV
API	REST API
```
Online-Examination-Portal/
│
├── frontend/       # React user interface
├── backend/        # Node.js and Express API
├── proctoring/     # Python and OpenCV service
│
├── .gitignore
└── README.md
```
- Project structure setup
- React frontend development
- Node.js and Express backend setup
- MongoDB connection
- Python OpenCV service setup
- Initial webcam face detection
- Complete and verify all examination workflows
- Complete proctoring alert functionality
- End-to-end testing
1. Student Module – Student access and examination interface.
2. Admin Module – Examination administration interface.
3. Examination Module – Online examination functionality.
4. Proctoring Module – Webcam monitoring and face detection.
5. Result Module – Examination result management.
The modules and features are being developed and tested.
- Improved proctoring and suspicious activity detection.
- Additional examination security checks.
- Complete end-to-end testing.
- Improved reporting and result management.
The project contains three independent services.
```
cd frontend
npm install
npm run dev
```
```
cd backend
npm install
npm start
```
Configure the required environment variables using the provided .env.example file.
```
cd proctoring
python -m venv .venv
```
Activate the virtual environment, install dependencies and start the service:
```
pip install -r requirements.txt
python app.py
```
Configure the required environment variables before running the services.
Currently Under Development

This project is being developed as an academic project using React, Node.js, MongoDB and Python OpenCV.
Developed as an Academic Project
