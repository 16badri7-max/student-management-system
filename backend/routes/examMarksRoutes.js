const express = require('express');
const {
  getExaminations,
  createExamination,
  deleteExamination,
  getMarks,
  uploadBulkMarks,
} = require('../controllers/examMarksController');
const { protect, authorize } = require('../middleware/authMiddleware');

const router = express.Router();

router.get('/exams', protect, getExaminations);
router.post('/exams', protect, authorize('admin', 'faculty'), createExamination);
router.delete('/exams/:id', protect, authorize('admin', 'faculty'), deleteExamination);

router.get('/marks', protect, getMarks);
router.post('/marks/bulk', protect, authorize('admin', 'faculty'), uploadBulkMarks);

module.exports = router;
