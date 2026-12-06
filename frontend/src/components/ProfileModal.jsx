import React, { useEffect, useRef, useState } from 'react';
import {
  X,
  User,
  Sun,
  Moon,
  Monitor,
  KeyRound,
  ShieldCheck,
  MailCheck,
  Laptop,
  Trash2,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import { useToast } from '../context/ToastContext';
import {
  changePasswordApi,
  setup2faApi,
  verify2faApi,
  requestEmailOtpApi,
  verifyEmailOtpApi,
  getSessionsApi,
  revokeSessionApi,
} from '../services/api';

const ProfileModal = ({ open, isOpen, onClose }) => {
  const modalOpen = open ?? isOpen ?? false;
  const dialogRef = useRef(null);
  const { user, updateUser, logout } = useAuth();
  const { theme, setTheme } = useTheme();
  const { showToast } = useToast();

  const [activeTab, setActiveTab] = useState('account');
  const [passwords, setPasswords] = useState({ currentPassword: '', newPassword: '', confirmPassword: '' });
  const [savingPwd, setSavingPwd] = useState(false);

  // 2FA state
  const [totpSetup, setTotpSetup] = useState(null);
  const [totpToken, setTotpToken] = useState('');
  const [totpBusy, setTotpBusy] = useState(false);

  // Email OTP state
  const [otpPreview, setOtpPreview] = useState('');
  const [otpCode, setOtpCode] = useState('');
  const [otpBusy, setOtpBusy] = useState(false);

  // Sessions state
  const [sessions, setSessions] = useState([]);
  const [loadingSessions, setLoadingSessions] = useState(false);

  useEffect(() => {
    const dlg = dialogRef.current;
    if (!dlg) return;
    if (modalOpen && !dlg.open) {
      dlg.showModal();
    } else if (!modalOpen && dlg.open) {
      dlg.close();
    }
  }, [modalOpen]);

  const loadSessions = async () => {
    setLoadingSessions(true);
    try {
      const res = await getSessionsApi();
      setSessions(res.data || []);
    } catch {
      // Ignore silent load errors
    } finally {
      setLoadingSessions(false);
    }
  };

  useEffect(() => {
    if (modalOpen && activeTab === 'sessions') {
      loadSessions();
    }
  }, [modalOpen, activeTab]);

  const handlePasswordSubmit = async (e) => {
    e.preventDefault();
    if (passwords.newPassword !== passwords.confirmPassword) {
      showToast('New passwords do not match', 'error');
      return;
    }
    setSavingPwd(true);
    try {
      await changePasswordApi({
        currentPassword: passwords.currentPassword,
        newPassword: passwords.newPassword,
      });
      showToast('Password updated successfully', 'success');
      setPasswords({ currentPassword: '', newPassword: '', confirmPassword: '' });
    } catch (err) {
      showToast(err.response?.data?.message || 'Failed to update password', 'error');
    } finally {
      setSavingPwd(false);
    }
  };

  const handleGenerate2fa = async () => {
    setTotpBusy(true);
    try {
      const res = await setup2faApi();
      setTotpSetup(res.data);
      showToast('2FA secret generated. Verify with your authenticator app.', 'info');
    } catch (err) {
      showToast(err.response?.data?.message || 'Failed to setup 2FA', 'error');
    } finally {
      setTotpBusy(false);
    }
  };

  const handleToggle2fa = async (enable) => {
    if (!totpToken || totpToken.length !== 6) {
      showToast('Enter a valid 6-digit code', 'error');
      return;
    }
    setTotpBusy(true);
    try {
      const res = await verify2faApi({ token: totpToken, enable });
      updateUser({ twoFactorEnabled: Boolean(res.data?.twoFactorEnabled) });
      setTotpToken('');
      if (!enable) setTotpSetup(null);
      showToast(res.data?.message || '2FA updated', 'success');
    } catch (err) {
      showToast(err.response?.data?.message || 'Invalid 2FA token', 'error');
    } finally {
      setTotpBusy(false);
    }
  };

  const handleRequestOtp = async () => {
    setOtpBusy(true);
    try {
      const res = await requestEmailOtpApi();
      setOtpPreview(res.data?.previewOtp || '');
      showToast(res.data?.message || 'OTP generated', 'info');
    } catch (err) {
      showToast(err.response?.data?.message || 'Failed to send OTP', 'error');
    } finally {
      setOtpBusy(false);
    }
  };

  const handleVerifyOtp = async (e) => {
    e.preventDefault();
    setOtpBusy(true);
    try {
      await verifyEmailOtpApi(otpCode);
      updateUser({ emailVerified: true });
      setOtpCode('');
      setOtpPreview('');
      showToast('Email verified successfully', 'success');
    } catch (err) {
      showToast(err.response?.data?.message || 'Invalid OTP', 'error');
    } finally {
      setOtpBusy(false);
    }
  };

  const handleRevokeSession = async (id) => {
    try {
      await revokeSessionApi(id);
      showToast('Session revoked', 'success');
      if (id === user?.sessionId) {
        onClose();
        logout();
      } else {
        loadSessions();
      }
    } catch (err) {
      showToast(err.response?.data?.message || 'Could not revoke session', 'error');
    }
  };

  return (
    <dialog
      ref={dialogRef}
      onClose={onClose}
      aria-labelledby="profile-modal-title"
      className="w-full max-w-2xl rounded-2xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 p-0 text-slate-800 dark:text-slate-100 shadow-2xl"
    >
      <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 px-6 py-4">
        <div className="flex items-center gap-2.5">
          <User className="h-5 w-5 text-sky-600 dark:text-sky-400" aria-hidden="true" />
          <h2 id="profile-modal-title" className="text-base font-bold">
            Account, Security & Sessions
          </h2>
        </div>
        <button
          type="button"
          onClick={() => onClose?.()}
          aria-label="Close modal"
          className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-slate-700 dark:hover:text-white"
        >
          <X className="h-4 w-4" aria-hidden="true" />
        </button>
      </div>

      <div className="flex border-b border-slate-200 dark:border-slate-800 px-6 gap-4 text-xs font-semibold">
        {[
          { id: 'account', label: 'Profile & Theme' },
          { id: 'security', label: '2FA & Email OTP' },
          { id: 'sessions', label: 'Active Sessions' },
        ].map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setActiveTab(tab.id)}
            className={`py-3 border-b-2 transition ${
              activeTab === tab.id
                ? 'border-sky-600 text-sky-600 dark:text-sky-400'
                : 'border-transparent text-slate-500 hover:text-slate-800 dark:hover:text-slate-200'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      <div className="p-6 max-h-[70vh] overflow-y-auto space-y-5 text-sm">
        {activeTab === 'account' && (
          <>
            <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/40 p-4 grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              <div>
                <div className="text-slate-500">Full Name</div>
                <div className="font-semibold text-slate-900 dark:text-white">{user?.name}</div>
              </div>
              <div>
                <div className="text-slate-500">Email</div>
                <div className="font-semibold text-slate-900 dark:text-white">{user?.email}</div>
              </div>
              <div>
                <div className="text-slate-500">Role & Department</div>
                <div className="font-semibold uppercase text-sky-600 dark:text-sky-400">
                  {user?.role} · {user?.department}
                </div>
              </div>
              <div>
                <div className="text-slate-500">Verification Status</div>
                <div className="flex flex-wrap gap-1.5 mt-0.5">
                  <span className={`px-2 py-0.5 rounded-full text-[11px] font-semibold ${user?.twoFactorEnabled ? 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-300' : 'bg-slate-200 dark:bg-slate-700 text-slate-600 dark:text-slate-300'}`}>
                    2FA: {user?.twoFactorEnabled ? 'Enabled' : 'Off'}
                  </span>
                  <span className={`px-2 py-0.5 rounded-full text-[11px] font-semibold ${user?.emailVerified ? 'bg-sky-500/15 text-sky-600 dark:text-sky-300' : 'bg-amber-500/15 text-amber-600 dark:text-amber-300'}`}>
                    Email: {user?.emailVerified ? 'Verified' : 'Unverified'}
                  </span>
                </div>
              </div>
            </div>

            <div>
              <div className="text-xs font-semibold uppercase tracking-wider text-slate-500 mb-2">
                Display Theme
              </div>
              <div className="grid grid-cols-3 gap-2">
                {[
                  { id: 'light', label: 'Light', Icon: Sun },
                  { id: 'dark', label: 'Dark', Icon: Moon },
                  { id: 'system', label: 'System', Icon: Monitor },
                ].map(({ id, label, Icon }) => (
                  <button
                    key={id}
                    type="button"
                    onClick={() => setTheme(id)}
                    className={`flex items-center justify-center gap-2 rounded-xl border py-2 text-xs font-semibold transition ${
                      theme === id
                        ? 'border-sky-500 bg-sky-50 dark:bg-sky-950/60 text-sky-700 dark:text-sky-300'
                        : 'border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800'
                    }`}
                  >
                    <Icon className="h-3.5 w-3.5" aria-hidden="true" />
                    {label}
                  </button>
                ))}
              </div>
            </div>

            <form onSubmit={handlePasswordSubmit} className="space-y-3 border-t border-slate-200 dark:border-slate-800 pt-4">
              <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-slate-500">
                <KeyRound className="h-3.5 w-3.5" aria-hidden="true" /> Change Password
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                <input
                  type="password"
                  required
                  placeholder="Current password"
                  value={passwords.currentPassword}
                  onChange={(e) => setPasswords({ ...passwords, currentPassword: e.target.value })}
                  className="rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-xs"
                />
                <input
                  type="password"
                  required
                  minLength={6}
                  placeholder="New password"
                  value={passwords.newPassword}
                  onChange={(e) => setPasswords({ ...passwords, newPassword: e.target.value })}
                  className="rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-xs"
                />
                <input
                  type="password"
                  required
                  minLength={6}
                  placeholder="Confirm new"
                  value={passwords.confirmPassword}
                  onChange={(e) => setPasswords({ ...passwords, confirmPassword: e.target.value })}
                  className="rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-xs"
                />
              </div>
              <button
                type="submit"
                disabled={savingPwd}
                className="rounded-lg bg-sky-600 px-4 py-2 text-xs font-semibold text-white hover:bg-sky-500 disabled:opacity-50"
              >
                {savingPwd ? 'Updating...' : 'Update Password'}
              </button>
            </form>
          </>
        )}

        {activeTab === 'security' && (
          <div className="space-y-5">
            <div className="rounded-xl border border-slate-200 dark:border-slate-800 p-4 space-y-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2 font-semibold text-slate-900 dark:text-white">
                  <ShieldCheck className="h-4 w-4 text-emerald-500" aria-hidden="true" />
                  Two-Factor Authentication (TOTP)
                </div>
                <span className="text-xs font-medium text-slate-500">
                  {user?.twoFactorEnabled ? 'Currently Active' : 'Not Enabled'}
                </span>
              </div>
              {!user?.twoFactorEnabled && !totpSetup && (
                <button
                  type="button"
                  disabled={totpBusy}
                  onClick={handleGenerate2fa}
                  className="rounded-lg bg-sky-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-sky-500"
                >
                  Setup Authenticator Secret
                </button>
              )}
              {totpSetup && (
                <div className="rounded-lg bg-slate-50 dark:bg-slate-950 p-3 border border-slate-200 dark:border-slate-800 text-xs space-y-1.5">
                  <div className="text-slate-500">Manual Base32 Secret Key:</div>
                  <code className="block font-mono text-sky-600 dark:text-sky-400 break-all">{totpSetup.secret}</code>
                  <div className="text-[11px] text-slate-400 break-all">{totpSetup.otpauthUri}</div>
                </div>
              )}
              {(totpSetup || user?.twoFactorEnabled) && (
                <div className="flex flex-wrap items-center gap-2">
                  <input
                    type="text"
                    inputMode="numeric"
                    maxLength={6}
                    value={totpToken}
                    onChange={(e) => setTotpToken(e.target.value.replace(/\D/g, '').slice(0, 6))}
                    placeholder="6-digit TOTP"
                    className="rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-xs w-36"
                  />
                  {!user?.twoFactorEnabled ? (
                    <button
                      type="button"
                      disabled={totpBusy}
                      onClick={() => handleToggle2fa(true)}
                      className="rounded-lg bg-emerald-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-emerald-500"
                    >
                      Verify & Enable 2FA
                    </button>
                  ) : (
                    <button
                      type="button"
                      disabled={totpBusy}
                      onClick={() => handleToggle2fa(false)}
                      className="rounded-lg bg-rose-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-rose-500"
                    >
                      Disable 2FA
                    </button>
                  )}
                </div>
              )}
            </div>

            <div className="rounded-xl border border-slate-200 dark:border-slate-800 p-4 space-y-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2 font-semibold text-slate-900 dark:text-white">
                  <MailCheck className="h-4 w-4 text-sky-500" aria-hidden="true" />
                  Email OTP Verification
                </div>
                <span className="text-xs font-medium text-slate-500">
                  {user?.emailVerified ? 'Verified' : 'Pending'}
                </span>
              </div>
              {!user?.emailVerified && (
                <>
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      disabled={otpBusy}
                      onClick={handleRequestOtp}
                      className="rounded-lg border border-sky-500/40 bg-sky-50 dark:bg-sky-950/40 px-3.5 py-2 text-xs font-semibold text-sky-700 dark:text-sky-300 hover:bg-sky-100"
                    >
                      Send Email OTP
                    </button>
                    {otpPreview && (
                      <span className="text-xs text-emerald-600 dark:text-emerald-400 font-mono">
                        Dev OTP Preview: {otpPreview}
                      </span>
                    )}
                  </div>
                  <form onSubmit={handleVerifyOtp} className="flex items-center gap-2">
                    <input
                      type="text"
                      maxLength={6}
                      required
                      value={otpCode}
                      onChange={(e) => setOtpCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
                      placeholder="Enter 6-digit OTP"
                      className="rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-xs w-40"
                    />
                    <button
                      type="submit"
                      disabled={otpBusy}
                      className="rounded-lg bg-sky-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-sky-500"
                    >
                      Verify Email
                    </button>
                  </form>
                </>
              )}
            </div>
          </div>
        )}

        {activeTab === 'sessions' && (
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                Active Device Sessions (Refresh Token Rotation)
              </span>
              <button type="button" onClick={loadSessions} className="text-xs text-sky-600 hover:underline">
                Refresh List
              </button>
            </div>
            {loadingSessions ? (
              <p className="text-xs text-slate-500">Loading active sessions...</p>
            ) : sessions.length === 0 ? (
              <p className="text-xs text-slate-500">No active recorded sessions.</p>
            ) : (
              <div className="space-y-2">
                {sessions.map((s) => (
                  <div
                    key={s._id}
                    className="flex items-center justify-between gap-3 rounded-xl border border-slate-200 dark:border-slate-800 p-3 text-xs"
                  >
                    <div className="flex items-start gap-2.5 min-w-0">
                      <Laptop className="h-4 w-4 text-sky-500 shrink-0 mt-0.5" aria-hidden="true" />
                      <div className="min-w-0">
                        <div className="font-semibold truncate">
                          {s.deviceLabel || 'Web Browser'}{' '}
                          {s._id === user?.sessionId && (
                            <span className="ml-1 rounded bg-emerald-500/15 px-1.5 py-0.5 text-[10px] text-emerald-600 dark:text-emerald-300">
                              Current
                            </span>
                          )}
                        </div>
                        <div className="text-[11px] text-slate-500 truncate">
                          IP: {s.ipAddress || 'localhost'} · Last active:{' '}
                          {new Date(s.lastActiveAt || s.createdAt).toLocaleString()}
                        </div>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleRevokeSession(s._id)}
                      className="flex items-center gap-1 rounded-lg border border-rose-500/30 px-2.5 py-1 text-[11px] font-semibold text-rose-600 dark:text-rose-400 hover:bg-rose-500/10 shrink-0"
                    >
                      <Trash2 className="h-3 w-3" aria-hidden="true" /> Revoke
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>
    </dialog>
  );
};

export default ProfileModal;
