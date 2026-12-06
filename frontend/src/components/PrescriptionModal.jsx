import React, { useState, useEffect, useId } from 'react';
import Modal from './Modal';
import PatientSelector from './PatientSelector';
import { createPrescriptionApi, updatePrescriptionApi } from '../services/api';
import { useToast } from '../context/ToastContext';
import { DOCTORS_LIST } from '../constants/hospitalData';

const PrescriptionModal = ({ isOpen, onClose, prescription, patientId: initialPatientId, onSuccess }) => {
  const { showToast } = useToast();
  const baseId = useId();
  const [selectedPatientId, setSelectedPatientId] = useState(initialPatientId || '');

  const [formData, setFormData] = useState({
    doctorName: DOCTORS_LIST[5],
    medicineName: 'Paracetamol',
    dosage: '500mg',
    frequency: 'Twice daily',
    duration: '5 days',
  });

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (initialPatientId) setSelectedPatientId(initialPatientId);
  }, [initialPatientId]);

  useEffect(() => {
    setError('');
    if (prescription) {
      setSelectedPatientId(prescription.patientId?._id || prescription.patientId || initialPatientId || '');
      setFormData({
        doctorName: prescription.doctorName || DOCTORS_LIST[5],
        medicineName: prescription.medicineName || '',
        dosage: prescription.dosage || '',
        frequency: prescription.frequency || 'Once daily',
        duration: prescription.duration || '7 days',
      });
    } else {
      setFormData({
        doctorName: DOCTORS_LIST[5],
        medicineName: 'Paracetamol',
        dosage: '500mg',
        frequency: 'Twice daily',
        duration: '5 days',
      });
    }
  }, [prescription, isOpen, initialPatientId]);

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
      if (prescription) {
        await updatePrescriptionApi(prescription._id, payload);
        showToast('Prescription updated successfully!', 'success');
      } else {
        await createPrescriptionApi(payload);
        showToast('Prescription issued successfully!', 'success');
      }
      setLoading(false);
      onSuccess();
      onClose();
    } catch (err) {
      setLoading(false);
      setError(err.response?.data?.message || 'Failed to issue prescription');
    }
  };

  return (
    <Modal isOpen={isOpen} onClose={onClose} title={prescription ? 'Edit Prescription' : 'Issue New Medication Prescription'}>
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
            <label htmlFor={`${baseId}-med`} className="block text-xs font-semibold text-slate-700 dark:text-slate-200 mb-1">
              Medicine Name *
            </label>
            <input
              id={`${baseId}-med`}
              type="text"
              name="medicineName"
              required
              value={formData.medicineName}
              onChange={handleChange}
              placeholder="e.g. Paracetamol, Metformin"
              className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 p-2 text-xs"
            />
          </div>
          <div>
            <label htmlFor={`${baseId}-dosage`} className="block text-xs font-semibold text-slate-700 dark:text-slate-200 mb-1">
              Dosage *
            </label>
            <input
              id={`${baseId}-dosage`}
              type="text"
              name="dosage"
              required
              value={formData.dosage}
              onChange={handleChange}
              placeholder="e.g. 500mg, 10ml"
              className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 p-2 text-xs"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label htmlFor={`${baseId}-freq`} className="block text-xs font-semibold text-slate-700 dark:text-slate-200 mb-1">
              Frequency *
            </label>
            <input
              id={`${baseId}-freq`}
              type="text"
              name="frequency"
              required
              value={formData.frequency}
              onChange={handleChange}
              className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 p-2 text-xs"
            />
          </div>
          <div>
            <label htmlFor={`${baseId}-dur`} className="block text-xs font-semibold text-slate-700 dark:text-slate-200 mb-1">
              Duration *
            </label>
            <input
              id={`${baseId}-dur`}
              type="text"
              name="duration"
              required
              value={formData.duration}
              onChange={handleChange}
              className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 p-2 text-xs"
            />
          </div>
        </div>

        <div>
          <label htmlFor={`${baseId}-doc`} className="block text-xs font-semibold text-slate-700 dark:text-slate-200 mb-1">
            Prescribing Doctor *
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
            {loading ? 'Processing...' : prescription ? 'Update Prescription' : 'Issue Prescription'}
          </button>
        </div>
      </form>
    </Modal>
  );
};

export default PrescriptionModal;
