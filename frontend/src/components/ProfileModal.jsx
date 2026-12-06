import React, { useState, useId } from 'react';
import Modal from './Modal';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import { useToast } from '../context/ToastContext';
import { changePasswordApi } from '../services/api';
import { Monitor, Sun, Moon, Eye, EyeOff, KeyRound, ShieldCheck } from 'lucide-react';

const ProfileModal = ({ isOpen, onClose }) => {
  const { user } = useAuth();
  const { theme, setTheme, systemDark } = useTheme();
  const { showToast } = useToast();

  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [showCurrent, setShowCurrent] = useState(false);
  const [showNew, setShowNew] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const curId = useId();
  const newId = useId();

  const handlePasswordSubmit = async (e) => {
    e.preventDefault();
    setError('');
    if (newPassword.length < 6) {
      setError('New password must be at least 6 characters.');
      return;
    }

    setSaving(true);
    try {
      await changePasswordApi({ currentPassword, newPassword });
      showToast('Password updated successfully!', 'success');
      setCurrentPassword('');
      setNewPassword('');
      setSaving(false);
    } catch (err) {
      setSaving(false);
      setError(err.response?.data?.message || 'Failed to update password');
    }
  };

  return (
    <Modal isOpen={isOpen} onClose={onClose} title="Account & Appearance Settings" maxWidth="max-w-lg">
      <div className="space-y-6">
        {/* Account Overview */}
        <div className="flex items-center justify-between rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/60 p-4">
          <div>
            <p className="text-sm font-bold text-slate-900 dark:text-white">{user?.name}</p>
            <p className="text-xs text-slate-500 dark:text-slate-400">{user?.email}</p>
            <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
              Department: {user?.department || 'General'}
            </p>
          </div>
          <span className="inline-flex items-center gap-1 rounded-full bg-hospital-100 dark:bg-hospital-900/60 px-3 py-1 text-xs font-bold text-hospital-700 dark:text-hospital-300">
            <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
            {user?.role?.toUpperCase()}
          </span>
        </div>

        {/* 3-State Theme Selector */}
        <fieldset className="space-y-2">
          <legend className="text-xs font-bold text-slate-700 dark:text-slate-200">
            Color Scheme Preference
          </legend>
          <div className="grid grid-cols-3 gap-2">
            {[
              { value: 'system', label: `System (${systemDark ? 'Dark' : 'Light'})`, icon: Monitor },
              { value: 'light', label: 'Light', icon: Sun },
              { value: 'dark', label: 'Dark', icon: Moon },
            ].map((opt) => {
              const Icon = opt.icon;
              const active = theme === opt.value;
              return (
                <button
                  key={opt.value}
                  type="button"
                  aria-pressed={active}
                  onClick={() => setTheme(opt.value)}
                  className={`flex flex-col items-center gap-1.5 rounded-xl border p-3 text-xs font-semibold transition-all ${
                    active
                      ? 'border-hospital-500 bg-hospital-50 dark:bg-hospital-950/60 text-hospital-700 dark:text-hospital-300'
                      : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800'
                  }`}
                >
                  <Icon className="h-4 w-4" aria-hidden="true" />
                  <span>{opt.label}</span>
                </button>
              );
            })}
          </div>
        </fieldset>

        {/* Change Password Form */}
        <form onSubmit={handlePasswordSubmit} className="space-y-3 border-t border-slate-100 dark:border-slate-800 pt-4">
          <h2 className="text-xs font-bold text-slate-700 dark:text-slate-200 flex items-center gap-1.5">
            <KeyRound className="h-4 w-4 text-hospital-600" aria-hidden="true" />
            Change Password
          </h2>

          {error && (
            <div role="alert" className="rounded-lg bg-rose-50 dark:bg-rose-950/60 border border-rose-200 dark:border-rose-800 p-2.5 text-xs text-rose-700 dark:text-rose-300">
              {error}
            </div>
          )}

          <div>
            <label htmlFor={curId} className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
              Current Password
            </label>
            <div className="relative">
              <input
                id={curId}
                type={showCurrent ? 'text' : 'password'}
                required
                autoComplete="current-password"
                value={currentPassword}
                onChange={(e) => setCurrentPassword(e.target.value)}
                className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2 pr-9 text-xs text-slate-800 dark:text-slate-100"
              />
              <button
                type="button"
                aria-pressed={showCurrent}
                aria-label={showCurrent ? 'Hide current password' : 'Show current password'}
                onClick={() => setShowCurrent((v) => !v)}
                className="absolute right-2.5 top-2 text-slate-400 hover:text-slate-600"
              >
                {showCurrent ? <EyeOff className="h-4 w-4" aria-hidden="true" /> : <Eye className="h-4 w-4" aria-hidden="true" />}
              </button>
            </div>
          </div>

          <div>
            <label htmlFor={newId} className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
              New Password (min 6 characters)
            </label>
            <div className="relative">
              <input
                id={newId}
                type={showNew ? 'text' : 'password'}
                required
                minLength={6}
                autoComplete="new-password"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2 pr-9 text-xs text-slate-800 dark:text-slate-100"
              />
              <button
                type="button"
                aria-pressed={showNew}
                aria-label={showNew ? 'Hide new password' : 'Show new password'}
                onClick={() => setShowNew((v) => !v)}
                className="absolute right-2.5 top-2 text-slate-400 hover:text-slate-600"
              >
                {showNew ? <EyeOff className="h-4 w-4" aria-hidden="true" /> : <Eye className="h-4 w-4" aria-hidden="true" />}
              </button>
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg border border-slate-300 dark:border-slate-700 px-4 py-2 text-xs font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
            >
              Close
            </button>
            <button
              type="submit"
              disabled={saving}
              className="rounded-lg bg-hospital-600 px-4 py-2 text-xs font-semibold text-white hover:bg-hospital-700 disabled:opacity-50"
            >
              {saving ? 'Updating...' : 'Update Password'}
            </button>
          </div>
        </form>
      </div>
    </Modal>
  );
};

export default ProfileModal;
