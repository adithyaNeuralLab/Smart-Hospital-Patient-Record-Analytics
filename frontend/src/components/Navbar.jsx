import React, { useEffect, useState } from 'react';
import {
  Activity,
  Bell,
  Database,
  Globe,
  LogOut,
  Menu,
  Moon,
  Radio,
  Search,
  Send,
  Sun,
  User as UserIcon,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import { useI18n } from '../context/I18nContext';
import { useSocket } from '../context/SocketContext';
import { useToast } from '../context/ToastContext';
import {
  createNotificationApi,
  getNotificationsApi,
  markNotificationReadApi,
  updatePreferencesApi,
} from '../services/api';
import CommandSearchModal from './CommandSearchModal';
import MongoInspectorModal from './MongoInspectorModal';
import ProfileModal from './ProfileModal';
import Modal from './Modal';

const Navbar = ({ drawerOpen, onOpenDrawer }) => {
  const { user, logout, isStaff, updateUser } = useAuth();
  const { isDark, setTheme } = useTheme();
  const { lang, setLang, t } = useI18n();
  const { connected, liveEvents } = useSocket();
  const { showToast } = useToast();

  const [searchOpen, setSearchOpen] = useState(false);
  const [inspectorOpen, setInspectorOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [notifications, setNotifications] = useState([]);
  const [broadcast, setBroadcast] = useState({ title: '', message: '', priority: 'Normal' });

  useEffect(() => {
    const onKeyDown = (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setSearchOpen(true);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const loadNotifications = async () => {
    try {
      const res = await getNotificationsApi();
      const list = Array.isArray(res.data) ? res.data : res.data?.notifications || [];
      setNotifications(list);
    } catch {
      // Ignore silent load failures
    }
  };

  useEffect(() => {
    if (user?.token) {
      loadNotifications();
    }
  }, [user?.token, liveEvents.length]);

  const handleLangChange = async (e) => {
    const nextLang = e.target.value;
    setLang(nextLang);
    try {
      await updatePreferencesApi(nextLang);
      updateUser({ preferredLanguage: nextLang });
    } catch {
      // Local i18n already switched
    }
  };

  const handleMarkRead = async (id) => {
    try {
      await markNotificationReadApi(id);
      loadNotifications();
    } catch {}
  };

  const handleBroadcast = async (e) => {
    e.preventDefault();
    try {
      await createNotificationApi({ ...broadcast, type: 'Announcement', targetRole: 'all' });
      showToast('Announcement published in real time', 'success');
      setBroadcast({ title: '', message: '', priority: 'Normal' });
      loadNotifications();
    } catch (err) {
      showToast(err.response?.data?.message || 'Failed to broadcast', 'error');
    }
  };

  const safeNotifications = Array.isArray(notifications) ? notifications : [];
  const unreadCount = safeNotifications.filter((n) => !n.readBy?.includes(user?._id)).length;

  return (
    <>
      <header className="sticky top-0 z-30 border-b border-slate-200 dark:border-slate-800 bg-white/90 dark:bg-slate-900/90 backdrop-blur px-4 sm:px-6 h-16 flex items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <button
            type="button"
            onClick={onOpenDrawer}
            aria-label="Open navigation menu"
            aria-expanded={drawerOpen}
            className="lg:hidden rounded-lg p-2 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            <Menu className="h-5 w-5" aria-hidden="true" />
          </button>

          <div className="flex items-center gap-2.5 min-w-0">
            <div className="h-9 w-9 rounded-xl bg-gradient-to-br from-sky-600 to-cyan-500 text-white flex items-center justify-center shadow-sm shrink-0">
              <Activity className="h-5 w-5" aria-hidden="true" />
            </div>
            <div className="min-w-0">
              <div className="text-sm font-bold text-slate-900 dark:text-white truncate">{t('appName')}</div>
              <div className="hidden sm:flex items-center gap-2 text-[11px] text-slate-500 dark:text-slate-400">
                <span className="inline-flex items-center gap-1">
                  <Radio
                    className={`h-3 w-3 ${connected ? 'text-emerald-500 animate-pulse' : 'text-slate-400'}`}
                    aria-hidden="true"
                  />
                  {connected ? 'Live Sync' : 'Connecting'}
                </span>
                <span>·</span>
                <span className="truncate">{t('tagline')}</span>
              </div>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setSearchOpen(true)}
            aria-label={t('common.quickSearch')}
            className="hidden md:flex items-center gap-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/70 px-3 py-1.5 text-xs text-slate-500 dark:text-slate-300 hover:border-sky-500 transition"
          >
            <Search className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{t('common.quickSearch')}</span>
            <kbd className="rounded bg-slate-200 dark:bg-slate-700 px-1.5 py-0.5 text-[10px]">Ctrl+K</kbd>
          </button>

          <label htmlFor="navbar-lang-select" className="sr-only">
            Language
          </label>
          <div className="hidden sm:flex items-center gap-1 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/60 px-2 py-1">
            <Globe className="h-3.5 w-3.5 text-sky-600 dark:text-sky-400" aria-hidden="true" />
            <select
              id="navbar-lang-select"
              value={lang}
              onChange={handleLangChange}
              aria-label="Select interface language"
              className="bg-transparent text-xs font-semibold text-slate-700 dark:text-slate-200 focus:outline-none"
            >
              <option value="en" className="dark:bg-slate-900">EN</option>
              <option value="kn" className="dark:bg-slate-900">ಕನ್ನಡ (KN)</option>
              <option value="hi" className="dark:bg-slate-900">हिन्दी (HI)</option>
            </select>
          </div>

          <button
            type="button"
            onClick={() => {
              loadNotifications();
              setNotifOpen(true);
            }}
            aria-label="Open Notification Centre"
            className="relative rounded-xl border border-slate-200 dark:border-slate-700 p-2 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            <Bell className="h-4 w-4" aria-hidden="true" />
            {unreadCount > 0 && (
              <span className="absolute -top-1 -right-1 flex h-4 min-w-[1rem] items-center justify-center rounded-full bg-rose-600 px-1 text-[10px] font-bold text-white">
                {unreadCount}
              </span>
            )}
          </button>

          {isStaff && (
            <button
              type="button"
              onClick={() => setInspectorOpen(true)}
              aria-label="Database Inspector"
              title="MongoDB & System Inspector"
              className="hidden sm:inline-flex rounded-xl border border-slate-200 dark:border-slate-700 p-2 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
            >
              <Database className="h-4 w-4" aria-hidden="true" />
            </button>
          )}

          <button
            type="button"
            onClick={() => setTheme(isDark ? 'light' : 'dark')}
            aria-label={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
            className="rounded-xl border border-slate-200 dark:border-slate-700 p-2 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            {isDark ? <Sun className="h-4 w-4 text-amber-400" aria-hidden="true" /> : <Moon className="h-4 w-4" aria-hidden="true" />}
          </button>

          <button
            type="button"
            onClick={() => setProfileOpen(true)}
            className="flex items-center gap-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/70 px-2.5 py-1.5 text-xs font-semibold hover:border-sky-500 transition"
          >
            <UserIcon className="h-3.5 w-3.5 text-sky-600 dark:text-sky-400" aria-hidden="true" />
            <span className="hidden md:inline max-w-[110px] truncate">{user?.name}</span>
            <span className="rounded bg-sky-500/15 px-1.5 py-0.5 text-[10px] uppercase text-sky-600 dark:text-sky-300">
              {user?.role}
            </span>
          </button>

          <button
            type="button"
            onClick={logout}
            aria-label={t('common.logout')}
            title={t('common.logout')}
            className="rounded-xl border border-rose-200 dark:border-rose-900/50 p-2 text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/50"
          >
            <LogOut className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
      </header>

      <CommandSearchModal isOpen={searchOpen} onClose={() => setSearchOpen(false)} />
      <MongoInspectorModal isOpen={inspectorOpen} onClose={() => setInspectorOpen(false)} />
      <ProfileModal open={profileOpen} onClose={() => setProfileOpen(false)} />

      <Modal isOpen={notifOpen} onClose={() => setNotifOpen(false)} title="Hospital Notification & Communication Centre">
        <div className="space-y-4">
          {liveEvents.length > 0 && (
            <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/5 p-3">
              <div className="text-[11px] font-bold uppercase tracking-wider text-emerald-600 dark:text-emerald-400 mb-1.5">
                Live Socket.IO Feed
              </div>
              <div className="space-y-1 max-h-28 overflow-y-auto text-xs">
                {liveEvents.slice(0, 5).map((ev) => (
                  <div key={ev.id} className="flex items-center justify-between text-slate-700 dark:text-slate-300">
                    <span>
                      <strong className="text-emerald-600 dark:text-emerald-400">[{ev.type}]</strong>{' '}
                      {ev.message || ev.title || ev.admissionId || ev.testId || ev.invoiceId || 'Live update'}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {isStaff && (
            <form onSubmit={handleBroadcast} className="rounded-xl border border-slate-200 dark:border-slate-700 p-3 space-y-2">
              <div className="text-xs font-semibold text-slate-700 dark:text-slate-200">Broadcast Role-Wide Announcement</div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                <input
                  required
                  placeholder="Title"
                  value={broadcast.title}
                  onChange={(e) => setBroadcast({ ...broadcast, title: e.target.value })}
                  className="sm:col-span-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-1.5 text-xs"
                />
                <select
                  value={broadcast.priority}
                  onChange={(e) => setBroadcast({ ...broadcast, priority: e.target.value })}
                  className="rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-2.5 py-1.5 text-xs"
                >
                  <option value="Normal">Normal</option>
                  <option value="High">High</option>
                  <option value="Urgent">Urgent</option>
                </select>
              </div>
              <div className="flex gap-2">
                <input
                  required
                  placeholder="Announcement message..."
                  value={broadcast.message}
                  onChange={(e) => setBroadcast({ ...broadcast, message: e.target.value })}
                  className="flex-1 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-1.5 text-xs"
                />
                <button
                  type="submit"
                  className="inline-flex items-center gap-1 rounded-lg bg-sky-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-sky-500"
                >
                  <Send className="h-3.5 w-3.5" aria-hidden="true" /> Send
                </button>
              </div>
            </form>
          )}

          <div className="space-y-2 max-h-64 overflow-y-auto">
            {safeNotifications.length === 0 ? (
              <p className="text-xs text-slate-500">No announcements or alerts yet.</p>
            ) : (
              safeNotifications.map((n) => {
                const isRead = n.readBy?.includes(user?._id);
                return (
                  <div
                    key={n._id}
                    className={`rounded-xl border p-3 text-xs flex items-start justify-between gap-3 ${
                      isRead
                        ? 'border-slate-200 dark:border-slate-800 opacity-75'
                        : 'border-sky-500/30 bg-sky-50/50 dark:bg-sky-950/20'
                    }`}
                  >
                    <div>
                      <div className="flex items-center gap-2 font-semibold text-slate-900 dark:text-white">
                        <span>{n.title}</span>
                        <span className="rounded bg-slate-200 dark:bg-slate-700 px-1.5 py-0.5 text-[10px]">{n.type}</span>
                      </div>
                      <p className="text-slate-600 dark:text-slate-300 mt-0.5">{n.message}</p>
                      <div className="text-[10px] text-slate-400 mt-1">{new Date(n.createdAt).toLocaleString()}</div>
                    </div>
                    {!isRead && (
                      <button
                        type="button"
                        onClick={() => handleMarkRead(n._id)}
                        className="shrink-0 rounded-lg border border-sky-500/40 px-2 py-1 text-[11px] font-medium text-sky-600 dark:text-sky-400 hover:bg-sky-500/10"
                      >
                        Mark Read
                      </button>
                    )}
                  </div>
                );
              })
            )}
          </div>
        </div>
      </Modal>
    </>
  );
};

export default Navbar;
