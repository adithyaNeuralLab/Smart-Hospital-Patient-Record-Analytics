import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import MongoInspectorModal from './MongoInspectorModal';
import ProfileModal from './ProfileModal';
import CommandSearchModal from './CommandSearchModal';
import {
  User,
  LogOut,
  ShieldCheck,
  Stethoscope,
  Menu,
  Database,
  Sun,
  Moon,
  Search,
  Settings,
} from 'lucide-react';

const Navbar = ({ drawerOpen, onOpenDrawer }) => {
  const { user, logout, isStaff } = useAuth();
  const { isDark, toggleTheme } = useTheme();
  const [inspectorOpen, setInspectorOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);

  useEffect(() => {
    const onKeyDown = (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setSearchOpen((prev) => !prev);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  return (
    <>
      <header className="sticky top-0 z-30 flex h-16 w-full items-center justify-between border-b border-slate-200 dark:border-slate-800 bg-white/95 dark:bg-slate-900/95 px-4 sm:px-6 backdrop-blur shadow-sm">
        <div className="flex items-center gap-3 min-w-0">
          <button
            type="button"
            onClick={onOpenDrawer}
            aria-label="Open navigation menu"
            aria-expanded={drawerOpen}
            aria-controls="mobile-nav-drawer"
            className="lg:hidden rounded-lg p-2 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            <Menu className="h-5 w-5" aria-hidden="true" />
          </button>

          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-hospital-600 text-white shadow-md">
            <Stethoscope className="h-5 w-5" aria-hidden="true" />
          </div>
          <div className="min-w-0">
            <p className="text-sm sm:text-base font-bold text-slate-800 dark:text-white tracking-tight truncate">
              Smart Hospital Analytics
            </p>
            <p className="text-[11px] text-slate-500 dark:text-slate-400 hidden sm:block truncate">
              Clinical Records & Real-Time MongoDB Intelligence
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 sm:gap-3">
          {/* Quick Search Trigger */}
          <button
            type="button"
            onClick={() => setSearchOpen(true)}
            aria-label="Quick search (Ctrl+K)"
            className="flex items-center gap-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-2.5 py-1.5 text-xs text-slate-500 dark:text-slate-300 hover:border-hospital-400 transition-colors"
          >
            <Search className="h-3.5 w-3.5" aria-hidden="true" />
            <span className="hidden md:inline">Quick Search</span>
            <kbd className="hidden md:inline rounded bg-white dark:bg-slate-900 px-1.5 py-0.5 text-[10px] font-mono border border-slate-200 dark:border-slate-700">
              Ctrl K
            </kbd>
          </button>

          {/* DB Architecture Inspector (Staff) */}
          {isStaff && (
            <button
              type="button"
              onClick={() => setInspectorOpen(true)}
              aria-label="Open MongoDB architecture inspector"
              className="hidden sm:flex items-center gap-1.5 rounded-lg border border-emerald-200 dark:border-emerald-800 bg-emerald-50 dark:bg-emerald-950/60 px-2.5 py-1.5 text-xs font-semibold text-emerald-700 dark:text-emerald-300 hover:bg-emerald-100 dark:hover:bg-emerald-900/60 transition-colors"
            >
              <Database className="h-3.5 w-3.5" aria-hidden="true" />
              <span className="hidden xl:inline">DB Inspector</span>
            </button>
          )}

          {/* Quick Theme Toggle */}
          <button
            type="button"
            onClick={toggleTheme}
            aria-label={isDark ? 'Switch to light theme' : 'Switch to dark theme'}
            className="rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 p-2 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700 transition-colors"
          >
            {isDark ? <Sun className="h-4 w-4 text-amber-400" aria-hidden="true" /> : <Moon className="h-4 w-4" aria-hidden="true" />}
          </button>

          {/* Role Badge */}
          <span
            className={`hidden md:inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold border ${
              user?.role === 'admin'
                ? 'bg-purple-100 text-purple-700 border-purple-200 dark:bg-purple-950/70 dark:text-purple-300 dark:border-purple-800'
                : user?.role === 'doctor'
                ? 'bg-emerald-100 text-emerald-700 border-emerald-200 dark:bg-emerald-950/70 dark:text-emerald-300 dark:border-emerald-800'
                : 'bg-sky-100 text-sky-700 border-sky-200 dark:bg-sky-950/70 dark:text-sky-300 dark:border-sky-800'
            }`}
          >
            <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
            {user?.role ? user.role.toUpperCase() : 'USER'}
          </span>

          {/* User Profile & Settings Button */}
          <button
            type="button"
            onClick={() => setProfileOpen(true)}
            aria-label="Open profile and appearance settings"
            className="flex items-center gap-2 rounded-lg border border-transparent hover:border-slate-200 dark:hover:border-slate-700 px-2 py-1 text-left transition-colors"
          >
            <div className="flex h-8 w-8 items-center justify-center rounded-full bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-700">
              <User className="h-4 w-4" aria-hidden="true" />
            </div>
            <div className="hidden sm:block">
              <p className="text-xs font-semibold text-slate-800 dark:text-slate-100 leading-tight">
                {user?.name || 'Staff User'}
              </p>
              <p className="text-[10px] text-slate-500 dark:text-slate-400">{user?.email}</p>
            </div>
            <Settings className="h-3.5 w-3.5 text-slate-400 hidden sm:block" aria-hidden="true" />
          </button>

          {/* Logout */}
          <button
            type="button"
            onClick={logout}
            aria-label="Sign out"
            className="flex items-center gap-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-2.5 sm:px-3 py-1.5 text-xs font-medium text-slate-600 dark:text-slate-300 hover:bg-rose-50 dark:hover:bg-rose-950/50 hover:text-rose-600 dark:hover:text-rose-400 hover:border-rose-200 dark:hover:border-rose-800 transition-colors"
          >
            <LogOut className="h-4 w-4" aria-hidden="true" />
            <span className="hidden md:inline">Logout</span>
          </button>
        </div>
      </header>

      <MongoInspectorModal isOpen={inspectorOpen} onClose={() => setInspectorOpen(false)} />
      <ProfileModal isOpen={profileOpen} onClose={() => setProfileOpen(false)} />
      <CommandSearchModal isOpen={searchOpen} onClose={() => setSearchOpen(false)} />
    </>
  );
};

export default Navbar;
