import React, { useState, useEffect } from 'react';
import { getPrescriptionsApi, deletePrescriptionApi } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import PrescriptionModal from '../components/PrescriptionModal';
import ConfirmModal from '../components/ConfirmModal';
import Pagination from '../components/Pagination';
import EmptyState from '../components/EmptyState';
import { exportToCsv } from '../utils/exportCsv';
import { formatDate, formatPatientName } from '../utils/formatters';
import { Pill, Search, Plus, Edit, Trash2, RotateCcw, Download } from 'lucide-react';

const Prescriptions = () => {
  const { showToast } = useToast();
  const [prescriptions, setPrescriptions] = useState([]);
  const [page, setPage] = useState(1);
  const [pages, setPages] = useState(1);
  const [total, setTotal] = useState(0);

  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);

  const [prescriptionModalOpen, setPrescriptionModalOpen] = useState(false);
  const [selectedPrescription, setSelectedPrescription] = useState(null);
  const [confirmModalOpen, setConfirmModalOpen] = useState(false);
  const [rxToDelete, setRxToDelete] = useState(null);
  const [deleteLoading, setDeleteLoading] = useState(false);

  const { isAdmin, isStaff } = useAuth();

  const fetchPrescriptions = async () => {
    setLoading(true);
    try {
      const res = await getPrescriptionsApi({ page, limit: 10, search });
      setPrescriptions(res.data.prescriptions || []);
      setPages(res.data.pages || 1);
      setTotal(res.data.total || 0);
    } catch (error) {
      console.error('Error fetching prescriptions:', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchPrescriptions();
  }, [page, search]);

  const handleConfirmDelete = async () => {
    if (!rxToDelete) return;
    setDeleteLoading(true);
    try {
      await deletePrescriptionApi(rxToDelete._id);
      showToast(`Prescription ${rxToDelete.prescriptionId} deleted successfully!`, 'success');
      setConfirmModalOpen(false);
      setRxToDelete(null);
      fetchPrescriptions();
    } catch (err) {
      showToast(err.response?.data?.message || 'Failed to delete prescription', 'error');
    } finally {
      setDeleteLoading(false);
    }
  };

  const handleExport = () => {
    exportToCsv(
      'prescriptions.csv',
      [
        { key: 'prescriptionId', label: 'Rx ID' },
        { key: 'patient', label: 'Patient', format: (r) => formatPatientName(r.patientId) },
        { key: 'medicineName', label: 'Medicine' },
        { key: 'dosage', label: 'Dosage' },
        { key: 'frequency', label: 'Frequency' },
        { key: 'duration', label: 'Duration' },
        { key: 'doctorName', label: 'Doctor' },
        { key: 'prescribedDate', label: 'Prescribed Date', format: (r) => formatDate(r.prescribedDate) },
      ],
      prescriptions
    );
    showToast('Prescriptions exported to CSV!', 'success');
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 border-b border-slate-200 dark:border-slate-800 pb-4">
        <div>
          <h1 className="text-xl font-bold text-slate-900 dark:text-white tracking-tight flex items-center gap-2">
            <Pill className="h-5 w-5 text-hospital-600" aria-hidden="true" />
            Medication Prescriptions Directory
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Showing {total.toLocaleString()} active prescriptions
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handleExport}
            disabled={prescriptions.length === 0}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2.5 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 disabled:opacity-40"
          >
            <Download className="h-4 w-4" aria-hidden="true" />
            <span>Export CSV</span>
          </button>
          {isStaff && (
            <button
              type="button"
              onClick={() => { setSelectedPrescription(null); setPrescriptionModalOpen(true); }}
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-hospital-600 px-4 py-2.5 text-xs font-semibold text-white shadow-sm hover:bg-hospital-700"
            >
              <Plus className="h-4 w-4" aria-hidden="true" />
              <span>Issue Prescription</span>
            </button>
          )}
        </div>
      </div>

      <div role="search" aria-label="Search prescriptions">
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 shadow-sm flex flex-col md:flex-row items-center justify-between gap-4">
          <div className="relative w-full md:w-96">
            <Search className="absolute left-3.5 top-2.5 h-4 w-4 text-slate-400" aria-hidden="true" />
            <input
              type="search"
              aria-label="Search prescriptions"
              placeholder="Search by Prescription ID, Medicine, Doctor..."
              value={search}
              onChange={(e) => { setSearch(e.target.value); setPage(1); }}
              className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 pl-10 pr-4 py-2 text-xs"
            />
          </div>

          {search && (
            <button
              type="button"
              onClick={() => { setSearch(''); setPage(1); }}
              className="inline-flex items-center gap-1 text-xs text-slate-500 bg-slate-100 dark:bg-slate-800 px-2.5 py-2 rounded-lg"
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Reset Search</span>
            </button>
          )}
        </div>
      </div>

      <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-sm overflow-hidden">
        {loading ? (
          <div className="p-12 text-center text-slate-500 text-xs">Loading Prescriptions...</div>
        ) : prescriptions.length === 0 ? (
          <EmptyState title="No prescriptions found." />
        ) : (
          <div className="table-wrapper" tabIndex={0} role="region" aria-label="Medication prescriptions table">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/70 font-semibold uppercase text-slate-500 dark:text-slate-400">
                <tr>
                  <th scope="col" className="px-4 py-3">Rx ID</th>
                  <th scope="col" className="px-4 py-3">Patient</th>
                  <th scope="col" className="px-4 py-3">Medicine</th>
                  <th scope="col" className="px-4 py-3">Dosage</th>
                  <th scope="col" className="px-4 py-3">Frequency</th>
                  <th scope="col" className="px-4 py-3">Duration</th>
                  <th scope="col" className="px-4 py-3">Prescribing Doctor</th>
                  <th scope="col" className="px-4 py-3">Date</th>
                  {isStaff && <th scope="col" className="px-4 py-3 text-right">Actions</th>}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {prescriptions.map((rx) => (
                  <tr key={rx._id} className="hover:bg-slate-50 dark:hover:bg-slate-800/40 transition-colors">
                    <td className="px-4 py-3 font-mono font-bold text-hospital-700 dark:text-hospital-400">{rx.prescriptionId}</td>
                    <td className="px-4 py-3 font-semibold text-slate-900 dark:text-slate-100">{formatPatientName(rx.patientId)}</td>
                    <td className="px-4 py-3 font-bold text-hospital-800 dark:text-hospital-300">{rx.medicineName}</td>
                    <td className="px-4 py-3 font-medium">{rx.dosage}</td>
                    <td className="px-4 py-3 text-slate-600 dark:text-slate-300">{rx.frequency}</td>
                    <td className="px-4 py-3 text-slate-600 dark:text-slate-300">{rx.duration}</td>
                    <td className="px-4 py-3 text-slate-600 dark:text-slate-300">{rx.doctorName}</td>
                    <td className="px-4 py-3 text-slate-500">{formatDate(rx.prescribedDate)}</td>
                    {isStaff && (
                      <td className="px-4 py-3 text-right">
                        <div className="flex items-center justify-end gap-1.5">
                          <button
                            type="button"
                            onClick={() => { setSelectedPrescription(rx); setPrescriptionModalOpen(true); }}
                            aria-label={`Edit prescription ${rx.prescriptionId}`}
                            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-slate-700"
                          >
                            <Edit className="h-4 w-4" aria-hidden="true" />
                          </button>
                          {isAdmin && (
                            <button
                              type="button"
                              onClick={() => { setRxToDelete(rx); setConfirmModalOpen(true); }}
                              aria-label={`Delete prescription ${rx.prescriptionId}`}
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

      <PrescriptionModal isOpen={prescriptionModalOpen} onClose={() => setPrescriptionModalOpen(false)} prescription={selectedPrescription} onSuccess={fetchPrescriptions} />
      <ConfirmModal
        isOpen={confirmModalOpen}
        onClose={() => setConfirmModalOpen(false)}
        onConfirm={handleConfirmDelete}
        title="Delete Prescription"
        message={`Permanently delete prescription ${rxToDelete?.prescriptionId}?`}
        loading={deleteLoading}
      />
    </div>
  );
};

export default Prescriptions;
