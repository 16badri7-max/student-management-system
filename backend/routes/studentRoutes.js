const express = require('express');
const { body } = require('express-validator');
const {
  getStudents,
  getStudentById,
  createStudent,
  updateStudent,
  deleteStudent,
  getMyDashboard,
} = require('../controllers/studentController');
const { protect, authorize } = require('../middleware/authMiddleware');
const validate = require('../middleware/validateMiddleware');

const router = express.Router();

router.get('/me/dashboard', protect, authorize('student'), getMyDashboard);
router.get('/', protect, authorize('admin', 'faculty'), getStudents);
router.get('/:id', protect, authorize('admin', 'faculty', 'student'), getStudentById);
router.post(
  '/',
  protect,
  authorize('admin'),
  [
    body('name').trim().notEmpty().withMessage('Name is required'),
    body('email').isEmail().withMessage('Valid email is required'),
    body('rollNumber').trim().notEmpty().withMessage('Roll number is required'),
    body('department').notEmpty().withMessage('Department is required'),
    validate,
  ],
  createStudent
);
router.put('/:id', protect, authorize('admin'), updateStudent);
router.delete('/:id', protect, authorize('admin'), deleteStudent);

module.exports = router;
