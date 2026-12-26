# EduPulse — Full-Stack Student Management System

A complete, production-ready **Student Management System (SMS)** built with **React, Vite, Tailwind CSS, Node.js, Express.js, MongoDB Atlas (Mongoose), JWT, and bcrypt**.

---

## Tech Stack
- **Frontend:** React 18, Vite, Tailwind CSS, React Router, Axios, Recharts, Lucide Icons
- **Backend:** Node.js, Express.js (MVC Architecture), `express-validator`, Helmet, CORS, Morgan
- **Database:** MongoDB Atlas with Mongoose (10 Collections)
- **Authentication:** JWT (`jsonwebtoken`) + `bcryptjs` + Role-Based Access Control (`admin`, `faculty`, `student`)
- **Deployment:** Vercel (Frontend) + Render (Backend) + MongoDB Atlas (Database)

---

## 10 MongoDB Collections
1. `Users` — Auth credentials, roles, active status, last login
2. `Students` — Roll number, department, semester, batch, guardian & contact info
3. `Faculty` — Employee ID, department, designation, qualification, specialization
4. `Departments` — Department name, code, HOD reference, established year
5. `Courses` — Course code, title, credits, semester, assigned faculty
6. `Enrollments` — Student-course mappings per semester & academic year
7. `Attendance` — Daily per-student per-course attendance (`present`, `absent`, `late`)
8. `Examinations` — Midterm, final, quiz, assignment, practical exam definitions
9. `Marks` — Student scores, auto-computed letter grades, remarks
10. `Notifications` — Role-targeted and broadcast announcements with read tracking

---

## Project Modules & Team Ownership
- **Member 1 (Admin Frontend):** `frontend/src/pages/AdminDashboard.jsx` — Student/Faculty/Department/Course CRUD, faculty assignment, attendance/marks view, CSV/Print reports, broadcast notifications.
- **Member 2 (Student & Faculty Frontend):** `frontend/src/pages/StudentDashboard.jsx`, `frontend/src/pages/FacultyDashboard.jsx`, `frontend/src/pages/AuthPage.jsx` — Student registration/login, profile, courses, attendance %, marks, GPA/SGPA semester results; Faculty courses, bulk attendance marking, bulk marks upload, performance charts.
- **Member 3 (Auth & User Management Backend):** `backend/controllers/authController.js`, `studentController.js`, `facultyController.js`, `middleware/authMiddleware.js`.
- **Member 4 (Courses, Attendance & Marks Backend):** `backend/controllers/courseController.js`, `attendanceController.js`, `examMarksController.js`, `departmentController.js`.
- **Member 5 (Database, Integration, Testing & Deployment):** `backend/config/db.js`, `backend/utils/seedData.js`, `backend/tests/api.test.js`, `render.yaml`, `frontend/vercel.json`.

---

## Local Setup & Running

### 1. Backend
```bash
cd backend
cp .env.example .env
# Edit .env with your MongoDB Atlas MONGO_URI and JWT_SECRET
npm install
npm run seed    # Seeds all 10 collections with demo accounts & data
npm run dev     # Starts API on http://localhost:5000
```

### 2. Frontend
```bash
cd frontend
cp .env.example .env
npm install
npm run dev     # Starts Vite on http://localhost:5173
```

### 3. Automated Integration Tests
```bash
cd backend
npm test
```

### Demo Credentials (after seeding)
| Role | Email | Password |
| :--- | :--- | :--- |
| Admin | `admin@sms.edu` | `Password@123` |
| Faculty | `faculty@sms.edu` | `Password@123` |
| Student | `student@sms.edu` | `Password@123` |

---

## Deployment Guide

### Backend on Render
1. Push repository to GitHub (`student-management-system`).
2. Create a **New Web Service** on Render (or use `render.yaml`).
3. Set Root Directory to `backend`, Build Command `npm install`, Start Command `npm start`.
4. Add Environment Variables: `MONGO_URI`, `JWT_SECRET`, `CLIENT_URL` (your Vercel URL), `NODE_ENV=production`.

### Frontend on Vercel
1. Import the GitHub repo in Vercel.
2. Set Root Directory to `frontend` (Framework: Vite).
3. Add Environment Variable `VITE_API_URL=https://<your-render-service>.onrender.com/api`.
4. Deploy (`frontend/vercel.json` handles SPA routing).
