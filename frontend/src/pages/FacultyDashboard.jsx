import { useState, useEffect, useCallback } from 'react';
import {
  LayoutDashboard,
  BookOpen,
  Users,
  ClipboardCheck,
  Award,
  TrendingUp,
  Bell,
  Plus,
  Save,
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
import DashboardLayout from '../components/DashboardLayout';
import StatCard from '../components/StatCard';
import Modal from '../components/Modal';

export default function FacultyDashboard() {
  const [activeTab, setActiveTab] = useState('overview');
  const [loading, setLoading] = useState(true);
  const [dashboard, setDashboard] = useState(null);
  const [selectedCourseId, setSelectedCourseId] = useState('');
  const [attendanceDate, setAttendanceDate] = useState(new Date().toISOString().slice(0, 10));
  const [attendanceMap, setAttendanceMap] = useState({});

  const [exams, setExams] = useState([]);
  const [selectedExamId, setSelectedExamId] = useState('');
  const [marksMap, setMarksMap] = useState({});
  const [courseMarks, setCourseMarks] = useState([]);
  const [examModal, setExamModal] = useState(false);
  const [notifications, setNotifications] = useState([]);

  const loadDashboard = useCallback(async () => {
    try {
      const [dashRes, examRes, notRes] = await Promise.all([
        api.get('/faculty/me/dashboard'),
        api.get('/exams'),
        api.get('/notifications'),
      ]);
      const d = dashRes.data.data;
      setDashboard(d);
      setExams(examRes.data.data);
      setNotifications(notRes.data.data);

      if (d.courses?.length > 0 && !selectedCourseId) {
        setSelectedCourseId(d.courses[0]._id);
      }
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to load faculty dashboard');
    } finally {
      setLoading(false);
    }
  }, [selectedCourseId]);

  useEffect(() => {
    loadDashboard();
  }, [loadDashboard]);

  // Load existing attendance when course or date changes
  useEffect(() => {
    if (!selectedCourseId || !attendanceDate) return;
    api
      .get(`/attendance?course=${selectedCourseId}&date=${attendanceDate}`)
      .then(({ data }) => {
        const map = {};
        for (const rec of data.data) {
          map[rec.student?._id] = rec.status;
        }
        setAttendanceMap(map);
      })
      .catch(() => {});
  }, [selectedCourseId, attendanceDate]);

  // Load marks for selected exam or course
  useEffect(() => {
    if (!selectedCourseId) return;
    api
      .get(`/marks?course=${selectedCourseId}`)
      .then(({ data }) => {
        setCourseMarks(data.data || []);
        if (selectedExamId) {
          const map = {};
          for (const m of data.data) {
            if (m.examination?._id === selectedExamId) {
              map[m.student?._id] = m.marksObtained;
            }
          }
          setMarksMap(map);
        }
      })
      .catch(() => {});
  }, [selectedCourseId, selectedExamId]);

  const enrolledForCourse = (dashboard?.enrollments || []).filter(
    (e) => e.course?._id === selectedCourseId
  );

  const courseExams = exams.filter((ex) => ex.course?._id === selectedCourseId);

  const saveBulkAttendance = async () => {
    if (!selectedCourseId || enrolledForCourse.length === 0) {
      return toast.error('No enrolled students for this course');
    }
    try {
      const records = enrolledForCourse.map((e) => ({
        studentId: e.student._id,
        status: attendanceMap[e.student._id] || 'present',
      }));
      await api.post('/attendance/bulk', {
        courseId: selectedCourseId,
        date: attendanceDate,
        records,
      });
      toast.success(`Attendance saved for ${records.length} student(s)`);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to save attendance');
    }
  };

  const handleCreateExam = async (e) => {
    e.preventDefault();
    const payload = Object.fromEntries(new FormData(e.target).entries());
    payload.maxMarks = Number(payload.maxMarks);
    payload.passingMarks = Number(payload.passingMarks);
    try {
      const { data } = await api.post('/exams', payload);
      toast.success('Examination created');
      setExamModal(false);
      setExams((prev) => [data.data, ...prev]);
      setSelectedExamId(data.data._id);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to create exam');
    }
  };

  const saveBulkMarks = async () => {
    if (!selectedExamId) return toast.error('Please select an examination first');
    const records = enrolledForCourse
      .filter((e) => marksMap[e.student._id] !== undefined && marksMap[e.student._id] !== '')
      .map((e) => ({
        studentId: e.student._id,
        marksObtained: Number(marksMap[e.student._id]),
      }));

    if (records.length === 0) return toast.error('Enter marks for at least one student');

    try {
      await api.post('/marks/bulk', { examinationId: selectedExamId, records });
      toast.success('Marks uploaded successfully');
      const { data } = await api.get(`/marks?course=${selectedCourseId}`);
      setCourseMarks(data.data || []);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to upload marks');
    }
  };

  const navItems = [
    { id: 'overview', label: 'Overview', icon: LayoutDashboard },
    { id: 'courses', label: 'Assigned Courses', icon: BookOpen },
    { id: 'students', label: 'Enrolled Students', icon: Users },
    { id: 'attendance', label: 'Mark Attendance', icon: ClipboardCheck },
    { id: 'marks', label: 'Upload Marks', icon: Award },
    { id: 'performance', label: 'Student Performance', icon: TrendingUp },
    { id: 'notifications', label: 'Notifications', icon: Bell },
  ];

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50">
        <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-emerald-600" />
      </div>
    );
  }

  const performanceChartData = courseMarks.map((m) => ({
    name: m.student?.rollNumber || m.student?.user?.name,
    score: m.marksObtained,
    max: m.examination?.maxMarks || 100,
  }));

  return (
    <DashboardLayout
      title={`Faculty Workspace — ${dashboard?.faculty?.user?.name || ''}`}
      subtitle={`${dashboard?.faculty?.employeeId} • ${dashboard?.faculty?.department?.name}`}
      navItems={navItems}
      activeTab={activeTab}
      onTabChange={setActiveTab}
      unreadCount={notifications.filter((n) => !n.isRead).length}
      onNotificationClick={() => setActiveTab('notifications')}
    >
      {/* OVERVIEW */}
      {activeTab === 'overview' && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <StatCard
              title="Assigned Courses"
              value={dashboard?.totalCourses || 0}
              subtitle="Active this semester"
              icon={BookOpen}
              color="emerald"
            />
            <StatCard
              title="Enrolled Students"
              value={dashboard?.totalStudents || 0}
              subtitle="Across your courses"
              icon={Users}
              color="indigo"
            />
            <StatCard
              title="Examinations"
              value={exams.length}
              subtitle="Created assessments"
              icon={Award}
              color="amber"
            />
          </div>

          <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm">
            <h3 className="text-base font-bold text-slate-900 mb-4">Your Assigned Courses</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {(dashboard?.courses || []).map((c) => (
                <div key={c._id} className="p-4 rounded-xl border border-slate-200 bg-slate-50/50">
                  <div className="flex items-center justify-between">
                    <span className="px-2.5 py-1 rounded-lg bg-emerald-100 text-emerald-700 text-xs font-bold">
                      {c.code}
                    </span>
                    <span className="text-xs text-slate-500">Semester {c.semester}</span>
                  </div>
                  <h4 className="font-bold text-slate-900 mt-2">{c.title}</h4>
                  <p className="text-xs text-slate-500 mt-1">{c.description}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* ASSIGNED COURSES */}
      {activeTab === 'courses' && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {(dashboard?.courses || []).map((c) => (
            <div key={c._id} className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm">
              <span className="px-2.5 py-1 rounded-lg bg-emerald-100 text-emerald-700 text-xs font-bold">
                {c.code}
              </span>
              <h4 className="text-base font-bold text-slate-900 mt-2">{c.title}</h4>
              <p className="text-xs text-slate-500 mt-1">
                {c.department?.name} • Semester {c.semester} • {c.credits} Credits
              </p>
              <div className="mt-4 pt-3 border-t border-slate-100 flex gap-2">
                <button
                  onClick={() => {
                    setSelectedCourseId(c._id);
                    setActiveTab('attendance');
                  }}
                  className="flex-1 py-1.5 rounded-lg bg-emerald-50 text-emerald-700 text-xs font-semibold hover:bg-emerald-100"
                >
                  Mark Attendance
                </button>
                <button
                  onClick={() => {
                    setSelectedCourseId(c._id);
                    setActiveTab('marks');
                  }}
                  className="flex-1 py-1.5 rounded-lg bg-indigo-50 text-indigo-700 text-xs font-semibold hover:bg-indigo-100"
                >
                  Upload Marks
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* ENROLLED STUDENTS */}
      {activeTab === 'students' && (
        <div className="space-y-4">
          <div className="bg-white p-4 rounded-2xl border border-slate-200 flex items-center gap-3">
            <label className="text-sm font-semibold text-slate-700">Course:</label>
            <select
              value={selectedCourseId}
              onChange={(e) => setSelectedCourseId(e.target.value)}
              className="px-3.5 py-2 rounded-xl border border-slate-300 text-sm bg-white"
            >
              {(dashboard?.courses || []).map((c) => (
                <option key={c._id} value={c._id}>
                  {c.code} — {c.title}
                </option>
              ))}
            </select>
          </div>

          <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-sm">
            <table className="w-full text-sm text-left">
              <thead className="bg-slate-50 text-slate-600 border-b border-slate-200">
                <tr>
                  <th className="px-4 py-3">Roll Number</th>
                  <th className="px-4 py-3">Student Name</th>
                  <th className="px-4 py-3">Email</th>
                  <th className="px-4 py-3">Department</th>
                  <th className="px-4 py-3">Semester</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {enrolledForCourse.map((e) => (
                  <tr key={e._id}>
                    <td className="px-4 py-3 font-semibold text-emerald-600">
                      {e.student?.rollNumber}
                    </td>
                    <td className="px-4 py-3 font-medium">{e.student?.user?.name}</td>
                    <td className="px-4 py-3 text-slate-500">{e.student?.user?.email}</td>
                    <td className="px-4 py-3">{e.student?.department?.code}</td>
                    <td className="px-4 py-3">Sem {e.student?.semester}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* MARK ATTENDANCE */}
      {activeTab === 'attendance' && (
        <div className="space-y-4">
          <div className="bg-white p-4 rounded-2xl border border-slate-200 flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-3">
              <select
                value={selectedCourseId}
                onChange={(e) => setSelectedCourseId(e.target.value)}
                className="px-3.5 py-2 rounded-xl border border-slate-300 text-sm bg-white"
              >
                {(dashboard?.courses || []).map((c) => (
                  <option key={c._id} value={c._id}>
                    {c.code} — {c.title}
                  </option>
                ))}
              </select>
              <input
                type="date"
                value={attendanceDate}
                onChange={(e) => setAttendanceDate(e.target.value)}
                className="px-3.5 py-2 rounded-xl border border-slate-300 text-sm"
              />
            </div>
            <button
              onClick={saveBulkAttendance}
              className="inline-flex items-center gap-2 px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-semibold rounded-xl"
            >
              <Save className="w-4 h-4" /> Save Attendance
            </button>
          </div>

          <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-sm">
            <table className="w-full text-sm text-left">
              <thead className="bg-slate-50 text-slate-600 border-b border-slate-200">
                <tr>
                  <th className="px-4 py-3">Roll No</th>
                  <th className="px-4 py-3">Student Name</th>
                  <th className="px-4 py-3">Attendance Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {enrolledForCourse.map((e) => {
                  const current = attendanceMap[e.student._id] || 'present';
                  return (
                    <tr key={e._id}>
                      <td className="px-4 py-3 font-semibold">{e.student?.rollNumber}</td>
                      <td className="px-4 py-3">{e.student?.user?.name}</td>
                      <td className="px-4 py-3">
                        <div className="flex gap-2">
                          {['present', 'late', 'absent'].map((st) => (
                            <button
                              key={st}
                              type="button"
                              onClick={() =>
                                setAttendanceMap((prev) => ({ ...prev, [e.student._id]: st }))
                              }
                              className={`px-3 py-1 rounded-lg text-xs font-semibold capitalize border transition-colors ${
                                current === st
                                  ? st === 'present'
                                    ? 'bg-emerald-600 text-white border-emerald-600'
                                    : st === 'late'
                                    ? 'bg-amber-500 text-white border-amber-500'
                                    : 'bg-rose-600 text-white border-rose-600'
                                  : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
                              }`}
                            >
                              {st}
                            </button>
                          ))}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* UPLOAD MARKS */}
      {activeTab === 'marks' && (
        <div className="space-y-4">
          <div className="bg-white p-4 rounded-2xl border border-slate-200 flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-3">
              <select
                value={selectedCourseId}
                onChange={(e) => {
                  setSelectedCourseId(e.target.value);
                  setSelectedExamId('');
                }}
                className="px-3.5 py-2 rounded-xl border border-slate-300 text-sm bg-white"
              >
                {(dashboard?.courses || []).map((c) => (
                  <option key={c._id} value={c._id}>
                    {c.code} — {c.title}
                  </option>
                ))}
              </select>

              <select
                value={selectedExamId}
                onChange={(e) => setSelectedExamId(e.target.value)}
                className="px-3.5 py-2 rounded-xl border border-slate-300 text-sm bg-white"
              >
                <option value="">-- Select Examination --</option>
                {courseExams.map((ex) => (
                  <option key={ex._id} value={ex._id}>
                    {ex.title} (Max: {ex.maxMarks})
                  </option>
                ))}
              </select>
            </div>

            <div className="flex gap-2">
              <button
                onClick={() => setExamModal(true)}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-slate-800 hover:bg-slate-900 text-white text-sm font-semibold rounded-xl"
              >
                <Plus className="w-4 h-4" /> New Exam
              </button>
              <button
                onClick={saveBulkMarks}
                className="inline-flex items-center gap-1.5 px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-semibold rounded-xl"
              >
                <Save className="w-4 h-4" /> Upload Marks
              </button>
            </div>
          </div>

          <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-sm">
            <table className="w-full text-sm text-left">
              <thead className="bg-slate-50 text-slate-600 border-b border-slate-200">
                <tr>
                  <th className="px-4 py-3">Roll No</th>
                  <th className="px-4 py-3">Student Name</th>
                  <th className="px-4 py-3">Marks Obtained</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {enrolledForCourse.map((e) => (
                  <tr key={e._id}>
                    <td className="px-4 py-3 font-semibold">{e.student?.rollNumber}</td>
                    <td className="px-4 py-3">{e.student?.user?.name}</td>
                    <td className="px-4 py-3">
                      <input
                        type="number"
                        min={0}
                        placeholder="Enter marks"
                        value={marksMap[e.student._id] ?? ''}
                        onChange={(ev) =>
                          setMarksMap((prev) => ({ ...prev, [e.student._id]: ev.target.value }))
                        }
                        className="w-36 px-3 py-1.5 rounded-lg border border-slate-300 text-sm"
                      />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* STUDENT PERFORMANCE */}
      {activeTab === 'performance' && (
        <div className="space-y-6">
          <div className="bg-white p-4 rounded-2xl border border-slate-200 flex items-center gap-3">
            <label className="text-sm font-semibold text-slate-700">Course:</label>
            <select
              value={selectedCourseId}
              onChange={(e) => setSelectedCourseId(e.target.value)}
              className="px-3.5 py-2 rounded-xl border border-slate-300 text-sm bg-white"
            >
              {(dashboard?.courses || []).map((c) => (
                <option key={c._id} value={c._id}>
                  {c.code} — {c.title}
                </option>
              ))}
            </select>
          </div>

          <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm">
            <h3 className="text-base font-bold text-slate-900 mb-4">Student Score Distribution</h3>
            {performanceChartData.length > 0 ? (
              <div className="h-72">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={performanceChartData}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                    <XAxis dataKey="name" stroke="#64748b" fontSize={12} />
                    <YAxis stroke="#64748b" fontSize={12} />
                    <Tooltip />
                    <Bar dataKey="score" name="Marks Obtained" fill="#10b981" radius={[6, 6, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            ) : (
              <p className="text-sm text-slate-500">No marks uploaded for this course yet.</p>
            )}
          </div>
        </div>
      )}

      {/* NOTIFICATIONS */}
      {activeTab === 'notifications' && (
        <div className="space-y-3">
          {notifications.map((n) => (
            <div key={n._id} className="p-5 rounded-2xl bg-white border border-slate-200">
              <h4 className="font-bold text-slate-900">{n.title}</h4>
              <p className="text-sm text-slate-600 mt-1">{n.message}</p>
              <p className="text-xs text-slate-400 mt-2">
                {new Date(n.createdAt).toLocaleDateString()}
              </p>
            </div>
          ))}
        </div>
      )}

      {/* CREATE EXAM MODAL */}
      <Modal isOpen={examModal} onClose={() => setExamModal(false)} title="Create Examination">
        <form onSubmit={handleCreateExam} className="space-y-3">
          <input type="hidden" name="course" value={selectedCourseId} />
          <input
            name="title"
            required
            placeholder="Examination Title (e.g. Midterm 2)"
            className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm"
          />
          <div className="grid grid-cols-2 gap-3">
            <select
              name="examType"
              defaultValue="midterm"
              className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm bg-white"
            >
              <option value="midterm">Midterm</option>
              <option value="final">Final</option>
              <option value="quiz">Quiz</option>
              <option value="assignment">Assignment</option>
              <option value="practical">Practical</option>
            </select>
            <input
              name="examDate"
              type="date"
              required
              defaultValue={new Date().toISOString().slice(0, 10)}
              className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm"
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <input
              name="maxMarks"
              type="number"
              required
              defaultValue={100}
              placeholder="Max Marks"
              className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm"
            />
            <input
              name="passingMarks"
              type="number"
              required
              defaultValue={40}
              placeholder="Passing Marks"
              className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm"
            />
          </div>
          <button
            type="submit"
            className="w-full py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white font-semibold rounded-xl text-sm"
          >
            Create Examination
          </button>
        </form>
      </Modal>
    </DashboardLayout>
  );
}
