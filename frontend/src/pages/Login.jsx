import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Activity, Eye, EyeOff, ShieldCheck, Lock, UserPlus, LogIn, KeyRound } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';

const Login = () => {
  const { login, register, loading } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [mode, setMode] = useState('login'); // 'login' | 'register'
  const [requiresTwoFactor, setRequiresTwoFactor] = useState(false);
  const [totpCode, setTotpCode] = useState('');

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [name, setName] = useState('');
  const [formError, setFormError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setFormError('');
    try {
      if (mode === 'login') {
        const res = await login(email, password, requiresTwoFactor ? totpCode : undefined);
        if (res?.requiresTwoFactor) {
          setRequiresTwoFactor(true);
          showToast(res.message || 'Enter your 6-digit authenticator code', 'info');
          return;
        }
        showToast(`Welcome back, ${res.name}`, 'success');
        navigate(res.role === 'patient' ? '/portal' : '/', { replace: true });
      } else {
        const res = await register({ name, email, password });
        showToast(`Account created for ${res.name}`, 'success');
        navigate('/portal', { replace: true });
      }
    } catch (err) {
      setFormError(err.message || 'Authentication failed');
    }
  };

  const quickFill = (demoEmail, demoPass) => {
    setMode('login');
    setRequiresTwoFactor(false);
    setTotpCode('');
    setFormError('');
    setEmail(demoEmail);
    setPassword(demoPass);
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-slate-950 via-slate-900 to-sky-950 px-4 py-10 text-slate-100">
      <div className="w-full max-w-md rounded-2xl border border-slate-800 bg-slate-900/90 p-7 shadow-2xl backdrop-blur">
        <div className="mb-6 flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-gradient-to-br from-sky-500 to-cyan-500 text-white shadow-lg shadow-sky-500/25">
            <Activity className="h-6 w-6" aria-hidden="true" />
          </div>
          <div>
            <h1 className="text-xl font-bold tracking-tight text-white">Smart Hospital HIMS</h1>
            <p className="text-xs text-slate-400">AI-Assisted Clinical Records & Big Data Analytics</p>
          </div>
        </div>

        <div className="mb-5 grid grid-cols-2 rounded-xl bg-slate-950/70 p-1 border border-slate-800" role="tablist">
          <button
            type="button"
            role="tab"
            aria-selected={mode === 'login'}
            onClick={() => {
              setMode('login');
              setFormError('');
            }}
            className={`flex items-center justify-center gap-1.5 rounded-lg py-2 text-xs font-semibold transition ${
              mode === 'login' ? 'bg-sky-600 text-white shadow' : 'text-slate-400 hover:text-white'
            }`}
          >
            <LogIn className="h-3.5 w-3.5" aria-hidden="true" /> Sign In
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={mode === 'register'}
            onClick={() => {
              setMode('register');
              setRequiresTwoFactor(false);
              setFormError('');
            }}
            className={`flex items-center justify-center gap-1.5 rounded-lg py-2 text-xs font-semibold transition ${
              mode === 'register' ? 'bg-sky-600 text-white shadow' : 'text-slate-400 hover:text-white'
            }`}
          >
            <UserPlus className="h-3.5 w-3.5" aria-hidden="true" /> Patient Sign Up
          </button>
        </div>

        {formError && (
          <div role="alert" className="mb-4 rounded-xl border border-rose-500/40 bg-rose-950/50 px-3.5 py-2.5 text-xs text-rose-200">
            {formError}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          {mode === 'register' && (
            <div>
              <label htmlFor="auth-name" className="block text-xs font-medium text-slate-300 mb-1">
                Full Name
              </label>
              <input
                id="auth-name"
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Aarav Sharma"
                className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2.5 text-sm text-white placeholder-slate-500 focus:border-sky-500 focus:outline-none"
              />
            </div>
          )}

          {!requiresTwoFactor ? (
            <>
              <div>
                <label htmlFor="auth-email" className="block text-xs font-medium text-slate-300 mb-1">
                  Email Address
                </label>
                <input
                  id="auth-email"
                  type="email"
                  required
                  autoComplete="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="doctor@smarthospital.com"
                  className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2.5 text-sm text-white placeholder-slate-500 focus:border-sky-500 focus:outline-none"
                />
              </div>

              <div>
                <label htmlFor="auth-password" className="block text-xs font-medium text-slate-300 mb-1">
                  Password
                </label>
                <div className="relative">
                  <input
                    id="auth-password"
                    type={showPassword ? 'text' : 'password'}
                    required
                    minLength={6}
                    autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Enter password"
                    className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2.5 pr-10 text-sm text-white placeholder-slate-500 focus:border-sky-500 focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    aria-pressed={showPassword}
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                    className="absolute inset-y-0 right-2.5 flex items-center text-slate-400 hover:text-white"
                  >
                    {showPassword ? <EyeOff className="h-4 w-4" aria-hidden="true" /> : <Eye className="h-4 w-4" aria-hidden="true" />}
                  </button>
                </div>
              </div>
            </>
          ) : (
            <div className="rounded-xl border border-sky-500/30 bg-sky-950/30 p-4 space-y-3">
              <div className="flex items-center gap-2 text-xs font-semibold text-sky-300">
                <KeyRound className="h-4 w-4" aria-hidden="true" />
                Two-Factor Authentication Required
              </div>
              <p className="text-xs text-slate-400">
                Enter the 6-digit verification code from your authenticator app for <span className="text-slate-200">{email}</span>.
              </p>
              <div>
                <label htmlFor="auth-totp" className="block text-xs font-medium text-slate-300 mb-1">
                  6-Digit Authenticator Code
                </label>
                <input
                  id="auth-totp"
                  type="text"
                  inputMode="numeric"
                  pattern="[0-9]{6}"
                  maxLength={6}
                  required
                  value={totpCode}
                  onChange={(e) => setTotpCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
                  placeholder="123456"
                  className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2.5 text-center text-lg tracking-widest text-white focus:border-sky-500 focus:outline-none"
                />
              </div>
              <button
                type="button"
                onClick={() => {
                  setRequiresTwoFactor(false);
                  setTotpCode('');
                }}
                className="text-xs text-slate-400 hover:text-white underline"
              >
                Use different account
              </button>
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-sky-600 to-cyan-600 py-2.5 text-sm font-semibold text-white shadow-lg shadow-sky-600/20 hover:from-sky-500 hover:to-cyan-500 disabled:opacity-50 transition"
          >
            <Lock className="h-4 w-4" aria-hidden="true" />
            {loading
              ? 'Authenticating...'
              : requiresTwoFactor
              ? 'Verify 2FA & Sign In'
              : mode === 'login'
              ? 'Sign In'
              : 'Create Patient Account'}
          </button>
        </form>

        {mode === 'login' && !requiresTwoFactor && (
          <div className="mt-6 border-t border-slate-800 pt-4">
            <div className="mb-2.5 flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
              <ShieldCheck className="h-3.5 w-3.5 text-emerald-400" aria-hidden="true" /> Demo Quick-Fill Credentials
            </div>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => quickFill('superadmin@smarthospital.com', 'superadmin123')}
                className="rounded-lg border border-slate-700 bg-slate-800/70 px-2.5 py-1.5 text-left text-xs hover:border-sky-500 transition"
              >
                <div className="font-semibold text-amber-300">Super Admin</div>
                <div className="text-[10px] text-slate-400 truncate">Multi-branch HQ</div>
              </button>
              <button
                type="button"
                onClick={() => quickFill('admin@smarthospital.com', 'admin123')}
                aria-label="Admin"
                className="rounded-lg border border-slate-700 bg-slate-800/70 px-2.5 py-1.5 text-left text-xs hover:border-sky-500 transition"
              >
                <div className="font-semibold text-sky-300">Hospital Admin</div>
                <div className="text-[10px] text-slate-400 truncate">admin@smarthospital</div>
              </button>
              <button
                type="button"
                onClick={() => quickFill('doctor@smarthospital.com', 'doctor123')}
                className="rounded-lg border border-slate-700 bg-slate-800/70 px-2.5 py-1.5 text-left text-xs hover:border-sky-500 transition"
              >
                <div className="font-semibold text-emerald-300">Clinician</div>
                <div className="text-[10px] text-slate-400 truncate">Dr. Sunita Rao</div>
              </button>
              <button
                type="button"
                onClick={() => quickFill('patient@smarthospital.com', 'patient123')}
                className="rounded-lg border border-slate-700 bg-slate-800/70 px-2.5 py-1.5 text-left text-xs hover:border-sky-500 transition"
              >
                <div className="font-semibold text-purple-300">Patient Portal</div>
                <div className="text-[10px] text-slate-400 truncate">Aarav Sharma</div>
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default Login;
