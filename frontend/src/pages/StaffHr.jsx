import React, { useEffect, useState } from 'react';
import { UserCheck, Clock, CalendarPlus, Check, X, Plus } from 'lucide-react';
import {
  clockAttendanceApi,
  createStaffRecordApi,
  getStaffRecordsApi,
  requestStaffLeaveApi,
  reviewStaffLeaveApi,
} from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import Modal from '../components/Modal';

const StaffHr = () => {
  const { isAdmin } = useAuth();
  const { showToast } = useToast();
  const [staffList, setStaffList] = useState([]);
  const [roleFilter, setRoleFilter] = useState('');
  const [addOpen, setAddOpen] = useState(false);
  const [form, setForm] = useState({ name: '', role: 'Nurse', department: 'General Medicine', email: '', phone: '', shift: 'Morning (08:00-16:00)' });

  const [leaveTarget, setLeaveTarget] = useState(null);
  const [leaveForm, setLeaveForm] = useState({ fromDate: '', toDate: '', reason: '' });

  const loadStaff = async () => {
    try {
      const res = await getStaffRecordsApi({ role: roleFilter || undefined });
      setStaffList(res.data || []);
    } catch (err) {
      showToast(err.response?.data?.message || 'Failed to load staff roster', 'error');
    }
  };

  useEffect(() => {
    loadStaff();
  }, [roleFilter]);

  const handleCreateStaff = async (e) => {
    e.preventDefault();
    try {
      await createStaffRecordApi(form);
      showToast('Staff member onboarded to HR roster', 'success');
      setAddOpen(false);
      setForm({ name: '', role: 'Nurse', department: 'General Medicine', email: '', phone: '', shift: 'Morning (08:00-16:00)' });
      loadStaff();
    } catch (err) {
      showToast(err.response?.data?.message || 'Could not add staff', 'error');
    }
  };

  const handleClock = async (id) => {
    try {
      const res = await clockAttendanceApi(id);
      showToast(`${res.data.name} clocked: ${res.data.status}`, 'success');
      loadStaff();
    } catch (err) {
      showToast(err.response?.data?.message || 'Clock action failed', 'error');
    }
  };

  const handleLeaveSubmit = async (e) => {
    e.preventDefault();
    if (!leaveTarget) return;
    try {
      await requestStaffLeaveApi(leaveTarget._id, leaveForm);
      showToast('Leave request submitted', 'success');
      setLeaveTarget(null);
      setLeaveForm({ fromDate: '', toDate: '', reason: '' });
      loadStaff();
    } catch (err) {
      showToast(err.response?.data?.message || 'Leave request failed', 'error');
    }
  };

  const handleReviewLeave = async (staffId, leaveId, status) => {
    try {
      await reviewStaffLeaveApi(staffId, leaveId, status);
      showToast(`Leave ${status}`, 'success');
      loadStaff();
    } catch (err) {
      showToast(err.response?.data?.message || 'Review failed', 'error');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white flex items-center gap-2">
            <UserCheck className="h-6 w-6 text-sky-600 dark:text-sky-400" aria-hidden="true" />
            Staff Management, Shifts, Attendance & Leave Rosters
          </h1>
          <p className="text-xs text-slate-500 mt-1">
            Doctors, nurses, lab technicians, pharmacists & administration clock-in/out logs, shift schedules, and performance tracking.
          </p>
        </div>

        {isAdmin && (
          <button
            type="button"
            onClick={() => setAddOpen(true)}
            className="inline-flex items-center gap-1.5 rounded-xl bg-sky-600 px-4 py-2 text-xs font-bold text-white"
          >
            <Plus className="h-4 w-4" aria-hidden="true" /> Add Staff Employee
          </button>
        )}
      </div>

      <div className="flex flex-wrap gap-2">
        {['', 'Doctor', 'Nurse', 'Technician', 'Pharmacist', 'Admin'].map((r) => (
          <button
            key={r || 'all'}
            type="button"
            onClick={() => setRoleFilter(r)}
            className={`rounded-xl px-3.5 py-1.5 text-xs font-semibold border ${
              roleFilter === r
                ? 'border-sky-600 bg-sky-600 text-white'
                : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900'
            }`}
          >
            {r || 'All Staff Roles'}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {staffList.map((s) => (
          <div key={s._id} className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 space-y-3 text-xs">
            <div className="flex items-start justify-between gap-3">
              <div>
                <div className="flex items-center gap-2">
                  <span className="font-mono font-bold text-sky-600">{s.staffId}</span>
                  <span className="text-sm font-bold text-slate-900 dark:text-white">{s.name}</span>
                  <span className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                    s.status === 'On Duty'
                      ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                      : 'bg-slate-200 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
                  }`}>
                    {s.status}
                  </span>
                </div>
                <div className="text-slate-500 mt-0.5">
                  {s.role} · {s.department} · Shift: {s.shift} · Score: <strong>{s.performanceScore}/100</strong>
                </div>
              </div>
              <div className="flex gap-1.5">
                <button
                  type="button"
                  onClick={() => handleClock(s._id)}
                  className="inline-flex items-center gap-1 rounded-lg bg-sky-600 px-2.5 py-1 font-semibold text-white hover:bg-sky-500"
                >
                  <Clock className="h-3 w-3" aria-hidden="true" /> Clock
                </button>
                <button
                  type="button"
                  onClick={() => setLeaveTarget(s)}
                  className="inline-flex items-center gap-1 rounded-lg border border-slate-300 dark:border-slate-700 px-2.5 py-1 font-semibold"
                >
                  <CalendarPlus className="h-3 w-3" aria-hidden="true" /> Leave
                </button>
              </div>
            </div>

            {s.attendanceLogs?.length > 0 && (
              <div className="rounded-xl bg-slate-50 dark:bg-slate-800/50 p-2.5 text-[11px]">
                Latest Attendance: {s.attendanceLogs[0].date} — In: <strong>{s.attendanceLogs[0].checkIn}</strong>
                {s.attendanceLogs[0].checkOut && <> · Out: <strong>{s.attendanceLogs[0].checkOut}</strong></>}
              </div>
            )}

            {s.leaveRequests?.length > 0 && (
              <div className="space-y-1.5">
                {s.leaveRequests.slice(0, 2).map((lv) => (
                  <div key={lv._id} className="flex items-center justify-between rounded-lg border border-slate-200 dark:border-slate-800 px-2.5 py-1.5 text-[11px]">
                    <span>
                      Leave ({lv.fromDate} → {lv.toDate}): {lv.reason} · <strong>{lv.status}</strong>
                    </span>
                    {isAdmin && lv.status === 'Pending' && (
                      <div className="flex gap-1">
                        <button
                          type="button"
                          onClick={() => handleReviewLeave(s._id, lv._id, 'Approved')}
                          aria-label="Approve leave"
                          className="rounded bg-emerald-600 p-1 text-white"
                        >
                          <Check className="h-3 w-3" aria-hidden="true" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleReviewLeave(s._id, lv._id, 'Rejected')}
                          aria-label="Reject leave"
                          className="rounded bg-rose-600 p-1 text-white"
                        >
                          <X className="h-3 w-3" aria-hidden="true" />
                        </button>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        ))}
      </div>

      <Modal isOpen={addOpen} onClose={() => setAddOpen(false)} title="Onboard Staff Employee">
        <form onSubmit={handleCreateStaff} className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
          <input required placeholder="Full Name *" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className="rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2" />
          <select value={form.role} onChange={(e) => setForm({ ...form, role: e.target.value })} className="rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2">
            <option value="Doctor">Doctor</option>
            <option value="Nurse">Nurse</option>
            <option value="Technician">Technician</option>
            <option value="Pharmacist">Pharmacist</option>
            <option value="Admin">Admin</option>
          </select>
          <input placeholder="Department" value={form.department} onChange={(e) => setForm({ ...form, department: e.target.value })} className="rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2" />
          <select value={form.shift} onChange={(e) => setForm({ ...form, shift: e.target.value })} className="rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2">
            <option value="Morning (08:00-16:00)">Morning (08:00-16:00)</option>
            <option value="Evening (16:00-00:00)">Evening (16:00-00:00)</option>
            <option value="Night (00:00-08:00)">Night (00:00-08:00)</option>
          </select>
          <input required type="email" placeholder="Work Email *" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} className="rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2" />
          <input required placeholder="Phone *" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} className="rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2" />
          <div className="sm:col-span-2 flex justify-end gap-2 mt-2">
            <button type="button" onClick={() => setAddOpen(false)} className="rounded-xl border border-slate-300 px-4 py-2">Cancel</button>
            <button type="submit" className="rounded-xl bg-sky-600 px-4 py-2 font-bold text-white">Save Staff Record</button>
          </div>
        </form>
      </Modal>

      <Modal isOpen={Boolean(leaveTarget)} onClose={() => setLeaveTarget(null)} title={`Request Leave — ${leaveTarget?.name || ''}`}>
        <form onSubmit={handleLeaveSubmit} className="space-y-3 text-xs">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label htmlFor="lv-from" className="block font-medium mb-1">From Date</label>
              <input id="lv-from" type="date" required value={leaveForm.fromDate} onChange={(e) => setLeaveForm({ ...leaveForm, fromDate: e.target.value })} className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2" />
            </div>
            <div>
              <label htmlFor="lv-to" className="block font-medium mb-1">To Date</label>
              <input id="lv-to" type="date" required value={leaveForm.toDate} onChange={(e) => setLeaveForm({ ...leaveForm, toDate: e.target.value })} className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2" />
            </div>
          </div>
          <input required placeholder="Reason for leave" value={leaveForm.reason} onChange={(e) => setLeaveForm({ ...leaveForm, reason: e.target.value })} className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2" />
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setLeaveTarget(null)} className="rounded-xl border border-slate-300 px-4 py-2">Cancel</button>
            <button type="submit" className="rounded-xl bg-sky-600 px-4 py-2 font-bold text-white">Submit Request</button>
          </div>
        </form>
      </Modal>
    </div>
  );
};

export default StaffHr;
