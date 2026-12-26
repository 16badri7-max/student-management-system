const User = require('../models/User');
const Student = require('../models/Student');
const Enrollment = require('../models/Enrollment');
const Attendance = require('../models/Attendance');
const Marks = require('../models/Marks');
const { calculateGrade } = require('../utils/helpers');

/**
 * @desc    Get all students (with optional search/filter)
 * @route   GET /api/students
 * @access  Admin, Faculty
 */
const getStudents = async (req, res, next) => {
  try {
    const { search, department, semester, status } = req.query;
    const query = {};

    if (department) query.department = department;
    if (semester) query.semester = Number(semester);
    if (status) query.status = status;

    let students = await Student.find(query)
      .populate('user', 'name email isActive lastLogin')
      .populate('department', 'name code')
      .sort({ createdAt: -1 });

    if (search) {
      const q = search.toLowerCase();
      students = students.filter(
        (s) =>
          s.rollNumber.toLowerCase().includes(q) ||
          s.user?.name?.toLowerCase().includes(q) ||
          s.user?.email?.toLowerCase().includes(q)
      );
    }

    res.json({ success: true, count: students.length, data: students });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Get single student by ID
 * @route   GET /api/students/:id
 * @access  Admin, Faculty, or Self
 */
const getStudentById = async (req, res, next) => {
  try {
    const student = await Student.findById(req.params.id)
      .populate('user', 'name email isActive lastLogin')
      .populate('department', 'name code');

    if (!student) {
      return res.status(404).json({ success: false, message: 'Student not found' });
    }

    if (req.user.role === 'student' && String(student.user._id) !== String(req.user._id)) {
      return res.status(403).json({ success: false, message: 'Not authorized to view this student' });
    }

    res.json({ success: true, data: student });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Create a new student (Admin)
 * @route   POST /api/students
 * @access  Admin
 */
const createStudent = async (req, res, next) => {
  try {
    const {
      name,
      email,
      password,
      rollNumber,
      department,
      semester,
      batchYear,
      phone,
      address,
      gender,
      guardianName,
      guardianPhone,
      status,
    } = req.body;

    const existingUser = await User.findOne({ email: email.toLowerCase() });
    if (existingUser) {
      return res.status(409).json({ success: false, message: 'Email is already registered' });
    }

    const user = await User.create({
      name,
      email: email.toLowerCase(),
      password: password || 'Student@123',
      role: 'student',
    });

    let student;
    try {
      student = await Student.create({
        user: user._id,
        rollNumber: rollNumber.toUpperCase(),
        department,
        semester: semester || 1,
        batchYear: batchYear || new Date().getFullYear(),
        phone,
        address,
        gender,
        guardianName,
        guardianPhone,
        status: status || 'active',
      });
    } catch (err) {
      await User.findByIdAndDelete(user._id);
      throw err;
    }

    const populated = await Student.findById(student._id)
      .populate('user', 'name email isActive')
      .populate('department', 'name code');

    res.status(201).json({ success: true, data: populated });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Update a student
 * @route   PUT /api/students/:id
 * @access  Admin
 */
const updateStudent = async (req, res, next) => {
  try {
    const student = await Student.findById(req.params.id);
    if (!student) {
      return res.status(404).json({ success: false, message: 'Student not found' });
    }

    const {
      name,
      email,
      rollNumber,
      department,
      semester,
      batchYear,
      phone,
      address,
      gender,
      guardianName,
      guardianPhone,
      status,
      isActive,
    } = req.body;

    if (name !== undefined || email !== undefined || isActive !== undefined) {
      await User.findByIdAndUpdate(
        student.user,
        {
          ...(name !== undefined && { name }),
          ...(email !== undefined && { email: email.toLowerCase() }),
          ...(isActive !== undefined && { isActive }),
        },
        { runValidators: true }
      );
    }

    const updated = await Student.findByIdAndUpdate(
      req.params.id,
      {
        ...(rollNumber !== undefined && { rollNumber: rollNumber.toUpperCase() }),
        ...(department !== undefined && { department }),
        ...(semester !== undefined && { semester }),
        ...(batchYear !== undefined && { batchYear }),
        ...(phone !== undefined && { phone }),
        ...(address !== undefined && { address }),
        ...(gender !== undefined && { gender }),
        ...(guardianName !== undefined && { guardianName }),
        ...(guardianPhone !== undefined && { guardianPhone }),
        ...(status !== undefined && { status }),
      },
      { new: true, runValidators: true }
    )
      .populate('user', 'name email isActive')
      .populate('department', 'name code');

    res.json({ success: true, data: updated });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Delete a student and associated records
 * @route   DELETE /api/students/:id
 * @access  Admin
 */
const deleteStudent = async (req, res, next) => {
  try {
    const student = await Student.findById(req.params.id);
    if (!student) {
      return res.status(404).json({ success: false, message: 'Student not found' });
    }

    await Promise.all([
      Enrollment.deleteMany({ student: student._id }),
      Attendance.deleteMany({ student: student._id }),
      Marks.deleteMany({ student: student._id }),
      User.findByIdAndDelete(student.user),
      student.deleteOne(),
    ]);

    res.json({ success: true, message: 'Student and related records deleted successfully' });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Get comprehensive dashboard analytics for logged-in student
 * @route   GET /api/students/me/dashboard
 * @access  Student
 */
const getMyDashboard = async (req, res, next) => {
  try {
    const student = await Student.findOne({ user: req.user._id })
      .populate('user', 'name email')
      .populate('department', 'name code');

    if (!student) {
      return res.status(404).json({ success: false, message: 'Student profile not found' });
    }

    const [enrollments, attendanceRecords, marksRecords] = await Promise.all([
      Enrollment.find({ student: student._id, status: { $ne: 'dropped' } })
        .populate({
          path: 'course',
          populate: [
            { path: 'department', select: 'name code' },
            { path: 'faculty', populate: { path: 'user', select: 'name email' } },
          ],
        })
        .lean(),
      Attendance.find({ student: student._id }).populate('course', 'code title').lean(),
      Marks.find({ student: student._id })
        .populate('course', 'code title credits semester')
        .populate('examination', 'title examType semester maxMarks passingMarks examDate')
        .lean(),
    ]);

    // Attendance summary
    const totalClasses = attendanceRecords.length;
    const presentCount = attendanceRecords.filter((a) => a.status === 'present' || a.status === 'late').length;
    const overallAttendancePct = totalClasses > 0 ? Math.round((presentCount / totalClasses) * 100) : 0;

    // Course-wise attendance
    const courseAttendanceMap = {};
    for (const rec of attendanceRecords) {
      const cId = String(rec.course?._id || rec.course);
      if (!courseAttendanceMap[cId]) {
        courseAttendanceMap[cId] = {
          courseId: cId,
          courseCode: rec.course?.code || 'N/A',
          courseTitle: rec.course?.title || 'Course',
          total: 0,
          present: 0,
          absent: 0,
          late: 0,
        };
      }
      courseAttendanceMap[cId].total += 1;
      if (rec.status === 'present') courseAttendanceMap[cId].present += 1;
      else if (rec.status === 'late') courseAttendanceMap[cId].late += 1;
      else courseAttendanceMap[cId].absent += 1;
    }

    const attendanceByCourse = Object.values(courseAttendanceMap).map((c) => ({
      ...c,
      percentage: c.total > 0 ? Math.round(((c.present + c.late) / c.total) * 100) : 0,
    }));

    // Semester-wise results & GPA
    const semesterMap = {};
    for (const m of marksRecords) {
      const sem = m.examination?.semester || m.course?.semester || student.semester;
      if (!semesterMap[sem]) {
        semesterMap[sem] = {
          semester: sem,
          exams: [],
          totalObtained: 0,
          totalMax: 0,
          gradePointsSum: 0,
        };
      }
      const maxM = m.examination?.maxMarks || 100;
      const passingM = m.examination?.passingMarks || 40;
      const { grade, gradePoint } = calculateGrade(m.marksObtained, maxM);
      semesterMap[sem].exams.push({
        _id: m._id,
        courseCode: m.course?.code,
        courseTitle: m.course?.title,
        examTitle: m.examination?.title,
        examType: m.examination?.examType,
        marksObtained: m.marksObtained,
        maxMarks: maxM,
        passingMarks: passingM,
        passed: m.marksObtained >= passingM,
        grade: m.grade || grade,
        gradePoint,
      });
      semesterMap[sem].totalObtained += m.marksObtained;
      semesterMap[sem].totalMax += maxM;
      semesterMap[sem].gradePointsSum += gradePoint;
    }

    const semesterResults = Object.values(semesterMap)
      .sort((a, b) => a.semester - b.semester)
      .map((s) => ({
        semester: s.semester,
        exams: s.exams,
        percentage: s.totalMax > 0 ? Number(((s.totalObtained / s.totalMax) * 100).toFixed(2)) : 0,
        gpa: s.exams.length > 0 ? Number((s.gradePointsSum / s.exams.length).toFixed(2)) : 0,
      }));

    const cgpa =
      semesterResults.length > 0
        ? Number((semesterResults.reduce((acc, s) => acc + s.gpa, 0) / semesterResults.length).toFixed(2))
        : 0;

    res.json({
      success: true,
      data: {
        student,
        enrollments,
        overallAttendancePct,
        totalClasses,
        presentCount,
        attendanceByCourse,
        marks: marksRecords,
        semesterResults,
        cgpa,
      },
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getStudents,
  getStudentById,
  createStudent,
  updateStudent,
  deleteStudent,
  getMyDashboard,
};
