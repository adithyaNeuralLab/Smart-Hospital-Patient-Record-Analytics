import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import {
  getAnalyticsOverviewApi,
  getAnalyticsDemographicsApi,
  getAnalyticsDiseasesApi,
  getAnalyticsAdmissionsApi,
  getAnalyticsTrendsApi,
  getAppointmentsApi,
  getPrescriptionsApi,
  getInvoicesApi,
} from '../services/api';
import KpiCard from '../components/KpiCard';
import StatusBadge from '../components/StatusBadge';
import { CHART_COLORS } from '../constants/hospitalData';
import { formatCurrency, formatDate } from '../utils/formatters';
import {
  Users,
  Stethoscope,
  Bed,
  PieChart as PieChartIcon,
  BarChart as BarChartIcon,
  Activity,
  CalendarClock,
  AlertTriangle,
  IndianRupee,
  TrendingUp,
  ArrowRight,
  Pill,
  Receipt,
} from 'lucide-react';
import {
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  BarChart as ReBarChart,
  Bar,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
  Legend,
  CartesianGrid,
} from 'recharts';

const PatientPortalHome = ({ user }) => {
  const navigate = useNavigate();
  const [appointments, setAppointments] = useState([]);
  const [prescriptions, setPrescriptions] = useState([]);
  const [invoices, setInvoices] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([
      getAppointmentsApi({ limit: 5 }),
      getPrescriptionsApi({ limit: 5 }),
      getInvoicesApi({ limit: 5 }),
    ])
      .then(([aRes, pRes, iRes]) => {
        setAppointments(aRes.data.appointments || []);
        setPrescriptions(pRes.data.prescriptions || []);
        setInvoices(iRes.data.invoices || []);
      })
      .catch(console.error)
      .finally(() => setLoading(false));
  }, []);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 border-b border-slate-200 dark:border-slate-800 pb-4">
        <div>
          <h1 className="text-xl font-bold text-slate-900 dark:text-white tracking-tight">
            Welcome, {user?.name}
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Your personal Smart Hospital health summary, appointments, and billing
          </p>
        </div>
        {user?.patientId && (
          <button
            type="button"
            onClick={() => navigate(`/patients/${user.patientId}`)}
            className="inline-flex items-center gap-2 rounded-xl bg-hospital-600 px-4 py-2 text-xs font-semibold text-white hover:bg-hospital-700"
          >
            <span>Open My 360 Health Record</span>
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </button>
        )}
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-5">
        <KpiCard title="My Appointments" value={appointments.length} subtitle="Recent & upcoming visits" icon={CalendarClock} color="blue" />
        <KpiCard title="Active Prescriptions" value={prescriptions.length} subtitle="Issued medications" icon={Pill} color="purple" />
        <KpiCard title="Invoices" value={invoices.length} subtitle="Billing statements" icon={Receipt} color="emerald" />
      </div>

      {loading ? (
        <div className="p-12 text-center text-xs text-slate-500">Loading your health portal...</div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 shadow-sm">
            <h2 className="text-sm font-bold text-slate-800 dark:text-white mb-3 flex items-center gap-2">
              <CalendarClock className="h-4 w-4 text-hospital-600" aria-hidden="true" />
              Recent Appointments
            </h2>
            {appointments.length === 0 ? (
              <p className="text-xs text-slate-500">No appointments scheduled yet.</p>
            ) : (
              <div className="space-y-2">
                {appointments.map((apt) => (
                  <div key={apt._id} className="flex items-center justify-between rounded-lg border border-slate-100 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/40 p-3 text-xs">
                    <div>
                      <p className="font-semibold text-slate-800 dark:text-slate-100">{apt.doctorName} ({apt.department})</p>
                      <p className="text-[11px] text-slate-500">{formatDate(apt.appointmentDate)} • {apt.timeSlot}</p>
                    </div>
                    <StatusBadge status={apt.status} />
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 shadow-sm">
            <h2 className="text-sm font-bold text-slate-800 dark:text-white mb-3 flex items-center gap-2">
              <Receipt className="h-4 w-4 text-emerald-600" aria-hidden="true" />
              Recent Billing Statements
            </h2>
            {invoices.length === 0 ? (
              <p className="text-xs text-slate-500">No invoices found.</p>
            ) : (
              <div className="space-y-2">
                {invoices.map((inv) => (
                  <div key={inv._id} className="flex items-center justify-between rounded-lg border border-slate-100 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/40 p-3 text-xs">
                    <div>
                      <p className="font-mono font-bold text-hospital-700 dark:text-hospital-400">{inv.invoiceId}</p>
                      <p className="text-[11px] text-slate-500">{formatDate(inv.issuedDate)} • Total {formatCurrency(inv.totalAmount)}</p>
                    </div>
                    <StatusBadge status={inv.status} />
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

const Dashboard = () => {
  const { user, isPatient } = useAuth();
  const navigate = useNavigate();

  const [overview, setOverview] = useState({});
  const [demographics, setDemographics] = useState({ genderDistribution: [] });
  const [diseases, setDiseases] = useState({ topDiseases: [] });
  const [admissions, setAdmissions] = useState({ admissionsByDepartment: [] });
  const [trends, setTrends] = useState({ patientTrends: [], admissionTrends: [] });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (isPatient) return;

    const fetchDashboardData = async () => {
      setLoading(true);
      try {
        const [overviewRes, demographicsRes, diseasesRes, admissionsRes, trendsRes] = await Promise.all([
          getAnalyticsOverviewApi(),
          getAnalyticsDemographicsApi(),
          getAnalyticsDiseasesApi(),
          getAnalyticsAdmissionsApi(),
          getAnalyticsTrendsApi(),
        ]);

        setOverview(overviewRes.data);
        setDemographics(demographicsRes.data);
        setDiseases(diseasesRes.data);
        setAdmissions(admissionsRes.data);
        setTrends(trendsRes.data);
      } catch (error) {
        console.error('Error fetching dashboard analytics:', error);
      } finally {
        setLoading(false);
      }
    };

    fetchDashboardData();
  }, [isPatient]);

  if (isPatient) {
    return <PatientPortalHome user={user} />;
  }

  // Merge patientTrends & admissionTrends by month
  const trendMap = new Map();
  (trends.patientTrends || []).forEach((pt) => {
    trendMap.set(pt.month, { month: pt.month, registrations: pt.registrations, admissions: 0 });
  });
  (trends.admissionTrends || []).forEach((at) => {
    const existing = trendMap.get(at.month) || { month: at.month, registrations: 0, admissions: 0 };
    existing.admissions = at.admissions;
    trendMap.set(at.month, existing);
  });
  const combinedTrends = Array.from(trendMap.values()).sort((a, b) => a.month.localeCompare(b.month)).slice(-12);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 border-b border-slate-200 dark:border-slate-800 pb-4">
        <div>
          <h1 className="text-xl font-bold text-slate-900 dark:text-white tracking-tight">
            Hospital Command Dashboard
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Real-time Patient Record, Clinical Operations & MongoDB Aggregation Overview
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => navigate('/analytics')}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-hospital-700 dark:text-hospital-300 bg-hospital-50 dark:bg-hospital-950/60 border border-hospital-200 dark:border-hospital-800 px-3 py-1.5 rounded-lg hover:bg-hospital-100"
          >
            <TrendingUp className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Deep Analytics</span>
          </button>
          <div className="flex items-center gap-2 text-xs font-semibold text-emerald-700 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-200 dark:border-emerald-800 px-3 py-1.5 rounded-lg">
            <Activity className="h-4 w-4 text-emerald-600 dark:text-emerald-400 animate-pulse" aria-hidden="true" />
            <span>Live MongoDB</span>
          </div>
        </div>
      </div>

      {/* 6 Operational KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-5">
        <KpiCard
          title="Total Patients"
          value={overview.totalPatients?.toLocaleString() || '0'}
          subtitle={`${overview.totalMedicalRecords?.toLocaleString() || 0} clinical visits logged`}
          icon={Users}
          color="blue"
        />
        <KpiCard
          title="Medical Specialists"
          value={overview.totalDoctors?.toLocaleString() || '0'}
          subtitle="Active doctors across 10 departments"
          icon={Stethoscope}
          color="purple"
        />
        <KpiCard
          title="Inpatient Admissions"
          value={overview.totalAdmissions?.toLocaleString() || '0'}
          subtitle={`${overview.currentAdmitted || 0} currently admitted • Avg ${overview.avgLengthOfStay || 0}d stay`}
          icon={Bed}
          color="emerald"
        />
        <KpiCard
          title="Scheduled Appointments"
          value={overview.scheduledAppointments?.toLocaleString() || '0'}
          subtitle={`${overview.totalAppointments?.toLocaleString() || 0} total bookings`}
          icon={CalendarClock}
          color="indigo"
        />
        <KpiCard
          title="Abnormal / Critical Labs"
          value={overview.criticalLabTests?.toLocaleString() || '0'}
          subtitle={`Out of ${overview.totalLabTests?.toLocaleString() || 0} diagnostic tests`}
          icon={AlertTriangle}
          color="rose"
        />
        <KpiCard
          title="Collected Revenue"
          value={formatCurrency(overview.collectedRevenue)}
          subtitle={`Total billed: ${formatCurrency(overview.totalRevenue)}`}
          icon={IndianRupee}
          color="amber"
        />
      </div>

      {loading ? (
        <div className="flex h-64 items-center justify-center rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm">
          <div className="flex flex-col items-center gap-2 text-slate-500">
            <div className="h-8 w-8 animate-spin rounded-full border-4 border-hospital-600 border-t-transparent" />
            <p className="text-xs font-medium">Executing MongoDB aggregation pipelines...</p>
          </div>
        </div>
      ) : (
        <div className="space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Patients by Gender */}
            <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 shadow-sm">
              <h2 className="text-sm font-bold text-slate-800 dark:text-white flex items-center gap-2 mb-4">
                <PieChartIcon className="h-4 w-4 text-hospital-600" aria-hidden="true" />
                Patients by Gender
              </h2>
              <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={demographics.genderDistribution || []}
                      dataKey="count"
                      nameKey="gender"
                      cx="50%"
                      cy="50%"
                      innerRadius={52}
                      outerRadius={78}
                      paddingAngle={4}
                      label={({ gender, count }) => `${gender}: ${count}`}
                    >
                      {(demographics.genderDistribution || []).map((_, index) => (
                        <Cell key={`cell-${index}`} fill={CHART_COLORS[index % CHART_COLORS.length]} />
                      ))}
                    </Pie>
                    <Tooltip />
                    <Legend />
                  </PieChart>
                </ResponsiveContainer>
              </div>
            </div>

            {/* Admissions by Department */}
            <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 shadow-sm">
              <h2 className="text-sm font-bold text-slate-800 dark:text-white flex items-center gap-2 mb-4">
                <BarChartIcon className="h-4 w-4 text-emerald-600" aria-hidden="true" />
                Admissions by Department
              </h2>
              <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <ReBarChart data={admissions.admissionsByDepartment || []}>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} strokeOpacity={0.2} />
                    <XAxis dataKey="department" tick={{ fontSize: 9 }} interval={0} angle={-25} textAnchor="end" height={48} />
                    <YAxis tick={{ fontSize: 10 }} />
                    <Tooltip />
                    <Bar dataKey="count" fill="#10b981" radius={[4, 4, 0, 0]} name="Admissions" />
                  </ReBarChart>
                </ResponsiveContainer>
              </div>
            </div>

            {/* Common Diseases */}
            <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 shadow-sm">
              <h2 className="text-sm font-bold text-slate-800 dark:text-white flex items-center gap-2 mb-4">
                <BarChartIcon className="h-4 w-4 text-purple-600" aria-hidden="true" />
                Top Diagnoses
              </h2>
              <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <ReBarChart data={(diseases.topDiseases || []).slice(0, 8)}>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} strokeOpacity={0.2} />
                    <XAxis dataKey="disease" tick={{ fontSize: 9 }} interval={0} angle={-25} textAnchor="end" height={48} />
                    <YAxis tick={{ fontSize: 10 }} />
                    <Tooltip />
                    <Bar dataKey="count" fill="#8b5cf6" radius={[4, 4, 0, 0]} name="Cases" />
                  </ReBarChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>

          {/* Monthly Registrations vs Admissions Trend */}
          <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 shadow-sm">
            <h2 className="text-sm font-bold text-slate-800 dark:text-white flex items-center gap-2 mb-4">
              <TrendingUp className="h-4 w-4 text-hospital-600" aria-hidden="true" />
              Monthly Patient Registrations & Admissions (Last 12 Months)
            </h2>
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={combinedTrends}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} strokeOpacity={0.2} />
                  <XAxis dataKey="month" tick={{ fontSize: 10 }} />
                  <YAxis tick={{ fontSize: 10 }} />
                  <Tooltip />
                  <Legend />
                  <Area type="monotone" dataKey="registrations" name="New Registrations" stroke="#0284c7" fill="#0284c7" fillOpacity={0.2} />
                  <Area type="monotone" dataKey="admissions" name="Inpatient Admissions" stroke="#10b981" fill="#10b981" fillOpacity={0.2} />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Dashboard;
