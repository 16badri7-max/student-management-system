const mongoose = require('mongoose');

const examinationSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: [true, 'Examination title is required'],
      trim: true,
    },
    course: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Course',
      required: true,
    },
    examType: {
      type: String,
      enum: ['midterm', 'final', 'quiz', 'assignment', 'practical'],
      default: 'midterm',
    },
    semester: {
      type: Number,
      required: true,
      min: 1,
      max: 8,
    },
    examDate: {
      type: Date,
      required: true,
    },
    maxMarks: {
      type: Number,
      required: true,
      min: 1,
      default: 100,
    },
    passingMarks: {
      type: Number,
      required: true,
      min: 0,
      default: 40,
    },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
    },
  },
  {
    timestamps: true,
    collection: 'Examinations',
  }
);

module.exports = mongoose.model('Examination', examinationSchema);
