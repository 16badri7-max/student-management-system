const express = require('express');
const { getAdminReports } = require('../controllers/reportController');
const { protect, authorize } = require('../middleware/authMiddleware');

const router = express.Router();

router.get('/overview', protect, authorize('admin'), getAdminReports);

module.exports = router;
