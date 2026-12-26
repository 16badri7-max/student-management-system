const { describe, it, before, after } = require('node:test');
const assert = require('node:assert/strict');
const mongoose = require('mongoose');
const { MongoMemoryServer } = require('mongodb-memory-server');
const request = require('supertest');

process.env.JWT_SECRET = 'test_jwt_secret_key';
process.env.NODE_ENV = 'test';

const app = require('../app');
const seedDatabase = require('../utils/seedData');

let mongoServer;
let adminToken;
let facultyToken;
let studentToken;
let seeded;

describe('Student Management System - Full API Integration Tests', () => {
  before(async () => {
    mongoServer = await MongoMemoryServer.create();
    const uri = mongoServer.getUri();
    await mongoose.connect(uri);
    seeded = await seedDatabase();
  });

  after(async () => {
    await mongoose.disconnect();
    if (mongoServer) await mongoServer.stop();
  });

  it('GET /api/health returns 200 OK', async () => {
    const res = await request(app).get('/api/health');
    assert.equal(res.status, 200);
    assert.equal(res.body.success, true);
    assert.equal(res.body.status, 'OK');
  });

  it('POST /api/auth/login authenticates Admin, Faculty, and Student', async () => {
    const adminRes = await request(app)
      .post('/api/auth/login')
      .send({ email: 'admin@sms.edu', password: 'Password@123', role: 'admin' });
    assert.equal(adminRes.status, 200);
    assert.ok(adminRes.body.token);
    adminToken = adminRes.body.token;

    const facRes = await request(app)
      .post('/api/auth/login')
      .send({ email: 'faculty@sms.edu', password: 'Password@123', role: 'faculty' });
    assert.equal(facRes.status, 200);
    assert.ok(facRes.body.token);
    facultyToken = facRes.body.token;

    const stuRes = await request(app)
      .post('/api/auth/login')
      .send({ email: 'student@sms.edu', password: 'Password@123', role: 'student' });
    assert.equal(stuRes.status, 200);
    assert.ok(stuRes.body.token);
    studentToken = stuRes.body.token;
  });

  it('POST /api/auth/register registers a new student in MongoDB', async () => {
    const res = await request(app).post('/api/auth/register').send({
      name: 'Liam Carter',
      email: 'liam.carter@sms.edu',
      password: 'Password@123',
      rollNumber: 'CSE2026099',
      department: seeded.departments[0]._id,
      semester: 1,
    });
    assert.equal(res.status, 201);
    assert.equal(res.body.user.role, 'student');
    assert.equal(res.body.profile.rollNumber, 'CSE2026099');
  });

  it('Role-based access control blocks student from admin endpoints', async () => {
    const res = await request(app)
      .post('/api/departments')
      .set('Authorization', `Bearer ${studentToken}`)
      .send({ name: 'Unauthorized Dept', code: 'UNAUTH' });
    assert.equal(res.status, 403);
  });

  it('Admin CRUD: Departments, Students, Faculty, Courses, Assign Faculty', async () => {
    // Create department
    const deptRes = await request(app)
      .post('/api/departments')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ name: 'Mechanical Engineering', code: 'MECH', establishedYear: 2015 });
    assert.equal(deptRes.status, 201);
    const deptId = deptRes.body.data._id;

    // Create student
    const stuRes = await request(app)
      .post('/api/students')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        name: 'Test Student',
        email: 'test.stu@sms.edu',
        rollNumber: 'MECH2026001',
        department: deptId,
        semester: 2,
      });
    assert.equal(stuRes.status, 201);
    const stuId = stuRes.body.data._id;

    // Update student
    const updStu = await request(app)
      .put(`/api/students/${stuId}`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ semester: 3 });
    assert.equal(updStu.status, 200);
    assert.equal(updStu.body.data.semester, 3);

    // Create course and assign faculty
    const courseRes = await request(app)
      .post('/api/courses')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        code: 'ME201',
        title: 'Thermodynamics',
        department: deptId,
        credits: 4,
        semester: 3,
      });
    assert.equal(courseRes.status, 201);
    const courseId = courseRes.body.data._id;

    const assignRes = await request(app)
      .put(`/api/courses/${courseId}/assign-faculty`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ facultyId: seeded.faculty[0]._id });
    assert.equal(assignRes.status, 200);
    assert.equal(assignRes.body.data.faculty._id, String(seeded.faculty[0]._id));

    // Delete student
    const delStu = await request(app)
      .delete(`/api/students/${stuId}`)
      .set('Authorization', `Bearer ${adminToken}`);
    assert.equal(delStu.status, 200);
  });

  it('Faculty Dashboard, Bulk Attendance, and Bulk Marks upload', async () => {
    const dashRes = await request(app)
      .get('/api/faculty/me/dashboard')
      .set('Authorization', `Bearer ${facultyToken}`);
    assert.equal(dashRes.status, 200);
    assert.ok(dashRes.body.data.courses.length >= 1);

    const courseId = dashRes.body.data.courses[0]._id;
    const enrollments = dashRes.body.data.enrollments.filter(
      (e) => String(e.course._id) === String(courseId)
    );
    assert.ok(enrollments.length >= 1);

    // Mark bulk attendance
    const attRes = await request(app)
      .post('/api/attendance/bulk')
      .set('Authorization', `Bearer ${facultyToken}`)
      .send({
        courseId,
        date: '2026-12-26',
        records: enrollments.map((e) => ({
          studentId: e.student._id,
          status: 'present',
        })),
      });
    assert.equal(attRes.status, 200);
    assert.equal(attRes.body.success, true);

    // Create exam & upload marks
    const examRes = await request(app)
      .post('/api/exams')
      .set('Authorization', `Bearer ${facultyToken}`)
      .send({
        title: 'Quiz 1',
        course: courseId,
        examType: 'quiz',
        semester: 4,
        examDate: '2026-12-26',
        maxMarks: 50,
        passingMarks: 20,
      });
    assert.equal(examRes.status, 201);

    const marksRes = await request(app)
      .post('/api/marks/bulk')
      .set('Authorization', `Bearer ${facultyToken}`)
      .send({
        examinationId: examRes.body.data._id,
        records: enrollments.map((e) => ({
          studentId: e.student._id,
          marksObtained: 45,
        })),
      });
    assert.equal(marksRes.status, 200);
    assert.equal(marksRes.body.data[0].grade, 'A+');
  });

  it('Student Dashboard & Notifications work end-to-end', async () => {
    const dashRes = await request(app)
      .get('/api/students/me/dashboard')
      .set('Authorization', `Bearer ${studentToken}`);
    assert.equal(dashRes.status, 200);
    assert.ok(dashRes.body.data.enrollments.length >= 1);
    assert.ok(dashRes.body.data.semesterResults.length >= 1);
    assert.ok(dashRes.body.data.cgpa > 0);

    const notifRes = await request(app)
      .get('/api/notifications')
      .set('Authorization', `Bearer ${studentToken}`);
    assert.equal(notifRes.status, 200);
    assert.ok(notifRes.body.data.length >= 1);

    const readRes = await request(app)
      .put(`/api/notifications/${notifRes.body.data[0]._id}/read`)
      .set('Authorization', `Bearer ${studentToken}`);
    assert.equal(readRes.status, 200);
  });

  it('Admin Reports Overview returns aggregated analytics', async () => {
    const repRes = await request(app)
      .get('/api/reports/overview')
      .set('Authorization', `Bearer ${adminToken}`);
    assert.equal(repRes.status, 200);
    assert.ok(repRes.body.data.counts.students >= 4);
    assert.ok(repRes.body.data.departmentBreakdown.length >= 3);
  });
});
