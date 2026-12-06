import React, { useState, useEffect, useId } from 'react';
import Modal from './Modal';
import PatientSelector from './PatientSelector';
import { createAppointmentApi, updateAppointmentApi } from '../services/api';
import { useToast } from '../context/ToastContext';
import {
  DEPARTMENTS,
  DOCTORS_LIST,
  APPOINTMENT_TYPES,
  APPOINTMENT_STATUSES,
  APPOINTMENT_TIME_SLOTS,
} from '../constants/hospitalData';

const AppointmentModal = ({ isOpen, onClose, appointment, patientId: initialPatientId, onSuccess }) => {
  const { showToast } = useToast();
  const baseId = useId();
  const [selectedPatientId, setSelectedPatientId] = useState(initialPatientId || '');
  const [formData, setFormData] = useState({
    doctorName: DOCTORS_LIST[5],
    department: 'General Medicine',
    appointmentDate: new Date().toISOString().split('T')[0],
    timeSlot: '10:30 AM',
    type: 'Consultation',
    status: 'Scheduled',
    reason: '',
    notes: '',
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (initialPatientId) setSelectedPatientId(initialPatientId);
  }, [initialPatientId]);

  useEffect(() => {
    setError('');
    if (appointment) {
      setSelectedPatientId(appointment.patientId?._id || appointment.patientId || initialPatientId || '');
      setFormData({
        doctorName: appointment.doctorName || DOCTORS_LIST[5],
        department: appointment.department || 'General Medicine',
        appointmentDate: appointment.appointmentDate
          ? appointment.appointmentDate.split('T')[0]
          : new Date().toISOString().split('T')[0],
        timeSlot: appointment.timeSlot || '10:30 AM',
        type: appointment.type || 'Consultation',
        status: appointment.status || 'Scheduled',
        reason: appointment.reason || '',
        notes: appointment.notes || '',
      });
    } else {
      setFormData({
        doctorName: DOCTORS_LIST[5],
        department: 'General Medicine',
        appointmentDate: new Date().toISOString().split('T')[0],
        timeSlot: '10:30 AM',
        type: 'Consultation',
        status: 'Scheduled',
        reason: '',
        notes: '',
      });
    }
  }, [appointment, isOpen, initialPatientId]);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!selectedPatientId) {
      setError('Please select a patient');
      return;
    }

    setLoading(true);
    setError('');
    try {
      const payload = { patientId: selectedPatientId, ...formData };
      if (appointment) {
        await updateAppointmentApi(appointment._id, payload);
        showToast('Appointment updated successfully!', 'success');
      } else {
        await createAppointmentApi(payload);
        showToast('Appointment scheduled successfully!', 'success');
      }
      setLoading(false);
      onSuccess();
      onClose();
    } catch (err) {
      setLoading(false);
      setError(err.response?.data?.message || 'Failed to save appointment');
    }
  };

  return (
    <Modal isOpen={isOpen} onClose={onClose} title={appointment ? 'Edit Appointment' : 'Schedule New Appointment'}>
      {error && (
        <div role="alert" className="mb-4 rounded-lg bg-rose-50 dark:bg-rose-950/60 p-3 text-xs font-semibold text-rose-600 dark:text-rose-300 border border-rose-200 dark:border-rose-800">
          {error}
        </div>
      )}
      <form onSubmit={handleSubmit} className="space-y-4">
        {!initialPatientId && (
          <PatientSelector value={selectedPatientId} onChange={setSelectedPatientId} />
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label htmlFor={`${baseId}-dept`} className="block text-xs font-semibold text-slate-700 dark:text-slate-200 mb-1">
              Department *
            </label>
            <select
              id={`${baseId}-dept`}
              name="department"
              value={formData.department}
              onChange={handleChange}
              className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 p-2 text-xs"
            >
              {DEPARTMENTS.map((d) => (
                <option key={d} value={d}>{d}</option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor={`${baseId}-doc`} className="block text-xs font-semibold text-slate-700 dark:text-slate-200 mb-1">
              Consulting Doctor *
            </label>
            <select
              id={`${baseId}-doc`}
              name="doctorName"
              value={formData.doctorName}
              onChange={handleChange}
              className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 p-2 text-xs"
            >
              {DOCTORS_LIST.map((doc) => (
                <option key={doc} value={doc}>{doc}</option>
              ))}
            </select>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div>
            <label htmlFor={`${baseId}-date`} className="block text-xs font-semibold text-slate-700 dark:text-slate-200 mb-1">
              Date *
            </label>
            <input
              id={`${baseId}-date`}
              type="date"
              name="appointmentDate"
              required
              value={formData.appointmentDate}
              onChange={handleChange}
              className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 p-2 text-xs"
            />
          </div>
          <div>
            <label htmlFor={`${baseId}-slot`} className="block text-xs font-semibold text-slate-700 dark:text-slate-200 mb-1">
              Time Slot *
            </label>
            <select
              id={`${baseId}-slot`}
              name="timeSlot"
              value={formData.timeSlot}
              onChange={handleChange}
              className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 p-2 text-xs"
            >
              {APPOINTMENT_TIME_SLOTS.map((slot) => (
                <option key={slot} value={slot}>{slot}</option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor={`${baseId}-type`} className="block text-xs font-semibold text-slate-700 dark:text-slate-200 mb-1">
              Visit Type
            </label>
            <select
              id={`${baseId}-type`}
              name="type"
              value={formData.type}
              onChange={handleChange}
              className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 p-2 text-xs"
            >
              {APPOINTMENT_TYPES.map((t) => (
                <option key={t} value={t}>{t}</option>
              ))}
            </select>
          </div>
        </div>

        {appointment && (
          <div>
            <label htmlFor={`${baseId}-status`} className="block text-xs font-semibold text-slate-700 dark:text-slate-200 mb-1">
              Status
            </label>
            <select
              id={`${baseId}-status`}
              name="status"
              value={formData.status}
              onChange={handleChange}
              className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 p-2 text-xs"
            >
              {APPOINTMENT_STATUSES.map((s) => (
                <option key={s} value={s}>{s}</option>
              ))}
            </select>
          </div>
        )}

        <div>
          <label htmlFor={`${baseId}-reason`} className="block text-xs font-semibold text-slate-700 dark:text-slate-200 mb-1">
            Reason for Visit
          </label>
          <textarea
            id={`${baseId}-reason`}
            name="reason"
            rows={2}
            value={formData.reason}
            onChange={handleChange}
            placeholder="Describe symptoms or follow-up reason..."
            className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 p-2 text-xs"
          />
        </div>

        <div className="flex justify-end gap-3 pt-3 border-t border-slate-100 dark:border-slate-800">
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg border border-slate-300 dark:border-slate-700 px-4 py-2 text-xs font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={loading}
            className="rounded-lg bg-hospital-600 px-5 py-2 text-xs font-semibold text-white hover:bg-hospital-700 disabled:opacity-50"
          >
            {loading ? 'Saving...' : appointment ? 'Update Appointment' : 'Confirm Appointment'}
          </button>
        </div>
      </form>
    </Modal>
  );
};

export default AppointmentModal;
