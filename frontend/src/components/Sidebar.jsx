import React, { useEffect, useRef } from 'react';
import { NavLink } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import {
  LayoutDashboard,
  Users,
  Stethoscope,
  FileText,
  Bed,
  TestTube,
  Pill,
  BarChart3,
  CalendarClock,
  Receipt,
  X,
} from 'lucide-react';

const Sidebar = ({ drawerOpen, onCloseDrawer }) => {
  const { isStaff, user } = useAuth();
  const drawerRef = useRef(null);

  const staffNavItems = [
    { name: 'Dashboard', path: '/', icon: LayoutDashboard },
    { name: 'Patients', path: '/patients', icon: Users },
    { name: 'Appointments', path: '/appointments', icon: CalendarClock },
    { name: 'Doctors', path: '/doctors', icon: Stethoscope },
    { name: 'Medical Records', path: '/medical-records', icon: FileText },
    { name: 'Admissions', path: '/admissions', icon: Bed },
    { name: 'Laboratory', path: '/laboratory', icon: TestTube },
    { name: 'Prescriptions', path: '/prescriptions', icon: Pill },
    { name: 'Billing & Invoices', path: '/billing', icon: Receipt },
    { name: 'Analytics', path: '/analytics', icon: BarChart3 },
  ];

  const patientNavItems = [
    { name: 'My Portal', path: '/', icon: LayoutDashboard },
    { name: 'My 360 Profile', path: user?.patientId ? `/patients/${user.patientId}` : '/patients', icon: Users },
    { name: 'Appointments', path: '/appointments', icon: CalendarClock },
    { name: 'Medical Records', path: '/medical-records', icon: FileText },
    { name: 'Lab Results', path: '/laboratory', icon: TestTube },
    { name: 'Prescriptions', path: '/prescriptions', icon: Pill },
    { name: 'Billing & Invoices', path: '/billing', icon: Receipt },
  ];

  const navItems = isStaff ? staffNavItems : patientNavItems;

  useEffect(() => {
    const drawer = drawerRef.current;
    if (!drawer) return;
    if (drawerOpen && !drawer.open) {
      drawer.showModal();
    } else if (!drawerOpen && drawer.open) {
      drawer.close();
    }
  }, [drawerOpen]);

  useEffect(() => {
    const drawer = drawerRef.current;
    if (!drawer) return;
    const handleClose = () => {
      if (drawerOpen) onCloseDrawer();
    };
    drawer.addEventListener('close', handleClose);
    return () => drawer.removeEventListener('close', handleClose);
  }, [drawerOpen, onCloseDrawer]);

  const renderLinks = (onItemClick) => (
    <ul className="space-y-1">
      {navItems.map((item) => {
        const Icon = item.icon;
        return (
          <li key={item.path}>
            <NavLink
              to={item.path}
              end={item.path === '/'}
              onClick={onItemClick}
              className={({ isActive }) =>
                `flex items-center gap-3 px-3.5 py-2.5 rounded-lg text-sm font-medium transition-all ${
                  isActive
                    ? 'bg-hospital-50 dark:bg-hospital-900/40 text-hospital-700 dark:text-hospital-300 font-semibold border-l-4 border-hospital-600 shadow-sm'
                    : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100/70 dark:hover:bg-slate-800/70 hover:text-slate-900 dark:hover:text-white'
                }`
              }
            >
              <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>{item.name}</span>
            </NavLink>
          </li>
        );
      })}
    </ul>
  );

  return (
    <>
      {/* Desktop Permanent Sidebar */}
      <aside className="hidden lg:flex w-64 shrink-0 border-r border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 min-h-[calc(100vh-4rem)] flex-col justify-between py-4">
        <nav aria-label="Primary navigation" className="px-3">
          <p className="px-3 text-[11px] font-semibold uppercase tracking-wider text-slate-400 dark:text-slate-500 mb-2">
            {isStaff ? 'Clinical Navigation' : 'Patient Portal'}
          </p>
          {renderLinks()}
        </nav>

        <div className="px-4 pt-4 border-t border-slate-100 dark:border-slate-800">
          <p className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">Smart Hospital v2.0</p>
          <p className="text-[10px] text-slate-400 dark:text-slate-500">MongoDB Aggregation Engine</p>
        </div>
      </aside>

      {/* Mobile Modal Navigation Drawer */}
      <dialog
        ref={drawerRef}
        id="mobile-nav-drawer"
        aria-label="Navigation menu"
        closedby="any"
        onClick={(e) => {
          if (e.target === drawerRef.current) onCloseDrawer();
        }}
        className="m-0 h-dvh max-h-dvh w-72 max-w-[82vw] border-r border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-0 text-slate-800 dark:text-slate-100 shadow-2xl"
      >
        <div className="flex h-full flex-col justify-between p-4">
          <div>
            <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3 mb-3">
              <span className="text-sm font-bold text-slate-800 dark:text-white">Menu</span>
              <button
                type="button"
                autoFocus
                onClick={onCloseDrawer}
                aria-label="Close navigation menu"
                className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <X className="h-5 w-5" aria-hidden="true" />
              </button>
            </div>
            <nav aria-label="Mobile navigation">{renderLinks(onCloseDrawer)}</nav>
          </div>

          <div className="pt-4 border-t border-slate-100 dark:border-slate-800 text-[11px] text-slate-400">
            Smart Hospital Analytics v2.0
          </div>
        </div>
      </dialog>
    </>
  );
};

export default Sidebar;
