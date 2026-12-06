import React, { useState, useEffect } from 'react';
import { getMedicalRecordsApi, deleteMedicalRecordApi } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import RecordModal from '../components/RecordModal';
import ConfirmModal from '../components/ConfirmModal';
import Pagination from '../components/Pagination';
import StatusBadge from '../components/StatusBadge';
import EmptyState from '../components/EmptyState';
import { DEPARTMENTS, DIAGNOSES } from '../constants/hospitalData';
import { exportToCsv } from '../utils/exportCsv';
import { formatDate, formatPatientName } from '../utils/formatters';
import { FileText, Search, Plus, Edit, Trash2, RotateCcw, Download } from 'lucide-react';

const MedicalRecords = () => {
  const { showToast } = useToast();
  const [records, setRecords] = useState([]);
  const [page, setPage] = useState(1);
  const [pages, setPages] = useState(1);
  const [total, setTotal] = useState(0);

  const [search, setSearch] = useState('');
  const [department, setDepartment] = useState('All');
  const [diagnosis, setDiagnosis] = useState('All');
  const [loading, setLoading] = useState(true);

  const [recordModalOpen, setRecordModalOpen] = useState(false);
  const [selectedRecord, setSelectedRecord] = useState(null);
  const [confirmModalOpen, setConfirmModalOpen] = useState(false);
  const [recordToDelete, setRecordToDelete] = useState(null);
  const [deleteLoading, setDeleteLoading] = useState(false);

  const { isAdmin, isStaff } = useAuth();

  const fetchRecords = async () => {
    setLoading(true);
    try {
      const res = await getMedicalRecordsApi({ page, limit: 10, search, department, diagnosis });
      setRecords(res.data.records || []);
      setPages(res.data.pages || 1);
      setTotal(res.data.total || 0);
    } catch (error) {
      console.error('Error fetching medical records:', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchRecords();
  }, [page, search, department, diagnosis]);

  const handleConfirmDelete = async () => {
    if (!recordToDelete) return;
    setDeleteLoading(true);
    try {
      await deleteMedicalRecordApi(recordToDelete._id);
      showToast(`Medical record ${recordToDelete.recordId} deleted successfully!`, 'success');
      setConfirmModalOpen(false);
      setRecordToDelete(null);
      fetchRecords();
    } catch (err) {
      showToast(err.response?.data?.message || 'Failed to delete record', 'error');
    } finally {
      setDeleteLoading(false);
    }
  };

  const handleExport = () => {
    exportToCsv(
      'medical-records.csv',
      [
        { key: 'recordId', label: 'Record ID' },
        { key: 'patient', label: 'Patient', format: (r) => formatPatientName(r.patientId) },
        { key: 'doctorName', label: 'Doctor' },
        { key: 'department', label: 'Department' },
        { key: 'diagnosis', label: 'Diagnosis' },
        { key: 'admissionStatus', label: 'Status' },
        { key: 'visitDate', label: 'Visit Date', format: (r) => formatDate(r.visitDate) },
      ],
      records
    );
    showToast('Medical records exported to CSV!', 'success');
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 border-b border-slate-200 dark:border-slate-800 pb-4">
        <div>
          <h1 className="text-xl font-bold text-slate-900 dark:text-white tracking-tight flex items-center gap-2">
            <FileText className="h-5 w-5 text-hospital-600" aria-hidden="true" />
            Clinical Medical Records
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Showing {total.toLocaleString()} medical visit records
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handleExport}
            disabled={records.length === 0}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2.5 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 disabled:opacity-40"
          >
            <Download className="h-4 w-4" aria-hidden="true" />
            <span>Export CSV</span>
          </button>
          {isStaff && (
            <button
              type="button"
              onClick={() => { setSelectedRecord(null); setRecordModalOpen(true); }}
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-hospital-600 px-4 py-2.5 text-xs font-semibold text-white shadow-sm hover:bg-hospital-700"
            >
              <Plus className="h-4 w-4" aria-hidden="true" />
              <span>New Medical Record</span>
            </button>
          )}
        </div>
      </div>

      <div role="search" aria-label="Filter medical records">
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 shadow-sm flex flex-col md:flex-row items-center justify-between gap-4">
          <div className="relative w-full md:w-96">
            <Search className="absolute left-3.5 top-2.5 h-4 w-4 text-slate-400" aria-hidden="true" />
            <input
              type="search"
              aria-label="Search medical records"
              placeholder="Search by Record ID, Doctor, Diagnosis, Dept..."
              value={search}
              onChange={(e) => { setSearch(e.target.value); setPage(1); }}
              className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 pl-10 pr-4 py-2 text-xs"
            />
          </div>

          <div className="flex flex-wrap items-center gap-3 w-full md:w-auto">
            <select
              aria-label="Filter by department"
              value={department}
              onChange={(e) => { setDepartment(e.target.value); setPage(1); }}
              className="rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 py-2 text-xs"
            >
              <option value="All">All Departments</option>
              {DEPARTMENTS.map((d) => <option key={d} value={d}>{d}</option>)}
            </select>

            <select
              aria-label="Filter by diagnosis"
              value={diagnosis}
              onChange={(e) => { setDiagnosis(e.target.value); setPage(1); }}
              className="rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 py-2 text-xs"
            >
              <option value="All">All Diagnoses</option>
              {DIAGNOSES.map((d) => <option key={d} value={d}>{d}</option>)}
            </select>

            {(search || department !== 'All' || diagnosis !== 'All') && (
              <button
                type="button"
                onClick={() => { setSearch(''); setDepartment('All'); setDiagnosis('All'); setPage(1); }}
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
          <div className="p-12 text-center text-slate-500 text-xs">Loading Medical Records...</div>
        ) : records.length === 0 ? (
          <EmptyState title="No medical records found." />
        ) : (
          <div className="table-wrapper" tabIndex={0} role="region" aria-label="Medical records table">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/70 font-semibold uppercase text-slate-500 dark:text-slate-400">
                <tr>
                  <th scope="col" className="px-4 py-3">Record ID</th>
                  <th scope="col" className="px-4 py-3">Patient</th>
                  <th scope="col" className="px-4 py-3">Doctor</th>
                  <th scope="col" className="px-4 py-3">Department</th>
                  <th scope="col" className="px-4 py-3">Diagnosis</th>
                  <th scope="col" className="px-4 py-3">Status</th>
                  <th scope="col" className="px-4 py-3">Visit Date</th>
                  {isStaff && <th scope="col" className="px-4 py-3 text-right">Actions</th>}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {records.map((r) => (
                  <tr key={r._id} className="hover:bg-slate-50 dark:hover:bg-slate-800/40 transition-colors">
                    <td className="px-4 py-3 font-mono font-bold text-hospital-700 dark:text-hospital-400">{r.recordId}</td>
                    <td className="px-4 py-3 font-semibold text-slate-900 dark:text-slate-100">{formatPatientName(r.patientId)}</td>
                    <td className="px-4 py-3 text-slate-700 dark:text-slate-300">{r.doctorName}</td>
                    <td className="px-4 py-3 text-slate-600 dark:text-slate-300">{r.department}</td>
                    <td className="px-4 py-3 font-semibold text-purple-700 dark:text-purple-400">{r.diagnosis}</td>
                    <td className="px-4 py-3"><StatusBadge status={r.admissionStatus} /></td>
                    <td className="px-4 py-3 text-slate-500">{formatDate(r.visitDate)}</td>
                    {isStaff && (
                      <td className="px-4 py-3 text-right">
                        <div className="flex items-center justify-end gap-1.5">
                          <button
                            type="button"
                            onClick={() => { setSelectedRecord(r); setRecordModalOpen(true); }}
                            aria-label={`Edit medical record ${r.recordId}`}
                            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-slate-700"
                          >
                            <Edit className="h-4 w-4" aria-hidden="true" />
                          </button>
                          {isAdmin && (
                            <button
                              type="button"
                              onClick={() => { setRecordToDelete(r); setConfirmModalOpen(true); }}
                              aria-label={`Delete medical record ${r.recordId}`}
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

      <RecordModal isOpen={recordModalOpen} onClose={() => setRecordModalOpen(false)} record={selectedRecord} onSuccess={fetchRecords} />
      <ConfirmModal
        isOpen={confirmModalOpen}
        onClose={() => setConfirmModalOpen(false)}
        onConfirm={handleConfirmDelete}
        title="Delete Medical Record"
        message={`Permanently delete clinical record ${recordToDelete?.recordId}?`}
        loading={deleteLoading}
      />
    </div>
  );
};

export default MedicalRecords;
