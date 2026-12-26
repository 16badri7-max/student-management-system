import { useState, useEffect, useCallback } from 'react';
import {
  LayoutDashboard,
  Users,
  UserCheck,
  Building2,
  BookOpen,
  ClipboardCheck,
  FileBarChart2,
  Bell,
  Plus,
  Search,
  Pencil,
  Trash2,
  Download,
  Printer,
  UserPlus,
} from 'lucide-react';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Legend,
} from 'recharts';
import toast from 'react-hot-toast';
import api from '../api/axios';
import DashboardLayout from '../components/DashboardLayout';
import StatCard from '../components/StatCard';
import Modal from '../components/Modal';

export default function AdminDashboard() {
  const [activeTab, setActiveTab] = useState('overview');
  const [loading, setLoading] = useState(true);

  const [reports, setReports] = useState(null);
  const [students, setStudents] = useState([]);
  const [faculty, setFaculty] = useState([]);
  const [departments, setDepartments] = useState([]);
  const [courses, setCourses] = useState([]);
  const [attendance, setAttendance] = useState([]);
  const [marks, setMarks] = useState([]);
  const [notifications, setNotifications] = useState([]);

  const [searchTerm, setSearchTerm] = useState('');
  const [deptFilter, setDeptFilter] = useState('');

  // Modal states
  const [studentModal, setStudentModal] = useState({ open: false, data: null });
  const [facultyModal, setFacultyModal] = useState({ open: false, data: null });
  const [deptModal, setDeptModal] = useState({ open: false, data: null });
  const [courseModal, setCourseModal] = useState({ open: false, data: null });
  const [enrollModal, setEnrollModal] = useState({ open: false, courseId: '', studentId: '' });
  const [notifForm, setNotifForm] = useState({ title: '', message: '', type: 'info', targetRole: 'all' });

  const loadAll = useCallback(async () => {
    try {
      const [repRes, stuRes, facRes, deptRes, crsRes, attRes, mrkRes, notRes] = await Promise.all([
        api.get('/reports/overview'),
        api.get('/students'),
        api.get('/faculty'),
        api.get('/departments'),
        api.get('/courses'),
        api.get('/attendance'),
        api.get('/marks'),
        api.get('/notifications'),
      ]);
      setReports(repRes.data.data);
      setStudents(stuRes.data.data);
      setFaculty(facRes.data.data);
      setDepartments(deptRes.data.data);
      setCourses(crsRes.data.data);
      setAttendance(attRes.data.data);
      setMarks(mrkRes.data.data);
      setNotifications(notRes.data.data);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to load dashboard data');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  const navItems = [
    { id: 'overview', label: 'Overview', icon: LayoutDashboard },
    { id: 'students', label: 'Students', icon: Users },
    { id: 'faculty', label: 'Faculty', icon: UserCheck },
    { id: 'departments', label: 'Departments', icon: Building2 },
    { id: 'courses', label: 'Courses & Assign', icon: BookOpen },
    { id: 'records', label: 'Attendance & Marks', icon: ClipboardCheck },
    { id: 'reports', label: 'Reports & Alerts', icon: FileBarChart2 },
  ];

  // --- CRUD Handlers ---
  const saveStudent = async (e) => {
    e.preventDefault();
    const form = new FormData(e.target);
    const payload = Object.fromEntries(form.entries());
    payload.semester = Number(payload.semester);
    try {
      if (studentModal.data?._id) {
        await api.put(`/students/${studentModal.data._id}`, payload);
        toast.success('Student updated');
      } else {
        await api.post('/students', payload);
        toast.success('Student created');
      }
      setStudentModal({ open: false, data: null });
      loadAll();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to save student');
    }
  };

  const deleteStudent = async (id) => {
    if (!window.confirm('Delete this student and all their records?')) return;
    try {
      await api.delete(`/students/${id}`);
      toast.success('Student deleted');
      loadAll();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to delete student');
    }
  };

  const saveFaculty = async (e) => {
    e.preventDefault();
    const payload = Object.fromEntries(new FormData(e.target).entries());
    try {
      if (facultyModal.data?._id) {
        await api.put(`/faculty/${facultyModal.data._id}`, payload);
        toast.success('Faculty updated');
      } else {
        await api.post('/faculty', payload);
        toast.success('Faculty added');
      }
      setFacultyModal({ open: false, data: null });
      loadAll();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to save faculty');
    }
  };

  const deleteFaculty = async (id) => {
    if (!window.confirm('Delete this faculty member?')) return;
    try {
      await api.delete(`/faculty/${id}`);
      toast.success('Faculty deleted');
      loadAll();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to delete faculty');
    }
  };

  const saveDepartment = async (e) => {
    e.preventDefault();
    const payload = Object.fromEntries(new FormData(e.target).entries());
    if (payload.establishedYear) payload.establishedYear = Number(payload.establishedYear);
    try {
      if (deptModal.data?._id) {
        await api.put(`/departments/${deptModal.data._id}`, payload);
        toast.success('Department updated');
      } else {
        await api.post('/departments', payload);
        toast.success('Department created');
      }
      setDeptModal({ open: false, data: null });
      loadAll();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to save department');
    }
  };

  const deleteDepartment = async (id) => {
    if (!window.confirm('Delete this department?')) return;
    try {
      await api.delete(`/departments/${id}`);
      toast.success('Department deleted');
      loadAll();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Cannot delete department');
    }
  };

  const saveCourse = async (e) => {
    e.preventDefault();
    const payload = Object.fromEntries(new FormData(e.target).entries());
    payload.credits = Number(payload.credits);
    payload.semester = Number(payload.semester);
    try {
      if (courseModal.data?._id) {
        await api.put(`/courses/${courseModal.data._id}`, payload);
        toast.success('Course updated');
      } else {
        await api.post('/courses', payload);
        toast.success('Course created');
      }
      setCourseModal({ open: false, data: null });
      loadAll();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to save course');
    }
  };

  const deleteCourse = async (id) => {
    if (!window.confirm('Delete this course?')) return;
    try {
      await api.delete(`/courses/${id}`);
      toast.success('Course deleted');
      loadAll();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to delete course');
    }
  };

  const assignFacultyToCourse = async (courseId, facultyId) => {
    try {
      await api.put(`/courses/${courseId}/assign-faculty`, { facultyId: facultyId || null });
      toast.success('Faculty assignment updated');
      loadAll();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to assign faculty');
    }
  };

  const handleEnrollStudent = async (e) => {
    e.preventDefault();
    try {
      await api.post(`/courses/${enrollModal.courseId}/enroll`, {
        studentId: enrollModal.studentId,
      });
      toast.success('Student enrolled in course');
      setEnrollModal({ open: false, courseId: '', studentId: '' });
      loadAll();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Enrollment failed');
    }
  };

  const sendNotification = async (e) => {
    e.preventDefault();
    try {
      await api.post('/notifications', notifForm);
      toast.success('Notification broadcast sent');
      setNotifForm({ title: '', message: '', type: 'info', targetRole: 'all' });
      loadAll();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to send notification');
    }
  };

  const exportCSVReport = () => {
    const rows = [
      ['Roll Number', 'Name', 'Email', 'Department', 'Semester', 'Status'],
      ...students.map((s) => [
        s.rollNumber,
        s.user?.name || '',
        s.user?.email || '',
        s.department?.code || '',
        s.semester,
        s.status,
      ]),
    ];
    const csv = rows.map((r) => r.map((v) => `"${String(v).replace(/"/g, '""')}"`).join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `sms-students-report-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    toast.success('CSV report downloaded');
  };

  const filteredStudents = students.filter((s) => {
    const matchDept = !deptFilter || s.department?._id === deptFilter;
    const q = searchTerm.toLowerCase();
    const matchSearch =
      !q ||
      s.rollNumber?.toLowerCase().includes(q) ||
      s.user?.name?.toLowerCase().includes(q) ||
      s.user?.email?.toLowerCase().includes(q);
    return matchDept && matchSearch;
  });

  const filteredFaculty = faculty.filter((f) => {
    const matchDept = !deptFilter || f.department?._id === deptFilter;
    const q = searchTerm.toLowerCase();
    const matchSearch =
      !q ||
      f.employeeId?.toLowerCase().includes(q) ||
      f.user?.name?.toLowerCase().includes(q) ||
      f.user?.email?.toLowerCase().includes(q);
    return matchDept && matchSearch;
  });

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50">
        <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-indigo-600" />
      </div>
    );
  }

  return (
    <DashboardLayout
      title="Admin Control Center"
      subtitle="Manage students, faculty, departments, courses, and institutional reports"
      navItems={navItems}
      activeTab={activeTab}
      onTabChange={setActiveTab}
      unreadCount={notifications.filter((n) => !n.isRead).length}
      onNotificationClick={() => setActiveTab('reports')}
    >
      {/* OVERVIEW TAB */}
      {activeTab === 'overview' && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <StatCard
              title="Total Students"
              value={reports?.counts?.students || 0}
              subtitle="Enrolled across departments"
              icon={Users}
              color="indigo"
            />
            <StatCard
              title="Faculty Members"
              value={reports?.counts?.faculty || 0}
              subtitle="Active teaching staff"
              icon={UserCheck}
              color="emerald"
            />
            <StatCard
              title="Active Courses"
              value={reports?.counts?.courses || 0}
              subtitle={`${reports?.counts?.departments || 0} Academic Departments`}
              icon={BookOpen}
              color="sky"
            />
            <StatCard
              title="Attendance Rate"
              value={`${reports?.attendance?.overallAttendanceRate || 0}%`}
              subtitle={`${reports?.attendance?.total || 0} total logs`}
              icon={ClipboardCheck}
              color="amber"
            />
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm">
              <h3 className="text-base font-bold text-slate-900 mb-4">
                Department Distribution (Students, Faculty, Courses)
              </h3>
              <div className="h-72">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={reports?.departmentBreakdown || []}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                    <XAxis dataKey="code" stroke="#64748b" fontSize={12} />
                    <YAxis stroke="#64748b" fontSize={12} />
                    <Tooltip />
                    <Legend />
                    <Bar dataKey="students" name="Students" fill="#4f46e5" radius={[4, 4, 0, 0]} />
                    <Bar dataKey="faculty" name="Faculty" fill="#10b981" radius={[4, 4, 0, 0]} />
                    <Bar dataKey="courses" name="Courses" fill="#0ea5e9" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm">
              <h3 className="text-base font-bold text-slate-900 mb-4">
                Course Examination Performance (Avg % & Pass Rate)
              </h3>
              <div className="h-72">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={reports?.coursePerformance || []}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                    <XAxis dataKey="courseCode" stroke="#64748b" fontSize={12} />
                    <YAxis domain={[0, 100]} stroke="#64748b" fontSize={12} />
                    <Tooltip />
                    <Legend />
                    <Bar dataKey="avgPercentage" name="Avg Score %" fill="#6366f1" radius={[4, 4, 0, 0]} />
                    <Bar dataKey="passRate" name="Pass Rate %" fill="#14b8a6" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* STUDENTS TAB */}
      {activeTab === 'students' && (
        <div className="space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-white p-4 rounded-2xl border border-slate-200">
            <div className="flex flex-1 gap-3">
              <div className="relative flex-1 max-w-xs">
                <Search className="w-4 h-4 absolute left-3 top-3 text-slate-400" />
                <input
                  type="text"
                  placeholder="Search roll no, name, email..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="w-full pl-9 pr-3 py-2 rounded-xl border border-slate-300 text-sm focus:ring-2 focus:ring-indigo-500 outline-none"
                />
              </div>
              <select
                value={deptFilter}
                onChange={(e) => setDeptFilter(e.target.value)}
                className="px-3 py-2 rounded-xl border border-slate-300 text-sm bg-white"
              >
                <option value="">All Departments</option>
                {departments.map((d) => (
                  <option key={d._id} value={d._id}>
                    {d.code} - {d.name}
                  </option>
                ))}
              </select>
            </div>
            <button
              onClick={() => setStudentModal({ open: true, data: null })}
              className="inline-flex items-center gap-2 px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-semibold rounded-xl"
            >
              <Plus className="w-4 h-4" /> Add Student
            </button>
          </div>

          <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-sm">
            <div className="overflow-x-auto">
              <table className="w-full text-sm text-left">
                <thead className="bg-slate-50 text-slate-600 font-semibold border-b border-slate-200">
                  <tr>
                    <th className="px-4 py-3">Roll No</th>
                    <th className="px-4 py-3">Name & Email</th>
                    <th className="px-4 py-3">Department</th>
                    <th className="px-4 py-3">Semester</th>
                    <th className="px-4 py-3">Status</th>
                    <th className="px-4 py-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredStudents.map((s) => (
                    <tr key={s._id} className="hover:bg-slate-50">
                      <td className="px-4 py-3 font-semibold text-indigo-600">{s.rollNumber}</td>
                      <td className="px-4 py-3">
                        <p className="font-medium text-slate-900">{s.user?.name}</p>
                        <p className="text-xs text-slate-500">{s.user?.email}</p>
                      </td>
                      <td className="px-4 py-3">{s.department?.code}</td>
                      <td className="px-4 py-3">Sem {s.semester}</td>
                      <td className="px-4 py-3">
                        <span className="px-2.5 py-0.5 rounded-full text-xs font-medium bg-emerald-100 text-emerald-700 capitalize">
                          {s.status}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-right space-x-1">
                        <button
                          onClick={() => setStudentModal({ open: true, data: s })}
                          className="p-1.5 text-slate-600 hover:text-indigo-600 rounded-lg hover:bg-indigo-50"
                          title="Edit"
                        >
                          <Pencil className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() => deleteStudent(s._id)}
                          className="p-1.5 text-slate-600 hover:text-rose-600 rounded-lg hover:bg-rose-50"
                          title="Delete"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* FACULTY TAB */}
      {activeTab === 'faculty' && (
        <div className="space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-white p-4 rounded-2xl border border-slate-200">
            <div className="relative flex-1 max-w-xs">
              <Search className="w-4 h-4 absolute left-3 top-3 text-slate-400" />
              <input
                type="text"
                placeholder="Search faculty..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full pl-9 pr-3 py-2 rounded-xl border border-slate-300 text-sm outline-none"
              />
            </div>
            <button
              onClick={() => setFacultyModal({ open: true, data: null })}
              className="inline-flex items-center gap-2 px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-semibold rounded-xl"
            >
              <Plus className="w-4 h-4" /> Add Faculty
            </button>
          </div>

          <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-sm">
            <div className="overflow-x-auto">
              <table className="w-full text-sm text-left">
                <thead className="bg-slate-50 text-slate-600 font-semibold border-b border-slate-200">
                  <tr>
                    <th className="px-4 py-3">Emp ID</th>
                    <th className="px-4 py-3">Name & Email</th>
                    <th className="px-4 py-3">Department</th>
                    <th className="px-4 py-3">Designation</th>
                    <th className="px-4 py-3">Qualification</th>
                    <th className="px-4 py-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredFaculty.map((f) => (
                    <tr key={f._id} className="hover:bg-slate-50">
                      <td className="px-4 py-3 font-semibold text-emerald-600">{f.employeeId}</td>
                      <td className="px-4 py-3">
                        <p className="font-medium text-slate-900">{f.user?.name}</p>
                        <p className="text-xs text-slate-500">{f.user?.email}</p>
                      </td>
                      <td className="px-4 py-3">{f.department?.code}</td>
                      <td className="px-4 py-3">{f.designation}</td>
                      <td className="px-4 py-3">{f.qualification}</td>
                      <td className="px-4 py-3 text-right space-x-1">
                        <button
                          onClick={() => setFacultyModal({ open: true, data: f })}
                          className="p-1.5 text-slate-600 hover:text-indigo-600 rounded-lg hover:bg-indigo-50"
                        >
                          <Pencil className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() => deleteFaculty(f._id)}
                          className="p-1.5 text-slate-600 hover:text-rose-600 rounded-lg hover:bg-rose-50"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* DEPARTMENTS TAB */}
      {activeTab === 'departments' && (
        <div className="space-y-4">
          <div className="flex justify-end">
            <button
              onClick={() => setDeptModal({ open: true, data: null })}
              className="inline-flex items-center gap-2 px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-semibold rounded-xl"
            >
              <Plus className="w-4 h-4" /> Add Department
            </button>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {departments.map((d) => (
              <div key={d._id} className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm">
                <div className="flex items-start justify-between">
                  <div>
                    <span className="px-2.5 py-1 rounded-lg bg-indigo-50 text-indigo-700 text-xs font-bold">
                      {d.code}
                    </span>
                    <h4 className="text-base font-bold text-slate-900 mt-2">{d.name}</h4>
                  </div>
                  <div className="flex gap-1">
                    <button
                      onClick={() => setDeptModal({ open: true, data: d })}
                      className="p-1.5 text-slate-500 hover:text-indigo-600"
                    >
                      <Pencil className="w-4 h-4" />
                    </button>
                    <button
                      onClick={() => deleteDepartment(d._id)}
                      className="p-1.5 text-slate-500 hover:text-rose-600"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
                <p className="text-xs text-slate-500 mt-2 line-clamp-2">{d.description}</p>
                <div className="grid grid-cols-3 gap-2 mt-4 pt-4 border-t border-slate-100 text-center">
                  <div>
                    <p className="text-lg font-bold text-slate-900">{d.studentCount || 0}</p>
                    <p className="text-[11px] text-slate-500">Students</p>
                  </div>
                  <div>
                    <p className="text-lg font-bold text-slate-900">{d.facultyCount || 0}</p>
                    <p className="text-[11px] text-slate-500">Faculty</p>
                  </div>
                  <div>
                    <p className="text-lg font-bold text-slate-900">{d.courseCount || 0}</p>
                    <p className="text-[11px] text-slate-500">Courses</p>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* COURSES & ASSIGN FACULTY TAB */}
      {activeTab === 'courses' && (
        <div className="space-y-4">
          <div className="flex justify-between items-center bg-white p-4 rounded-2xl border border-slate-200">
            <p className="text-sm text-slate-600">
              Manage courses, assign faculty instructors, and enroll students.
            </p>
            <div className="flex gap-2">
              <button
                onClick={() =>
                  setEnrollModal({
                    open: true,
                    courseId: courses[0]?._id || '',
                    studentId: students[0]?._id || '',
                  })
                }
                className="inline-flex items-center gap-2 px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-semibold rounded-xl"
              >
                <UserPlus className="w-4 h-4" /> Enroll Student
              </button>
              <button
                onClick={() => setCourseModal({ open: true, data: null })}
                className="inline-flex items-center gap-2 px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-semibold rounded-xl"
              >
                <Plus className="w-4 h-4" /> Add Course
              </button>
            </div>
          </div>

          <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-sm">
            <div className="overflow-x-auto">
              <table className="w-full text-sm text-left">
                <thead className="bg-slate-50 text-slate-600 font-semibold border-b border-slate-200">
                  <tr>
                    <th className="px-4 py-3">Code</th>
                    <th className="px-4 py-3">Title</th>
                    <th className="px-4 py-3">Dept / Sem</th>
                    <th className="px-4 py-3">Enrolled</th>
                    <th className="px-4 py-3">Assigned Faculty</th>
                    <th className="px-4 py-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {courses.map((c) => (
                    <tr key={c._id} className="hover:bg-slate-50">
                      <td className="px-4 py-3 font-bold text-indigo-600">{c.code}</td>
                      <td className="px-4 py-3 font-medium text-slate-900">{c.title}</td>
                      <td className="px-4 py-3">
                        {c.department?.code} • Sem {c.semester} ({c.credits} cr)
                      </td>
                      <td className="px-4 py-3">{c.enrolledCount || 0}</td>
                      <td className="px-4 py-3">
                        <select
                          value={c.faculty?._id || ''}
                          onChange={(e) => assignFacultyToCourse(c._id, e.target.value)}
                          className="px-2.5 py-1.5 rounded-lg border border-slate-300 text-xs bg-white"
                        >
                          <option value="">-- Unassigned --</option>
                          {faculty.map((f) => (
                            <option key={f._id} value={f._id}>
                              {f.user?.name} ({f.department?.code})
                            </option>
                          ))}
                        </select>
                      </td>
                      <td className="px-4 py-3 text-right space-x-1">
                        <button
                          onClick={() => setCourseModal({ open: true, data: c })}
                          className="p-1.5 text-slate-600 hover:text-indigo-600"
                        >
                          <Pencil className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() => deleteCourse(c._id)}
                          className="p-1.5 text-slate-600 hover:text-rose-600"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* ATTENDANCE & MARKS TAB */}
      {activeTab === 'records' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm">
            <h3 className="text-base font-bold text-slate-900 mb-3">Recent Attendance Records</h3>
            <div className="overflow-x-auto max-h-96 overflow-y-auto">
              <table className="w-full text-xs text-left">
                <thead className="bg-slate-50 text-slate-600 sticky top-0">
                  <tr>
                    <th className="px-3 py-2">Date</th>
                    <th className="px-3 py-2">Student</th>
                    <th className="px-3 py-2">Course</th>
                    <th className="px-3 py-2">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {attendance.slice(0, 40).map((a) => (
                    <tr key={a._id}>
                      <td className="px-3 py-2">{a.date}</td>
                      <td className="px-3 py-2 font-medium">{a.student?.user?.name}</td>
                      <td className="px-3 py-2">{a.course?.code}</td>
                      <td className="px-3 py-2">
                        <span
                          className={`px-2 py-0.5 rounded-full capitalize font-medium ${
                            a.status === 'present'
                              ? 'bg-emerald-100 text-emerald-700'
                              : a.status === 'late'
                              ? 'bg-amber-100 text-amber-700'
                              : 'bg-rose-100 text-rose-700'
                          }`}
                        >
                          {a.status}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm">
            <h3 className="text-base font-bold text-slate-900 mb-3">Examination Marks</h3>
            <div className="overflow-x-auto max-h-96 overflow-y-auto">
              <table className="w-full text-xs text-left">
                <thead className="bg-slate-50 text-slate-600 sticky top-0">
                  <tr>
                    <th className="px-3 py-2">Student</th>
                    <th className="px-3 py-2">Course / Exam</th>
                    <th className="px-3 py-2">Score</th>
                    <th className="px-3 py-2">Grade</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {marks.slice(0, 40).map((m) => (
                    <tr key={m._id}>
                      <td className="px-3 py-2 font-medium">{m.student?.user?.name}</td>
                      <td className="px-3 py-2">
                        {m.course?.code} — {m.examination?.title}
                      </td>
                      <td className="px-3 py-2 font-semibold">
                        {m.marksObtained}/{m.examination?.maxMarks}
                      </td>
                      <td className="px-3 py-2">
                        <span className="px-2 py-0.5 rounded-full bg-indigo-100 text-indigo-700 font-bold">
                          {m.grade}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* REPORTS & NOTIFICATIONS TAB */}
      {activeTab === 'reports' && (
        <div className="space-y-6">
          <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h3 className="text-base font-bold text-slate-900">Institutional Reports</h3>
              <p className="text-sm text-slate-500">
                Export live student roster CSV or print institutional summary.
              </p>
            </div>
            <div className="flex gap-3 no-print">
              <button
                onClick={exportCSVReport}
                className="inline-flex items-center gap-2 px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-semibold rounded-xl"
              >
                <Download className="w-4 h-4" /> Export Students CSV
              </button>
              <button
                onClick={() => window.print()}
                className="inline-flex items-center gap-2 px-4 py-2 bg-slate-800 hover:bg-slate-900 text-white text-sm font-semibold rounded-xl"
              >
                <Printer className="w-4 h-4" /> Print Report
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <form
              onSubmit={sendNotification}
              className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm space-y-4 no-print"
            >
              <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
                <Bell className="w-4 h-4 text-indigo-600" /> Broadcast Notification
              </h3>
              <input
                type="text"
                required
                placeholder="Notification Title"
                value={notifForm.title}
                onChange={(e) => setNotifForm({ ...notifForm, title: e.target.value })}
                className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm"
              />
              <textarea
                required
                rows={3}
                placeholder="Message to students/faculty..."
                value={notifForm.message}
                onChange={(e) => setNotifForm({ ...notifForm, message: e.target.value })}
                className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm"
              />
              <div className="grid grid-cols-2 gap-3">
                <select
                  value={notifForm.targetRole}
                  onChange={(e) => setNotifForm({ ...notifForm, targetRole: e.target.value })}
                  className="px-3 py-2 rounded-xl border border-slate-300 text-sm bg-white"
                >
                  <option value="all">All Users</option>
                  <option value="student">Students Only</option>
                  <option value="faculty">Faculty Only</option>
                </select>
                <select
                  value={notifForm.type}
                  onChange={(e) => setNotifForm({ ...notifForm, type: e.target.value })}
                  className="px-3 py-2 rounded-xl border border-slate-300 text-sm bg-white"
                >
                  <option value="info">Info</option>
                  <option value="warning">Warning</option>
                  <option value="result">Result</option>
                  <option value="alert">Alert</option>
                </select>
              </div>
              <button
                type="submit"
                className="w-full py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-semibold rounded-xl"
              >
                Send Notification
              </button>
            </form>

            <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm">
              <h3 className="text-base font-bold text-slate-900 mb-3">Recent Broadcasts</h3>
              <div className="space-y-3 max-h-80 overflow-y-auto">
                {notifications.map((n) => (
                  <div key={n._id} className="p-3 rounded-xl bg-slate-50 border border-slate-100">
                    <div className="flex items-center justify-between">
                      <span className="text-sm font-semibold text-slate-900">{n.title}</span>
                      <span className="text-[11px] uppercase px-2 py-0.5 rounded-full bg-indigo-100 text-indigo-700 font-semibold">
                        {n.targetRole}
                      </span>
                    </div>
                    <p className="text-xs text-slate-600 mt-1">{n.message}</p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* STUDENT MODAL */}
      <Modal
        isOpen={studentModal.open}
        onClose={() => setStudentModal({ open: false, data: null })}
        title={studentModal.data ? 'Edit Student' : 'Add New Student'}
      >
        <form onSubmit={saveStudent} className="space-y-3">
          <input
            name="name"
            required
            defaultValue={studentModal.data?.user?.name || ''}
            placeholder="Full Name"
            className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm"
          />
          <input
            name="email"
            type="email"
            required
            defaultValue={studentModal.data?.user?.email || ''}
            placeholder="Email Address"
            className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm"
          />
          {!studentModal.data && (
            <input
              name="password"
              type="password"
              placeholder="Password (default: Student@123)"
              className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm"
            />
          )}
          <div className="grid grid-cols-2 gap-3">
            <input
              name="rollNumber"
              required
              defaultValue={studentModal.data?.rollNumber || ''}
              placeholder="Roll Number (e.g. CSE2026010)"
              className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm"
            />
            <select
              name="semester"
              defaultValue={studentModal.data?.semester || 1}
              className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm bg-white"
            >
              {[1, 2, 3, 4, 5, 6, 7, 8].map((s) => (
                <option key={s} value={s}>
                  Semester {s}
                </option>
              ))}
            </select>
          </div>
          <select
            name="department"
            required
            defaultValue={studentModal.data?.department?._id || departments[0]?._id || ''}
            className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm bg-white"
          >
            {departments.map((d) => (
              <option key={d._id} value={d._id}>
                {d.name}
              </option>
            ))}
          </select>
          <input
            name="phone"
            defaultValue={studentModal.data?.phone || ''}
            placeholder="Phone Number"
            className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm"
          />
          <button
            type="submit"
            className="w-full py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white font-semibold rounded-xl text-sm"
          >
            Save Student
          </button>
        </form>
      </Modal>

      {/* FACULTY MODAL */}
      <Modal
        isOpen={facultyModal.open}
        onClose={() => setFacultyModal({ open: false, data: null })}
        title={facultyModal.data ? 'Edit Faculty' : 'Add New Faculty'}
      >
        <form onSubmit={saveFaculty} className="space-y-3">
          <input
            name="name"
            required
            defaultValue={facultyModal.data?.user?.name || ''}
            placeholder="Full Name"
            className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm"
          />
          <input
            name="email"
            type="email"
            required
            defaultValue={facultyModal.data?.user?.email || ''}
            placeholder="Email Address"
            className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm"
          />
          {!facultyModal.data && (
            <input
              name="password"
              type="password"
              placeholder="Password (default: Faculty@123)"
              className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm"
            />
          )}
          <div className="grid grid-cols-2 gap-3">
            <input
              name="employeeId"
              required
              defaultValue={facultyModal.data?.employeeId || ''}
              placeholder="Employee ID (e.g. FAC-301)"
              className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm"
            />
            <input
              name="designation"
              defaultValue={facultyModal.data?.designation || 'Assistant Professor'}
              placeholder="Designation"
              className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm"
            />
          </div>
          <select
            name="department"
            required
            defaultValue={facultyModal.data?.department?._id || departments[0]?._id || ''}
            className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm bg-white"
          >
            {departments.map((d) => (
              <option key={d._id} value={d._id}>
                {d.name}
              </option>
            ))}
          </select>
          <input
            name="qualification"
            defaultValue={facultyModal.data?.qualification || 'Ph.D.'}
            placeholder="Qualification"
            className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm"
          />
          <button
            type="submit"
            className="w-full py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white font-semibold rounded-xl text-sm"
          >
            Save Faculty
          </button>
        </form>
      </Modal>

      {/* DEPARTMENT MODAL */}
      <Modal
        isOpen={deptModal.open}
        onClose={() => setDeptModal({ open: false, data: null })}
        title={deptModal.data ? 'Edit Department' : 'Add Department'}
      >
        <form onSubmit={saveDepartment} className="space-y-3">
          <input
            name="name"
            required
            defaultValue={deptModal.data?.name || ''}
            placeholder="Department Name"
            className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm"
          />
          <div className="grid grid-cols-2 gap-3">
            <input
              name="code"
              required
              defaultValue={deptModal.data?.code || ''}
              placeholder="Code (e.g. CSE)"
              className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm"
            />
            <input
              name="establishedYear"
              type="number"
              defaultValue={deptModal.data?.establishedYear || 2020}
              placeholder="Established Year"
              className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm"
            />
          </div>
          <textarea
            name="description"
            rows={3}
            defaultValue={deptModal.data?.description || ''}
            placeholder="Department Description"
            className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm"
          />
          <button
            type="submit"
            className="w-full py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white font-semibold rounded-xl text-sm"
          >
            Save Department
          </button>
        </form>
      </Modal>

      {/* COURSE MODAL */}
      <Modal
        isOpen={courseModal.open}
        onClose={() => setCourseModal({ open: false, data: null })}
        title={courseModal.data ? 'Edit Course' : 'Add Course'}
      >
        <form onSubmit={saveCourse} className="space-y-3">
          <div className="grid grid-cols-2 gap-3">
            <input
              name="code"
              required
              defaultValue={courseModal.data?.code || ''}
              placeholder="Course Code (e.g. CS405)"
              className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm"
            />
            <input
              name="credits"
              type="number"
              min={1}
              max={10}
              defaultValue={courseModal.data?.credits || 3}
              placeholder="Credits"
              className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm"
            />
          </div>
          <input
            name="title"
            required
            defaultValue={courseModal.data?.title || ''}
            placeholder="Course Title"
            className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm"
          />
          <div className="grid grid-cols-2 gap-3">
            <select
              name="department"
              required
              defaultValue={courseModal.data?.department?._id || departments[0]?._id || ''}
              className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm bg-white"
            >
              {departments.map((d) => (
                <option key={d._id} value={d._id}>
                  {d.name}
                </option>
              ))}
            </select>
            <select
              name="semester"
              defaultValue={courseModal.data?.semester || 1}
              className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm bg-white"
            >
              {[1, 2, 3, 4, 5, 6, 7, 8].map((s) => (
                <option key={s} value={s}>
                  Semester {s}
                </option>
              ))}
            </select>
          </div>
          <button
            type="submit"
            className="w-full py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white font-semibold rounded-xl text-sm"
          >
            Save Course
          </button>
        </form>
      </Modal>

      {/* ENROLL STUDENT MODAL */}
      <Modal
        isOpen={enrollModal.open}
        onClose={() => setEnrollModal({ open: false, courseId: '', studentId: '' })}
        title="Enroll Student in Course"
      >
        <form onSubmit={handleEnrollStudent} className="space-y-4">
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Course</label>
            <select
              required
              value={enrollModal.courseId}
              onChange={(e) => setEnrollModal({ ...enrollModal, courseId: e.target.value })}
              className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm bg-white"
            >
              {courses.map((c) => (
                <option key={c._id} value={c._id}>
                  {c.code} - {c.title}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Student</label>
            <select
              required
              value={enrollModal.studentId}
              onChange={(e) => setEnrollModal({ ...enrollModal, studentId: e.target.value })}
              className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm bg-white"
            >
              {students.map((s) => (
                <option key={s._id} value={s._id}>
                  {s.rollNumber} - {s.user?.name}
                </option>
              ))}
            </select>
          </div>
          <button
            type="submit"
            className="w-full py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white font-semibold rounded-xl text-sm"
          >
            Confirm Enrollment
          </button>
        </form>
      </Modal>
    </DashboardLayout>
  );
}
