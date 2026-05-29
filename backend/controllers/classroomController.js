const Classroom = require('../models/Classroom');

const CLASS_CODE_LENGTH = 6;
const CLASS_CODE_CHARSET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

const generateClassCode = () => {
  let code = '';

  for (let index = 0; index < CLASS_CODE_LENGTH; index += 1) {
    const randomIndex = Math.floor(Math.random() * CLASS_CODE_CHARSET.length);
    code += CLASS_CODE_CHARSET[randomIndex];
  }

  return code;
};

const createUniqueClassCode = async () => {
  for (let attempt = 0; attempt < 10; attempt += 1) {
    const classCode = generateClassCode();
    const existingClassroom = await Classroom.findOne({ classCode });

    if (!existingClassroom) {
      return classCode;
    }
  }

  throw new Error('unable to generate a unique class code');
};

const createClassroom = async (req, res, next) => {
  try {
    const { title, description } = req.body;

    if (!title || !title.trim()) {
      return res.status(400).json({
        success: false,
        message: 'title is required',
      });
    }

    const classCode = await createUniqueClassCode();

    const classroom = await Classroom.create({
      title: title.trim(),
      description: description ? description.trim() : '',
      classCode,
      teacher: req.user.id,
      students: [],
    });

    return res.status(201).json({
      success: true,
      message: 'classroom created successfully',
      classroom: {
        id: classroom._id,
        title: classroom.title,
        description: classroom.description,
        classCode: classroom.classCode,
        teacher: classroom.teacher,
        students: classroom.students,
        status: classroom.status,
      },
    });
  } catch (error) {
    next(error);
  }
};

const joinClassroom = async (req, res, next) => {
  try {
    const { classCode } = req.body;

    if (!classCode || !classCode.trim()) {
      return res.status(400).json({
        success: false,
        message: 'classCode is required',
      });
    }

    const normalizedClassCode = classCode.trim().toUpperCase();

    const classroom = await Classroom.findOne({ classCode: normalizedClassCode });

    if (!classroom) {
      return res.status(404).json({
        success: false,
        message: 'classroom not found',
      });
    }

    const alreadyJoined = classroom.students.some(
      (studentId) => studentId.toString() === req.user.id
    );

    if (!alreadyJoined) {
      classroom.students.push(req.user.id);
      await classroom.save();
    }

    return res.status(200).json({
      success: true,
      message: alreadyJoined ? 'already joined' : 'joined classroom successfully',
      classroom: {
        id: classroom._id,
        title: classroom.title,
        description: classroom.description,
        classCode: classroom.classCode,
        teacher: classroom.teacher,
        studentsCount: classroom.students.length,
        status: classroom.status,
      },
    });
  } catch (error) {
    next(error);
  }
};

const getTeacherClassrooms = async (req, res, next) => {
  try {
    const classrooms = await Classroom.find({ teacher: req.user.id })
      .sort({ createdAt: -1 })
      .lean();

    return res.status(200).json({
      success: true,
      classrooms,
    });
  } catch (error) {
    next(error);
  }
};

const getMyClassrooms = async (req, res, next) => {
  try {
    const classrooms = await Classroom.find({ students: req.user.id })
      .sort({ createdAt: -1 })
      .lean();

    return res.status(200).json({
      success: true,
      classrooms,
    });
  } catch (error) {
    next(error);
  }
};

const getAllClassroomsForStudent = async (req, res, next) => {
  try {
    const classrooms = await Classroom.find({ status: 'active' })
      .sort({ createdAt: -1 })
      .select('title description teacher students status')
      .lean();

    const response = classrooms.map((classroom) => ({
      id: classroom._id,
      title: classroom.title,
      description: classroom.description,
      teacher: classroom.teacher,
      studentsCount: classroom.students.length,
      status: classroom.status,
    }));

    return res.status(200).json({
      success: true,
      classrooms: response,
    });
  } catch (error) {
    next(error);
  }
};

const getClassroomStudents = async (req, res, next) => {
  try {
    const { classroomId } = req.params;

    const classroom = await Classroom.findOne({
      _id: classroomId,
      teacher: req.user.id,
    }).populate('students', 'name email role');

    if (!classroom) {
      return res.status(404).json({
        success: false,
        message: 'classroom not found for this teacher',
      });
    }

    return res.status(200).json({
      success: true,
      classroom: {
        id: classroom._id,
        title: classroom.title,
        classCode: classroom.classCode,
      },
      students: classroom.students,
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  createClassroom,
  joinClassroom,
  getTeacherClassrooms,
  getMyClassrooms,
  getAllClassroomsForStudent,
  getClassroomStudents,
};