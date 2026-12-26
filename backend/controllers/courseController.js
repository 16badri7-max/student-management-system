const Course = require('../models/Course');
const Enrollment = require('../models/Enrollment');
const Faculty = require('../models/Faculty');
const Student = require('../models/Student');

/**
 * @desc    Get all courses
 * @route   GET /api/courses
 * @access  Private
 */
const getCourses = async (req, res, next) => {
  try {
    const { department, semester, faculty, search } = req.query;
    const query = {};
    if (department) query.department = department;
    if (semester) query.semester = Number(semester);
    if (faculty) query.faculty = faculty;

    let courses = await Course.find(query)
      .populate('department', 'name code')
      .populate({
        path: 'faculty',
        populate: { path: 'user', select: 'name email' },
      })
      .sort({ code: 1 })
      .lean();

    const enrollmentCounts = await Enrollment.aggregate([
      { $match: { status: 'enrolled' } },
      { $group: { _id: '$course', count: { $sum: 1 } } },
    ]);
    const eMap = Object.fromEntries(enrollmentCounts.map((e) => [String(e._id), e.count]));

    courses = courses.map((c) => ({
      ...c,
      enrolledCount: eMap[String(c._id)] || 0,
    }));

    if (search) {
      const q = search.toLowerCase();
      courses = courses.filter(
        (c) =>
          c.code.toLowerCase().includes(q) ||
          c.title.toLowerCase().includes(q) ||
          c.department?.name?.toLowerCase().includes(q)
      );
    }

    res.json({ success: true, count: courses.length, data: courses });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Create a course
 * @route   POST /api/courses
 * @access  Admin
 */
const createCourse = async (req, res, next) => {
  try {
    const { code, title, description, department, faculty, credits, semester, maxCapacity } = req.body;
    const course = await Course.create({
      code: code.toUpperCase(),
      title,
      description,
      department,
      faculty: faculty || null,
      credits: credits || 3,
      semester: semester || 1,
      maxCapacity: maxCapacity || 60,
    });

    const populated = await Course.findById(course._id)
      .populate('department', 'name code')
      .populate({ path: 'faculty', populate: { path: 'user', select: 'name email' } });

    res.status(201).json({ success: true, data: populated });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Update a course
 * @route   PUT /api/courses/:id
 * @access  Admin
 */
const updateCourse = async (req, res, next) => {
  try {
    const { code, title, description, department, faculty, credits, semester, maxCapacity, isActive } = req.body;
    const updated = await Course.findByIdAndUpdate(
      req.params.id,
      {
        ...(code !== undefined && { code: code.toUpperCase() }),
        ...(title !== undefined && { title }),
        ...(description !== undefined && { description }),
        ...(department !== undefined && { department }),
        ...(faculty !== undefined && { faculty: faculty || null }),
        ...(credits !== undefined && { credits }),
        ...(semester !== undefined && { semester }),
        ...(maxCapacity !== undefined && { maxCapacity }),
        ...(isActive !== undefined && { isActive }),
      },
      { new: true, runValidators: true }
    )
      .populate('department', 'name code')
      .populate({ path: 'faculty', populate: { path: 'user', select: 'name email' } });

    if (!updated) {
      return res.status(404).json({ success: false, message: 'Course not found' });
    }

    res.json({ success: true, data: updated });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Delete a course
 * @route   DELETE /api/courses/:id
 * @access  Admin
 */
const deleteCourse = async (req, res, next) => {
  try {
    const course = await Course.findById(req.params.id);
    if (!course) {
      return res.status(404).json({ success: false, message: 'Course not found' });
    }

    await Enrollment.deleteMany({ course: course._id });
    await course.deleteOne();

    res.json({ success: true, message: 'Course deleted successfully' });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Assign faculty to a course
 * @route   PUT /api/courses/:id/assign-faculty
 * @access  Admin
 */
const assignFaculty = async (req, res, next) => {
  try {
    const { facultyId } = req.body;
    if (facultyId) {
      const fac = await Faculty.findById(facultyId);
      if (!fac) {
        return res.status(404).json({ success: false, message: 'Faculty not found' });
      }
    }

    const course = await Course.findByIdAndUpdate(
      req.params.id,
      { faculty: facultyId || null },
      { new: true }
    )
      .populate('department', 'name code')
      .populate({ path: 'faculty', populate: { path: 'user', select: 'name email' } });

    if (!course) {
      return res.status(404).json({ success: false, message: 'Course not found' });
    }

    res.json({ success: true, data: course });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Get enrolled students for a course
 * @route   GET /api/courses/:id/enrollments
 * @access  Admin, Faculty
 */
const getCourseEnrollments = async (req, res, next) => {
  try {
    const enrollments = await Enrollment.find({ course: req.params.id, status: 'enrolled' })
      .populate({
        path: 'student',
        populate: [
          { path: 'user', select: 'name email' },
          { path: 'department', select: 'name code' },
        ],
      })
      .sort({ enrolledAt: -1 });

    res.json({ success: true, count: enrollments.length, data: enrollments });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Enroll a student in a course
 * @route   POST /api/courses/:id/enroll
 * @access  Admin, Student (self)
 */
const enrollStudent = async (req, res, next) => {
  try {
    const course = await Course.findById(req.params.id);
    if (!course) {
      return res.status(404).json({ success: false, message: 'Course not found' });
    }

    let studentId = req.body.studentId;
    if (req.user.role === 'student') {
      const studentDoc = await Student.findOne({ user: req.user._id });
      if (!studentDoc) {
        return res.status(404).json({ success: false, message: 'Student profile not found' });
      }
      studentId = studentDoc._id;
    }

    if (!studentId) {
      return res.status(400).json({ success: false, message: 'studentId is required' });
    }

    const existing = await Enrollment.findOne({ student: studentId, course: course._id });
    if (existing) {
      if (existing.status === 'dropped') {
        existing.status = 'enrolled';
        await existing.save();
        return res.json({ success: true, data: existing });
      }
      return res.status(409).json({ success: false, message: 'Student is already enrolled in this course' });
    }

    const enrollment = await Enrollment.create({
      student: studentId,
      course: course._id,
      semester: course.semester,
    });

    const populated = await Enrollment.findById(enrollment._id)
      .populate({
        path: 'student',
        populate: { path: 'user', select: 'name email' },
      })
      .populate('course', 'code title semester');

    res.status(201).json({ success: true, data: populated });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Remove student enrollment from course
 * @route   DELETE /api/courses/:id/enroll/:studentId
 * @access  Admin
 */
const unenrollStudent = async (req, res, next) => {
  try {
    const deleted = await Enrollment.findOneAndDelete({
      course: req.params.id,
      student: req.params.studentId,
    });

    if (!deleted) {
      return res.status(404).json({ success: false, message: 'Enrollment not found' });
    }

    res.json({ success: true, message: 'Student unenrolled successfully' });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getCourses,
  createCourse,
  updateCourse,
  deleteCourse,
  assignFaculty,
  getCourseEnrollments,
  enrollStudent,
  unenrollStudent,
};
