import React, { useId } from 'react';
import { Filter, RotateCcw } from 'lucide-react';
import { DEPARTMENTS, DIAGNOSES, CITIES, DOCTORS_LIST } from '../constants/hospitalData';

const FiltersBar = ({ filters, onFilterChange, onReset }) => {
  const baseId = useId();

  return (
    <div role="search" aria-label="Analytics filters">
      <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 shadow-sm">
        <div className="flex items-center justify-between mb-3 border-b border-slate-100 dark:border-slate-800 pb-2">
          <div className="flex items-center gap-2 text-slate-800 dark:text-slate-100 font-semibold text-sm">
            <Filter className="h-4 w-4 text-hospital-600" aria-hidden="true" />
            <span>Dynamic Aggregation Filters</span>
          </div>
          <button
            type="button"
            onClick={onReset}
            className="flex items-center gap-1 text-xs font-medium text-slate-500 dark:text-slate-400 hover:text-hospital-600 transition-colors"
          >
            <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Reset Filters</span>
          </button>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 lg:grid-cols-9 gap-3">
          <div>
            <label htmlFor={`${baseId}-gender`} className="block text-[11px] font-medium text-slate-500 dark:text-slate-400 mb-1">
              Gender
            </label>
            <select
              id={`${baseId}-gender`}
              name="gender"
              value={filters.gender || 'All'}
              onChange={(e) => onFilterChange('gender', e.target.value)}
              className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-2.5 py-1.5 text-xs text-slate-700 dark:text-slate-200"
            >
              <option value="All">All Genders</option>
              <option value="Male">Male</option>
              <option value="Female">Female</option>
              <option value="Other">Other</option>
            </select>
          </div>

          <div>
            <label htmlFor={`${baseId}-age`} className="block text-[11px] font-medium text-slate-500 dark:text-slate-400 mb-1">
              Age Group
            </label>
            <select
              id={`${baseId}-age`}
              value={filters.ageGroup || 'All'}
              onChange={(e) => onFilterChange('ageGroup', e.target.value)}
              className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-2.5 py-1.5 text-xs text-slate-700 dark:text-slate-200"
            >
              <option value="All">All Ages</option>
              <option value="0-18">0–18 Years</option>
              <option value="19-30">19–30 Years</option>
              <option value="31-45">31–45 Years</option>
              <option value="46-60">46–60 Years</option>
              <option value="61+">61+ Years</option>
            </select>
          </div>

          <div>
            <label htmlFor={`${baseId}-dept`} className="block text-[11px] font-medium text-slate-500 dark:text-slate-400 mb-1">
              Department
            </label>
            <select
              id={`${baseId}-dept`}
              value={filters.department || 'All'}
              onChange={(e) => onFilterChange('department', e.target.value)}
              className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-2.5 py-1.5 text-xs text-slate-700 dark:text-slate-200"
            >
              <option value="All">All</option>
              {DEPARTMENTS.map((d) => (
                <option key={d} value={d}>{d}</option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor={`${baseId}-diag`} className="block text-[11px] font-medium text-slate-500 dark:text-slate-400 mb-1">
              Diagnosis
            </label>
            <select
              id={`${baseId}-diag`}
              value={filters.diagnosis || 'All'}
              onChange={(e) => onFilterChange('diagnosis', e.target.value)}
              className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-2.5 py-1.5 text-xs text-slate-700 dark:text-slate-200"
            >
              <option value="All">All</option>
              {DIAGNOSES.map((d) => (
                <option key={d} value={d}>{d}</option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor={`${baseId}-doc`} className="block text-[11px] font-medium text-slate-500 dark:text-slate-400 mb-1">
              Doctor
            </label>
            <select
              id={`${baseId}-doc`}
              value={filters.doctor || 'All'}
              onChange={(e) => onFilterChange('doctor', e.target.value)}
              className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-2.5 py-1.5 text-xs text-slate-700 dark:text-slate-200"
            >
              <option value="All">All</option>
              {DOCTORS_LIST.map((d) => (
                <option key={d} value={d}>{d}</option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor={`${baseId}-status`} className="block text-[11px] font-medium text-slate-500 dark:text-slate-400 mb-1">
              Admission
            </label>
            <select
              id={`${baseId}-status`}
              value={filters.status || 'All'}
              onChange={(e) => onFilterChange('status', e.target.value)}
              className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-2.5 py-1.5 text-xs text-slate-700 dark:text-slate-200"
            >
              <option value="All">All Statuses</option>
              <option value="Admitted">Admitted</option>
              <option value="Discharged">Discharged</option>
            </select>
          </div>

          <div>
            <label htmlFor={`${baseId}-city`} className="block text-[11px] font-medium text-slate-500 dark:text-slate-400 mb-1">
              City
            </label>
            <select
              id={`${baseId}-city`}
              value={filters.city || 'All'}
              onChange={(e) => onFilterChange('city', e.target.value)}
              className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-2.5 py-1.5 text-xs text-slate-700 dark:text-slate-200"
            >
              <option value="All">All</option>
              {CITIES.map((c) => (
                <option key={c} value={c}>{c}</option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor={`${baseId}-start`} className="block text-[11px] font-medium text-slate-500 dark:text-slate-400 mb-1">
              From Date
            </label>
            <input
              id={`${baseId}-start`}
              type="date"
              value={filters.startDate || ''}
              onChange={(e) => onFilterChange('startDate', e.target.value)}
              className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-2 py-1.5 text-xs text-slate-700 dark:text-slate-200"
            />
          </div>

          <div>
            <label htmlFor={`${baseId}-end`} className="block text-[11px] font-medium text-slate-500 dark:text-slate-400 mb-1">
              To Date
            </label>
            <input
              id={`${baseId}-end`}
              type="date"
              value={filters.endDate || ''}
              onChange={(e) => onFilterChange('endDate', e.target.value)}
              className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-2 py-1.5 text-xs text-slate-700 dark:text-slate-200"
            />
          </div>
        </div>
      </div>
    </div>
  );
};

export default FiltersBar;
