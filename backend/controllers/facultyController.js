const User = require('../models/User');
const Faculty = require('../models/Faculty');
const Course = require('../models/Course');
const Enrollment = require('../models/Enrollment');

/**
 * @desc    Get all faculty members
 * @route   GET /api/faculty
 * @access  Admin, Faculty, Student
 */
const getFaculty = async (req, res, next) => {
  try {
    const { search, department, status } = req.query;
    const query = {};
    if (department) query.department = department;
    if (status) query.status = status;

    let facultyList = await Faculty.find(query)
      .populate('user', 'name email isActive lastLogin')
      .populate('department', 'name code')
      .sort({ createdAt: -1 });

    if (search) {
      const q = search.toLowerCase();
      facultyList = facultyList.filter(
        (f) =>
          f.employeeId.toLowerCase().includes(q) ||
          f.user?.name?.toLowerCase().includes(q) ||
          f.user?.email?.toLowerCase().includes(q) ||
          f.designation?.toLowerCase().includes(q)
      );
    }

    res.json({ success: true, count: facultyList.length, data: facultyList });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Create a faculty member
 * @route   POST /api/faculty
 * @access  Admin
 */
const createFaculty = async (req, res, next) => {
  try {
    const {
      name,
      email,
      password,
      employeeId,
      department,
      designation,
      qualification,
      specialization,
      phone,
      status,
    } = req.body;

    const existingUser = await User.findOne({ email: email.toLowerCase() });
    if (existingUser) {
      return res.status(409).json({ success: false, message: 'Email is already registered' });
    }

    const user = await User.create({
      name,
      email: email.toLowerCase(),
      password: password || 'Faculty@123',
      role: 'faculty',
    });

    let faculty;
    try {
      faculty = await Faculty.create({
        user: user._id,
        employeeId: employeeId.toUpperCase(),
        department,
        designation: designation || 'Assistant Professor',
        qualification: qualification || 'Ph.D.',
        specialization: specialization || '',
        phone: phone || '',
        status: status || 'active',
      });
    } catch (err) {
      await User.findByIdAndDelete(user._id);
      throw err;
    }

    const populated = await Faculty.findById(faculty._id)
      .populate('user', 'name email isActive')
      .populate('department', 'name code');

    res.status(201).json({ success: true, data: populated });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Update a faculty member
 * @route   PUT /api/faculty/:id
 * @access  Admin
 */
const updateFaculty = async (req, res, next) => {
  try {
    const faculty = await Faculty.findById(req.params.id);
    if (!faculty) {
      return res.status(404).json({ success: false, message: 'Faculty member not found' });
    }

    const {
      name,
      email,
      employeeId,
      department,
      designation,
      qualification,
      specialization,
      phone,
      status,
      isActive,
    } = req.body;

    if (name !== undefined || email !== undefined || isActive !== undefined) {
      await User.findByIdAndUpdate(
        faculty.user,
        {
          ...(name !== undefined && { name }),
          ...(email !== undefined && { email: email.toLowerCase() }),
          ...(isActive !== undefined && { isActive }),
        },
        { runValidators: true }
      );
    }

    const updated = await Faculty.findByIdAndUpdate(
      req.params.id,
      {
        ...(employeeId !== undefined && { employeeId: employeeId.toUpperCase() }),
        ...(department !== undefined && { department }),
        ...(designation !== undefined && { designation }),
        ...(qualification !== undefined && { qualification }),
        ...(specialization !== undefined && { specialization }),
        ...(phone !== undefined && { phone }),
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
 * @desc    Delete a faculty member
 * @route   DELETE /api/faculty/:id
 * @access  Admin
 */
const deleteFaculty = async (req, res, next) => {
  try {
    const faculty = await Faculty.findById(req.params.id);
    if (!faculty) {
      return res.status(404).json({ success: false, message: 'Faculty member not found' });
    }

    await Promise.all([
      Course.updateMany({ faculty: faculty._id }, { $set: { faculty: null } }),
      User.findByIdAndDelete(faculty.user),
      faculty.deleteOne(),
    ]);

    res.json({ success: true, message: 'Faculty member deleted successfully' });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Get faculty dashboard data (assigned courses + enrolled students)
 * @route   GET /api/faculty/me/dashboard
 * @access  Faculty
 */
const getMyFacultyDashboard = async (req, res, next) => {
  try {
    const faculty = await Faculty.findOne({ user: req.user._id })
      .populate('user', 'name email')
      .populate('department', 'name code');

    if (!faculty) {
      return res.status(404).json({ success: false, message: 'Faculty profile not found' });
    }

    const courses = await Course.find({ faculty: faculty._id })
      .populate('department', 'name code')
      .lean();

    const courseIds = courses.map((c) => c._id);
    const enrollments = await Enrollment.find({
      course: { $in: courseIds },
      status: 'enrolled',
    })
      .populate({
        path: 'student',
        populate: [
          { path: 'user', select: 'name email' },
          { path: 'department', select: 'name code' },
        ],
      })
      .populate('course', 'code title semester')
      .lean();

    const uniqueStudentIds = new Set(enrollments.map((e) => String(e.student?._id)));

    res.json({
      success: true,
      data: {
        faculty,
        courses,
        enrollments,
        totalCourses: courses.length,
        totalStudents: uniqueStudentIds.size,
      },
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getFaculty,
  createFaculty,
  updateFaculty,
  deleteFaculty,
  getMyFacultyDashboard,
};
