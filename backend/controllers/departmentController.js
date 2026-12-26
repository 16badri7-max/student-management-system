const Department = require('../models/Department');
const Student = require('../models/Student');
const Faculty = require('../models/Faculty');
const Course = require('../models/Course');

/**
 * @desc    Get all departments with counts
 * @route   GET /api/departments
 * @access  Public (needed on student registration) / Private
 */
const getDepartments = async (req, res, next) => {
  try {
    const departments = await Department.find()
      .populate({
        path: 'headOfDepartment',
        populate: { path: 'user', select: 'name email' },
      })
      .sort({ name: 1 })
      .lean();

    const [studentCounts, facultyCounts, courseCounts] = await Promise.all([
      Student.aggregate([{ $group: { _id: '$department', count: { $sum: 1 } } }]),
      Faculty.aggregate([{ $group: { _id: '$department', count: { $sum: 1 } } }]),
      Course.aggregate([{ $group: { _id: '$department', count: { $sum: 1 } } }]),
    ]);

    const sMap = Object.fromEntries(studentCounts.map((i) => [String(i._id), i.count]));
    const fMap = Object.fromEntries(facultyCounts.map((i) => [String(i._id), i.count]));
    const cMap = Object.fromEntries(courseCounts.map((i) => [String(i._id), i.count]));

    const enriched = departments.map((dept) => ({
      ...dept,
      studentCount: sMap[String(dept._id)] || 0,
      facultyCount: fMap[String(dept._id)] || 0,
      courseCount: cMap[String(dept._id)] || 0,
    }));

    res.json({ success: true, count: enriched.length, data: enriched });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Create a department
 * @route   POST /api/departments
 * @access  Admin
 */
const createDepartment = async (req, res, next) => {
  try {
    const { name, code, description, headOfDepartment, establishedYear } = req.body;
    const dept = await Department.create({
      name,
      code: code.toUpperCase(),
      description,
      headOfDepartment: headOfDepartment || null,
      establishedYear,
    });

    res.status(201).json({ success: true, data: dept });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Update a department
 * @route   PUT /api/departments/:id
 * @access  Admin
 */
const updateDepartment = async (req, res, next) => {
  try {
    const { name, code, description, headOfDepartment, establishedYear } = req.body;
    const dept = await Department.findByIdAndUpdate(
      req.params.id,
      {
        ...(name !== undefined && { name }),
        ...(code !== undefined && { code: code.toUpperCase() }),
        ...(description !== undefined && { description }),
        ...(headOfDepartment !== undefined && { headOfDepartment: headOfDepartment || null }),
        ...(establishedYear !== undefined && { establishedYear }),
      },
      { new: true, runValidators: true }
    );

    if (!dept) {
      return res.status(404).json({ success: false, message: 'Department not found' });
    }

    res.json({ success: true, data: dept });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Delete a department
 * @route   DELETE /api/departments/:id
 * @access  Admin
 */
const deleteDepartment = async (req, res, next) => {
  try {
    const dept = await Department.findById(req.params.id);
    if (!dept) {
      return res.status(404).json({ success: false, message: 'Department not found' });
    }

    const [hasStudents, hasFaculty, hasCourses] = await Promise.all([
      Student.exists({ department: dept._id }),
      Faculty.exists({ department: dept._id }),
      Course.exists({ department: dept._id }),
    ]);

    if (hasStudents || hasFaculty || hasCourses) {
      return res.status(400).json({
        success: false,
        message: 'Cannot delete department with existing students, faculty, or courses',
      });
    }

    await dept.deleteOne();
    res.json({ success: true, message: 'Department deleted successfully' });
  } catch (error) {
    next(error);
  }
};

module.exports = { getDepartments, createDepartment, updateDepartment, deleteDepartment };
