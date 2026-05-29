# Backend API Routes

Base URL:
- Local: http://localhost:3000
- Deployed: your backend URL

All protected routes require:
- Authorization: Bearer <JWT>

## Auth
- POST /api/auth/register
- POST /api/auth/login

## Classrooms
- POST /api/classrooms (teacher creates classroom)
- POST /api/classrooms/join (student joins by class code)
- GET /api/classrooms/teacher (teacher views their classrooms)
- GET /api/classrooms/my (student views joined classrooms)
- GET /api/classrooms (student views all active classrooms)
- GET /api/classrooms/:classroomId/students (teacher views students in a classroom)

## Assignments
- POST /api/assignments (teacher creates assignment with file upload)
- GET /api/assignments/teacher (teacher views assignments they created)
- GET /api/assignments/classroom/:classroomId (view assignments for a classroom)

## Health
- GET /health
