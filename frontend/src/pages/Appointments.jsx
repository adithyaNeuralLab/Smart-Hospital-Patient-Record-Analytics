import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { getAppointmentsApi, getDoctorAvailabilityApi, updateAppointmentApi, deleteAppointmentApi } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import AppointmentModal from '../components/AppointmentModal';
import ConfirmModal from '../components/ConfirmModal';
import Pagination from '../components/Pagination';
import StatusBadge from '../components/StatusBadge';
import EmptyState from '../components/EmptyState';
import { DEPARTMENTS, APPOINTMENT_STATUSES, APPOINTMENT_TYPES } from '../constants/hospitalData';
import { exportToCsv } from '../utils/exportCsv';
import { formatDate, formatPatientName } from '../utils/formatters';
import { CalendarClock, Search, Plus, Edit, Trash2, RotateCcw, Check, Download, Video } from 'lucide-react';

const Appointments = () => {
  const navigate = useNavigate();
  const { showToast } = useToast();
  const { isAdmin, isStaff, user } = useAuth();
  const [slotCheck, setSlotCheck] = useState({ doctorName: 'Dr. Sunita Rao', date: new Date().toISOString().split('T')[0], data: null });

  const [appointments, setAppointments] = useState([]);
  const [page, setPage] = useState(1);
  const [pages, setPages] = useState(1);
  const [total, setTotal] = useState(0);

  const [search, setSearch] = useState('');
  const [department, setDepartment] = useState('All');
  const [status, setStatus] = useState('All');
  const [type, setType] = useState('All');
  const [loading, setLoading] = useState(true);

  const [modalOpen, setModalOpen] = useState(false);
  const [selectedAppointment, setSelectedAppointment] = useState(null);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [toDelete, setToDelete] = useState(null);
  const [deleteLoading, setDeleteLoading] = useState(false);

  const fetchAppointments = async () => {
    setLoading(true);
    try {
      const res = await getAppointmentsApi({ page, limit: 10, search, department, status, type });
      setAppointments(res.data.appointments || []);
      setPages(res.data.pages || 1);
      setTotal(res.data.total || 0);
    } catch (err) {
      console.error('Error fetching appointments:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAppointments();
  }, [page, search, department, status, type]);

  const handleStatusChange = async (id, nextStatus) => {
    try {
      await updateAppointmentApi(id, { status: nextStatus });
      showToast(`Appointment marked as ${nextStatus}`, 'success');
      fetchAppointments();
    } catch (err) {
      showToast(err.response?.data?.message || 'Failed to update status', 'error');
    }
  };

  const handleConfirmDelete = async () => {
    if (!toDelete) return;
    setDeleteLoading(true);
    try {
      await deleteAppointmentApi(toDelete._id);
      showToast(`Appointment ${toDelete.appointmentId} deleted`, 'success');
      setConfirmOpen(false);
      setToDelete(null);
      fetchAppointments();
    } catch (err) {
      showToast(err.response?.data?.message || 'Failed to delete appointment', 'error');
    } finally {
      setDeleteLoading(false);
    }
  };

  const checkDoctorSlots = async () => {
    try {
      const res = await getDoctorAvailabilityApi({ doctorName: slotCheck.doctorName, date: slotCheck.date });
      setSlotCheck((prev) => ({ ...prev, data: res.data }));
    } catch (err) {
      showToast(err.response?.data?.message || 'Failed to check slots', 'error');
    }
  };

  const handleExport = () => {
    exportToCsv(
      'appointments.csv',
      [
        { key: 'appointmentId', label: 'Appointment ID' },
        { key: 'patient', label: 'Patient', format: (r) => formatPatientName(r.patientId) },
        { key: 'doctorName', label: 'Doctor' },
        { key: 'department', label: 'Department' },
        { key: 'appointmentDate', label: 'Date', format: (r) => formatDate(r.appointmentDate) },
        { key: 'timeSlot', label: 'Time Slot' },
        { key: 'type', label: 'Type' },
        { key: 'status', label: 'Status' },
      ],
      appointments
    );
    showToast('Appointments exported to CSV', 'success');
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 border-b border-slate-200 dark:border-slate-800 pb-4">
        <div>
          <h1 className="text-xl font-bold text-slate-900 dark:text-white tracking-tight flex items-center gap-2">
            <CalendarClock className="h-5 w-5 text-hospital-600" aria-hidden="true" />
            Appointments & Scheduling
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Showing {total.toLocaleString()} appointments
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handleExport}
            disabled={appointments.length === 0}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2.5 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 disabled:opacity-40"
          >
            <Download className="h-4 w-4" aria-hidden="true" />
            <span>Export CSV</span>
          </button>
          <button
            type="button"
            onClick={() => { setSelectedAppointment(null); setModalOpen(true); }}
            className="inline-flex items-center gap-2 rounded-xl bg-hospital-600 px-4 py-2.5 text-xs font-semibold text-white shadow-sm hover:bg-hospital-700"
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            <span>Book Appointment</span>
          </button>
        </div>
      </div>

      {/* Doctor Availability Bar */}
      <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 shadow-sm space-y-2.5">
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-semibold text-slate-700 dark:text-slate-200">Doctor Calendar & Slot Availability:</span>
            <input
              aria-label="Doctor name for slot check"
              value={slotCheck.doctorName}
              onChange={(e) => setSlotCheck({ ...slotCheck, doctorName: e.target.value })}
              className="rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-2.5 py-1 text-xs"
            />
            <input
              aria-label="Date for slot check"
              type="date"
              value={slotCheck.date}
              onChange={(e) => setSlotCheck({ ...slotCheck, date: e.target.value })}
              className="rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-2.5 py-1 text-xs"
            />
            <button type="button" onClick={checkDoctorSlots} className="rounded-lg bg-sky-600 px-3 py-1 font-semibold text-white">
              Check Slots
            </button>
          </div>
          {slotCheck.data && (
            <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
              <span className="text-slate-500 mr-1">Est. Wait: {slotCheck.data.estimatedWaitMinutes} min</span>
              {slotCheck.data.slots?.map((s) => (
                <span
                  key={s.timeSlot}
                  className={`rounded-md px-2 py-0.5 font-semibold ${
                    s.available ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300' : 'bg-rose-500/15 text-rose-600 line-through'
                  }`}
                >
                  {s.timeSlot}
                </span>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Filters */}
      <div role="search" aria-label="Filter appointments">
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 shadow-sm flex flex-col md:flex-row items-center justify-between gap-4">
          <div className="relative w-full md:w-80">
            <Search className="absolute left-3.5 top-2.5 h-4 w-4 text-slate-400" aria-hidden="true" />
            <input
              type="search"
              aria-label="Search appointments"
              placeholder="Search ID, doctor, department, reason..."
              value={search}
              onChange={(e) => { setSearch(e.target.value); setPage(1); }}
              className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 pl-10 pr-4 py-2 text-xs"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2.5 w-full md:w-auto">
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
              aria-label="Filter by visit type"
              value={type}
              onChange={(e) => { setType(e.target.value); setPage(1); }}
              className="rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 py-2 text-xs"
            >
              <option value="All">All Types</option>
              {APPOINTMENT_TYPES.map((t) => <option key={t} value={t}>{t}</option>)}
            </select>

            <select
              aria-label="Filter by status"
              value={status}
              onChange={(e) => { setStatus(e.target.value); setPage(1); }}
              className="rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 py-2 text-xs"
            >
              <option value="All">All Statuses</option>
              {APPOINTMENT_STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
            </select>

            {(search || department !== 'All' || status !== 'All' || type !== 'All') && (
              <button
                type="button"
                onClick={() => { setSearch(''); setDepartment('All'); setStatus('All'); setType('All'); setPage(1); }}
                className="inline-flex items-center gap-1 text-xs text-slate-500 bg-slate-100 dark:bg-slate-800 px-2.5 py-2 rounded-lg"
              >
                <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Reset</span>
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Table */}
      <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-sm overflow-hidden">
        {loading ? (
          <div className="p-12 text-center text-slate-500 text-xs">Loading appointments...</div>
        ) : appointments.length === 0 ? (
          <EmptyState title="No appointments found" />
        ) : (
          <div className="table-wrapper" tabIndex={0} role="region" aria-label="Appointments schedule table">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/70 font-semibold uppercase text-slate-500 dark:text-slate-400">
                <tr>
                  <th scope="col" className="px-4 py-3">ID & Token</th>
                  <th scope="col" className="px-4 py-3">Patient</th>
                  <th scope="col" className="px-4 py-3">Doctor & Dept</th>
                  <th scope="col" className="px-4 py-3">Date & Slot</th>
                  <th scope="col" className="px-4 py-3">Type</th>
                  <th scope="col" className="px-4 py-3">Status</th>
                  <th scope="col" className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {appointments.map((apt) => (
                  <tr key={apt._id} className="hover:bg-slate-50 dark:hover:bg-slate-800/40 transition-colors">
                    <td className="px-4 py-3">
                      <div className="font-mono font-bold text-hospital-700 dark:text-hospital-400">{apt.appointmentId}</div>
                      {apt.queueToken && (
                        <div className="text-[10px] text-slate-500">
                          Token {apt.queueToken} · ~{apt.estimatedWaitMinutes || 15}m wait
                        </div>
                      )}
                    </td>
                    <td className="px-4 py-3 font-semibold text-slate-900 dark:text-slate-100">
                      {formatPatientName(apt.patientId)}
                    </td>
                    <td className="px-4 py-3">
                      <p className="font-semibold text-slate-800 dark:text-slate-200">{apt.doctorName}</p>
                      <p className="text-[11px] text-slate-500">{apt.department}</p>
                    </td>
                    <td className="px-4 py-3 text-slate-600 dark:text-slate-300">
                      <p className="font-medium">{formatDate(apt.appointmentDate)}</p>
                      <p className="text-[11px] text-slate-400">{apt.timeSlot}</p>
                    </td>
                    <td className="px-4 py-3 text-slate-600 dark:text-slate-300">{apt.type}</td>
                    <td className="px-4 py-3"><StatusBadge status={apt.status} /></td>
                    <td className="px-4 py-3 text-right">
                      <div className="flex items-center justify-end gap-1.5">
                        {apt.type === 'Telehealth' && (
                          <button
                            type="button"
                            onClick={() => navigate('/telemedicine')}
                            className="inline-flex items-center gap-1 rounded-lg bg-purple-50 dark:bg-purple-950/60 px-2 py-1 text-[11px] font-semibold text-purple-700 dark:text-purple-300"
                          >
                            <Video className="h-3 w-3" aria-hidden="true" /> Video
                          </button>
                        )}
                        {isStaff && apt.status === 'Scheduled' && (
                          <button
                            type="button"
                            onClick={() => handleStatusChange(apt._id, 'Confirmed')}
                            className="inline-flex items-center gap-1 rounded-lg bg-sky-50 dark:bg-sky-950/60 px-2 py-1 text-[11px] font-semibold text-sky-700 dark:text-sky-300 hover:bg-sky-100"
                          >
                            <Check className="h-3 w-3" aria-hidden="true" />
                            Confirm
                          </button>
                        )}
                        {apt.status !== 'Cancelled' && apt.status !== 'Completed' && (
                          <button
                            type="button"
                            onClick={() => handleStatusChange(apt._id, isStaff ? 'Completed' : 'Cancelled')}
                            className="rounded-lg bg-slate-100 dark:bg-slate-800 px-2 py-1 text-[11px] font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-200"
                          >
                            {isStaff ? 'Complete' : 'Cancel'}
                          </button>
                        )}
                        {isStaff && (
                          <button
                            type="button"
                            onClick={() => { setSelectedAppointment(apt); setModalOpen(true); }}
                            aria-label={`Edit appointment ${apt.appointmentId}`}
                            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-slate-700"
                          >
                            <Edit className="h-4 w-4" aria-hidden="true" />
                          </button>
                        )}
                        {isAdmin && (
                          <button
                            type="button"
                            onClick={() => { setToDelete(apt); setConfirmOpen(true); }}
                            aria-label={`Delete appointment ${apt.appointmentId}`}
                            className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 dark:hover:bg-rose-950/50 hover:text-rose-600"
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

      <AppointmentModal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        appointment={selectedAppointment}
        patientId={!isStaff ? user?.patientId : undefined}
        onSuccess={fetchAppointments}
      />

      <ConfirmModal
        isOpen={confirmOpen}
        onClose={() => setConfirmOpen(false)}
        onConfirm={handleConfirmDelete}
        title="Delete Appointment"
        message={`Permanently delete appointment ${toDelete?.appointmentId}?`}
        loading={deleteLoading}
      />
    </div>
  );
};

export default Appointments;
