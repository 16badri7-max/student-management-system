const Attendance = require('../models/Attendance');
const Course = require('../models/Course');
const Faculty = require('../models/Faculty');
const Student = require('../models/Student');

/**
 * @desc    Get attendance records (filtered by course, student, date)
 * @route   GET /api/attendance
 * @access  Admin, Faculty, Student
 */
const getAttendance = async (req, res, next) => {
  try {
    const { course, student, date } = req.query;
    const query = {};
    if (course) query.course = course;
    if (date) query.date = date;

    if (req.user.role === 'student') {
      const studentDoc = await Student.findOne({ user: req.user._id });
      if (!studentDoc) {
        return res.status(404).json({ success: false, message: 'Student profile not found' });
      }
      query.student = studentDoc._id;
    } else if (student) {
      query.student = student;
    }

    const records = await Attendance.find(query)
      .populate({
        path: 'student',
        populate: { path: 'user', select: 'name email' },
      })
      .populate('course', 'code title semester')
      .populate({
        path: 'faculty',
        populate: { path: 'user', select: 'name' },
      })
      .sort({ date: -1, createdAt: -1 });

    res.json({ success: true, count: records.length, data: records });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Mark or update bulk attendance for a course & date
 * @route   POST /api/attendance/bulk
 * @access  Faculty, Admin
 */
const markBulkAttendance = async (req, res, next) => {
  try {
    const { courseId, date, records } = req.body;
    // records: [{ studentId, status, remarks }]
    if (!courseId || !date || !Array.isArray(records) || records.length === 0) {
      return res.status(400).json({
        success: false,
        message: 'courseId, date (YYYY-MM-DD), and non-empty records array are required',
      });
    }

    const course = await Course.findById(courseId);
    if (!course) {
      return res.status(404).json({ success: false, message: 'Course not found' });
    }

    let facultyId = course.faculty;
    if (req.user.role === 'faculty') {
      const fac = await Faculty.findOne({ user: req.user._id });
      if (!fac) {
        return res.status(404).json({ success: false, message: 'Faculty profile not found' });
      }
      if (course.faculty && String(course.faculty) !== String(fac._id)) {
        return res.status(403).json({
          success: false,
          message: 'You are not assigned to this course',
        });
      }
      facultyId = fac._id;
    }

    if (!facultyId) {
      const anyFaculty = await Faculty.findOne();
      facultyId = anyFaculty?._id;
    }

    const ops = records.map((rec) => ({
      updateOne: {
        filter: { student: rec.studentId, course: courseId, date },
        update: {
          $set: {
            student: rec.studentId,
            course: courseId,
            faculty: facultyId,
            date,
            status: rec.status,
            remarks: rec.remarks || '',
          },
        },
        upsert: true,
      },
    }));

    await Attendance.bulkWrite(ops);

    const updatedRecords = await Attendance.find({ course: courseId, date })
      .populate({
        path: 'student',
        populate: { path: 'user', select: 'name email' },
      })
      .populate('course', 'code title');

    res.status(200).json({
      success: true,
      message: `Attendance saved for ${records.length} student(s)`,
      data: updatedRecords,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Get attendance summary per course
 * @route   GET /api/attendance/summary
 * @access  Admin, Faculty
 */
const getAttendanceSummary = async (req, res, next) => {
  try {
    const match = {};
    if (req.query.course) {
      const mongoose = require('mongoose');
      match.course = new mongoose.Types.ObjectId(req.query.course);
    }

    const summary = await Attendance.aggregate([
      { $match: match },
      {
        $group: {
          _id: '$course',
          totalRecords: { $sum: 1 },
          present: { $sum: { $cond: [{ $eq: ['$status', 'present'] }, 1, 0] } },
          late: { $sum: { $cond: [{ $eq: ['$status', 'late'] }, 1, 0] } },
          absent: { $sum: { $cond: [{ $eq: ['$status', 'absent'] }, 1, 0] } },
        },
      },
      {
        $lookup: {
          from: 'Courses',
          localField: '_id',
          foreignField: '_id',
          as: 'course',
        },
      },
      { $unwind: '$course' },
      {
        $project: {
          courseId: '$_id',
          courseCode: '$course.code',
          courseTitle: '$course.title',
          totalRecords: 1,
          present: 1,
          late: 1,
          absent: 1,
          attendanceRate: {
            $round: [
              {
                $multiply: [
                  { $divide: [{ $add: ['$present', '$late'] }, '$totalRecords'] },
                  100,
                ],
              },
              1,
            ],
          },
        },
      },
    ]);

    res.json({ success: true, data: summary });
  } catch (error) {
    next(error);
  }
};

module.exports = { getAttendance, markBulkAttendance, getAttendanceSummary };
