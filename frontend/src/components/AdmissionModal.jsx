import React, { useState, useEffect, useId } from 'react';
import Modal from './Modal';
import PatientSelector from './PatientSelector';
import { createAdmissionApi, updateAdmissionApi } from '../services/api';
import { useToast } from '../context/ToastContext';
import { DEPARTMENTS, DIAGNOSES, DOCTORS_LIST } from '../constants/hospitalData';

const AdmissionModal = ({ isOpen, onClose, admission, patientId: initialPatientId, onSuccess }) => {
  const { showToast } = useToast();
  const baseId = useId();
  const [selectedPatientId, setSelectedPatientId] = useState(initialPatientId || '');

  const [formData, setFormData] = useState({
    department: 'General Medicine',
    doctorName: DOCTORS_LIST[5],
    roomNumber: 'Room-204',
    reason: '',
    diagnosis: 'Pneumonia',
    status: 'Admitted',
    admissionDate: new Date().toISOString().split('T')[0],
  });

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (initialPatientId) setSelectedPatientId(initialPatientId);
  }, [initialPatientId]);

  useEffect(() => {
    setError('');
    if (admission) {
      setSelectedPatientId(admission.patientId?._id || admission.patientId || initialPatientId || '');
      setFormData({
        department: admission.department || 'General Medicine',
        doctorName: admission.doctorName || DOCTORS_LIST[5],
        roomNumber: admission.roomNumber || 'Room-204',
        reason: admission.reason || '',
        diagnosis: admission.diagnosis || 'Pneumonia',
        status: admission.status || 'Admitted',
        admissionDate: admission.admissionDate ? admission.admissionDate.split('T')[0] : new Date().toISOString().split('T')[0],
      });
    } else {
      setFormData({
        department: 'General Medicine',
        doctorName: DOCTORS_LIST[5],
        roomNumber: `Room-${Math.floor(101 + Math.random() * 400)}`,
        reason: '',
        diagnosis: 'Pneumonia',
        status: 'Admitted',
        admissionDate: new Date().toISOString().split('T')[0],
      });
    }
  }, [admission, isOpen, initialPatientId]);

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

    const payload = {
      patientId: selectedPatientId,
      ...formData,
    };

    try {
      if (admission) {
        await updateAdmissionApi(admission._id, payload);
        showToast('Admission details updated successfully!', 'success');
      } else {
        await createAdmissionApi(payload);
        showToast('Patient admitted successfully!', 'success');
      }
      setLoading(false);
      onSuccess();
      onClose();
    } catch (err) {
      setLoading(false);
      setError(err.response?.data?.message || 'Failed to process admission');
    }
  };

  return (
    <Modal isOpen={isOpen} onClose={onClose} title={admission ? 'Edit Admission Record' : 'Hospital Admission Registration'}>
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
              Attending Physician *
            </label>
            <input
              id={`${baseId}-doc`}
              type="text"
              name="doctorName"
              required
              value={formData.doctorName}
              onChange={handleChange}
              className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 p-2 text-xs"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label htmlFor={`${baseId}-room`} className="block text-xs font-semibold text-slate-700 dark:text-slate-200 mb-1">
              Room / Ward Number *
            </label>
            <input
              id={`${baseId}-room`}
              type="text"
              name="roomNumber"
              required
              value={formData.roomNumber}
              onChange={handleChange}
              className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 p-2 text-xs"
            />
          </div>
          <div>
            <label htmlFor={`${baseId}-date`} className="block text-xs font-semibold text-slate-700 dark:text-slate-200 mb-1">
              Admission Date *
            </label>
            <input
              id={`${baseId}-date`}
              type="date"
              name="admissionDate"
              required
              value={formData.admissionDate}
              onChange={handleChange}
              className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 p-2 text-xs"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label htmlFor={`${baseId}-diag`} className="block text-xs font-semibold text-slate-700 dark:text-slate-200 mb-1">
              Primary Diagnosis *
            </label>
            <select
              id={`${baseId}-diag`}
              name="diagnosis"
              value={formData.diagnosis}
              onChange={handleChange}
              className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 p-2 text-xs"
            >
              {DIAGNOSES.map((d) => (
                <option key={d} value={d}>{d}</option>
              ))}
            </select>
          </div>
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
              <option value="Admitted">Admitted</option>
              <option value="Discharged">Discharged</option>
              <option value="Transferred">Transferred</option>
            </select>
          </div>
        </div>

        <div>
          <label htmlFor={`${baseId}-reason`} className="block text-xs font-semibold text-slate-700 dark:text-slate-200 mb-1">
            Reason for Admission
          </label>
          <textarea
            id={`${baseId}-reason`}
            name="reason"
            rows={2}
            value={formData.reason}
            onChange={handleChange}
            placeholder="Clinical notes or admission reason..."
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
            {loading ? 'Processing...' : admission ? 'Update Admission' : 'Admit Patient'}
          </button>
        </div>
      </form>
    </Modal>
  );
};

export default AdmissionModal;
