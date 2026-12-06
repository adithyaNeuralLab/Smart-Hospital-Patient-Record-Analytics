import React, { useEffect, useState } from 'react';
import {
  Building2,
  DatabaseBackup,
  FileSpreadsheet,
  GitBranch,
  Play,
  Shield,
  Stethoscope,
} from 'lucide-react';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid } from 'recharts';
import {
  createBranchApi,
  createReferralApi,
  exportEncryptedBackupApi,
  getBranchesApi,
  getReferralsApi,
  getReportMetadataApi,
  getSystemDiagnosticsApi,
  getSystemMetricsApi,
  restoreEncryptedBackupApi,
  runCustomReportApi,
  runRetentionArchiveApi,
} from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import PatientSelector from '../components/PatientSelector';

const ReportsAndAdmin = () => {
  const { isAdmin } = useAuth();
  const { showToast } = useToast();
  const [tab, setTab] = useState('reports');

  // Custom Report Builder
  const [schema, setSchema] = useState([]);
  const [reportCfg, setReportCfg] = useState({ collection: 'patients', groupBy: 'city', metric: 'count', metricField: '' });
  const [reportResult, setReportResult] = useState(null);

  // Branches & Referrals
  const [branchInfo, setBranchInfo] = useState({ branches: [], consolidated: {} });
  const [referrals, setReferrals] = useState([]);
  const [branchForm, setBranchForm] = useState({ name: '', city: '', state: '', totalBeds: 100, icuBeds: 20 });
  const [refForm, setRefForm] = useState({ patientId: '', toHospitalName: '', department: 'Cardiology', reason: '' });

  // System Metrics, Diagnostics, Backup & Audit
  const [sysMetrics, setSysMetrics] = useState(null);
  const [diagnostics, setDiagnostics] = useState(null);
  const [backupJson, setBackupJson] = useState('');

  useEffect(() => {
    getReportMetadataApi().then((r) => setSchema(r.data || [])).catch(() => {});
    getBranchesApi().then((r) => setBranchInfo(r.data || { branches: [], consolidated: {} })).catch(() => {});
    getReferralsApi().then((r) => setReferrals(r.data || [])).catch(() => {});
    if (isAdmin) {
      getSystemMetricsApi().then((r) => setSysMetrics(r.data)).catch(() => {});
      getSystemDiagnosticsApi().then((r) => setDiagnostics(r.data)).catch(() => {});
    }
  }, [isAdmin]);

  const activeColSchema = schema.find((s) => s.collection === reportCfg.collection);

  const handleRunReport = async (e) => {
    e.preventDefault();
    try {
      const res = await runCustomReportApi(reportCfg);
      setReportResult(res.data);
      showToast('Custom aggregation pipeline executed', 'success');
    } catch (err) {
      showToast(err.response?.data?.message || 'Report query failed', 'error');
    }
  };

  const exportReportExcelCsv = (ext) => {
    if (!reportResult?.rows?.length) return;
    const header = 'Group,Value,Count\n';
    const body = reportResult.rows.map((r) => `"${String(r.label).replace(/"/g, '""')}",${r.value},${r.count}`).join('\n');
    const blob = new Blob([header + body], { type: ext === 'xls' ? 'application/vnd.ms-excel' : 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `hospital-report-${reportCfg.collection}.${ext}`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleAddBranch = async (e) => {
    e.preventDefault();
    try {
      await createBranchApi(branchForm);
      showToast('Hospital branch created', 'success');
      setBranchForm({ name: '', city: '', state: '', totalBeds: 100, icuBeds: 20 });
      const r = await getBranchesApi();
      setBranchInfo(r.data);
    } catch (err) {
      showToast(err.response?.data?.message || 'Could not create branch', 'error');
    }
  };

  const handleCreateReferral = async (e) => {
    e.preventDefault();
    try {
      await createReferralApi(refForm);
      showToast('Inter-hospital referral submitted', 'success');
      setRefForm({ patientId: '', toHospitalName: '', department: 'Cardiology', reason: '' });
      const r = await getReferralsApi();
      setReferrals(r.data || []);
    } catch (err) {
      showToast(err.response?.data?.message || 'Referral failed', 'error');
    }
  };

  const handleExportBackup = async () => {
    try {
      const res = await exportEncryptedBackupApi();
      const payloadStr = JSON.stringify(res.data, null, 2);
      setBackupJson(payloadStr);
      const blob = new Blob([payloadStr], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `smarthospital-encrypted-backup-${Date.now()}.json`;
      a.click();
      URL.revokeObjectURL(url);
      showToast('AES-256-GCM encrypted backup exported', 'success');
    } catch (err) {
      showToast(err.response?.data?.message || 'Backup failed', 'error');
    }
  };

  const handleVerifyRestore = async () => {
    try {
      const parsed = JSON.parse(backupJson);
      const res = await restoreEncryptedBackupApi({ encryptedPayload: parsed.encryptedPayload, dryRun: true });
      showToast(`Backup verified cleanly (AES-256-GCM)`, 'success');
      console.info('Dry-run restore counts:', res.data?.counts);
    } catch (err) {
      showToast(err.response?.data?.message || 'Invalid backup JSON', 'error');
    }
  };

  const handleRunRetention = async () => {
    try {
      const res = await runRetentionArchiveApi(365);
      showToast(`Retention archival complete (${res.data?.archivedCount || 0} archived)`, 'info');
    } catch (err) {
      showToast(err.response?.data?.message || 'Retention run failed', 'error');
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900 dark:text-white flex items-center gap-2">
          <Shield className="h-6 w-6 text-sky-600 dark:text-sky-400" aria-hidden="true" />
          Custom Reports Engine, Multi-Hospital Network & System Security
        </h1>
        <p className="text-xs text-slate-500 mt-1">
          Visual aggregation report builder, multi-branch referrals, MongoDB/Redis diagnostics, audit trails, and AES-256-GCM encrypted backups.
        </p>
      </div>

      <div className="inline-flex flex-wrap rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 p-1 text-xs font-semibold">
        <button type="button" onClick={() => setTab('reports')} className={`px-3.5 py-1.5 rounded-lg flex items-center gap-1.5 ${tab === 'reports' ? 'bg-sky-600 text-white' : ''}`}>
          <FileSpreadsheet className="h-3.5 w-3.5" /> Custom Report Builder
        </button>
        <button type="button" onClick={() => setTab('branches')} className={`px-3.5 py-1.5 rounded-lg flex items-center gap-1.5 ${tab === 'branches' ? 'bg-sky-600 text-white' : ''}`}>
          <Building2 className="h-3.5 w-3.5" /> Multi-Hospital & Referrals
        </button>
        {isAdmin && (
          <button type="button" onClick={() => setTab('security')} className={`px-3.5 py-1.5 rounded-lg flex items-center gap-1.5 ${tab === 'security' ? 'bg-sky-600 text-white' : ''}`}>
            <DatabaseBackup className="h-3.5 w-3.5" /> Monitoring, Audit & Backups
          </button>
        )}
      </div>

      {tab === 'reports' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 text-xs">
          <form onSubmit={handleRunReport} className="lg:col-span-4 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-3">
            <h2 className="text-sm font-bold">No-Code Aggregation Pipeline</h2>
            <div>
              <label htmlFor="rep-col" className="block font-medium mb-1">Collection</label>
              <select
                id="rep-col"
                value={reportCfg.collection}
                onChange={(e) => {
                  const nextCol = schema.find((s) => s.collection === e.target.value);
                  setReportCfg({
                    ...reportCfg,
                    collection: e.target.value,
                    groupBy: nextCol?.groupFields?.[0] || '',
                    metricField: nextCol?.numericFields?.[0] || '',
                  });
                }}
                className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2"
              >
                {schema.map((s) => (
                  <option key={s.collection} value={s.collection}>{s.collection}</option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="rep-grp" className="block font-medium mb-1">Group By Field</label>
              <select
                id="rep-grp"
                value={reportCfg.groupBy}
                onChange={(e) => setReportCfg({ ...reportCfg, groupBy: e.target.value })}
                className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2"
              >
                {(activeColSchema?.groupFields || []).map((gf) => (
                  <option key={gf} value={gf}>{gf}</option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="rep-met" className="block font-medium mb-1">Metric</label>
              <select
                id="rep-met"
                value={reportCfg.metric}
                onChange={(e) => setReportCfg({ ...reportCfg, metric: e.target.value })}
                className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2"
              >
                <option value="count">Record Count</option>
                {activeColSchema?.numericFields?.length > 0 && <option value="sum">Sum</option>}
                {activeColSchema?.numericFields?.length > 0 && <option value="avg">Average</option>}
              </select>
            </div>
            <button type="submit" className="w-full inline-flex items-center justify-center gap-1.5 rounded-xl bg-sky-600 py-2.5 font-bold text-white">
              <Play className="h-4 w-4" aria-hidden="true" /> Execute Report Pipeline
            </button>
          </form>

          <div className="lg:col-span-8 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-4">
            {!reportResult ? (
              <div className="py-16 text-center text-slate-500">Select a collection and grouping field to visualize live MongoDB aggregations.</div>
            ) : (
              <>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="font-bold text-sm">
                    {reportResult.collection} grouped by {reportResult.groupBy} ({reportResult.metric})
                  </div>
                  <div className="flex gap-2">
                    <button type="button" onClick={() => exportReportExcelCsv('csv')} className="rounded-lg border border-slate-300 px-3 py-1 font-semibold">Export CSV</button>
                    <button type="button" onClick={() => exportReportExcelCsv('xls')} className="rounded-lg border border-emerald-500/40 px-3 py-1 font-semibold text-emerald-600">Export Excel (.xls)</button>
                  </div>
                </div>
                <div className="h-64">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={reportResult.rows}>
                      <CartesianGrid strokeDasharray="3 3" opacity={0.2} />
                      <XAxis dataKey="label" tick={{ fontSize: 11 }} />
                      <YAxis tick={{ fontSize: 11 }} />
                      <Tooltip />
                      <Bar dataKey="value" fill="#0284c7" radius={[6, 6, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </>
            )}
          </div>
        </div>
      )}

      {tab === 'branches' && (
        <div className="space-y-6 text-xs">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4">
              <div className="text-slate-500">Hospital Branches</div>
              <div className="text-2xl font-bold mt-1">{branchInfo.consolidated?.branchCount || 0}</div>
            </div>
            <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4">
              <div className="text-slate-500">Consolidated Patients</div>
              <div className="text-2xl font-bold mt-1">{branchInfo.consolidated?.totalPatients || 0}</div>
            </div>
            <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4">
              <div className="text-slate-500">Doctors Network</div>
              <div className="text-2xl font-bold mt-1">{branchInfo.consolidated?.totalDoctors || 0}</div>
            </div>
            <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4">
              <div className="text-slate-500">Active Inpatients</div>
              <div className="text-2xl font-bold mt-1">{branchInfo.consolidated?.activeInpatients || 0}</div>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-4">
              <h2 className="text-sm font-bold">Hospital Branches</h2>
              {isAdmin && (
                <form onSubmit={handleAddBranch} className="grid grid-cols-2 gap-2">
                  <input required placeholder="Branch Name" value={branchForm.name} onChange={(e) => setBranchForm({ ...branchForm, name: e.target.value })} className="rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-1.5" />
                  <input required placeholder="City" value={branchForm.city} onChange={(e) => setBranchForm({ ...branchForm, city: e.target.value })} className="rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-1.5" />
                  <input placeholder="State" value={branchForm.state} onChange={(e) => setBranchForm({ ...branchForm, state: e.target.value })} className="rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-1.5" />
                  <button type="submit" className="rounded-lg bg-sky-600 font-semibold text-white py-1.5">+ Add Branch</button>
                </form>
              )}
              <div className="space-y-2">
                {branchInfo.branches.map((b) => (
                  <div key={b._id} className="rounded-xl border border-slate-200 dark:border-slate-800 p-3">
                    <div className="font-bold">{b.branchCode} · {b.name} {b.isHeadquarters && <span className="text-amber-500">(HQ)</span>}</div>
                    <div className="text-slate-500">{b.city}, {b.state} · {b.totalBeds} Beds ({b.icuBeds} ICU)</div>
                  </div>
                ))}
              </div>
            </div>

            <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-4">
              <h2 className="text-sm font-bold flex items-center gap-1.5"><GitBranch className="h-4 w-4 text-sky-500" /> Inter-Hospital Referrals</h2>
              <form onSubmit={handleCreateReferral} className="space-y-2">
                <PatientSelector value={refForm.patientId} onChange={(val) => setRefForm({ ...refForm, patientId: val })} />
                <div className="grid grid-cols-2 gap-2">
                  <input required placeholder="Destination Hospital" value={refForm.toHospitalName} onChange={(e) => setRefForm({ ...refForm, toHospitalName: e.target.value })} className="rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-1.5" />
                  <input required placeholder="Department" value={refForm.department} onChange={(e) => setRefForm({ ...refForm, department: e.target.value })} className="rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-1.5" />
                </div>
                <input required placeholder="Clinical reason for transfer" value={refForm.reason} onChange={(e) => setRefForm({ ...refForm, reason: e.target.value })} className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-1.5" />
                <button type="submit" className="rounded-lg bg-sky-600 px-4 py-1.5 font-semibold text-white">Issue Referral</button>
              </form>
              <div className="space-y-2 max-h-48 overflow-y-auto">
                {referrals.map((r) => (
                  <div key={r._id} className="rounded-xl border border-slate-200 dark:border-slate-800 p-2.5">
                    <div className="font-bold text-sky-600">{r.referralId} → {r.toHospitalName} ({r.status})</div>
                    <div className="text-slate-500">{r.patientId?.firstName} {r.patientId?.lastName} · {r.department} · {r.reason}</div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {tab === 'security' && isAdmin && (
        <div className="space-y-6 text-xs">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-3">
              <h2 className="text-sm font-bold flex items-center gap-1.5"><Stethoscope className="h-4 w-4 text-emerald-500" /> DB & Cache Diagnostics</h2>
              {diagnostics ? (
                <div className="grid grid-cols-2 gap-2 rounded-xl bg-slate-50 dark:bg-slate-950 p-3">
                  <div>MongoDB: <strong className="text-emerald-600">{diagnostics.mongoConnected ? 'Connected' : 'Down'}</strong></div>
                  <div>Ping Latency: <strong>{diagnostics.mongoPingMs} ms</strong></div>
                  <div>Cache Mode: <strong>{diagnostics.cacheStats?.mode || 'memory'}</strong></div>
                  <div>Redis Status: <strong>{diagnostics.redisPingOk ? 'Reachable' : 'Memory Fallback'}</strong></div>
                  <div>API Requests: <strong>{sysMetrics?.metrics?.totalRequests || 0}</strong></div>
                  <div>Avg Latency: <strong>{sysMetrics?.metrics?.avgLatencyMs || 0} ms</strong></div>
                </div>
              ) : (
                <div className="text-slate-500">Loading system diagnostics...</div>
              )}
            </div>

            <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-3">
              <h2 className="text-sm font-bold">AES-256-GCM Encrypted Backup, Restore & Retention</h2>
              <div className="flex flex-wrap gap-2">
                <button type="button" onClick={handleExportBackup} className="rounded-xl bg-sky-600 px-3.5 py-2 font-bold text-white">
                  Export Encrypted Backup
                </button>
                <button type="button" onClick={handleVerifyRestore} disabled={!backupJson} className="rounded-xl border border-emerald-500/40 px-3.5 py-2 font-semibold text-emerald-600 disabled:opacity-40">
                  Dry-Run Verify Restore
                </button>
                <button type="button" onClick={handleRunRetention} className="rounded-xl border border-amber-500/40 px-3.5 py-2 font-semibold text-amber-600">
                  Run Retention Archival
                </button>
              </div>
              <textarea
                rows={3}
                placeholder="Paste exported encrypted backup JSON to verify or restore..."
                value={backupJson}
                onChange={(e) => setBackupJson(e.target.value)}
                className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 font-mono text-[11px]"
              />
            </div>
          </div>

          <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5">
            <h2 className="text-sm font-bold mb-3">Clinical Security Audit Trail</h2>
            <div className="table-wrapper max-h-64">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-slate-200 dark:border-slate-800 text-slate-500 uppercase text-[11px]">
                  <tr>
                    <th className="py-2 pr-4">Actor</th>
                    <th className="py-2 pr-4">Role</th>
                    <th className="py-2 pr-4">Action</th>
                    <th className="py-2 pr-4">Resource</th>
                    <th className="py-2">Timestamp</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                  {(sysMetrics?.auditLogs || []).map((log) => (
                    <tr key={log._id}>
                      <td className="py-2 pr-4 font-semibold">{log.actorName || 'System'}</td>
                      <td className="py-2 pr-4 uppercase">{log.actorRole}</td>
                      <td className="py-2 pr-4 font-mono text-sky-600">{log.action}</td>
                      <td className="py-2 pr-4">{log.resourceType}</td>
                      <td className="py-2">{new Date(log.createdAt).toLocaleString()}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default ReportsAndAdmin;
