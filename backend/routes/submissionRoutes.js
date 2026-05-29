const express = require('express');
const { authenticate, requireRole } = require('../middleware/authMiddleware');
const uploadAssignmentFile = require('../middleware/assignmentUpload');
const { submitAnswer, getMySubmission, getAllSubmissions } = require('../controllers/submissionController');

const router = express.Router();

// Student submits answer PDF for an assignment
router.post('/:assignmentId', authenticate, requireRole('student'), uploadAssignmentFile.single('file'), submitAnswer);

// Student views their own submission
router.get('/:assignmentId/my', authenticate, requireRole('student'), getMySubmission);

// Teacher views all submissions for an assignment
router.get('/:assignmentId/all', authenticate, requireRole('teacher'), getAllSubmissions);

module.exports = router;
