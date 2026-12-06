import React, { useState, useEffect } from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import Navbar from '../components/Navbar';
import Sidebar from '../components/Sidebar';
import ChatbotWidget from '../components/ChatbotWidget';
import ErrorBoundary from '../components/ErrorBoundary';

const ROUTE_TITLES = {
  '/': 'Dashboard',
  '/portal': 'Patient Portal',
  '/ai-clinical': 'AI Clinical Decision Support & Imaging',
  '/patients': 'Patients Directory',
  '/ehr': 'EHR Vault & Sharing',
  '/doctors': 'Doctors Directory',
  '/appointments': 'Appointments & Queue',
  '/telemedicine': 'Video Telemedicine',
  '/medical-records': 'Medical Records',
  '/inpatient': 'Inpatient Wards & ICU Beds',
  '/admissions': 'Hospital Admissions',
  '/laboratory': 'Laboratory Diagnostics (LIMS)',
  '/pharmacy': 'Pharmacy & Inventory',
  '/prescriptions': 'Prescriptions',
  '/emergency': 'Emergency & Ambulance EMS',
  '/staff': 'Staff & HR Rosters',
  '/billing': 'Billing, GST & Insurance Claims',
  '/analytics': 'Big Data Analytics & Forecasting',
  '/operations': 'Assets, Consents & Grievances',
  '/admin-suite': 'Reports, Multi-Branch & Security',
};

const MainLayout = () => {
  const [drawerOpen, setDrawerOpen] = useState(false);
  const location = useLocation();

  useEffect(() => {
    const baseRoute = '/' + (location.pathname.split('/')[1] || '');
    const pageTitle = location.pathname.startsWith('/patients/')
      ? 'Patient 360 Profile'
      : ROUTE_TITLES[baseRoute] || 'Smart Hospital HIMS';
    document.title = `${pageTitle} | Smart Hospital HIMS`;
    setDrawerOpen(false);
  }, [location.pathname]);

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 flex flex-col">
      <a
        href="#main-content"
        className="visually-hidden fixed top-3 left-3 z-50 rounded-lg bg-sky-600 px-4 py-2 text-xs font-semibold text-white shadow-lg"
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

      <ChatbotWidget />
    </div>
  );
};

export default MainLayout;
