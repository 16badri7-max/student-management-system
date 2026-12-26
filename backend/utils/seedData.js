const User = require('../models/User');
const Department = require('../models/Department');
const Student = require('../models/Student');
const Faculty = require('../models/Faculty');
const Course = require('../models/Course');
const Enrollment = require('../models/Enrollment');
const Attendance = require('../models/Attendance');
const Examination = require('../models/Examination');
const Marks = require('../models/Marks');
const Notification = require('../models/Notification');
const { calculateGrade } = require('./helpers');

/**
 * Seeds all 10 MongoDB collections with realistic initial data.
 * Clears existing data first so it is idempotent.
 */
async function seedDatabase() {
  await Promise.all([
    Notification.deleteMany({}),
    Marks.deleteMany({}),
    Examination.deleteMany({}),
    Attendance.deleteMany({}),
    Enrollment.deleteMany({}),
    Course.deleteMany({}),
    Student.deleteMany({}),
    Faculty.deleteMany({}),
    Department.deleteMany({}),
    User.deleteMany({}),
  ]);

  // 1. Admin User
  const adminUser = await User.create({
    name: 'Dr. Evelyn Vance',
    email: 'admin@sms.edu',
    password: 'Password@123',
    role: 'admin',
  });

  // 2. Departments
  const [csDept, eeDept, baDept] = await Department.create([
    {
      name: 'Computer Science & Engineering',
      code: 'CSE',
      description: 'Algorithms, AI, Distributed Systems, and Full-Stack Software Engineering',
      establishedYear: 2008,
    },
    {
      name: 'Electronics & Communication',
      code: 'ECE',
      description: 'Embedded Systems, VLSI, Signal Processing, and IoT',
      establishedYear: 2010,
    },
    {
      name: 'Business Administration',
      code: 'BBA',
      description: 'Finance, Operations, Strategy, and Data Analytics',
      establishedYear: 2014,
    },
  ]);

  // 3. Faculty Users & Profiles
  const facUsers = await User.create([
    {
      name: 'Prof. Alan Turing',
      email: 'faculty@sms.edu',
      password: 'Password@123',
      role: 'faculty',
    },
    {
      name: 'Dr. Ada Lovelace',
      email: 'ada.lovelace@sms.edu',
      password: 'Password@123',
      role: 'faculty',
    },
    {
      name: 'Dr. Nikola Tesla',
      email: 'nikola.tesla@sms.edu',
      password: 'Password@123',
      role: 'faculty',
    },
  ]);

  const [fac1, fac2, fac3] = await Faculty.create([
    {
      user: facUsers[0]._id,
      employeeId: 'FAC-101',
      department: csDept._id,
      designation: 'Professor',
      qualification: 'Ph.D. in Computer Science',
      specialization: 'Algorithms & Theory of Computation',
      phone: '+1-555-0101',
    },
    {
      user: facUsers[1]._id,
      employeeId: 'FAC-102',
      department: csDept._id,
      designation: 'Associate Professor',
      qualification: 'Ph.D. in Software Systems',
      specialization: 'Database Systems & Cloud Computing',
      phone: '+1-555-0102',
    },
    {
      user: facUsers[2]._id,
      employeeId: 'FAC-201',
      department: eeDept._id,
      designation: 'Professor',
      qualification: 'Ph.D. in Electrical Engineering',
      specialization: 'Power Electronics & Signal Systems',
      phone: '+1-555-0201',
    },
  ]);

  await Department.findByIdAndUpdate(csDept._id, { headOfDepartment: fac1._id });
  await Department.findByIdAndUpdate(eeDept._id, { headOfDepartment: fac3._id });

  // 4. Student Users & Profiles
  const stuUsers = await User.create([
    {
      name: 'Alex Rivera',
      email: 'student@sms.edu',
      password: 'Password@123',
      role: 'student',
    },
    {
      name: 'Priya Sharma',
      email: 'priya.sharma@sms.edu',
      password: 'Password@123',
      role: 'student',
    },
    {
      name: 'Marcus Chen',
      email: 'marcus.chen@sms.edu',
      password: 'Password@123',
      role: 'student',
    },
    {
      name: 'Sofia Patel',
      email: 'sofia.patel@sms.edu',
      password: 'Password@123',
      role: 'student',
    },
  ]);

  const [stu1, stu2, stu3, stu4] = await Student.create([
    {
      user: stuUsers[0]._id,
      rollNumber: 'CSE2026001',
      department: csDept._id,
      semester: 4,
      batchYear: 2024,
      phone: '+1-555-1001',
      address: '214 University Ave, Apt 4B',
      gender: 'Male',
      guardianName: 'Carlos Rivera',
      guardianPhone: '+1-555-9001',
    },
    {
      user: stuUsers[1]._id,
      rollNumber: 'CSE2026002',
      department: csDept._id,
      semester: 4,
      batchYear: 2024,
      phone: '+1-555-1002',
      address: '89 Oakridge Hall',
      gender: 'Female',
      guardianName: 'Rajesh Sharma',
      guardianPhone: '+1-555-9002',
    },
    {
      user: stuUsers[2]._id,
      rollNumber: 'CSE2026003',
      department: csDept._id,
      semester: 4,
      batchYear: 2024,
      phone: '+1-555-1003',
      address: '12 Pine Street',
      gender: 'Male',
    },
    {
      user: stuUsers[3]._id,
      rollNumber: 'ECE2026001',
      department: eeDept._id,
      semester: 2,
      batchYear: 2025,
      phone: '+1-555-1004',
      address: '44 Maple Residence',
      gender: 'Female',
    },
  ]);

  // 5. Courses
  const [course1, course2, course3, course4] = await Course.create([
    {
      code: 'CS401',
      title: 'Data Structures & Algorithms',
      description: 'Graphs, dynamic programming, trees, and complexity analysis',
      department: csDept._id,
      faculty: fac1._id,
      credits: 4,
      semester: 4,
    },
    {
      code: 'CS402',
      title: 'Database Management Systems',
      description: 'Relational algebra, SQL, NoSQL, indexing, and transactions',
      department: csDept._id,
      faculty: fac2._id,
      credits: 4,
      semester: 4,
    },
    {
      code: 'CS403',
      title: 'Full-Stack Web Engineering',
      description: 'Modern React, Node.js, REST APIs, and Cloud Deployment',
      department: csDept._id,
      faculty: fac1._id,
      credits: 3,
      semester: 4,
    },
    {
      code: 'EC201',
      title: 'Digital Signal Processing',
      description: 'Fourier transforms, Z-transforms, and digital filters',
      department: eeDept._id,
      faculty: fac3._id,
      credits: 4,
      semester: 2,
    },
  ]);

  // 6. Enrollments
  await Enrollment.create([
    { student: stu1._id, course: course1._id, semester: 4 },
    { student: stu1._id, course: course2._id, semester: 4 },
    { student: stu1._id, course: course3._id, semester: 4 },
    { student: stu2._id, course: course1._id, semester: 4 },
    { student: stu2._id, course: course2._id, semester: 4 },
    { student: stu3._id, course: course1._id, semester: 4 },
    { student: stu3._id, course: course3._id, semester: 4 },
    { student: stu4._id, course: course4._id, semester: 2 },
  ]);

  // 7. Attendance Records
  const dates = ['2026-12-21', '2026-12-22', '2026-12-23', '2026-12-24'];
  const attendanceDocs = [];
  for (const d of dates) {
    attendanceDocs.push(
      { student: stu1._id, course: course1._id, faculty: fac1._id, date: d, status: d === '2026-12-23' ? 'absent' : 'present' },
      { student: stu1._id, course: course2._id, faculty: fac2._id, date: d, status: 'present' },
      { student: stu1._id, course: course3._id, faculty: fac1._id, date: d, status: d === '2026-12-24' ? 'late' : 'present' },
      { student: stu2._id, course: course1._id, faculty: fac1._id, date: d, status: 'present' },
      { student: stu3._id, course: course1._id, faculty: fac1._id, date: d, status: d === '2026-12-21' ? 'absent' : 'present' },
      { student: stu4._id, course: course4._id, faculty: fac3._id, date: d, status: 'present' }
    );
  }
  await Attendance.create(attendanceDocs);

  // 8. Examinations
  const [exam1, exam2, exam3] = await Examination.create([
    {
      title: 'CS401 Midterm Examination',
      course: course1._id,
      examType: 'midterm',
      semester: 4,
      examDate: new Date('2026-11-15'),
      maxMarks: 100,
      passingMarks: 40,
      createdBy: facUsers[0]._id,
    },
    {
      title: 'CS402 Midterm Examination',
      course: course2._id,
      examType: 'midterm',
      semester: 4,
      examDate: new Date('2026-11-18'),
      maxMarks: 100,
      passingMarks: 40,
      createdBy: facUsers[1]._id,
    },
    {
      title: 'CS403 Practical Evaluation',
      course: course3._id,
      examType: 'practical',
      semester: 4,
      examDate: new Date('2026-12-10'),
      maxMarks: 50,
      passingMarks: 20,
      createdBy: facUsers[0]._id,
    },
  ]);

  // 9. Marks
  const rawMarks = [
    { student: stu1._id, examination: exam1._id, course: course1._id, marksObtained: 88, max: 100, by: facUsers[0]._id },
    { student: stu1._id, examination: exam2._id, course: course2._id, marksObtained: 92, max: 100, by: facUsers[1]._id },
    { student: stu1._id, examination: exam3._id, course: course3._id, marksObtained: 44, max: 50, by: facUsers[0]._id },
    { student: stu2._id, examination: exam1._id, course: course1._id, marksObtained: 95, max: 100, by: facUsers[0]._id },
    { student: stu2._id, examination: exam2._id, course: course2._id, marksObtained: 84, max: 100, by: facUsers[1]._id },
    { student: stu3._id, examination: exam1._id, course: course1._id, marksObtained: 72, max: 100, by: facUsers[0]._id },
  ];

  await Marks.create(
    rawMarks.map((m) => ({
      student: m.student,
      examination: m.examination,
      course: m.course,
      marksObtained: m.marksObtained,
      grade: calculateGrade(m.marksObtained, m.max).grade,
      uploadedBy: m.by,
    }))
  );

  // 10. Notifications
  await Notification.create([
    {
      title: 'Semester 4 Final Exam Schedule Released',
      message: 'Final examinations for Semester 4 begin January 15, 2027. Check your enrolled courses for room details.',
      type: 'info',
      targetRole: 'student',
      createdBy: adminUser._id,
    },
    {
      title: 'CS401 & CS402 Midterm Results Published',
      message: 'Midterm marks have been uploaded by faculty. View your marks and GPA breakdown in Semester Results.',
      type: 'result',
      targetRole: 'student',
      createdBy: facUsers[0]._id,
    },
    {
      title: 'Faculty Grade Submission Deadline',
      message: 'All internal assessment marks must be uploaded before December 31, 2026.',
      type: 'warning',
      targetRole: 'faculty',
      createdBy: adminUser._id,
    },
    {
      title: 'Welcome to the Student Management System',
      message: 'All academic records, attendance, and examination portals are now live.',
      type: 'info',
      targetRole: 'all',
      createdBy: adminUser._id,
    },
  ]);

  return {
    adminUser,
    departments: [csDept, eeDept, baDept],
    faculty: [fac1, fac2, fac3],
    students: [stu1, stu2, stu3, stu4],
    courses: [course1, course2, course3, course4],
  };
}

module.exports = seedDatabase;
