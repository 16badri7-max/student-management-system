const express = require('express');
const { body } = require('express-validator');
const {
  getCourses,
  createCourse,
  updateCourse,
  deleteCourse,
  assignFaculty,
  getCourseEnrollments,
  enrollStudent,
  unenrollStudent,
} = require('../controllers/courseController');
const { protect, authorize } = require('../middleware/authMiddleware');
const validate = require('../middleware/validateMiddleware');

const router = express.Router();

router.get('/', protect, getCourses);
router.post(
  '/',
  protect,
  authorize('admin'),
  [
    body('code').trim().notEmpty().withMessage('Course code is required'),
    body('title').trim().notEmpty().withMessage('Course title is required'),
    body('department').notEmpty().withMessage('Department is required'),
    validate,
  ],
  createCourse
);
router.put('/:id', protect, authorize('admin'), updateCourse);
router.delete('/:id', protect, authorize('admin'), deleteCourse);
router.put('/:id/assign-faculty', protect, authorize('admin'), assignFaculty);
router.get('/:id/enrollments', protect, authorize('admin', 'faculty'), getCourseEnrollments);
router.post('/:id/enroll', protect, authorize('admin', 'student'), enrollStudent);
router.delete('/:id/enroll/:studentId', protect, authorize('admin'), unenrollStudent);

module.exports = router;
