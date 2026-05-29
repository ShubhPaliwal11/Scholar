const Assignment = require('../models/Assignment');
const Classroom = require('../models/Classroom');

const createAssignment = async (req, res, next) => {
  try {
    const { title, description, classroomId, dueDate } = req.body;

    if (!title || !title.trim()) {
      return res.status(400).json({
        success: false,
        message: 'title is required',
      });
    }

    if (!classroomId) {
      return res.status(400).json({
        success: false,
        message: 'classroomId is required',
      });
    }

    if (!req.file) {
      return res.status(400).json({
        success: false,
        message: 'assignment file is required',
      });
    }

    const classroom = await Classroom.findOne({
      _id: classroomId,
      teacher: req.user.id,
    });

    if (!classroom) {
      return res.status(404).json({
        success: false,
        message: 'classroom not found for this teacher',
      });
    }

    const publicId = req.file.public_id || req.file.filename;

    const assignment = await Assignment.create({
      title: title.trim(),
      description: description ? description.trim() : '',
      classroom: classroom._id,
      teacher: req.user.id,
      dueDate: dueDate ? new Date(dueDate) : undefined,
      attachment: {
        originalName: req.file.originalname,
        publicId,
        url: req.file.path,
        mimeType: req.file.mimetype,
        fileSize: req.file.size,
        format: req.file.format,
        resourceType: req.file.resource_type,
      },
    });

    return res.status(201).json({
      success: true,
      message: 'assignment created successfully',
      assignment: {
        id: assignment._id,
        title: assignment.title,
        description: assignment.description,
        classroom: assignment.classroom,
        teacher: assignment.teacher,
        dueDate: assignment.dueDate,
        attachment: assignment.attachment,
        status: assignment.status,
      },
    });
  } catch (error) {
    next(error);
  }
};

const getTeacherAssignments = async (req, res, next) => {
  try {
    const assignments = await Assignment.find({ teacher: req.user.id })
      .sort({ createdAt: -1 })
      .lean();

    return res.status(200).json({
      success: true,
      assignments,
    });
  } catch (error) {
    next(error);
  }
};

const getClassroomAssignments = async (req, res, next) => {
  try {
    const { classroomId } = req.params;

    const classroom = await Classroom.findById(classroomId);

    if (!classroom) {
      return res.status(404).json({
        success: false,
        message: 'classroom not found',
      });
    }

    const assignments = await Assignment.find({ classroom: classroomId })
      .sort({ createdAt: -1 })
      .lean();

    return res.status(200).json({
      success: true,
      classroom: {
        id: classroom._id,
        title: classroom.title,
        classCode: classroom.classCode,
      },
      assignments,
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  createAssignment,
  getTeacherAssignments,
  getClassroomAssignments,
};