import React, { useState, useEffect } from 'react';
import { getLabResultsApi, updateLabResultApi, deleteLabResultApi } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import LabModal from '../components/LabModal';
import ConfirmModal from '../components/ConfirmModal';
import Pagination from '../components/Pagination';
import StatusBadge from '../components/StatusBadge';
import EmptyState from '../components/EmptyState';
import { LAB_CATEGORIES, LAB_STATUSES } from '../constants/hospitalData';
import { exportToCsv } from '../utils/exportCsv';
import { formatDate, formatPatientName } from '../utils/formatters';
import { TestTube, Search, Plus, Edit, Trash2, RotateCcw, Download } from 'lucide-react';

const Laboratory = () => {
  const { showToast } = useToast();
  const [labs, setLabs] = useState([]);
  const [page, setPage] = useState(1);
  const [pages, setPages] = useState(1);
  const [total, setTotal] = useState(0);

  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('All');
  const [status, setStatus] = useState('All');
  const [loading, setLoading] = useState(true);

  const [labModalOpen, setLabModalOpen] = useState(false);
  const [selectedLab, setSelectedLab] = useState(null);
  const [confirmModalOpen, setConfirmModalOpen] = useState(false);
  const [labToDelete, setLabToDelete] = useState(null);
  const [deleteLoading, setDeleteLoading] = useState(false);

  const { isAdmin, isStaff } = useAuth();

  const fetchLabs = async () => {
    setLoading(true);
    try {
      const res = await getLabResultsApi({ page, limit: 10, search, category, status });
      setLabs(res.data.labs || []);
      setPages(res.data.pages || 1);
      setTotal(res.data.total || 0);
    } catch (error) {
      console.error('Error fetching lab results:', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchLabs();
  }, [page, search, category, status]);

  const advanceWorkflow = async (lab) => {
    const stages = ['Booked', 'Sample Collected', 'Processing', 'Completed', 'Verified'];
    const idx = stages.indexOf(lab.workflowStatus || 'Booked');
    const nextStage = stages[Math.min(stages.length - 1, idx + 1)];
    if (nextStage === lab.workflowStatus) return;
    try {
      await updateLabResultApi(lab._id, { workflowStatus: nextStage });
      showToast(`Sample ${lab.barcode || lab.testId} advanced to ${nextStage}`, 'success');
      fetchLabs();
    } catch (err) {
      showToast(err.response?.data?.message || 'Failed to update LIMS stage', 'error');
    }
  };

  const handleConfirmDelete = async () => {
    if (!labToDelete) return;
    setDeleteLoading(true);
    try {
      await deleteLabResultApi(labToDelete._id);
      showToast(`Lab result ${labToDelete.testId} deleted successfully!`, 'success');
      setConfirmModalOpen(false);
      setLabToDelete(null);
      fetchLabs();
    } catch (err) {
      showToast(err.response?.data?.message || 'Failed to delete lab result', 'error');
    } finally {
      setDeleteLoading(false);
    }
  };

  const handleExport = () => {
    exportToCsv(
      'lab-results.csv',
      [
        { key: 'testId', label: 'Test ID' },
        { key: 'patient', label: 'Patient', format: (r) => formatPatientName(r.patientId) },
        { key: 'testName', label: 'Test Name' },
        { key: 'category', label: 'Category' },
        { key: 'result', label: 'Result' },
        { key: 'normalRange', label: 'Normal Range' },
        { key: 'status', label: 'Status' },
        { key: 'testDate', label: 'Date', format: (r) => formatDate(r.testDate) },
      ],
      labs
    );
    showToast('Lab results exported to CSV!', 'success');
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 border-b border-slate-200 dark:border-slate-800 pb-4">
        <div>
          <h1 className="text-xl font-bold text-slate-900 dark:text-white tracking-tight flex items-center gap-2">
            <TestTube className="h-5 w-5 text-hospital-600" aria-hidden="true" />
            Laboratory Diagnostic Management
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Showing {total.toLocaleString()} laboratory results
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handleExport}
            disabled={labs.length === 0}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2.5 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 disabled:opacity-40"
          >
            <Download className="h-4 w-4" aria-hidden="true" />
            <span>Export CSV</span>
          </button>
          {isStaff && (
            <button
              type="button"
              onClick={() => { setSelectedLab(null); setLabModalOpen(true); }}
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-hospital-600 px-4 py-2.5 text-xs font-semibold text-white shadow-sm hover:bg-hospital-700"
            >
              <Plus className="h-4 w-4" aria-hidden="true" />
              <span>Log Lab Test Result</span>
            </button>
          )}
        </div>
      </div>

      <div role="search" aria-label="Filter lab results">
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 shadow-sm flex flex-col md:flex-row items-center justify-between gap-4">
          <div className="relative w-full md:w-96">
            <Search className="absolute left-3.5 top-2.5 h-4 w-4 text-slate-400" aria-hidden="true" />
            <input
              type="search"
              aria-label="Search lab results"
              placeholder="Search by Test ID, Name, Doctor, Result..."
              value={search}
              onChange={(e) => { setSearch(e.target.value); setPage(1); }}
              className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 pl-10 pr-4 py-2 text-xs"
            />
          </div>

          <div className="flex flex-wrap items-center gap-3 w-full md:w-auto">
            <select
              aria-label="Filter by category"
              value={category}
              onChange={(e) => { setCategory(e.target.value); setPage(1); }}
              className="rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 py-2 text-xs"
            >
              <option value="All">All Categories</option>
              {LAB_CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
            </select>

            <select
              aria-label="Filter by status"
              value={status}
              onChange={(e) => { setStatus(e.target.value); setPage(1); }}
              className="rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 py-2 text-xs"
            >
              <option value="All">All Statuses</option>
              {LAB_STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
            </select>

            {(search || category !== 'All' || status !== 'All') && (
              <button
                type="button"
                onClick={() => { setSearch(''); setCategory('All'); setStatus('All'); setPage(1); }}
                className="inline-flex items-center gap-1 text-xs text-slate-500 bg-slate-100 dark:bg-slate-800 px-2.5 py-2 rounded-lg"
              >
                <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Reset</span>
              </button>
            )}
          </div>
        </div>
      </div>

      <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-sm overflow-hidden">
        {loading ? (
          <div className="p-12 text-center text-slate-500 text-xs">Loading Lab Results...</div>
        ) : labs.length === 0 ? (
          <EmptyState title="No lab test results found." />
        ) : (
          <div className="table-wrapper" tabIndex={0} role="region" aria-label="Laboratory test results table">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/70 font-semibold uppercase text-slate-500 dark:text-slate-400">
                <tr>
                  <th scope="col" className="px-4 py-3">Test ID / Barcode</th>
                  <th scope="col" className="px-4 py-3">Patient</th>
                  <th scope="col" className="px-4 py-3">Test Name</th>
                  <th scope="col" className="px-4 py-3">Category</th>
                  <th scope="col" className="px-4 py-3">Result</th>
                  <th scope="col" className="px-4 py-3">Normal Range</th>
                  <th scope="col" className="px-4 py-3">Status & LIMS Stage</th>
                  <th scope="col" className="px-4 py-3">Date</th>
                  {isStaff && <th scope="col" className="px-4 py-3 text-right">Actions</th>}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {labs.map((l) => (
                  <tr key={l._id} className="hover:bg-slate-50 dark:hover:bg-slate-800/40 transition-colors">
                    <td className="px-4 py-3">
                      <div className="font-mono font-bold text-hospital-700 dark:text-hospital-400">{l.testId}</div>
                      <div className="font-mono text-[10px] text-slate-400">{l.barcode || `SMP-${l.testId}`}</div>
                    </td>
                    <td className="px-4 py-3 font-semibold text-slate-900 dark:text-slate-100">{formatPatientName(l.patientId)}</td>
                    <td className="px-4 py-3 font-bold text-slate-800 dark:text-slate-200">{l.testName}</td>
                    <td className="px-4 py-3 text-slate-600 dark:text-slate-300">{l.category}</td>
                    <td className="px-4 py-3 font-medium text-slate-900 dark:text-slate-100">{l.result}</td>
                    <td className="px-4 py-3 text-slate-500">{l.normalRange} {l.unit}</td>
                    <td className="px-4 py-3 space-y-1">
                      <StatusBadge status={l.status} />
                      <div className="text-[10px] font-semibold text-sky-600 dark:text-sky-400">
                        {l.workflowStatus || 'Reported'}
                      </div>
                    </td>
                    <td className="px-4 py-3 text-slate-500">{formatDate(l.testDate)}</td>
                    {isStaff && (
                      <td className="px-4 py-3 text-right">
                        <div className="flex items-center justify-end gap-1.5">
                          {(l.workflowStatus && l.workflowStatus !== 'Verified') && (
                            <button
                              type="button"
                              onClick={() => advanceWorkflow(l)}
                              className="rounded-lg bg-sky-50 dark:bg-sky-950/60 px-2 py-1 text-[10px] font-semibold text-sky-700 dark:text-sky-300"
                            >
                              Next Stage
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => { setSelectedLab(l); setLabModalOpen(true); }}
                            aria-label={`Edit lab result ${l.testId}`}
                            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-slate-700"
                          >
                            <Edit className="h-4 w-4" aria-hidden="true" />
                          </button>
                          {isAdmin && (
                            <button
                              type="button"
                              onClick={() => { setLabToDelete(l); setConfirmModalOpen(true); }}
                              aria-label={`Delete lab result ${l.testId}`}
                              className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 dark:hover:bg-rose-950/50 hover:text-rose-600"
                            >
                              <Trash2 className="h-4 w-4" aria-hidden="true" />
                            </button>
                          )}
                        </div>
                      </td>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        <Pagination page={page} pages={pages} total={total} onPageChange={setPage} />
      </div>

      <LabModal isOpen={labModalOpen} onClose={() => setLabModalOpen(false)} lab={selectedLab} onSuccess={fetchLabs} />
      <ConfirmModal
        isOpen={confirmModalOpen}
        onClose={() => setConfirmModalOpen(false)}
        onConfirm={handleConfirmDelete}
        title="Delete Laboratory Result"
        message={`Permanently delete lab result ${labToDelete?.testId}?`}
        loading={deleteLoading}
      />
    </div>
  );
};

export default Laboratory;
