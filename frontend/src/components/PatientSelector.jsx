import React, { useState, useEffect, useId } from 'react';
import { getPatientsApi } from '../services/api';
import { Search } from 'lucide-react';

const PatientSelector = ({ value, onChange, disabled = false }) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [patients, setPatients] = useState([]);
  const [loading, setLoading] = useState(false);
  const selectId = useId();
  const searchId = useId();

  useEffect(() => {
    let active = true;
    const timer = setTimeout(async () => {
      setLoading(true);
      try {
        const res = await getPatientsApi({ limit: 50, search: searchTerm });
        if (!active) return;
        const list = res.data.patients || [];
        setPatients(list);
        if (!value && list.length > 0) {
          onChange(list[0]._id);
        }
      } catch (err) {
        console.error('Patient lookup failed:', err);
      } finally {
        if (active) setLoading(false);
      }
    }, 200);

    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [searchTerm]);

  return (
    <div className="space-y-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-800/50 p-3">
      <div className="flex items-center justify-between gap-2">
        <label htmlFor={selectId} className="block text-xs font-semibold text-slate-700 dark:text-slate-200">
          Select Patient *
        </label>
        <div className="relative w-52">
          <Search className="absolute left-2.5 top-2 h-3.5 w-3.5 text-slate-400" aria-hidden="true" />
          <input
            id={searchId}
            type="search"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Filter by name or ID..."
            aria-label="Filter patients list"
            className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 pl-8 pr-2.5 py-1 text-[11px] text-slate-700 dark:text-slate-200"
          />
        </div>
      </div>

      <select
        id={selectId}
        value={value}
        disabled={disabled || loading}
        onChange={(e) => onChange(e.target.value)}
        required
        className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 p-2 text-xs text-slate-800 dark:text-slate-100"
      >
        {patients.length === 0 ? (
          <option value="">{loading ? 'Searching patients...' : 'No patients found'}</option>
        ) : (
          patients.map((p) => (
            <option key={p._id} value={p._id}>
              {p.firstName} {p.lastName} ({p.patientId}) — {p.phone}
            </option>
          ))
        )}
      </select>
    </div>
  );
};

export default PatientSelector;
