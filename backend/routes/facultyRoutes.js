const express = require('express');
const { body } = require('express-validator');
const {
  getFaculty,
  createFaculty,
  updateFaculty,
  deleteFaculty,
  getMyFacultyDashboard,
} = require('../controllers/facultyController');
const { protect, authorize } = require('../middleware/authMiddleware');
const validate = require('../middleware/validateMiddleware');

const router = express.Router();

router.get('/me/dashboard', protect, authorize('faculty'), getMyFacultyDashboard);
router.get('/', protect, authorize('admin', 'faculty', 'student'), getFaculty);
router.post(
  '/',
  protect,
  authorize('admin'),
  [
    body('name').trim().notEmpty().withMessage('Name is required'),
    body('email').isEmail().withMessage('Valid email is required'),
    body('employeeId').trim().notEmpty().withMessage('Employee ID is required'),
    body('department').notEmpty().withMessage('Department is required'),
    validate,
  ],
  createFaculty
);
router.put('/:id', protect, authorize('admin'), updateFaculty);
router.delete('/:id', protect, authorize('admin'), deleteFaculty);

module.exports = router;
