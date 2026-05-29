const express = require('express');

const { authenticate, requireRole } = require('../middleware/authMiddleware');
const {
  createClassroom,
  joinClassroom,
  getTeacherClassrooms,
  getMyClassrooms,
  getAllClassroomsForStudent,
  getClassroomStudents,
} = require('../controllers/classroomController');

const router = express.Router();

router.post('/', authenticate, requireRole('teacher'), createClassroom);
router.post('/join', authenticate, requireRole('student'), joinClassroom);
router.get('/teacher', authenticate, requireRole('teacher'), getTeacherClassrooms);
router.get('/my', authenticate, requireRole('student'), getMyClassrooms);
router.get('/', authenticate, requireRole('student'), getAllClassroomsForStudent);
router.get(
  '/:classroomId/students',
  authenticate,
  requireRole('teacher'),
  getClassroomStudents
);

module.exports = router;