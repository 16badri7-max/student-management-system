import { useState, useEffect } from 'react';
import { GraduationCap, Shield, BookOpen, UserCheck, ArrowRight, ArrowLeft, Loader2 } from 'lucide-react';
import toast from 'react-hot-toast';
import { useAuth } from '../context/AuthContext';
import api from '../api/axios';

const ROLE_TABS = [
  { id: 'student', label: 'Student', icon: BookOpen, email: 'student@sms.edu', password: 'Password@123' },
  { id: 'faculty', label: 'Faculty', icon: UserCheck, email: 'faculty@sms.edu', password: 'Password@123' },
  { id: 'admin', label: 'Admin', icon: Shield, email: 'admin@sms.edu', password: 'Password@123' },
];

export default function AuthPage() {
  const { login, registerStudent } = useAuth();
  const [mode, setMode] = useState('login'); // 'login' | 'register'
  const [selectedRole, setSelectedRole] = useState('student');
  const [departments, setDepartments] = useState([]);
  const [submitting, setSubmitting] = useState(false);

  const [loginForm, setLoginForm] = useState({
    email: ROLE_TABS[0].email,
    password: ROLE_TABS[0].password,
  });
  const [regForm, setRegForm] = useState({
    name: '',
    email: '',
    password: '',
    rollNumber: '',
    department: '',
    semester: 1,
    phone: '',
  });

  useEffect(() => {
    api
      .get('/departments')
      .then(({ data }) => {
        const list = data.data || [];
        setDepartments(list);
        if (list.length > 0) {
          setRegForm((prev) => ({ ...prev, department: prev.department || list[0]._id }));
        }
      })
      .catch(() => {});
  }, []);

  const handleLogin = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      await login(loginForm.email, loginForm.password, selectedRole);
      toast.success(`Welcome back!`);
    } catch (err) {
      const msg = !err.response
        ? 'Unable to reach the server. Please check your connection or API configuration.'
        : err.response?.data?.message || 'Login failed';
      toast.error(msg);
    } finally {
      setSubmitting(false);
    }
  };

  const handleRegister = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      await registerStudent({
        ...regForm,
        semester: Number(regForm.semester),
      });
      toast.success('Student account created!');
    } catch (err) {
      const msg = !err.response
        ? 'Unable to reach the server. Please check your connection or API configuration.'
        : err.response?.data?.message || 'Registration failed';
      toast.error(msg);
    } finally {
      setSubmitting(false);
    }
  };

  const fillDemo = (roleObj) => {
    setSelectedRole(roleObj.id);
    setMode('login');
    setLoginForm({ email: roleObj.email, password: roleObj.password });
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-indigo-950 to-slate-900 flex items-center justify-center p-4">
      <div className="max-w-5xl w-full grid lg:grid-cols-2 bg-white rounded-3xl shadow-2xl overflow-hidden">
        {/* Left Hero Panel */}
        <div className="bg-gradient-to-br from-indigo-600 to-indigo-800 text-white p-8 sm:p-10 flex flex-col justify-between">
          <div>
            <div className="flex items-center gap-3 mb-8">
              <div className="p-2.5 bg-white/15 rounded-xl backdrop-blur">
                <GraduationCap className="w-7 h-7" />
              </div>
              <div>
                <h1 className="text-xl font-bold tracking-tight">EduPulse SMS</h1>
                <p className="text-xs text-indigo-200">Academic Operations Platform</p>
              </div>
            </div>

            <h2 className="text-3xl font-extrabold leading-tight mb-4">
              Unified Portal for Students, Faculty & Administration
            </h2>
            <p className="text-indigo-100 text-sm leading-relaxed">
              Manage enrollments, real-time attendance, examination marks, semester GPA analytics,
              and institutional reporting in one full-stack workspace.
            </p>
          </div>

          <div className="mt-8 pt-6 border-t border-white/20">
            <p className="text-xs font-semibold uppercase tracking-wider text-indigo-200 mb-3">
              Quick Demo Credentials (Password: Password@123)
            </p>
            <div className="grid grid-cols-3 gap-2">
              {ROLE_TABS.map((r) => (
                <button
                  key={r.id}
                  type="button"
                  onClick={() => fillDemo(r)}
                  className="px-3 py-2 rounded-xl bg-white/10 hover:bg-white/20 text-left transition-colors"
                >
                  <span className="block text-xs font-semibold">{r.label}</span>
                  <span className="block text-[10px] text-indigo-200 truncate">{r.email}</span>
                  <span className="block text-[10px] text-indigo-100/90 truncate">Pass: {r.password}</span>
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Right Auth Panel */}
        <div className="p-8 sm:p-10 flex flex-col justify-center">
          <div className="flex items-center justify-between mb-6">
            <h3 className="text-2xl font-bold text-slate-900">
              {mode === 'login' ? 'Sign In' : 'Student Registration'}
            </h3>
            <button
              type="button"
              onClick={() => setMode(mode === 'login' ? 'register' : 'login')}
              className="text-sm font-semibold text-indigo-600 hover:text-indigo-700"
            >
              {mode === 'login' ? 'New Student? Register' : 'Already registered? Sign In'}
            </button>
          </div>

          {mode === 'login' ? (
            <>
              <div className="grid grid-cols-3 gap-2 p-1 bg-slate-100 rounded-xl mb-6">
                {ROLE_TABS.map((r) => {
                  const Icon = r.icon;
                  const active = selectedRole === r.id;
                  return (
                    <button
                      key={r.id}
                      type="button"
                      onClick={() => fillDemo(r)}
                      className={`flex items-center justify-center gap-1.5 py-2 rounded-lg text-sm font-semibold transition-all ${
                        active
                          ? 'bg-white text-indigo-600 shadow-sm'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      <Icon className="w-4 h-4" />
                      {r.label}
                    </button>
                  );
                })}
              </div>

              <form onSubmit={handleLogin} className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">
                    Email Address
                  </label>
                  <input
                    type="email"
                    required
                    value={loginForm.email}
                    onChange={(e) => setLoginForm({ ...loginForm, email: e.target.value })}
                    placeholder={`${selectedRole}@sms.edu`}
                    className="w-full px-4 py-2.5 rounded-xl border border-slate-300 focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 outline-none text-sm"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">Password</label>
                  <input
                    type="password"
                    required
                    value={loginForm.password}
                    onChange={(e) => setLoginForm({ ...loginForm, password: e.target.value })}
                    placeholder="••••••••"
                    className="w-full px-4 py-2.5 rounded-xl border border-slate-300 focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 outline-none text-sm"
                  />
                </div>
                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full py-3 px-4 bg-indigo-600 hover:bg-indigo-700 text-white font-semibold rounded-xl shadow-sm flex items-center justify-center gap-2 transition-colors disabled:opacity-60"
                >
                  {submitting ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <>
                      Sign In as {selectedRole.charAt(0).toUpperCase() + selectedRole.slice(1)}
                      <ArrowRight className="w-4 h-4" />
                    </>
                  )}
                </button>
              </form>
            </>
          ) : (
            <form onSubmit={handleRegister} className="space-y-3.5">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Full Name</label>
                  <input
                    type="text"
                    required
                    value={regForm.name}
                    onChange={(e) => setRegForm({ ...regForm, name: e.target.value })}
                    placeholder="Alex Rivera"
                    className="w-full px-3.5 py-2 rounded-xl border border-slate-300 focus:ring-2 focus:ring-indigo-500 outline-none text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Roll Number</label>
                  <input
                    type="text"
                    required
                    value={regForm.rollNumber}
                    onChange={(e) => setRegForm({ ...regForm, rollNumber: e.target.value })}
                    placeholder="CSE2026105"
                    className="w-full px-3.5 py-2 rounded-xl border border-slate-300 focus:ring-2 focus:ring-indigo-500 outline-none text-sm"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Email Address</label>
                <input
                  type="email"
                  required
                  value={regForm.email}
                  onChange={(e) => setRegForm({ ...regForm, email: e.target.value })}
                  placeholder="student@sms.edu"
                  className="w-full px-3.5 py-2 rounded-xl border border-slate-300 focus:ring-2 focus:ring-indigo-500 outline-none text-sm"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Department</label>
                  <select
                    required
                    value={regForm.department}
                    onChange={(e) => setRegForm({ ...regForm, department: e.target.value })}
                    className="w-full px-3.5 py-2 rounded-xl border border-slate-300 focus:ring-2 focus:ring-indigo-500 outline-none text-sm bg-white"
                  >
                    {departments.map((d) => (
                      <option key={d._id} value={d._id}>
                        {d.name} ({d.code})
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Semester</label>
                  <select
                    value={regForm.semester}
                    onChange={(e) => setRegForm({ ...regForm, semester: e.target.value })}
                    className="w-full px-3.5 py-2 rounded-xl border border-slate-300 focus:ring-2 focus:ring-indigo-500 outline-none text-sm bg-white"
                  >
                    {[1, 2, 3, 4, 5, 6, 7, 8].map((s) => (
                      <option key={s} value={s}>
                        Semester {s}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Phone</label>
                  <input
                    type="text"
                    value={regForm.phone}
                    onChange={(e) => setRegForm({ ...regForm, phone: e.target.value })}
                    placeholder="+1-555-0199"
                    className="w-full px-3.5 py-2 rounded-xl border border-slate-300 focus:ring-2 focus:ring-indigo-500 outline-none text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Password</label>
                  <input
                    type="password"
                    required
                    minLength={6}
                    value={regForm.password}
                    onChange={(e) => setRegForm({ ...regForm, password: e.target.value })}
                    placeholder="Min 6 characters"
                    className="w-full px-3.5 py-2 rounded-xl border border-slate-300 focus:ring-2 focus:ring-indigo-500 outline-none text-sm"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="w-full py-3 px-4 bg-indigo-600 hover:bg-indigo-700 text-white font-semibold rounded-xl shadow-sm flex items-center justify-center gap-2 transition-colors disabled:opacity-60"
              >
                {submitting ? <Loader2 className="w-4 h-4 animate-spin" /> : 'Create Student Account'}
              </button>
              <button
                type="button"
                onClick={() => setMode('login')}
                className="w-full py-2.5 px-4 border border-slate-300 hover:bg-slate-50 text-slate-700 font-semibold rounded-xl flex items-center justify-center gap-2 transition-colors text-sm"
              >
                <ArrowLeft className="w-4 h-4" />
                Back to Sign In
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
