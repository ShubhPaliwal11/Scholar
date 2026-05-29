const express = require('express');

const { authenticate, requireRole } = require('../middleware/authMiddleware');
const uploadAssignmentFile = require('../middleware/assignmentUpload');
const {
  createAssignment,
  getTeacherAssignments,
  getClassroomAssignments,
} = require('../controllers/assignmentController');

const router = express.Router();

router.post(
  '/',
  authenticate,
  requireRole('teacher'),
  uploadAssignmentFile.single('attachment'),
  createAssignment
);
router.get('/teacher', authenticate, requireRole('teacher'), getTeacherAssignments);
router.get('/classroom/:classroomId', authenticate, getClassroomAssignments);

module.exports = router;