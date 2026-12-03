# Backend — Node.js + Express + MongoDB

REST API for the Online Examination Portal with Proctoring.

## Setup

1. Copy `.env.example` to `.env` and customize `MONGO_URI`, `JWT_SECRET`, and admin credentials.
2. Install dependencies:
   ```powershell
   npm install
   ```
3. Seed default admin & sample exams (optional):
   ```powershell
   npm run seed
   ```
4. Start the backend server:
   ```powershell
   npm run dev
   ```

## REST Endpoints

- `GET /api/health` — Health check
- `POST /api/auth/register` — Student registration
- `POST /api/auth/login` — Student login
- `POST /api/auth/admin/login` — Admin login
- `GET /api/auth/me` — Get current authenticated user
- `GET /api/exams` — List published exams (student view, answers hidden)
- `GET /api/exams/admin/all` — List all exams (admin view)
- `GET /api/exams/:id` — Get single exam
- `POST /api/exams` — Create exam (admin)
- `PUT /api/exams/:id` — Update exam (admin)
- `DELETE /api/exams/:id` — Delete exam (admin)
- `POST /api/exams/:id/questions` — Add question (admin)
- `PUT /api/exams/:id/questions/:questionId` — Update question (admin)
- `DELETE /api/exams/:id/questions/:questionId` — Delete question (admin)
- `POST /api/results/submit` — Submit answers & auto-calculate result (student)
- `GET /api/results/my` — Student's own results
- `GET /api/results` — All student results (admin)
