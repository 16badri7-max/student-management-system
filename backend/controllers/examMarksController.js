const Examination = require('../models/Examination');
const Marks = require('../models/Marks');
const Course = require('../models/Course');
const Student = require('../models/Student');
const { calculateGrade } = require('../utils/helpers');

/**
 * @desc    Get all examinations
 * @route   GET /api/exams
 * @access  Private
 */
const getExaminations = async (req, res, next) => {
  try {
    const { course, semester } = req.query;
    const query = {};
    if (course) query.course = course;
    if (semester) query.semester = Number(semester);

    const exams = await Examination.find(query)
      .populate('course', 'code title semester department')
      .sort({ examDate: -1 });

    res.json({ success: true, count: exams.length, data: exams });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Create an examination
 * @route   POST /api/exams
 * @access  Admin, Faculty
 */
const createExamination = async (req, res, next) => {
  try {
    const { title, course, examType, semester, examDate, maxMarks, passingMarks } = req.body;
    const courseDoc = await Course.findById(course);
    if (!courseDoc) {
      return res.status(404).json({ success: false, message: 'Course not found' });
    }

    const exam = await Examination.create({
      title,
      course,
      examType: examType || 'midterm',
      semester: semester || courseDoc.semester,
      examDate: examDate || new Date(),
      maxMarks: maxMarks || 100,
      passingMarks: passingMarks ?? 40,
      createdBy: req.user._id,
    });

    const populated = await Examination.findById(exam._id).populate('course', 'code title semester');
    res.status(201).json({ success: true, data: populated });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Delete an examination and its marks
 * @route   DELETE /api/exams/:id
 * @access  Admin, Faculty
 */
const deleteExamination = async (req, res, next) => {
  try {
    const exam = await Examination.findById(req.params.id);
    if (!exam) {
      return res.status(404).json({ success: false, message: 'Examination not found' });
    }
    await Marks.deleteMany({ examination: exam._id });
    await exam.deleteOne();
    res.json({ success: true, message: 'Examination and related marks deleted' });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Get marks (filtered by course, examination, student)
 * @route   GET /api/marks
 * @access  Private
 */
const getMarks = async (req, res, next) => {
  try {
    const { course, examination, student } = req.query;
    const query = {};
    if (course) query.course = course;
    if (examination) query.examination = examination;

    if (req.user.role === 'student') {
      const studentDoc = await Student.findOne({ user: req.user._id });
      if (!studentDoc) {
        return res.status(404).json({ success: false, message: 'Student profile not found' });
      }
      query.student = studentDoc._id;
    } else if (student) {
      query.student = student;
    }

    const marks = await Marks.find(query)
      .populate({
        path: 'student',
        populate: { path: 'user', select: 'name email' },
      })
      .populate('course', 'code title credits semester')
      .populate('examination', 'title examType semester maxMarks passingMarks examDate')
      .sort({ createdAt: -1 });

    res.json({ success: true, count: marks.length, data: marks });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Upload or update bulk marks for an examination
 * @route   POST /api/marks/bulk
 * @access  Faculty, Admin
 */
const uploadBulkMarks = async (req, res, next) => {
  try {
    const { examinationId, records } = req.body;
    // records: [{ studentId, marksObtained, remarks }]
    if (!examinationId || !Array.isArray(records) || records.length === 0) {
      return res.status(400).json({
        success: false,
        message: 'examinationId and non-empty records array are required',
      });
    }

    const exam = await Examination.findById(examinationId);
    if (!exam) {
      return res.status(404).json({ success: false, message: 'Examination not found' });
    }

    for (const rec of records) {
      const score = Number(rec.marksObtained);
      if (Number.isNaN(score) || score < 0 || score > exam.maxMarks) {
        return res.status(400).json({
          success: false,
          message: `Marks must be between 0 and ${exam.maxMarks}`,
        });
      }
    }

    const ops = records.map((rec) => {
      const score = Number(rec.marksObtained);
      const { grade } = calculateGrade(score, exam.maxMarks);
      return {
        updateOne: {
          filter: { student: rec.studentId, examination: exam._id },
          update: {
            $set: {
              student: rec.studentId,
              examination: exam._id,
              course: exam.course,
              marksObtained: score,
              grade,
              remarks: rec.remarks || '',
              uploadedBy: req.user._id,
            },
          },
          upsert: true,
        },
      };
    });

    await Marks.bulkWrite(ops);

    const updatedMarks = await Marks.find({ examination: exam._id })
      .populate({
        path: 'student',
        populate: { path: 'user', select: 'name email' },
      })
      .populate('examination', 'title maxMarks passingMarks');

    res.json({
      success: true,
      message: `Marks uploaded for ${records.length} student(s)`,
      data: updatedMarks,
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getExaminations,
  createExamination,
  deleteExamination,
  getMarks,
  uploadBulkMarks,
};
