const express = require('express');
const { authenticate, requireRole } = require('../middleware/authMiddleware');
const { analyzePdfFeedback, saveFeedback, getStudentFeedback, getMyFeedback } = require('../controllers/feedbackController');

const router = express.Router();

// AI analyze: uses assignment PDF + student submission PDF
router.post(
  '/:classroomId/assignments/:assignmentId/students/:studentId/analyze',
  authenticate,
  requireRole('teacher'),
  analyzePdfFeedback
);

// Save finalized feedback
router.post(
  '/:classroomId/assignments/:assignmentId/students/:studentId',
  authenticate,
  requireRole('teacher'),
  saveFeedback
);

// Teacher or student views feedback for a student
router.get('/:classroomId/students/:studentId', authenticate, getStudentFeedback);

// Student views their own feedback in a classroom
router.get('/:classroomId/my', authenticate, requireRole('student'), getMyFeedback);

module.exports = router;
