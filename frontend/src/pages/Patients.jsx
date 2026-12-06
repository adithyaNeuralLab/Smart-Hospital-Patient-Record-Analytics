import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { getPatientsApi, deletePatientApi } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import PatientModal from '../components/PatientModal';
import ConfirmModal from '../components/ConfirmModal';
import Pagination from '../components/Pagination';
import EmptyState from '../components/EmptyState';
import { CITIES, GENDERS } from '../constants/hospitalData';
import { exportToCsv } from '../utils/exportCsv';
import { formatDate } from '../utils/formatters';
import {
  Users,
  Search,
  UserPlus,
  Eye,
  Edit,
  Trash2,
  Phone,
  MapPin,
  Calendar,
  Filter,
  RotateCcw,
  Download,
} from 'lucide-react';

const Patients = () => {
  const { showToast } = useToast();
  const [patients, setPatients] = useState([]);
  const [page, setPage] = useState(1);
  const [pages, setPages] = useState(1);
  const [total, setTotal] = useState(0);

  const [search, setSearch] = useState('');
  const [genderFilter, setGenderFilter] = useState('All');
  const [cityFilter, setCityFilter] = useState('All');
  const [loading, setLoading] = useState(true);

  const [modalOpen, setModalOpen] = useState(false);
  const [selectedPatient, setSelectedPatient] = useState(null);
  const [confirmModalOpen, setConfirmModalOpen] = useState(false);
  const [patientToDelete, setPatientToDelete] = useState(null);
  const [deleteLoading, setDeleteLoading] = useState(false);

  const { isAdmin, isStaff } = useAuth();
  const navigate = useNavigate();

  const fetchPatients = async () => {
    setLoading(true);
    try {
      const response = await getPatientsApi({
        page,
        limit: 10,
        search,
        gender: genderFilter,
        city: cityFilter,
      });
      setPatients(response.data.patients || []);
      setPages(response.data.pages || 1);
      setTotal(response.data.total || 0);
    } catch (error) {
      console.error('Error fetching patients:', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchPatients();
  }, [page, search, genderFilter, cityFilter]);

  const handleConfirmDelete = async () => {
    if (!patientToDelete) return;
    setDeleteLoading(true);
    try {
      await deletePatientApi(patientToDelete._id);
      showToast(`Patient ${patientToDelete.firstName} ${patientToDelete.lastName} deleted successfully!`, 'success');
      setConfirmModalOpen(false);
      setPatientToDelete(null);
      fetchPatients();
    } catch (error) {
      showToast(error.response?.data?.message || 'Failed to delete patient', 'error');
    } finally {
      setDeleteLoading(false);
    }
  };

  const handleExport = () => {
    exportToCsv(
      'patients-directory.csv',
      [
        { key: 'patientId', label: 'Patient ID' },
        { key: 'firstName', label: 'First Name' },
        { key: 'lastName', label: 'Last Name' },
        { key: 'age', label: 'Age' },
        { key: 'gender', label: 'Gender' },
        { key: 'bloodGroup', label: 'Blood Group' },
        { key: 'phone', label: 'Phone' },
        { key: 'city', label: 'City' },
        { key: 'insuranceType', label: 'Insurance' },
        { key: 'registrationDate', label: 'Registered', format: (r) => formatDate(r.registrationDate) },
      ],
      patients
    );
    showToast('Patients exported to CSV!', 'success');
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 border-b border-slate-200 dark:border-slate-800 pb-4">
        <div>
          <h1 className="text-xl font-bold text-slate-900 dark:text-white tracking-tight flex items-center gap-2">
            <Users className="h-5 w-5 text-hospital-600" aria-hidden="true" />
            Patient Directory & Management
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Search, filter, and manage healthcare records across {total.toLocaleString()} registered patients
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handleExport}
            disabled={patients.length === 0}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2.5 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 disabled:opacity-40"
          >
            <Download className="h-4 w-4" aria-hidden="true" />
            <span>Export CSV</span>
          </button>
          {isStaff && (
            <button
              type="button"
              onClick={() => { setSelectedPatient(null); setModalOpen(true); }}
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-hospital-600 px-4 py-2.5 text-xs font-semibold text-white shadow-sm hover:bg-hospital-700 transition-all"
            >
              <UserPlus className="h-4 w-4" aria-hidden="true" />
              <span>Register New Patient</span>
            </button>
          )}
        </div>
      </div>

      <div role="search" aria-label="Filter patients">
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 shadow-sm flex flex-col md:flex-row items-center justify-between gap-4">
          <div className="relative w-full md:w-96">
            <Search className="absolute left-3.5 top-2.5 h-4 w-4 text-slate-400" aria-hidden="true" />
            <input
              type="search"
              aria-label="Search patients by ID, name, phone, or city"
              placeholder="Search by Patient ID, Name, Phone, City..."
              value={search}
              onChange={(e) => { setSearch(e.target.value); setPage(1); }}
              className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 pl-10 pr-4 py-2 text-xs text-slate-800 dark:text-slate-100 placeholder-slate-400"
            />
          </div>

          <div className="flex flex-wrap items-center gap-3 w-full md:w-auto">
            <div className="flex items-center gap-1 text-xs text-slate-500 dark:text-slate-400">
              <Filter className="h-3.5 w-3.5 text-hospital-600" aria-hidden="true" />
              <span>Filter:</span>
            </div>
            <select
              aria-label="Filter by gender"
              value={genderFilter}
              onChange={(e) => { setGenderFilter(e.target.value); setPage(1); }}
              className="rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 py-2 text-xs text-slate-700 dark:text-slate-200"
            >
              <option value="All">All Genders</option>
              {GENDERS.map((g) => <option key={g} value={g}>{g}</option>)}
            </select>

            <select
              aria-label="Filter by city"
              value={cityFilter}
              onChange={(e) => { setCityFilter(e.target.value); setPage(1); }}
              className="rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 py-2 text-xs text-slate-700 dark:text-slate-200"
            >
              <option value="All">All Cities</option>
              {CITIES.map((c) => <option key={c} value={c}>{c}</option>)}
            </select>

            {(search || genderFilter !== 'All' || cityFilter !== 'All') && (
              <button
                type="button"
                onClick={() => { setSearch(''); setGenderFilter('All'); setCityFilter('All'); setPage(1); showToast('Filters reset', 'info'); }}
                className="inline-flex items-center gap-1 text-xs text-slate-500 dark:text-slate-300 bg-slate-100 dark:bg-slate-800 px-2.5 py-2 rounded-lg"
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
          <div className="flex h-48 items-center justify-center">
            <div className="flex flex-col items-center gap-2 text-slate-500">
              <div className="h-7 w-7 animate-spin rounded-full border-4 border-hospital-600 border-t-transparent" />
              <p className="text-xs">Querying Patients database...</p>
            </div>
          </div>
        ) : patients.length === 0 ? (
          <EmptyState title="No patient records match your criteria." />
        ) : (
          <div className="table-wrapper" tabIndex={0} role="region" aria-label="Registered patients table">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/70 font-semibold uppercase text-slate-500 dark:text-slate-400">
                <tr>
                  <th scope="col" className="px-4 py-3">Patient ID</th>
                  <th scope="col" className="px-4 py-3">Full Name</th>
                  <th scope="col" className="px-4 py-3">Age / Gender</th>
                  <th scope="col" className="px-4 py-3">Blood Group</th>
                  <th scope="col" className="px-4 py-3">Phone</th>
                  <th scope="col" className="px-4 py-3">City</th>
                  <th scope="col" className="px-4 py-3">Registered</th>
                  <th scope="col" className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {patients.map((patient) => (
                  <tr key={patient._id} className="hover:bg-slate-50/80 dark:hover:bg-slate-800/40 transition-colors">
                    <td className="px-4 py-3 font-mono font-bold text-hospital-700 dark:text-hospital-400">
                      {patient.patientId}
                    </td>
                    <td className="px-4 py-3 font-semibold text-slate-900 dark:text-slate-100">
                      {patient.firstName}{patient.lastName ? ` ${patient.lastName}` : ''}
                    </td>
                    <td className="px-4 py-3 text-slate-600 dark:text-slate-300">
                      {patient.age} Yrs • {patient.gender}
                    </td>
                    <td className="px-4 py-3">
                      <span className="inline-flex rounded-md bg-rose-50 dark:bg-rose-950/60 px-2 py-0.5 text-xs font-bold text-rose-600 dark:text-rose-300 border border-rose-100 dark:border-rose-800">
                        {patient.bloodGroup}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-slate-600 dark:text-slate-300">
                      <span className="inline-flex items-center gap-1">
                        <Phone className="h-3 w-3 text-slate-400" aria-hidden="true" />
                        {patient.phone}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-slate-600 dark:text-slate-300">
                      <span className="inline-flex items-center gap-1">
                        <MapPin className="h-3 w-3 text-slate-400" aria-hidden="true" />
                        {patient.city}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-slate-500 dark:text-slate-400">
                      <span className="inline-flex items-center gap-1">
                        <Calendar className="h-3 w-3 text-slate-400" aria-hidden="true" />
                        {formatDate(patient.registrationDate)}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-right">
                      <div className="flex items-center justify-end gap-1.5">
                        <button
                          type="button"
                          onClick={() => navigate(`/patients/${patient._id}`)}
                          className="flex items-center gap-1 rounded-lg bg-hospital-50 dark:bg-hospital-950/60 px-2.5 py-1 text-xs font-semibold text-hospital-700 dark:text-hospital-300 hover:bg-hospital-100 transition-colors"
                        >
                          <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>360 View</span>
                        </button>
                        {isStaff && (
                          <button
                            type="button"
                            onClick={() => { setSelectedPatient(patient); setModalOpen(true); }}
                            aria-label={`Edit ${patient.firstName} ${patient.lastName}`}
                            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-slate-700 transition-colors"
                          >
                            <Edit className="h-4 w-4" aria-hidden="true" />
                          </button>
                        )}
                        {isAdmin && (
                          <button
                            type="button"
                            onClick={() => { setPatientToDelete(patient); setConfirmModalOpen(true); }}
                            aria-label={`Delete ${patient.firstName} ${patient.lastName}`}
                            className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 dark:hover:bg-rose-950/50 hover:text-rose-600 transition-colors"
                          >
                            <Trash2 className="h-4 w-4" aria-hidden="true" />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        <Pagination page={page} pages={pages} total={total} onPageChange={setPage} />
      </div>

      <PatientModal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        patient={selectedPatient}
        onSuccess={fetchPatients}
      />

      <ConfirmModal
        isOpen={confirmModalOpen}
        onClose={() => setConfirmModalOpen(false)}
        onConfirm={handleConfirmDelete}
        title="Delete Patient Record"
        message={`Permanently delete patient ${patientToDelete?.firstName} ${patientToDelete?.lastName}? This removes all visits, labs, admissions, appointments, and invoices.`}
        loading={deleteLoading}
      />
    </div>
  );
};

export default Patients;
