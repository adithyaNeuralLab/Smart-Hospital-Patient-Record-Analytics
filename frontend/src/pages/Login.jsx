import React, { useState, useEffect, useId } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { BLOOD_GROUPS, GENDERS } from '../constants/hospitalData';
import { isValidEmail } from '../utils/validators';
import {
  Stethoscope,
  Lock,
  Mail,
  ShieldAlert,
  ArrowRight,
  Database,
  Eye,
  EyeOff,
  UserPlus,
  LogIn,
} from 'lucide-react';

const Login = () => {
  const location = useLocation();
  const [mode, setMode] = useState(location.pathname === '/register' ? 'register' : 'login');

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);

  // Patient registration fields
  const [fullName, setFullName] = useState('');
  const [age, setAge] = useState('28');
  const [gender, setGender] = useState('Male');
  const [bloodGroup, setBloodGroup] = useState('O+');
  const [phone, setPhone] = useState('');
  const [city, setCity] = useState('Mumbai');

  const [touched, setTouched] = useState({});
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const { login, register } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const baseId = useId();

  useEffect(() => {
    document.title = mode === 'login' ? 'Sign In | Smart Hospital' : 'Patient Sign Up | Smart Hospital';
  }, [mode]);

  const emailError = touched.email && email && !isValidEmail(email) ? 'Please enter a valid email address.' : '';
  const passwordError =
    touched.password && mode === 'register' && password.length > 0 && password.length < 6
      ? 'Password must be at least 6 characters.'
      : '';

  const handleSubmit = async (e) => {
    e.preventDefault();
    setTouched({ email: true, password: true });
    setError('');

    if (!isValidEmail(email)) {
      setError('Please enter a valid email address.');
      return;
    }

    if (mode === 'register' && password.length < 6) {
      setError('Password must be at least 6 characters long.');
      return;
    }

    setLoading(true);
    try {
      if (mode === 'login') {
        await login(email, password);
        showToast('Signed in to Hospital System successfully!', 'success');
      } else {
        await register({
          name: fullName,
          email,
          password,
          age: Number(age) || 30,
          gender,
          bloodGroup,
          phone,
          city,
        });
        showToast('Patient account created! Welcome to Smart Hospital.', 'success');
      }
      navigate('/');
    } catch (err) {
      setError(err.message || 'Authentication failed. Please verify your details.');
      setLoading(false);
    }
  };

  const fillDemo = (demoEmail, demoPassword) => {
    setMode('login');
    setEmail(demoEmail);
    setPassword(demoPassword);
    setError('');
  };

  return (
    <div className="min-h-screen bg-slate-950 flex items-center justify-center p-4 bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-slate-800 via-slate-950 to-black">
      <main className="w-full max-w-md">
        <div className="text-center mb-6">
          <div className="inline-flex h-16 w-16 items-center justify-center rounded-2xl bg-hospital-600 text-white shadow-xl shadow-hospital-600/30 mb-3">
            <Stethoscope className="h-8 w-8" aria-hidden="true" />
          </div>
          <h1 className="text-2xl font-bold text-white tracking-tight">Smart Hospital Portal</h1>
          <div className="inline-flex items-center gap-1.5 mt-1.5 rounded-full bg-emerald-950/70 px-3 py-0.5 text-[11px] text-emerald-300 border border-emerald-800/50">
            <Database className="h-3 w-3" aria-hidden="true" />
            <span>Patient Records & Real-Time Analytics</span>
          </div>
        </div>

        <div className="rounded-2xl border border-slate-800 bg-slate-900/90 p-6 sm:p-8 shadow-2xl backdrop-blur-xl">
          {/* Mode Tabs */}
          <div className="grid grid-cols-2 gap-2 rounded-xl bg-slate-800/80 p-1 mb-6" role="tablist">
            <button
              type="button"
              role="tab"
              aria-selected={mode === 'login'}
              onClick={() => { setMode('login'); setError(''); }}
              className={`flex items-center justify-center gap-1.5 rounded-lg py-2 text-xs font-semibold transition-all ${
                mode === 'login' ? 'bg-hospital-600 text-white shadow' : 'text-slate-400 hover:text-white'
              }`}
            >
              <LogIn className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Sign In</span>
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={mode === 'register'}
              onClick={() => { setMode('register'); setError(''); }}
              className={`flex items-center justify-center gap-1.5 rounded-lg py-2 text-xs font-semibold transition-all ${
                mode === 'register' ? 'bg-hospital-600 text-white shadow' : 'text-slate-400 hover:text-white'
              }`}
            >
              <UserPlus className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Patient Sign Up</span>
            </button>
          </div>

          {error && (
            <div role="alert" className="mb-5 flex items-center gap-2 rounded-xl bg-rose-500/10 p-3.5 text-xs text-rose-300 border border-rose-500/30">
              <ShieldAlert className="h-4 w-4 shrink-0 text-rose-400" aria-hidden="true" />
              <span>{error}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4" noValidate>
            {mode === 'register' && (
              <>
                <div>
                  <label htmlFor={`${baseId}-name`} className="block text-xs font-medium text-slate-300 mb-1">
                    Full Name *
                  </label>
                  <input
                    id={`${baseId}-name`}
                    type="text"
                    required
                    autoComplete="name"
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="e.g. Aarav Sharma"
                    className="w-full rounded-xl border border-slate-700 bg-slate-800/80 px-3.5 py-2.5 text-xs text-white placeholder-slate-500"
                  />
                </div>

                <div className="grid grid-cols-3 gap-3">
                  <div>
                    <label htmlFor={`${baseId}-age`} className="block text-xs font-medium text-slate-300 mb-1">
                      Age
                    </label>
                    <input
                      id={`${baseId}-age`}
                      type="number"
                      min={0}
                      max={130}
                      value={age}
                      onChange={(e) => setAge(e.target.value)}
                      className="w-full rounded-xl border border-slate-700 bg-slate-800/80 px-3 py-2 text-xs text-white"
                    />
                  </div>
                  <div>
                    <label htmlFor={`${baseId}-gender`} className="block text-xs font-medium text-slate-300 mb-1">
                      Gender
                    </label>
                    <select
                      id={`${baseId}-gender`}
                      value={gender}
                      onChange={(e) => setGender(e.target.value)}
                      className="w-full rounded-xl border border-slate-700 bg-slate-800/80 px-2.5 py-2 text-xs text-white"
                    >
                      {GENDERS.map((g) => (
                        <option key={g} value={g}>{g}</option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label htmlFor={`${baseId}-bg`} className="block text-xs font-medium text-slate-300 mb-1">
                      Blood
                    </label>
                    <select
                      id={`${baseId}-bg`}
                      value={bloodGroup}
                      onChange={(e) => setBloodGroup(e.target.value)}
                      className="w-full rounded-xl border border-slate-700 bg-slate-800/80 px-2.5 py-2 text-xs text-white"
                    >
                      {BLOOD_GROUPS.map((b) => (
                        <option key={b} value={b}>{b}</option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label htmlFor={`${baseId}-phone`} className="block text-xs font-medium text-slate-300 mb-1">
                      Phone
                    </label>
                    <input
                      id={`${baseId}-phone`}
                      type="tel"
                      autoComplete="tel"
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      placeholder="9820012345"
                      className="w-full rounded-xl border border-slate-700 bg-slate-800/80 px-3 py-2 text-xs text-white placeholder-slate-500"
                    />
                  </div>
                  <div>
                    <label htmlFor={`${baseId}-city`} className="block text-xs font-medium text-slate-300 mb-1">
                      City
                    </label>
                    <input
                      id={`${baseId}-city`}
                      type="text"
                      value={city}
                      onChange={(e) => setCity(e.target.value)}
                      className="w-full rounded-xl border border-slate-700 bg-slate-800/80 px-3 py-2 text-xs text-white"
                    />
                  </div>
                </div>
              </>
            )}

            <div>
              <label htmlFor={`${baseId}-email`} className="block text-xs font-medium text-slate-300 mb-1.5">
                Email Address *
              </label>
              <div className="relative">
                <Mail className="absolute left-3.5 top-3 h-4 w-4 text-slate-500" aria-hidden="true" />
                <input
                  id={`${baseId}-email`}
                  type="email"
                  required
                  autoComplete="email"
                  autoCapitalize="none"
                  spellCheck={false}
                  aria-invalid={Boolean(emailError)}
                  aria-describedby={emailError ? `${baseId}-email-err` : undefined}
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  onBlur={() => setTouched((t) => ({ ...t, email: true }))}
                  className="w-full rounded-xl border border-slate-700 bg-slate-800/80 pl-10 pr-4 py-2.5 text-xs text-white placeholder-slate-500"
                  placeholder="name@smarthospital.com"
                />
              </div>
              {emailError && (
                <p id={`${baseId}-email-err`} className="mt-1 text-[11px] text-rose-400">
                  {emailError}
                </p>
              )}
            </div>

            <div>
              <label htmlFor={`${baseId}-password`} className="block text-xs font-medium text-slate-300 mb-1.5">
                Password *
              </label>
              <div className="relative">
                <Lock className="absolute left-3.5 top-3 h-4 w-4 text-slate-500" aria-hidden="true" />
                <input
                  id={`${baseId}-password`}
                  type={showPassword ? 'text' : 'password'}
                  required
                  autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
                  aria-invalid={Boolean(passwordError)}
                  aria-describedby={passwordError ? `${baseId}-pw-err` : undefined}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  onBlur={() => setTouched((t) => ({ ...t, password: true }))}
                  className="w-full rounded-xl border border-slate-700 bg-slate-800/80 pl-10 pr-10 py-2.5 text-xs text-white placeholder-slate-500"
                  placeholder="••••••••"
                />
                <button
                  type="button"
                  aria-pressed={showPassword}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  onClick={() => setShowPassword((v) => !v)}
                  className="absolute right-3 top-2.5 text-slate-400 hover:text-white p-0.5"
                >
                  {showPassword ? <EyeOff className="h-4 w-4" aria-hidden="true" /> : <Eye className="h-4 w-4" aria-hidden="true" />}
                </button>
              </div>
              {passwordError && (
                <p id={`${baseId}-pw-err`} className="mt-1 text-[11px] text-rose-400">
                  {passwordError}
                </p>
              )}
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full flex items-center justify-center gap-2 rounded-xl bg-hospital-600 py-3 text-xs font-semibold text-white hover:bg-hospital-500 transition-all shadow-lg shadow-hospital-600/20 disabled:opacity-50 mt-2"
            >
              {loading ? (
                'Authenticating...'
              ) : (
                <>
                  <span>{mode === 'login' ? 'Sign In to Hospital System' : 'Create Patient Account'}</span>
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </>
              )}
            </button>
          </form>

          {/* Demo Role Quick-Fill Helpers */}
          {mode === 'login' && (
            <div className="mt-6 pt-4 border-t border-slate-800">
              <p className="text-[11px] font-medium text-slate-400 text-center mb-2">
                Demo Quick-Fill Accounts (Local Seed)
              </p>
              <div className="grid grid-cols-3 gap-2">
                <button
                  type="button"
                  onClick={() => fillDemo('admin@smarthospital.com', 'admin123')}
                  className="rounded-lg border border-slate-700 bg-slate-800/70 py-1.5 text-[11px] font-semibold text-purple-300 hover:bg-slate-800 transition-colors"
                >
                  Admin
                </button>
                <button
                  type="button"
                  onClick={() => fillDemo('doctor@smarthospital.com', 'doctor123')}
                  className="rounded-lg border border-slate-700 bg-slate-800/70 py-1.5 text-[11px] font-semibold text-emerald-300 hover:bg-slate-800 transition-colors"
                >
                  Doctor
                </button>
                <button
                  type="button"
                  onClick={() => fillDemo('patient@smarthospital.com', 'patient123')}
                  className="rounded-lg border border-slate-700 bg-slate-800/70 py-1.5 text-[11px] font-semibold text-sky-300 hover:bg-slate-800 transition-colors"
                >
                  Patient
                </button>
              </div>
            </div>
          )}
        </div>
      </main>
    </div>
  );
};

export default Login;
