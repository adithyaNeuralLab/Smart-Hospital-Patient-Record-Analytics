import React, { useState, useEffect } from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import Navbar from '../components/Navbar';
import Sidebar from '../components/Sidebar';
import ErrorBoundary from '../components/ErrorBoundary';

const ROUTE_TITLES = {
  '/': 'Dashboard',
  '/patients': 'Patients Directory',
  '/doctors': 'Doctors Directory',
  '/appointments': 'Appointments Schedule',
  '/medical-records': 'Medical Records',
  '/admissions': 'Hospital Admissions',
  '/laboratory': 'Laboratory Diagnostics',
  '/prescriptions': 'Prescriptions',
  '/billing': 'Billing & Invoices',
  '/analytics': 'Analytics & Reports',
};

const MainLayout = () => {
  const [drawerOpen, setDrawerOpen] = useState(false);
  const location = useLocation();

  useEffect(() => {
    const baseRoute = '/' + (location.pathname.split('/')[1] || '');
    const pageTitle = location.pathname.startsWith('/patients/')
      ? 'Patient 360 Profile'
      : ROUTE_TITLES[baseRoute] || 'Smart Hospital';
    document.title = `${pageTitle} | Smart Hospital`;
    setDrawerOpen(false);
  }, [location.pathname]);

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 flex flex-col">
      <a
        href="#main-content"
        className="visually-hidden fixed top-3 left-3 z-50 rounded-lg bg-hospital-600 px-4 py-2 text-xs font-semibold text-white shadow-lg"
      >
        Skip to main content
      </a>

      <Navbar drawerOpen={drawerOpen} onOpenDrawer={() => setDrawerOpen(true)} />

      <div className="flex flex-1 min-w-0">
        <Sidebar drawerOpen={drawerOpen} onCloseDrawer={() => setDrawerOpen(false)} />
        <main id="main-content" tabIndex={-1} className="flex-1 min-w-0 p-4 sm:p-6 overflow-x-hidden">
          <ErrorBoundary>
            <Outlet />
          </ErrorBoundary>
        </main>
      </div>
    </div>
  );
};

export default MainLayout;
