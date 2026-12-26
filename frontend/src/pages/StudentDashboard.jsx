import { useState, useEffect, useCallback } from 'react';
import {
  LayoutDashboard,
  User,
  BookOpen,
  ClipboardCheck,
  Award,
  GraduationCap,
  Bell,
  CheckCircle2,
  PlusCircle,
} from 'lucide-react';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from 'recharts';
import toast from 'react-hot-toast';
import api from '../api/axios';
import { useAuth } from '../context/AuthContext';
import DashboardLayout from '../components/DashboardLayout';
import StatCard from '../components/StatCard';

export default function StudentDashboard() {
  const { refreshUser } = useAuth();
  const [activeTab, setActiveTab] = useState('overview');
  const [loading, setLoading] = useState(true);
  const [dashboard, setDashboard] = useState(null);
  const [allCourses, setAllCourses] = useState([]);
  const [notifications, setNotifications] = useState([]);
  const [profileForm, setProfileForm] = useState({
    name: '',
    phone: '',
    address: '',
    guardianName: '',
    guardianPhone: '',
  });

  const loadData = useCallback(async () => {
    try {
      const [dashRes, crsRes, notRes] = await Promise.all([
        api.get('/students/me/dashboard'),
        api.get('/courses'),
        api.get('/notifications'),
      ]);
      const d = dashRes.data.data;
      setDashboard(d);
      setAllCourses(crsRes.data.data);
      setNotifications(notRes.data.data);
      setProfileForm({
        name: d.student?.user?.name || '',
        phone: d.student?.phone || '',
        address: d.student?.address || '',
        guardianName: d.student?.guardianName || '',
        guardianPhone: d.student?.guardianPhone || '',
      });
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to load student dashboard');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const unreadCount = notifications.filter((n) => !n.isRead).length;

  const navItems = [
    { id: 'overview', label: 'Overview', icon: LayoutDashboard },
    { id: 'profile', label: 'My Profile', icon: User },
    { id: 'courses', label: 'Enrolled Courses', icon: BookOpen },
    { id: 'attendance', label: 'Attendance', icon: ClipboardCheck },
    { id: 'marks', label: 'Exam Marks', icon: Award },
    { id: 'results', label: 'Semester Results', icon: GraduationCap },
    { id: 'notifications', label: 'Notifications', icon: Bell, badge: unreadCount },
  ];

  const handleProfileUpdate = async (e) => {
    e.preventDefault();
    try {
      await api.put('/auth/profile', profileForm);
      await refreshUser();
      toast.success('Profile updated');
      loadData();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to update profile');
    }
  };

  const handleSelfEnroll = async (courseId) => {
    try {
      await api.post(`/courses/${courseId}/enroll`, {});
      toast.success('Enrolled in course!');
      loadData();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Could not enroll');
    }
  };

  const markRead = async (id) => {
    try {
      await api.put(`/notifications/${id}/read`);
      setNotifications((prev) =>
        prev.map((n) => (n._id === id ? { ...n, isRead: true } : n))
      );
    } catch {
      toast.error('Failed to mark as read');
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50">
        <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-sky-600" />
      </div>
    );
  }

  const enrolledIds = new Set((dashboard?.enrollments || []).map((e) => e.course?._id));
  const availableCourses = allCourses.filter((c) => !enrolledIds.has(c._id));

  return (
    <DashboardLayout
      title={`Welcome, ${dashboard?.student?.user?.name || 'Student'}`}
      subtitle={`${dashboard?.student?.rollNumber} • ${dashboard?.student?.department?.name} • Semester ${dashboard?.student?.semester}`}
      navItems={navItems}
      activeTab={activeTab}
      onTabChange={setActiveTab}
      unreadCount={unreadCount}
      onNotificationClick={() => setActiveTab('notifications')}
    >
      {/* OVERVIEW */}
      {activeTab === 'overview' && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <StatCard
              title="Enrolled Courses"
              value={dashboard?.enrollments?.length || 0}
              subtitle={`Semester ${dashboard?.student?.semester}`}
              icon={BookOpen}
              color="sky"
            />
            <StatCard
              title="Overall Attendance"
              value={`${dashboard?.overallAttendancePct || 0}%`}
              subtitle={`${dashboard?.presentCount || 0} / ${dashboard?.totalClasses || 0} classes`}
              icon={ClipboardCheck}
              color="emerald"
            />
            <StatCard
              title="Cumulative GPA"
              value={dashboard?.cgpa || '0.00'}
              subtitle="Out of 10.0 scale"
              icon={GraduationCap}
              color="indigo"
            />
            <StatCard
              title="Notifications"
              value={unreadCount}
              subtitle="Unread announcements"
              icon={Bell}
              color="amber"
            />
          </div>

          <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm">
            <h3 className="text-base font-bold text-slate-900 mb-4">
              Course-wise Attendance Percentage
            </h3>
            {dashboard?.attendanceByCourse?.length > 0 ? (
              <div className="h-72">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={dashboard.attendanceByCourse}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                    <XAxis dataKey="courseCode" stroke="#64748b" fontSize={12} />
                    <YAxis domain={[0, 100]} stroke="#64748b" fontSize={12} />
                    <Tooltip />
                    <Bar dataKey="percentage" name="Attendance %" fill="#0284c7" radius={[6, 6, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            ) : (
              <p className="text-sm text-slate-500">No attendance records available yet.</p>
            )}
          </div>
        </div>
      )}

      {/* PROFILE */}
      {activeTab === 'profile' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm space-y-3">
            <div className="w-16 h-16 rounded-2xl bg-sky-100 text-sky-700 flex items-center justify-center text-2xl font-bold">
              {dashboard?.student?.user?.name?.charAt(0)}
            </div>
            <h3 className="text-lg font-bold text-slate-900">{dashboard?.student?.user?.name}</h3>
            <p className="text-sm text-slate-500">{dashboard?.student?.user?.email}</p>
            <div className="pt-3 border-t border-slate-100 space-y-2 text-sm">
              <div className="flex justify-between">
                <span className="text-slate-500">Roll Number</span>
                <span className="font-semibold">{dashboard?.student?.rollNumber}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Department</span>
                <span className="font-semibold">{dashboard?.student?.department?.code}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Semester</span>
                <span className="font-semibold">Semester {dashboard?.student?.semester}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Batch Year</span>
                <span className="font-semibold">{dashboard?.student?.batchYear}</span>
              </div>
            </div>
          </div>

          <form
            onSubmit={handleProfileUpdate}
            className="lg:col-span-2 bg-white rounded-2xl border border-slate-200 p-6 shadow-sm space-y-4"
          >
            <h3 className="text-base font-bold text-slate-900">Edit Contact & Guardian Details</h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Full Name</label>
                <input
                  type="text"
                  value={profileForm.name}
                  onChange={(e) => setProfileForm({ ...profileForm, name: e.target.value })}
                  className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Phone</label>
                <input
                  type="text"
                  value={profileForm.phone}
                  onChange={(e) => setProfileForm({ ...profileForm, phone: e.target.value })}
                  className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="block text-xs font-medium text-slate-700 mb-1">Address</label>
                <input
                  type="text"
                  value={profileForm.address}
                  onChange={(e) => setProfileForm({ ...profileForm, address: e.target.value })}
                  className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Guardian Name</label>
                <input
                  type="text"
                  value={profileForm.guardianName}
                  onChange={(e) => setProfileForm({ ...profileForm, guardianName: e.target.value })}
                  className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Guardian Phone</label>
                <input
                  type="text"
                  value={profileForm.guardianPhone}
                  onChange={(e) => setProfileForm({ ...profileForm, guardianPhone: e.target.value })}
                  className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm"
                />
              </div>
            </div>
            <button
              type="submit"
              className="px-5 py-2.5 bg-sky-600 hover:bg-sky-700 text-white text-sm font-semibold rounded-xl"
            >
              Save Profile Changes
            </button>
          </form>
        </div>
      )}

      {/* ENROLLED COURSES */}
      {activeTab === 'courses' && (
        <div className="space-y-6">
          <div>
            <h3 className="text-base font-bold text-slate-900 mb-3">My Enrolled Courses</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {(dashboard?.enrollments || []).map((enr) => (
                <div key={enr._id} className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm">
                  <div className="flex items-center justify-between">
                    <span className="px-2.5 py-1 rounded-lg bg-sky-50 text-sky-700 text-xs font-bold">
                      {enr.course?.code}
                    </span>
                    <span className="text-xs text-slate-500">{enr.course?.credits} Credits</span>
                  </div>
                  <h4 className="text-base font-bold text-slate-900 mt-2">{enr.course?.title}</h4>
                  <p className="text-xs text-slate-500 mt-1">
                    Instructor: {enr.course?.faculty?.user?.name || 'TBA'}
                  </p>
                </div>
              ))}
            </div>
          </div>

          {availableCourses.length > 0 && (
            <div>
              <h3 className="text-base font-bold text-slate-900 mb-3">Available Courses to Enroll</h3>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {availableCourses.map((c) => (
                  <div key={c._id} className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm flex flex-col justify-between">
                    <div>
                      <span className="px-2.5 py-1 rounded-lg bg-slate-100 text-slate-700 text-xs font-bold">
                        {c.code}
                      </span>
                      <h4 className="text-base font-bold text-slate-900 mt-2">{c.title}</h4>
                      <p className="text-xs text-slate-500 mt-1">
                        {c.department?.code} • Sem {c.semester} • {c.credits} Credits
                      </p>
                    </div>
                    <button
                      onClick={() => handleSelfEnroll(c._id)}
                      className="mt-4 inline-flex items-center justify-center gap-1.5 px-3 py-2 bg-sky-600 hover:bg-sky-700 text-white text-xs font-semibold rounded-xl"
                    >
                      <PlusCircle className="w-4 h-4" /> Enroll Now
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* ATTENDANCE */}
      {activeTab === 'attendance' && (
        <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-base font-bold text-slate-900">Attendance Breakdown by Course</h3>
            <span className="px-3 py-1 rounded-full bg-emerald-100 text-emerald-700 text-sm font-bold">
              Overall: {dashboard?.overallAttendancePct || 0}%
            </span>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead className="bg-slate-50 text-slate-600 border-b border-slate-200">
                <tr>
                  <th className="px-4 py-3">Course</th>
                  <th className="px-4 py-3">Total Classes</th>
                  <th className="px-4 py-3">Present</th>
                  <th className="px-4 py-3">Late</th>
                  <th className="px-4 py-3">Absent</th>
                  <th className="px-4 py-3">Percentage</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {(dashboard?.attendanceByCourse || []).map((c) => (
                  <tr key={c.courseId}>
                    <td className="px-4 py-3 font-medium">
                      {c.courseCode} — {c.courseTitle}
                    </td>
                    <td className="px-4 py-3">{c.total}</td>
                    <td className="px-4 py-3 text-emerald-600 font-semibold">{c.present}</td>
                    <td className="px-4 py-3 text-amber-600 font-semibold">{c.late}</td>
                    <td className="px-4 py-3 text-rose-600 font-semibold">{c.absent}</td>
                    <td className="px-4 py-3 font-bold">{c.percentage}%</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* EXAM MARKS */}
      {activeTab === 'marks' && (
        <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm">
          <h3 className="text-base font-bold text-slate-900 mb-4">Examination Marks</h3>
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead className="bg-slate-50 text-slate-600 border-b border-slate-200">
                <tr>
                  <th className="px-4 py-3">Course</th>
                  <th className="px-4 py-3">Examination</th>
                  <th className="px-4 py-3">Type</th>
                  <th className="px-4 py-3">Marks</th>
                  <th className="px-4 py-3">Grade</th>
                  <th className="px-4 py-3">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {(dashboard?.marks || []).map((m) => {
                  const passed = m.marksObtained >= (m.examination?.passingMarks || 40);
                  return (
                    <tr key={m._id}>
                      <td className="px-4 py-3 font-semibold">{m.course?.code}</td>
                      <td className="px-4 py-3">{m.examination?.title}</td>
                      <td className="px-4 py-3 capitalize">{m.examination?.examType}</td>
                      <td className="px-4 py-3 font-bold">
                        {m.marksObtained} / {m.examination?.maxMarks}
                      </td>
                      <td className="px-4 py-3">
                        <span className="px-2.5 py-0.5 rounded-full bg-indigo-100 text-indigo-700 font-bold text-xs">
                          {m.grade}
                        </span>
                      </td>
                      <td className="px-4 py-3">
                        <span
                          className={`px-2.5 py-0.5 rounded-full text-xs font-semibold ${
                            passed ? 'bg-emerald-100 text-emerald-700' : 'bg-rose-100 text-rose-700'
                          }`}
                        >
                          {passed ? 'Pass' : 'Fail'}
                        </span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* SEMESTER RESULTS */}
      {activeTab === 'results' && (
        <div className="space-y-4">
          {(dashboard?.semesterResults || []).map((sem) => (
            <div key={sem.semester} className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm">
              <div className="flex flex-wrap items-center justify-between gap-2 mb-4 pb-3 border-b border-slate-100">
                <h3 className="text-lg font-bold text-slate-900">Semester {sem.semester} Transcript</h3>
                <div className="flex gap-3">
                  <span className="px-3 py-1 rounded-full bg-sky-100 text-sky-700 text-sm font-bold">
                    Percentage: {sem.percentage}%
                  </span>
                  <span className="px-3 py-1 rounded-full bg-indigo-100 text-indigo-700 text-sm font-bold">
                    SGPA: {sem.gpa}
                  </span>
                </div>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-sm text-left">
                  <thead className="bg-slate-50 text-slate-600">
                    <tr>
                      <th className="px-4 py-2">Course</th>
                      <th className="px-4 py-2">Exam</th>
                      <th className="px-4 py-2">Score</th>
                      <th className="px-4 py-2">Grade</th>
                      <th className="px-4 py-2">Result</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {sem.exams.map((ex) => (
                      <tr key={ex._id}>
                        <td className="px-4 py-2.5 font-medium">
                          {ex.courseCode} — {ex.courseTitle}
                        </td>
                        <td className="px-4 py-2.5">{ex.examTitle}</td>
                        <td className="px-4 py-2.5 font-semibold">
                          {ex.marksObtained} / {ex.maxMarks}
                        </td>
                        <td className="px-4 py-2.5 font-bold text-indigo-600">{ex.grade}</td>
                        <td className="px-4 py-2.5">
                          <span
                            className={`text-xs font-semibold ${
                              ex.passed ? 'text-emerald-600' : 'text-rose-600'
                            }`}
                          >
                            {ex.passed ? 'PASSED' : 'FAILED'}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* NOTIFICATIONS */}
      {activeTab === 'notifications' && (
        <div className="space-y-3">
          {notifications.map((n) => (
            <div
              key={n._id}
              className={`p-5 rounded-2xl border transition-colors flex items-start justify-between gap-4 ${
                n.isRead ? 'bg-white border-slate-200' : 'bg-sky-50/60 border-sky-200'
              }`}
            >
              <div>
                <div className="flex items-center gap-2">
                  <h4 className="font-bold text-slate-900">{n.title}</h4>
                  {!n.isRead && (
                    <span className="px-2 py-0.5 text-[10px] font-bold uppercase rounded-full bg-sky-600 text-white">
                      New
                    </span>
                  )}
                </div>
                <p className="text-sm text-slate-600 mt-1">{n.message}</p>
                <p className="text-xs text-slate-400 mt-2">
                  From {n.createdBy?.name || 'Administration'} •{' '}
                  {new Date(n.createdAt).toLocaleDateString()}
                </p>
              </div>
              {!n.isRead && (
                <button
                  onClick={() => markRead(n._id)}
                  className="shrink-0 inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-white border border-slate-200 hover:bg-slate-50 text-xs font-semibold text-slate-700"
                >
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" /> Mark Read
                </button>
              )}
            </div>
          ))}
        </div>
      )}
    </DashboardLayout>
  );
}
