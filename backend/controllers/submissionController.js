const Submission = require('../models/Submission');
const Assignment = require('../models/Assignment');
const Classroom = require('../models/Classroom');

// POST /api/submissions/:assignmentId  — student submits answer PDF
const submitAnswer = async (req, res, next) => {
  try {
    const { assignmentId } = req.params;

    if (!req.file) {
      return res.status(400).json({ success: false, message: 'Answer file is required' });
    }

    const assignment = await Assignment.findById(assignmentId);
    if (!assignment) {
      return res.status(404).json({ success: false, message: 'Assignment not found' });
    }

    // Check student is enrolled
    const classroom = await Classroom.findById(assignment.classroom);
    if (!classroom) {
      return res.status(404).json({ success: false, message: 'Classroom not found' });
    }
    const enrolled = classroom.students.some((id) => id.toString() === req.user.id);
    if (!enrolled) {
      return res.status(403).json({ success: false, message: 'You are not enrolled in this classroom' });
    }

    // Upsert: one submission per student per assignment
    const submission = await Submission.findOneAndUpdate(
      { assignment: assignmentId, student: req.user.id },
      {
        assignment: assignmentId,
        classroom: assignment.classroom,
        student: req.user.id,
        file: {
          originalName: req.file.originalname,
          publicId: req.file.filename,
          url: req.file.path,
          mimeType: req.file.mimetype,
          fileSize: req.file.size,
        },
        status: 'submitted',
      },
      { upsert: true, new: true }
    );

    return res.status(200).json({
      success: true,
      message: 'Answer submitted successfully',
      submission: {
        id: submission._id,
        assignmentId: submission.assignment,
        fileUrl: submission.file.url,
        fileName: submission.file.originalName,
        submittedAt: submission.updatedAt,
      },
    });
  } catch (error) {
    next(error);
  }
};

// GET /api/submissions/:assignmentId/my  — student views their own submission
const getMySubmission = async (req, res, next) => {
  try {
    const { assignmentId } = req.params;
    const submission = await Submission.findOne({
      assignment: assignmentId,
      student: req.user.id,
    }).lean();

    return res.status(200).json({ success: true, submission });
  } catch (error) {
    next(error);
  }
};

// GET /api/submissions/:assignmentId/all  — teacher sees all submissions for an assignment
const getAllSubmissions = async (req, res, next) => {
  try {
    const { assignmentId } = req.params;

    const assignment = await Assignment.findById(assignmentId);
    if (!assignment) {
      return res.status(404).json({ success: false, message: 'Assignment not found' });
    }
    if (assignment.teacher.toString() !== req.user.id) {
      return res.status(403).json({ success: false, message: 'Not authorized' });
    }

    const submissions = await Submission.find({ assignment: assignmentId })
      .populate('student', 'name email')
      .sort({ createdAt: -1 })
      .lean();

    return res.status(200).json({ success: true, submissions });
  } catch (error) {
    next(error);
  }
};

module.exports = { submitAnswer, getMySubmission, getAllSubmissions };
