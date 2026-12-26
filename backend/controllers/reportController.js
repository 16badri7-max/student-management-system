const Student = require('../models/Student');
const Faculty = require('../models/Faculty');
const Department = require('../models/Department');
const Course = require('../models/Course');
const Enrollment = require('../models/Enrollment');
const Attendance = require('../models/Attendance');
const Examination = require('../models/Examination');
const Marks = require('../models/Marks');

/**
 * @desc    Get comprehensive system analytics and reports
 * @route   GET /api/reports/overview
 * @access  Admin
 */
const getAdminReports = async (req, res, next) => {
  try {
    const [
      totalStudents,
      totalFaculty,
      totalDepartments,
      totalCourses,
      totalEnrollments,
      totalExams,
      deptStats,
      attendanceStats,
      marksByCourse,
    ] = await Promise.all([
      Student.countDocuments(),
      Faculty.countDocuments(),
      Department.countDocuments(),
      Course.countDocuments(),
      Enrollment.countDocuments({ status: 'enrolled' }),
      Examination.countDocuments(),
      Department.aggregate([
        {
          $lookup: {
            from: 'Students',
            localField: '_id',
            foreignField: 'department',
            as: 'students',
          },
        },
        {
          $lookup: {
            from: 'Faculty',
            localField: '_id',
            foreignField: 'department',
            as: 'faculty',
          },
        },
        {
          $lookup: {
            from: 'Courses',
            localField: '_id',
            foreignField: 'department',
            as: 'courses',
          },
        },
        {
          $project: {
            name: 1,
            code: 1,
            students: { $size: '$students' },
            faculty: { $size: '$faculty' },
            courses: { $size: '$courses' },
          },
        },
      ]),
      Attendance.aggregate([
        {
          $group: {
            _id: null,
            total: { $sum: 1 },
            present: { $sum: { $cond: [{ $eq: ['$status', 'present'] }, 1, 0] } },
            late: { $sum: { $cond: [{ $eq: ['$status', 'late'] }, 1, 0] } },
            absent: { $sum: { $cond: [{ $eq: ['$status', 'absent'] }, 1, 0] } },
          },
        },
      ]),
      Marks.aggregate([
        {
          $lookup: {
            from: 'Courses',
            localField: 'course',
            foreignField: '_id',
            as: 'courseInfo',
          },
        },
        { $unwind: '$courseInfo' },
        {
          $lookup: {
            from: 'Examinations',
            localField: 'examination',
            foreignField: '_id',
            as: 'examInfo',
          },
        },
        { $unwind: '$examInfo' },
        {
          $group: {
            _id: '$course',
            courseCode: { $first: '$courseInfo.code' },
            courseTitle: { $first: '$courseInfo.title' },
            submissions: { $sum: 1 },
            avgPercentage: {
              $avg: {
                $multiply: [{ $divide: ['$marksObtained', '$examInfo.maxMarks'] }, 100],
              },
            },
            passedCount: {
              $sum: {
                $cond: [{ $gte: ['$marksObtained', '$examInfo.passingMarks'] }, 1, 0],
              },
            },
          },
        },
        {
          $project: {
            courseCode: 1,
            courseTitle: 1,
            submissions: 1,
            avgPercentage: { $round: ['$avgPercentage', 1] },
            passRate: {
              $round: [
                { $multiply: [{ $divide: ['$passedCount', '$submissions'] }, 100] },
                1,
              ],
            },
          },
        },
      ]),
    ]);

    const att = attendanceStats[0] || { total: 0, present: 0, late: 0, absent: 0 };
    const overallAttendanceRate =
      att.total > 0 ? Math.round(((att.present + att.late) / att.total) * 100) : 0;

    res.json({
      success: true,
      data: {
        counts: {
          students: totalStudents,
          faculty: totalFaculty,
          departments: totalDepartments,
          courses: totalCourses,
          enrollments: totalEnrollments,
          examinations: totalExams,
        },
        attendance: {
          ...att,
          overallAttendanceRate,
        },
        departmentBreakdown: deptStats,
        coursePerformance: marksByCourse,
      },
    });
  } catch (error) {
    next(error);
  }
};

module.exports = { getAdminReports };
