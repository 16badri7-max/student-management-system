const User = require('../models/User');
const Student = require('../models/Student');
const Faculty = require('../models/Faculty');
const Department = require('../models/Department');
const { generateToken } = require('../utils/helpers');

/**
 * @desc    Register a new student account
 * @route   POST /api/auth/register
 * @access  Public
 */
const registerStudent = async (req, res, next) => {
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
    } = req.body;

    const existingUser = await User.findOne({ email: email.toLowerCase() });
    if (existingUser) {
      return res.status(409).json({ success: false, message: 'Email is already registered' });
    }

    const existingRoll = await Student.findOne({ rollNumber: rollNumber.toUpperCase() });
    if (existingRoll) {
      return res.status(409).json({ success: false, message: 'Roll number is already registered' });
    }

    let deptDoc = null;
    if (department) {
      deptDoc = await Department.findById(department);
    } else {
      deptDoc = await Department.findOne();
    }

    if (!deptDoc) {
      return res.status(400).json({ success: false, message: 'Valid department is required' });
    }

    const user = await User.create({
      name,
      email: email.toLowerCase(),
      password,
      role: 'student',
      lastLogin: new Date(),
    });

    let student;
    try {
      student = await Student.create({
        user: user._id,
        rollNumber: rollNumber.toUpperCase(),
        department: deptDoc._id,
        semester: semester || 1,
        batchYear: batchYear || new Date().getFullYear(),
        phone: phone || '',
        address: address || '',
        gender: gender || 'Prefer not to say',
      });
    } catch (err) {
      await User.findByIdAndDelete(user._id);
      throw err;
    }

    const populatedStudent = await Student.findById(student._id)
      .populate('user', '-password')
      .populate('department', 'name code');

    const token = generateToken(user._id, user.role);

    res.status(201).json({
      success: true,
      token,
      user: {
        _id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
      },
      profile: populatedStudent,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Login user (admin, faculty, or student)
 * @route   POST /api/auth/login
 * @access  Public
 */
const login = async (req, res, next) => {
  try {
    const { email, password, role } = req.body;

    if (!email || !password) {
      return res.status(400).json({ success: false, message: 'Email and password are required' });
    }

    const user = await User.findOne({ email: email.toLowerCase() }).select('+password');
    if (!user) {
      return res.status(401).json({ success: false, message: 'Invalid email or password' });
    }

    if (role && user.role !== role) {
      return res.status(403).json({
        success: false,
        message: `This account is registered as '${user.role}', not '${role}'`,
      });
    }

    if (!user.isActive) {
      return res.status(403).json({ success: false, message: 'Account is deactivated' });
    }

    const isMatch = await user.matchPassword(password);
    if (!isMatch) {
      return res.status(401).json({ success: false, message: 'Invalid email or password' });
    }

    user.lastLogin = new Date();
    await user.save({ validateBeforeSave: false });

    let profile = null;
    if (user.role === 'student') {
      profile = await Student.findOne({ user: user._id }).populate('department', 'name code');
    } else if (user.role === 'faculty') {
      profile = await Faculty.findOne({ user: user._id }).populate('department', 'name code');
    }

    const token = generateToken(user._id, user.role);

    res.json({
      success: true,
      token,
      user: {
        _id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        lastLogin: user.lastLogin,
      },
      profile,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Get current logged-in user and profile
 * @route   GET /api/auth/me
 * @access  Private
 */
const getMe = async (req, res, next) => {
  try {
    let profile = null;
    if (req.user.role === 'student') {
      profile = await Student.findOne({ user: req.user._id }).populate('department', 'name code');
    } else if (req.user.role === 'faculty') {
      profile = await Faculty.findOne({ user: req.user._id }).populate('department', 'name code');
    }

    res.json({
      success: true,
      user: req.user,
      profile,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Update own profile
 * @route   PUT /api/auth/profile
 * @access  Private
 */
const updateProfile = async (req, res, next) => {
  try {
    const { name, phone, address, guardianName, guardianPhone } = req.body;

    if (name) {
      await User.findByIdAndUpdate(req.user._id, { name });
    }

    let profile = null;
    if (req.user.role === 'student') {
      profile = await Student.findOneAndUpdate(
        { user: req.user._id },
        {
          ...(phone !== undefined && { phone }),
          ...(address !== undefined && { address }),
          ...(guardianName !== undefined && { guardianName }),
          ...(guardianPhone !== undefined && { guardianPhone }),
        },
        { new: true }
      ).populate('department', 'name code');
    } else if (req.user.role === 'faculty') {
      profile = await Faculty.findOneAndUpdate(
        { user: req.user._id },
        {
          ...(phone !== undefined && { phone }),
        },
        { new: true }
      ).populate('department', 'name code');
    }

    const updatedUser = await User.findById(req.user._id).select('-password');

    res.json({
      success: true,
      user: updatedUser,
      profile,
    });
  } catch (error) {
    next(error);
  }
};

module.exports = { registerStudent, login, getMe, updateProfile };
