import React, { useEffect, useRef } from 'react';
import { NavLink } from 'react-router-dom';
import {
  Activity,
  Ambulance,
  BarChart3,
  BedDouble,
  Brain,
  CalendarClock,
  ClipboardCheck,
  CreditCard,
  FileHeart,
  FlaskConical,
  FolderLock,
  LayoutDashboard,
  Pill,
  Shield,
  Stethoscope,
  UserCheck,
  Users,
  Video,
  X,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useI18n } from '../context/I18nContext';

const Sidebar = ({ drawerOpen, onCloseDrawer }) => {
  const { user, isStaff } = useAuth();
  const { t } = useI18n();
  const dialogRef = useRef(null);

  useEffect(() => {
    const dlg = dialogRef.current;
    if (!dlg) return;
    if (drawerOpen && !dlg.open) {
      dlg.showModal();
    } else if (!drawerOpen && dlg.open) {
      dlg.close();
    }
  }, [drawerOpen]);

  const staffGroups = [
    {
      label: 'Clinical & AI',
      items: [
        { to: '/', label: t('nav.dashboard'), icon: LayoutDashboard, end: true },
        { to: '/ai-clinical', label: t('nav.aiClinical'), icon: Brain },
        { to: '/patients', label: t('nav.patients'), icon: Users },
        { to: '/ehr', label: t('nav.ehr'), icon: FolderLock },
        { to: '/medical-records', label: t('nav.medicalRecords'), icon: FileHeart },
        { to: '/telemedicine', label: t('nav.telemedicine'), icon: Video },
      ],
    },
    {
      label: 'Hospital Operations',
      items: [
        { to: '/appointments', label: t('nav.appointments'), icon: CalendarClock },
        { to: '/inpatient', label: t('nav.inpatient'), icon: BedDouble },
        { to: '/admissions', label: t('nav.admissions'), icon: Activity },
        { to: '/laboratory', label: t('nav.laboratory'), icon: FlaskConical },
        { to: '/pharmacy', label: t('nav.pharmacy'), icon: Pill },
        { to: '/prescriptions', label: t('nav.prescriptions'), icon: ClipboardCheck },
        { to: '/emergency', label: t('nav.emergency'), icon: Ambulance },
      ],
    },
    {
      label: 'Enterprise & Analytics',
      items: [
        { to: '/doctors', label: t('nav.doctors'), icon: Stethoscope },
        { to: '/staff', label: t('nav.staff'), icon: UserCheck },
        { to: '/billing', label: t('nav.billing'), icon: CreditCard },
        { to: '/analytics', label: t('nav.analytics'), icon: BarChart3 },
        { to: '/operations', label: t('nav.operations'), icon: Activity },
        { to: '/admin-suite', label: t('nav.adminSuite'), icon: Shield },
      ],
    },
  ];

  const patientGroups = [
    {
      label: t('nav.myPortal'),
      items: [
        { to: '/portal', label: t('nav.myPortal'), icon: LayoutDashboard },
        ...(user?.patientId
          ? [{ to: `/patients/${user.patientId}`, label: t('nav.myProfile'), icon: Users }]
          : []),
        { to: '/appointments', label: t('nav.appointments'), icon: CalendarClock },
        { to: '/telemedicine', label: t('nav.telemedicine'), icon: Video },
        { to: '/ehr', label: t('nav.ehr'), icon: FolderLock },
        { to: '/laboratory', label: t('nav.laboratory'), icon: FlaskConical },
        { to: '/prescriptions', label: t('nav.prescriptions'), icon: Pill },
        { to: '/billing', label: t('nav.billing'), icon: CreditCard },
        { to: '/operations', label: 'Consent & Feedback', icon: ClipboardCheck },
      ],
    },
  ];

  const groups = isStaff ? staffGroups : patientGroups;

  const renderLinks = (onSelect) => (
    <nav aria-label="Hospital modules" className="space-y-5 p-3">
      {groups.map((group) => (
        <div key={group.label}>
          <div className="px-3 mb-1.5 text-[10px] font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500">
            {group.label}
          </div>
          <div className="space-y-0.5">
            {group.items.map(({ to, label, icon: Icon, end }) => (
              <NavLink
                key={to}
                to={to}
                end={end}
                onClick={() => onSelect?.()}
                className={({ isActive }) =>
                  `flex items-center gap-2.5 rounded-xl px-3 py-2 text-xs font-medium transition ${
                    isActive
                      ? 'bg-sky-600 text-white shadow-sm shadow-sky-600/20'
                      : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800/80'
                  }`
                }
              >
                <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span className="truncate">{label}</span>
              </NavLink>
            ))}
          </div>
        </div>
      ))}
    </nav>
  );

  return (
    <>
      <aside className="hidden lg:block w-64 shrink-0 border-r border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/70 overflow-y-auto">
        {renderLinks()}
      </aside>

      <dialog
        ref={dialogRef}
        onClose={onCloseDrawer}
        aria-label="Mobile navigation drawer"
        className="lg:hidden m-0 h-full max-h-none w-72 border-r border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-0 text-slate-800 dark:text-slate-100"
      >
        <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 px-4 h-16">
          <span className="text-sm font-bold text-slate-900 dark:text-white">{t('appName')}</span>
          <button
            type="button"
            onClick={onCloseDrawer}
            aria-label="Close navigation menu"
            className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>
        <div className="overflow-y-auto h-[calc(100%-4rem)]">{renderLinks(onCloseDrawer)}</div>
      </dialog>
    </>
  );
};

export default Sidebar;
