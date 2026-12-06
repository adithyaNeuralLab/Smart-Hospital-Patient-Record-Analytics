import React, { useState, useEffect } from 'react';
import { getAdmissionsApi, updateAdmissionApi, deleteAdmissionApi } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import AdmissionModal from '../components/AdmissionModal';
import ConfirmModal from '../components/ConfirmModal';
import Pagination from '../components/Pagination';
import StatusBadge from '../components/StatusBadge';
import EmptyState from '../components/EmptyState';
import { DEPARTMENTS } from '../constants/hospitalData';
import { exportToCsv } from '../utils/exportCsv';
import { formatDate, formatPatientName } from '../utils/formatters';
import { Bed, Search, Plus, Edit, Trash2, RotateCcw, Download } from 'lucide-react';

const Admissions = () => {
  const { showToast } = useToast();
  const [admissions, setAdmissions] = useState([]);
  const [page, setPage] = useState(1);
  const [pages, setPages] = useState(1);
  const [total, setTotal] = useState(0);

  const [search, setSearch] = useState('');
  const [department, setDepartment] = useState('All');
  const [status, setStatus] = useState('All');
  const [loading, setLoading] = useState(true);

  const [admissionModalOpen, setAdmissionModalOpen] = useState(false);
  const [selectedAdmission, setSelectedAdmission] = useState(null);
  const [confirmModalOpen, setConfirmModalOpen] = useState(false);
  const [admissionToDelete, setAdmissionToDelete] = useState(null);
  const [deleteLoading, setDeleteLoading] = useState(false);

  const { isAdmin, isStaff } = useAuth();

  const fetchAdmissions = async () => {
    setLoading(true);
    try {
      const res = await getAdmissionsApi({ page, limit: 10, search, department, status });
      setAdmissions(res.data.admissions || []);
      setPages(res.data.pages || 1);
      setTotal(res.data.total || 0);
    } catch (error) {
      console.error('Error fetching admissions:', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAdmissions();
  }, [page, search, department, status]);

  const handleDischarge = async (id) => {
    try {
      await updateAdmissionApi(id, { status: 'Discharged', dischargeDate: new Date() });
      showToast('Patient discharged successfully!', 'success');
      fetchAdmissions();
    } catch (err) {
      showToast(err.response?.data?.message || 'Failed to process discharge', 'error');
    }
  };

  const handleConfirmDelete = async () => {
    if (!admissionToDelete) return;
    setDeleteLoading(true);
    try {
      await deleteAdmissionApi(admissionToDelete._id);
      showToast(`Admission record ${admissionToDelete.admissionId} deleted!`, 'success');
      setConfirmModalOpen(false);
      setAdmissionToDelete(null);
      fetchAdmissions();
    } catch (err) {
      showToast(err.response?.data?.message || 'Failed to delete admission', 'error');
    } finally {
      setDeleteLoading(false);
    }
  };

  const handleExport = () => {
    exportToCsv(
      'admissions.csv',
      [
        { key: 'admissionId', label: 'Admission ID' },
        { key: 'patient', label: 'Patient', format: (r) => formatPatientName(r.patientId) },
        { key: 'department', label: 'Department' },
        { key: 'roomNumber', label: 'Room' },
        { key: 'admissionDate', label: 'Admission Date', format: (r) => formatDate(r.admissionDate) },
        { key: 'dischargeDate', label: 'Discharge Date', format: (r) => formatDate(r.dischargeDate) },
        { key: 'lengthOfStay', label: 'Length of Stay (Days)' },
        { key: 'status', label: 'Status' },
      ],
      admissions
    );
    showToast('Admissions exported to CSV!', 'success');
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 border-b border-slate-200 dark:border-slate-800 pb-4">
        <div>
          <h1 className="text-xl font-bold text-slate-900 dark:text-white tracking-tight flex items-center gap-2">
            <Bed className="h-5 w-5 text-hospital-600" aria-hidden="true" />
            Hospital Admissions & Length of Stay
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Showing {total.toLocaleString()} total admissions
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handleExport}
            disabled={admissions.length === 0}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2.5 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 disabled:opacity-40"
          >
            <Download className="h-4 w-4" aria-hidden="true" />
            <span>Export CSV</span>
          </button>
          {isStaff && (
            <button
              type="button"
              onClick={() => { setSelectedAdmission(null); setAdmissionModalOpen(true); }}
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-hospital-600 px-4 py-2.5 text-xs font-semibold text-white shadow-sm hover:bg-hospital-700"
            >
              <Plus className="h-4 w-4" aria-hidden="true" />
              <span>New Admission</span>
            </button>
          )}
        </div>
      </div>

      <div role="search" aria-label="Filter admissions">
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 shadow-sm flex flex-col md:flex-row items-center justify-between gap-4">
          <div className="relative w-full md:w-96">
            <Search className="absolute left-3.5 top-2.5 h-4 w-4 text-slate-400" aria-hidden="true" />
            <input
              type="search"
              aria-label="Search admissions"
              placeholder="Search by Admission ID, Doctor, Room, Diagnosis..."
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
              aria-label="Filter by admission status"
              value={status}
              onChange={(e) => { setStatus(e.target.value); setPage(1); }}
              className="rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 py-2 text-xs"
            >
              <option value="All">All Statuses</option>
              <option value="Admitted">Admitted</option>
              <option value="Discharged">Discharged</option>
              <option value="Transferred">Transferred</option>
            </select>

            {(search || department !== 'All' || status !== 'All') && (
              <button
                type="button"
                onClick={() => { setSearch(''); setDepartment('All'); setStatus('All'); setPage(1); }}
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
          <div className="p-12 text-center text-slate-500 text-xs">Loading Admissions...</div>
        ) : admissions.length === 0 ? (
          <EmptyState title="No admissions found." />
        ) : (
          <div className="table-wrapper" tabIndex={0} role="region" aria-label="Hospital admissions table">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/70 font-semibold uppercase text-slate-500 dark:text-slate-400">
                <tr>
                  <th scope="col" className="px-4 py-3">Admission ID</th>
                  <th scope="col" className="px-4 py-3">Patient</th>
                  <th scope="col" className="px-4 py-3">Department</th>
                  <th scope="col" className="px-4 py-3">Room</th>
                  <th scope="col" className="px-4 py-3">Admitted</th>
                  <th scope="col" className="px-4 py-3">Discharged</th>
                  <th scope="col" className="px-4 py-3">Stay</th>
                  <th scope="col" className="px-4 py-3">Status</th>
                  {isStaff && <th scope="col" className="px-4 py-3 text-right">Actions</th>}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {admissions.map((a) => (
                  <tr key={a._id} className="hover:bg-slate-50 dark:hover:bg-slate-800/40 transition-colors">
                    <td className="px-4 py-3 font-mono font-bold text-hospital-700 dark:text-hospital-400">{a.admissionId}</td>
                    <td className="px-4 py-3 font-semibold text-slate-900 dark:text-slate-100">{formatPatientName(a.patientId)}</td>
                    <td className="px-4 py-3 text-slate-700 dark:text-slate-300">{a.department}</td>
                    <td className="px-4 py-3 text-slate-600 dark:text-slate-300 font-medium">{a.roomNumber}</td>
                    <td className="px-4 py-3 text-slate-500">{formatDate(a.admissionDate)}</td>
                    <td className="px-4 py-3 text-slate-500">{formatDate(a.dischargeDate)}</td>
                    <td className="px-4 py-3 font-bold text-hospital-800 dark:text-hospital-300">{a.lengthOfStay || 0} Days</td>
                    <td className="px-4 py-3"><StatusBadge status={a.status} /></td>
                    {isStaff && (
                      <td className="px-4 py-3 text-right">
                        <div className="flex items-center justify-end gap-1.5">
                          {a.status === 'Admitted' && (
                            <button
                              type="button"
                              onClick={() => handleDischarge(a._id)}
                              className="rounded-lg bg-emerald-50 dark:bg-emerald-950/60 px-2.5 py-1 text-xs font-semibold text-emerald-700 dark:text-emerald-300 hover:bg-emerald-100"
                            >
                              Discharge
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => { setSelectedAdmission(a); setAdmissionModalOpen(true); }}
                            aria-label={`Edit admission ${a.admissionId}`}
                            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-slate-700"
                          >
                            <Edit className="h-4 w-4" aria-hidden="true" />
                          </button>
                          {isAdmin && (
                            <button
                              type="button"
                              onClick={() => { setAdmissionToDelete(a); setConfirmModalOpen(true); }}
                              aria-label={`Delete admission ${a.admissionId}`}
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

      <AdmissionModal isOpen={admissionModalOpen} onClose={() => setAdmissionModalOpen(false)} admission={selectedAdmission} onSuccess={fetchAdmissions} />
      <ConfirmModal
        isOpen={confirmModalOpen}
        onClose={() => setConfirmModalOpen(false)}
        onConfirm={handleConfirmDelete}
        title="Delete Admission Record"
        message={`Permanently delete admission record ${admissionToDelete?.admissionId}?`}
        loading={deleteLoading}
      />
    </div>
  );
};

export default Admissions;
