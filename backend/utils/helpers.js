const jwt = require('jsonwebtoken');

const generateToken = (id, role) => {
  return jwt.sign({ id, role }, process.env.JWT_SECRET, {
    expiresIn: process.env.JWT_EXPIRE || '7d',
  });
};

/**
 * Compute letter grade and grade points from percentage
 */
const calculateGrade = (marksObtained, maxMarks) => {
  if (!maxMarks || maxMarks <= 0) return { grade: 'N/A', gradePoint: 0 };
  const pct = (marksObtained / maxMarks) * 100;
  if (pct >= 90) return { grade: 'A+', gradePoint: 10 };
  if (pct >= 80) return { grade: 'A', gradePoint: 9 };
  if (pct >= 70) return { grade: 'B+', gradePoint: 8 };
  if (pct >= 60) return { grade: 'B', gradePoint: 7 };
  if (pct >= 50) return { grade: 'C', gradePoint: 6 };
  if (pct >= 40) return { grade: 'D', gradePoint: 5 };
  return { grade: 'F', gradePoint: 0 };
};

module.exports = { generateToken, calculateGrade };
