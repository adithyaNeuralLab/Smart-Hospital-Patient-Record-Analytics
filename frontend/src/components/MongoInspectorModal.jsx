import React, { useState, useEffect } from 'react';
import Modal from './Modal';
import { getAnalyticsOverviewApi, getHealthApi } from '../services/api';
import { Database, Code, Layers, Zap, CheckCircle } from 'lucide-react';

const MongoInspectorModal = ({ isOpen, onClose }) => {
  const [activeTab, setActiveTab] = useState('overview');
  const [counts, setCounts] = useState(null);
  const [health, setHealth] = useState(null);

  useEffect(() => {
    if (!isOpen) return;
    Promise.all([
      getAnalyticsOverviewApi({}).catch(() => ({ data: null })),
      getHealthApi().catch(() => ({ data: null })),
    ]).then(([ov, hl]) => {
      if (ov.data) setCounts(ov.data);
      if (hl.data) setHealth(hl.data);
    });
  }, [isOpen]);

  const collections = [
    { name: 'patients', count: counts?.totalPatients ?? '—', desc: 'Demographics, contact info, blood group, city, emergency contacts, insurance type.' },
    { name: 'doctors', count: counts?.totalDoctors ?? '—', desc: 'Medical staff specializations, consultation fees, cabin assignments, status.' },
    { name: 'medicalrecords', count: counts?.totalMedicalRecords ?? '—', desc: 'Clinical visit logs, vital signs, symptoms array, diagnosis, and treatment notes.' },
    { name: 'labresults', count: counts?.totalLabTests ?? '—', desc: 'Diagnostic test outputs, normal ranges, units, and status classification.' },
    { name: 'admissions', count: counts?.totalAdmissions ?? '—', desc: 'Inpatient bed allocation, stay duration tracking, and discharge timestamps.' },
    { name: 'appointments', count: counts?.totalAppointments ?? '—', desc: 'Scheduled outpatient, telehealth, and follow-up consultations.' },
  ];

  return (
    <Modal isOpen={isOpen} onClose={onClose} title="Database Architecture & Pipeline Inspector">
      <div className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-emerald-950/90 p-3.5 border border-emerald-800/60">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-emerald-600 text-white font-bold shadow-md">
              <Database className="h-5 w-5" aria-hidden="true" />
            </div>
            <div>
              <p className="text-xs font-bold text-emerald-200">MongoDB Document Store</p>
              <p className="text-[11px] text-emerald-300/80">
                Status: {health?.database || 'connected'} • Uptime: {health?.uptimeSeconds ?? 0}s
              </p>
            </div>
          </div>
          <span className="rounded-md bg-emerald-900/70 px-2.5 py-1 text-[11px] font-mono font-bold text-emerald-200 border border-emerald-700/50">
            db: smart_hospital
          </span>
        </div>

        <div className="flex gap-2 border-b border-slate-200 dark:border-slate-700" role="tablist">
          {[
            { id: 'overview', label: 'Collections & Live Counts', icon: Layers },
            { id: 'aggregation', label: 'Aggregation Pipelines', icon: Code },
            { id: 'indexing', label: 'Indexing & Security', icon: Zap },
          ].map((tab) => {
            const Icon = tab.icon;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={activeTab === tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`flex items-center gap-1.5 border-b-2 px-3 py-2 text-xs font-semibold transition-all ${
                  activeTab === tab.id
                    ? 'border-emerald-600 text-emerald-700 dark:text-emerald-400 bg-emerald-50/50 dark:bg-emerald-950/30'
                    : 'border-transparent text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200'
                }`}
              >
                <Icon className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>

        {activeTab === 'overview' && (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
            {collections.map((c) => (
              <div key={c.name} className="rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/60 p-3">
                <div className="flex items-center justify-between mb-1">
                  <span className="font-mono font-bold text-slate-800 dark:text-slate-100 text-xs">db.{c.name}</span>
                  <span className="rounded bg-emerald-100 dark:bg-emerald-950 px-2 py-0.5 text-[10px] font-bold text-emerald-800 dark:text-emerald-300">
                    {typeof c.count === 'number' ? `${c.count.toLocaleString()} docs` : c.count}
                  </span>
                </div>
                <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-snug">{c.desc}</p>
              </div>
            ))}
          </div>
        )}

        {activeTab === 'aggregation' && (
          <div className="space-y-3 text-xs">
            <div className="rounded-xl border border-slate-800 bg-slate-950 p-4 font-mono text-[11px] text-emerald-400 overflow-x-auto space-y-2">
              <p className="text-slate-400 font-sans font-bold">// Multi-stage $facet & $bucket Aggregation Pipeline</p>
              <pre className="text-emerald-300 leading-relaxed">{`const pipeline = [
  { $match: matchFilter },
  {
    $facet: {
      genderDistribution: [{ $group: { _id: '$gender', count: { $sum: 1 } } }],
      ageGroups: [
        {
          $bucket: {
            groupBy: '$age',
            boundaries: [0, 19, 31, 46, 61, 131],
            default: '61+',
            output: { count: { $sum: 1 } }
          }
        }
      ],
      insuranceDistribution: [{ $group: { _id: '$insuranceType', count: { $sum: 1 } } }]
    }
  }
];`}</pre>
            </div>
          </div>
        )}

        {activeTab === 'indexing' && (
          <div className="space-y-3 text-xs">
            <div className="rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/60 p-3.5 space-y-2">
              <p className="font-bold text-slate-800 dark:text-slate-100">Indexes & Query Security Guards:</p>
              <ul className="space-y-1.5 text-[11px] text-slate-600 dark:text-slate-300">
                <li className="flex items-center gap-1.5">
                  <CheckCircle className="h-3.5 w-3.5 text-emerald-600 shrink-0" aria-hidden="true" />
                  <span><code className="font-mono">patientId: 1</code>, <code className="font-mono">email: 1</code> unique indexes</span>
                </li>
                <li className="flex items-center gap-1.5">
                  <CheckCircle className="h-3.5 w-3.5 text-emerald-600 shrink-0" aria-hidden="true" />
                  <span>Compound indexes on <code className="font-mono">{'{ department: 1, diagnosis: 1 }'}</code> and <code className="font-mono">{'{ visitDate: -1 }'}</code></span>
                </li>
                <li className="flex items-center gap-1.5">
                  <CheckCircle className="h-3.5 w-3.5 text-emerald-600 shrink-0" aria-hidden="true" />
                  <span>Mongoose <code className="font-mono">sanitizeFilter</code> + recursive <code className="font-mono">$</code>-operator stripping & ReDoS regex escaping</span>
                </li>
              </ul>
            </div>
          </div>
        )}

        <div className="flex justify-end pt-2 border-t border-slate-100 dark:border-slate-800">
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg bg-slate-800 dark:bg-slate-700 px-4 py-2 text-xs font-semibold text-white hover:bg-slate-700 dark:hover:bg-slate-600"
          >
            Close Inspector
          </button>
        </div>
      </div>
    </Modal>
  );
};

export default MongoInspectorModal;
