const axios = require('axios');
const { GoogleGenAI } = require('@google/genai');
const Feedback = require('../models/Feedback');
const Classroom = require('../models/Classroom');
const Assignment = require('../models/Assignment');
const Submission = require('../models/Submission');

// POST /api/feedback/:classroomId/assignments/:assignmentId/students/:studentId/analyze
// Teacher triggers AI analysis using BOTH the assignment PDF and the student's submission PDF
const analyzePdfFeedback = async (req, res, next) => {
  try {
    const { classroomId, assignmentId, studentId } = req.params;

    // Verify classroom and teacher
    const classroom = await Classroom.findOne({ _id: classroomId, teacher: req.user.id });
    if (!classroom) {
      return res.status(404).json({ success: false, message: 'Classroom not found or you are not the teacher' });
    }

    // Fetch assignment (contains question PDF)
    const assignment = await Assignment.findOne({ _id: assignmentId, classroom: classroomId });
    if (!assignment) {
      return res.status(404).json({ success: false, message: 'Assignment not found' });
    }

    // Fetch student submission (contains answer PDF)
    const submission = await Submission.findOne({ assignment: assignmentId, student: studentId });
    if (!submission) {
      return res.status(404).json({
        success: false,
        message: 'No submission found for this student. Ask the student to submit their answer first.',
      });
    }

    const assignmentPdfUrl = assignment.attachment?.url;
    const submissionPdfUrl = submission.file?.url;

    if (!assignmentPdfUrl || !submissionPdfUrl) {
      return res.status(400).json({ success: false, message: 'Missing PDF files for analysis' });
    }

    const geminiApiKey = process.env.GEMINI_API_KEY;
    let feedbackText = '';

    if (!geminiApiKey) {
      console.warn('GEMINI_API_KEY not set. Returning mock feedback.');
      feedbackText = `[MOCK FEEDBACK — Add GEMINI_API_KEY to .env to enable real AI analysis]

Assignment: "${assignment.title}"
Student submission analysed against the original assignment.

• Strengths: The submission addresses the key requirements outlined in the assignment.
• Improvements: Several sections lack depth. Consider expanding your analysis with cited sources.
• Recommendation: Revisit section 2 and ensure all formulas are shown with working.`;
    } else {
      try {
        console.log('Downloading assignment PDF:', assignmentPdfUrl);
        const [assignmentRes, submissionRes] = await Promise.all([
          axios.get(assignmentPdfUrl, { responseType: 'arraybuffer' }),
          axios.get(submissionPdfUrl, { responseType: 'arraybuffer' }),
        ]);

        const assignmentBase64 = Buffer.from(assignmentRes.data).toString('base64');
        const submissionBase64 = Buffer.from(submissionRes.data).toString('base64');

        console.log('Sending both PDFs to Gemini...');
        const ai = new GoogleGenAI({ apiKey: geminiApiKey });

        const config = {
          temperature: 1.2,
          thinkingConfig: { thinkingLevel: 'MINIMAL' },
          systemInstruction: [
            {
              text: `You are an expert assignment checker and academic evaluator. 
You will be given TWO PDF documents:
1. The ASSIGNMENT document — the question/task set by the teacher.
2. The STUDENT SUBMISSION document — the student's answer.

Your job is to:
- Carefully compare the student's submission against the assignment requirements.
- Identify what the student did correctly.
- Identify gaps, mistakes, or areas needing improvement.
- Give specific, actionable, constructive feedback written directly to the student.
- Be encouraging but honest. Be precise and helpful.`,
            },
          ],
        };

        const contents = [
          {
            role: 'user',
            parts: [
              { text: `DOCUMENT 1 — ASSIGNMENT ("${assignment.title}"):` },
              { inlineData: { data: assignmentBase64, mimeType: 'application/pdf' } },
              { text: `DOCUMENT 2 — STUDENT SUBMISSION:` },
              { inlineData: { data: submissionBase64, mimeType: 'application/pdf' } },
              {
                text: `Please analyze the student's submission against the assignment requirements and provide detailed, personalized feedback.`,
              },
            ],
          },
        ];

        const geminiResponse = await ai.models.generateContent({
          model: 'gemini-flash-lite-latest',
          config,
          contents,
        });

        feedbackText = geminiResponse.text || 'Unable to parse response from Gemini API.';
      } catch (apiError) {
        console.error('Gemini error:', apiError.message);
        feedbackText = `[AI Analysis Error: ${apiError.message}]\n\nPlease check your GEMINI_API_KEY and try again.`;
      }
    }

    return res.status(200).json({
      success: true,
      feedbackText,
      assignmentTitle: assignment.title,
      submissionFileUrl: submissionPdfUrl,
      submissionFileName: submission.file.originalName,
    });
  } catch (error) {
    next(error);
  }
};

// POST /api/feedback/:classroomId/assignments/:assignmentId/students/:studentId
const saveFeedback = async (req, res, next) => {
  try {
    const { classroomId, assignmentId, studentId } = req.params;
    const { feedbackText, submissionFileUrl, submissionFileName } = req.body;

    if (!feedbackText?.trim()) {
      return res.status(400).json({ success: false, message: 'Feedback text is required' });
    }

    const classroom = await Classroom.findOne({ _id: classroomId, teacher: req.user.id });
    if (!classroom) {
      return res.status(404).json({ success: false, message: 'Classroom not found or not your classroom' });
    }

    const feedback = await Feedback.create({
      student: studentId,
      classroom: classroomId,
      teacher: req.user.id,
      pdfUrl: submissionFileUrl,
      pdfName: submissionFileName,
      feedbackText: feedbackText.trim(),
    });

    // Mark submission as reviewed
    await Submission.findOneAndUpdate(
      { assignment: assignmentId, student: studentId },
      { status: 'reviewed' }
    );

    return res.status(201).json({
      success: true,
      message: 'Feedback saved and sent to student',
      feedback,
    });
  } catch (error) {
    next(error);
  }
};

// GET /api/feedback/:classroomId/students/:studentId
const getStudentFeedback = async (req, res, next) => {
  try {
    const { classroomId, studentId } = req.params;

    const classroom = await Classroom.findById(classroomId);
    if (!classroom) return res.status(404).json({ success: false, message: 'Classroom not found' });

    const isTeacher = classroom.teacher.toString() === req.user.id;
    const isSelf = req.user.id === studentId;
    if (!isTeacher && !isSelf) {
      return res.status(403).json({ success: false, message: 'Not authorized' });
    }

    const feedbackList = await Feedback.find({ classroom: classroomId, student: studentId })
      .sort({ createdAt: -1 })
      .populate('teacher', 'name email')
      .lean();

    return res.status(200).json({ success: true, feedback: feedbackList });
  } catch (error) {
    next(error);
  }
};

// GET /api/feedback/:classroomId/my  — student sees their own feedback
const getMyFeedback = async (req, res, next) => {
  try {
    const { classroomId } = req.params;

    const feedbackList = await Feedback.find({ classroom: classroomId, student: req.user.id })
      .sort({ createdAt: -1 })
      .populate('teacher', 'name email')
      .lean();

    return res.status(200).json({ success: true, feedback: feedbackList });
  } catch (error) {
    next(error);
  }
};

module.exports = { analyzePdfFeedback, saveFeedback, getStudentFeedback, getMyFeedback };
