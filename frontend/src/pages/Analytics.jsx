import React, { useState, useEffect } from 'react';
import {
  getAnalyticsOverviewApi,
  getAnalyticsDemographicsApi,
  getAnalyticsDiseasesApi,
  getAnalyticsAdmissionsApi,
  getAnalyticsLabsApi,
  getAnalyticsDepartmentsApi,
} from '../services/api';
import FiltersBar from '../components/FiltersBar';
import { CHART_COLORS } from '../constants/hospitalData';
import { exportToJson } from '../utils/exportCsv';
import { useToast } from '../context/ToastContext';
import {
  BarChart3,
  Cpu,
  Server,
  UserCheck,
  Users,
  Activity,
  FlaskConical,
  Clock,
  Download,
} from 'lucide-react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  PieChart,
  Pie,
  Cell,
  XAxis,
  YAxis,
  Tooltip,
  Legend,
  CartesianGrid,
} from 'recharts';

const INITIAL_FILTERS = {
  gender: 'All',
  ageGroup: 'All',
  department: 'All',
  diagnosis: 'All',
  doctor: 'All',
  status: 'All',
  city: 'All',
  startDate: '',
  endDate: '',
};

const Analytics = () => {
  const { showToast } = useToast();
  const [filters, setFilters] = useState(INITIAL_FILTERS);
  const [overview, setOverview] = useState({});
  const [demographics, setDemographics] = useState({ genderDistribution: [], ageGroups: [], insuranceDistribution: [] });
  const [diseases, setDiseases] = useState({ topDiseases: [] });
  const [admissions, setAdmissions] = useState({ admissionsByDepartment: [], doctorPatientCount: [], avgStayByDepartment: [] });
  const [labs, setLabs] = useState({ testCategories: [], statusBreakdown: [] });
  const [departments, setDepartments] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchData = async () => {
      setLoading(true);
      try {
        const [oRes, demoRes, dRes, aRes, lRes, deptRes] = await Promise.all([
          getAnalyticsOverviewApi(filters),
          getAnalyticsDemographicsApi(filters),
          getAnalyticsDiseasesApi(filters),
          getAnalyticsAdmissionsApi(filters),
          getAnalyticsLabsApi(filters),
          getAnalyticsDepartmentsApi(filters),
        ]);
        setOverview(oRes.data);
        setDemographics(demoRes.data);
        setDiseases(dRes.data);
        setAdmissions(aRes.data);
        setLabs(lRes.data);
        setDepartments(deptRes.data);
      } catch (err) {
        console.error('Error fetching analytics:', err);
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, [filters]);

  const handleFilterChange = (field, value) => {
    setFilters((prev) => ({ ...prev, [field]: value }));
  };

  const handleReset = () => {
    setFilters(INITIAL_FILTERS);
    showToast('Analytics filters reset', 'info');
  };

  const handleExportReport = () => {
    exportToJson(`hospital-analytics-report-${new Date().toISOString().split('T')[0]}.json`, {
      generatedAt: new Date().toISOString(),
      filters,
      overview,
      demographics,
      diseases,
      admissions,
      labs,
      departments,
    });
    showToast('Analytics report exported as JSON!', 'success');
  };

  return (
    <div className="space-y-6">
      <div className="border-b border-slate-200 dark:border-slate-800 pb-4 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-slate-900 dark:text-white tracking-tight flex items-center gap-2">
            <BarChart3 className="h-5 w-5 text-hospital-600" aria-hidden="true" />
            Hospital Analytics & Big Data Pipelines
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Multi-dimensional MongoDB aggregation statistics across demographics, clinical visits, labs, and length of stay
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <span className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-hospital-700 dark:text-hospital-300 bg-hospital-50 dark:bg-hospital-950/60 border border-hospital-200 dark:border-hospital-800 rounded-lg">
            <Clock className="h-3.5 w-3.5" aria-hidden="true" />
            Avg Stay: {overview?.avgLengthOfStay || 0} Days
          </span>
          <button
            type="button"
            onClick={handleExportReport}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-1.5 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800"
          >
            <Download className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Export JSON Report</span>
          </button>
        </div>
      </div>

      <FiltersBar filters={filters} onFilterChange={handleFilterChange} onReset={handleReset} />

      {loading ? (
        <div className="p-12 text-center text-slate-500 text-xs">Computing MongoDB aggregation pipelines...</div>
      ) : (
        <div className="space-y-6">
          {/* Charts Row */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 shadow-sm">
              <h2 className="text-sm font-bold text-slate-800 dark:text-white mb-4 flex items-center gap-2">
                <Users className="h-4 w-4 text-blue-600" aria-hidden="true" />
                Age Group Distribution ($bucket)
              </h2>
              <div className="h-56">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={demographics.ageGroups || []}>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} strokeOpacity={0.2} />
                    <XAxis dataKey="ageGroup" tick={{ fontSize: 10 }} />
                    <YAxis tick={{ fontSize: 10 }} />
                    <Tooltip />
                    <Bar dataKey="count" fill="#0284c7" radius={[4, 4, 0, 0]} name="Patients" />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 shadow-sm">
              <h2 className="text-sm font-bold text-slate-800 dark:text-white mb-4 flex items-center gap-2">
                <FlaskConical className="h-4 w-4 text-teal-600" aria-hidden="true" />
                Lab Result Status Split
              </h2>
              <div className="h-56">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={labs.statusBreakdown || []}
                      dataKey="count"
                      nameKey="status"
                      cx="50%"
                      cy="50%"
                      innerRadius={45}
                      outerRadius={70}
                      paddingAngle={3}
                    >
                      {(labs.statusBreakdown || []).map((_, idx) => (
                        <Cell key={idx} fill={CHART_COLORS[idx % CHART_COLORS.length]} />
                      ))}
                    </Pie>
                    <Tooltip />
                    <Legend />
                  </PieChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 shadow-sm">
              <h2 className="text-sm font-bold text-slate-800 dark:text-white mb-4 flex items-center gap-2">
                <Activity className="h-4 w-4 text-amber-600" aria-hidden="true" />
                Insurance Coverage Split
              </h2>
              <div className="h-56">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={demographics.insuranceDistribution || []}
                      dataKey="count"
                      nameKey="insurance"
                      cx="50%"
                      cy="50%"
                      innerRadius={45}
                      outerRadius={70}
                      paddingAngle={3}
                    >
                      {(demographics.insuranceDistribution || []).map((_, idx) => (
                        <Cell key={idx} fill={CHART_COLORS[(idx + 2) % CHART_COLORS.length]} />
                      ))}
                    </Pie>
                    <Tooltip />
                    <Legend />
                  </PieChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>

          {/* Breakdown Cards */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 shadow-sm space-y-3">
              <h3 className="text-sm font-bold text-slate-800 dark:text-white flex items-center gap-2 border-b border-slate-100 dark:border-slate-800 pb-2">
                <Cpu className="h-4 w-4 text-purple-600" aria-hidden="true" />
                Common Diseases
              </h3>
              <div className="space-y-2">
                {(diseases.topDiseases || []).slice(0, 6).map((item, idx) => (
                  <div key={item.disease} className="flex items-center justify-between text-xs p-2 rounded-lg bg-slate-50 dark:bg-slate-800/60">
                    <span className="font-semibold text-slate-800 dark:text-slate-100">{idx + 1}. {item.disease}</span>
                    <span className="font-bold text-purple-700 dark:text-purple-400">{item.count.toLocaleString()} cases</span>
                  </div>
                ))}
              </div>
            </div>

            <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 shadow-sm space-y-3">
              <h3 className="text-sm font-bold text-slate-800 dark:text-white flex items-center gap-2 border-b border-slate-100 dark:border-slate-800 pb-2">
                <Server className="h-4 w-4 text-emerald-600" aria-hidden="true" />
                Department Clinical Volume
              </h3>
              <div className="space-y-2">
                {departments.slice(0, 6).map((dept) => (
                  <div key={dept.department} className="flex items-center justify-between text-xs p-2 rounded-lg bg-slate-50 dark:bg-slate-800/60">
                    <span className="font-semibold text-slate-800 dark:text-slate-100">{dept.department}</span>
                    <span className="font-bold text-emerald-700 dark:text-emerald-400">{dept.totalVisits.toLocaleString()} visits</span>
                  </div>
                ))}
              </div>
            </div>

            <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 shadow-sm space-y-3">
              <h3 className="text-sm font-bold text-slate-800 dark:text-white flex items-center gap-2 border-b border-slate-100 dark:border-slate-800 pb-2">
                <UserCheck className="h-4 w-4 text-hospital-600" aria-hidden="true" />
                Physician Admissions & Avg Stay
              </h3>
              <div className="space-y-2">
                {(admissions.doctorPatientCount || []).slice(0, 6).map((doc) => (
                  <div key={doc.doctor} className="flex items-center justify-between text-xs p-2 rounded-lg bg-slate-50 dark:bg-slate-800/60">
                    <span className="font-semibold text-slate-800 dark:text-slate-100">{doc.doctor}</span>
                    <span className="font-bold text-hospital-700 dark:text-hospital-400">{doc.count.toLocaleString()} admissions</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Analytics;
