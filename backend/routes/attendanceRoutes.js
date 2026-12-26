const express = require('express');
const {
  getAttendance,
  markBulkAttendance,
  getAttendanceSummary,
} = require('../controllers/attendanceController');
const { protect, authorize } = require('../middleware/authMiddleware');

const router = express.Router();

router.get('/', protect, getAttendance);
router.get('/summary', protect, authorize('admin', 'faculty'), getAttendanceSummary);
router.post('/bulk', protect, authorize('admin', 'faculty'), markBulkAttendance);

module.exports = router;
