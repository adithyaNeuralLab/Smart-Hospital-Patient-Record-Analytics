import React, { useState, useEffect } from 'react';
import { getDoctorsApi, deleteDoctorApi } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import DoctorModal from '../components/DoctorModal';
import ConfirmModal from '../components/ConfirmModal';
import Pagination from '../components/Pagination';
import StatusBadge from '../components/StatusBadge';
import EmptyState from '../components/EmptyState';
import { DEPARTMENTS } from '../constants/hospitalData';
import { exportToCsv } from '../utils/exportCsv';
import {
  Stethoscope,
  Search,
  UserPlus,
  Edit,
  Trash2,
  Phone,
  Mail,
  Filter,
  RotateCcw,
  Clock,
  Download,
} from 'lucide-react';

const Doctors = () => {
  const { showToast } = useToast();
  const [doctors, setDoctors] = useState([]);
  const [page, setPage] = useState(1);
  const [pages, setPages] = useState(1);
  const [total, setTotal] = useState(0);

  const [search, setSearch] = useState('');
  const [departmentFilter, setDepartmentFilter] = useState('All');
  const [statusFilter, setStatusFilter] = useState('All');
  const [loading, setLoading] = useState(true);

  const [modalOpen, setModalOpen] = useState(false);
  const [selectedDoctor, setSelectedDoctor] = useState(null);
  const [confirmModalOpen, setConfirmModalOpen] = useState(false);
  const [doctorToDelete, setDoctorToDelete] = useState(null);
  const [deleteLoading, setDeleteLoading] = useState(false);

  const { isAdmin, isStaff } = useAuth();

  const fetchDoctors = async () => {
    setLoading(true);
    try {
      const response = await getDoctorsApi({
        page,
        limit: 10,
        search,
        department: departmentFilter,
        status: statusFilter,
      });
      setDoctors(response.data.doctors || []);
      setPages(response.data.pages || 1);
      setTotal(response.data.total || 0);
    } catch (error) {
      console.error('Error fetching doctors:', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDoctors();
  }, [page, search, departmentFilter, statusFilter]);

  const handleConfirmDelete = async () => {
    if (!doctorToDelete) return;
    setDeleteLoading(true);
    try {
      await deleteDoctorApi(doctorToDelete._id);
      showToast(`Dr. ${doctorToDelete.firstName} ${doctorToDelete.lastName} deleted successfully!`, 'success');
      setConfirmModalOpen(false);
      setDoctorToDelete(null);
      fetchDoctors();
    } catch (error) {
      showToast(error.response?.data?.message || 'Failed to delete doctor', 'error');
    } finally {
      setDeleteLoading(false);
    }
  };

  const handleExport = () => {
    exportToCsv(
      'doctors-directory.csv',
      [
        { key: 'doctorId', label: 'Doctor ID' },
        { key: 'firstName', label: 'First Name' },
        { key: 'lastName', label: 'Last Name' },
        { key: 'department', label: 'Department' },
        { key: 'specialization', label: 'Specialization' },
        { key: 'qualification', label: 'Qualification' },
        { key: 'experienceYears', label: 'Experience (Yrs)' },
        { key: 'consultationFee', label: 'Fee' },
        { key: 'roomNumber', label: 'Cabin' },
        { key: 'status', label: 'Status' },
      ],
      doctors
    );
    showToast('Doctors exported to CSV!', 'success');
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 border-b border-slate-200 dark:border-slate-800 pb-4">
        <div>
          <h1 className="text-xl font-bold text-slate-900 dark:text-white tracking-tight flex items-center gap-2">
            <Stethoscope className="h-5 w-5 text-hospital-600" aria-hidden="true" />
            Doctor Directory & Management
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Search, filter, and manage medical staff profiles across {total.toLocaleString()} registered doctors
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handleExport}
            disabled={doctors.length === 0}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2.5 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 disabled:opacity-40"
          >
            <Download className="h-4 w-4" aria-hidden="true" />
            <span>Export CSV</span>
          </button>
          {isStaff && (
            <button
              type="button"
              onClick={() => { setSelectedDoctor(null); setModalOpen(true); }}
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-hospital-600 px-4 py-2.5 text-xs font-semibold text-white shadow-sm hover:bg-hospital-700"
            >
              <UserPlus className="h-4 w-4" aria-hidden="true" />
              <span>Register New Doctor</span>
            </button>
          )}
        </div>
      </div>

      <div role="search" aria-label="Filter doctors">
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 shadow-sm flex flex-col md:flex-row items-center justify-between gap-4">
          <div className="relative w-full md:w-96">
            <Search className="absolute left-3.5 top-2.5 h-4 w-4 text-slate-400" aria-hidden="true" />
            <input
              type="search"
              aria-label="Search doctors"
              placeholder="Search by Doctor ID, Name, Dept, Specialization..."
              value={search}
              onChange={(e) => { setSearch(e.target.value); setPage(1); }}
              className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 pl-10 pr-4 py-2 text-xs"
            />
          </div>

          <div className="flex flex-wrap items-center gap-3 w-full md:w-auto">
            <div className="flex items-center gap-1 text-xs text-slate-500">
              <Filter className="h-3.5 w-3.5 text-hospital-600" aria-hidden="true" />
              <span>Filter:</span>
            </div>
            <select
              aria-label="Filter by department"
              value={departmentFilter}
              onChange={(e) => { setDepartmentFilter(e.target.value); setPage(1); }}
              className="rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 py-2 text-xs"
            >
              <option value="All">All Departments</option>
              {DEPARTMENTS.map((d) => <option key={d} value={d}>{d}</option>)}
            </select>

            <select
              aria-label="Filter by status"
              value={statusFilter}
              onChange={(e) => { setStatusFilter(e.target.value); setPage(1); }}
              className="rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 py-2 text-xs"
            >
              <option value="All">All Statuses</option>
              <option value="Active">Active</option>
              <option value="On Leave">On Leave</option>
              <option value="Inactive">Inactive</option>
            </select>

            {(search || departmentFilter !== 'All' || statusFilter !== 'All') && (
              <button
                type="button"
                onClick={() => { setSearch(''); setDepartmentFilter('All'); setStatusFilter('All'); setPage(1); }}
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
          <div className="p-12 text-center text-slate-500 text-xs">Loading Doctors...</div>
        ) : doctors.length === 0 ? (
          <EmptyState title="No doctor records match your criteria." />
        ) : (
          <div className="table-wrapper" tabIndex={0} role="region" aria-label="Doctors directory table">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/70 font-semibold uppercase text-slate-500 dark:text-slate-400">
                <tr>
                  <th scope="col" className="px-4 py-3">Doctor ID</th>
                  <th scope="col" className="px-4 py-3">Doctor Name</th>
                  <th scope="col" className="px-4 py-3">Department & Specialization</th>
                  <th scope="col" className="px-4 py-3">Qualification / Exp</th>
                  <th scope="col" className="px-4 py-3">Contact</th>
                  <th scope="col" className="px-4 py-3">Cabin / Fee</th>
                  <th scope="col" className="px-4 py-3">Status</th>
                  {isStaff && <th scope="col" className="px-4 py-3 text-right">Actions</th>}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {doctors.map((doc) => (
                  <tr key={doc._id} className="hover:bg-slate-50/80 dark:hover:bg-slate-800/40 transition-colors">
                    <td className="px-4 py-3 font-mono font-bold text-hospital-700 dark:text-hospital-400">{doc.doctorId}</td>
                    <td className="px-4 py-3 font-semibold text-slate-900 dark:text-slate-100">
                      Dr. {doc.firstName}{doc.lastName ? ` ${doc.lastName}` : ''}
                    </td>
                    <td className="px-4 py-3">
                      <p className="font-semibold text-slate-800 dark:text-slate-200">{doc.department}</p>
                      <p className="text-[11px] text-slate-500">{doc.specialization}</p>
                    </td>
                    <td className="px-4 py-3 text-slate-600 dark:text-slate-300">
                      <p className="font-medium">{doc.qualification}</p>
                      <p className="text-[11px] text-slate-400 flex items-center gap-1">
                        <Clock className="h-3 w-3" aria-hidden="true" />
                        {doc.experienceYears} Yrs Exp.
                      </p>
                    </td>
                    <td className="px-4 py-3 text-slate-600 dark:text-slate-300">
                      <p className="flex items-center gap-1 text-[11px]"><Phone className="h-3 w-3 text-slate-400" aria-hidden="true" />{doc.phone}</p>
                      <p className="flex items-center gap-1 text-[11px] text-slate-500"><Mail className="h-3 w-3 text-slate-400" aria-hidden="true" />{doc.email}</p>
                    </td>
                    <td className="px-4 py-3">
                      <p className="font-medium text-slate-800 dark:text-slate-200">{doc.roomNumber}</p>
                      <p className="text-[11px] font-semibold text-emerald-600 dark:text-emerald-400">₹{doc.consultationFee}</p>
                    </td>
                    <td className="px-4 py-3"><StatusBadge status={doc.status} /></td>
                    {isStaff && (
                      <td className="px-4 py-3 text-right">
                        <div className="flex items-center justify-end gap-1.5">
                          <button
                            type="button"
                            onClick={() => { setSelectedDoctor(doc); setModalOpen(true); }}
                            aria-label={`Edit Dr. ${doc.firstName} ${doc.lastName}`}
                            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-slate-700"
                          >
                            <Edit className="h-4 w-4" aria-hidden="true" />
                          </button>
                          {isAdmin && (
                            <button
                              type="button"
                              onClick={() => { setDoctorToDelete(doc); setConfirmModalOpen(true); }}
                              aria-label={`Delete Dr. ${doc.firstName} ${doc.lastName}`}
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

      <DoctorModal isOpen={modalOpen} onClose={() => setModalOpen(false)} doctor={selectedDoctor} onSuccess={fetchDoctors} />
      <ConfirmModal
        isOpen={confirmModalOpen}
        onClose={() => setConfirmModalOpen(false)}
        onConfirm={handleConfirmDelete}
        title="Delete Doctor Record"
        message={`Permanently delete Dr. ${doctorToDelete?.firstName} ${doctorToDelete?.lastName}?`}
        loading={deleteLoading}
      />
    </div>
  );
};

export default Doctors;
