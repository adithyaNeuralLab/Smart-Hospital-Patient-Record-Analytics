import React, { useState, useEffect, useId } from 'react';
import Modal from './Modal';
import PatientSelector from './PatientSelector';
import { createLabResultApi, updateLabResultApi } from '../services/api';
import { useToast } from '../context/ToastContext';
import { LAB_CATEGORIES, LAB_STATUSES, DOCTORS_LIST } from '../constants/hospitalData';

const LabModal = ({ isOpen, onClose, lab, patientId: initialPatientId, onSuccess }) => {
  const { showToast } = useToast();
  const baseId = useId();
  const [selectedPatientId, setSelectedPatientId] = useState(initialPatientId || '');

  const [formData, setFormData] = useState({
    testName: 'CBC',
    category: 'Blood',
    result: 'Normal (13.5 g/dL)',
    normalRange: '12-16',
    unit: 'g/dL',
    status: 'Normal',
    doctorName: DOCTORS_LIST[5],
  });

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (initialPatientId) setSelectedPatientId(initialPatientId);
  }, [initialPatientId]);

  useEffect(() => {
    setError('');
    if (lab) {
      setSelectedPatientId(lab.patientId?._id || lab.patientId || initialPatientId || '');
      setFormData({
        testName: lab.testName || 'CBC',
        category: lab.category || 'Blood',
        result: lab.result || '',
        normalRange: lab.normalRange || '',
        unit: lab.unit || '',
        status: lab.status || 'Normal',
        doctorName: lab.doctorName || DOCTORS_LIST[5],
      });
    } else {
      setFormData({
        testName: 'CBC',
        category: 'Blood',
        result: 'Normal (13.5 g/dL)',
        normalRange: '12-16',
        unit: 'g/dL',
        status: 'Normal',
        doctorName: DOCTORS_LIST[5],
      });
    }
  }, [lab, isOpen, initialPatientId]);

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
      if (lab) {
        await updateLabResultApi(lab._id, payload);
        showToast('Lab result updated successfully!', 'success');
      } else {
        await createLabResultApi(payload);
        showToast('Lab test result logged successfully!', 'success');
      }
      setLoading(false);
      onSuccess();
      onClose();
    } catch (err) {
      setLoading(false);
      setError(err.response?.data?.message || 'Failed to save lab test result');
    }
  };

  return (
    <Modal isOpen={isOpen} onClose={onClose} title={lab ? 'Edit Lab Test Result' : 'Log Laboratory Test Result'}>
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
            <label htmlFor={`${baseId}-test`} className="block text-xs font-semibold text-slate-700 dark:text-slate-200 mb-1">
              Test Name *
            </label>
            <input
              id={`${baseId}-test`}
              type="text"
              name="testName"
              required
              value={formData.testName}
              onChange={handleChange}
              placeholder="e.g. CBC, Lipid Profile"
              className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 p-2 text-xs"
            />
          </div>
          <div>
            <label htmlFor={`${baseId}-cat`} className="block text-xs font-semibold text-slate-700 dark:text-slate-200 mb-1">
              Category *
            </label>
            <select
              id={`${baseId}-cat`}
              name="category"
              value={formData.category}
              onChange={handleChange}
              className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 p-2 text-xs"
            >
              {LAB_CATEGORIES.map((c) => (
                <option key={c} value={c}>{c}</option>
              ))}
            </select>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div>
            <label htmlFor={`${baseId}-res`} className="block text-xs font-semibold text-slate-700 dark:text-slate-200 mb-1">
              Result Value *
            </label>
            <input
              id={`${baseId}-res`}
              type="text"
              name="result"
              required
              value={formData.result}
              onChange={handleChange}
              className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 p-2 text-xs"
            />
          </div>
          <div>
            <label htmlFor={`${baseId}-range`} className="block text-xs font-semibold text-slate-700 dark:text-slate-200 mb-1">
              Normal Range
            </label>
            <input
              id={`${baseId}-range`}
              type="text"
              name="normalRange"
              value={formData.normalRange}
              onChange={handleChange}
              className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 p-2 text-xs"
            />
          </div>
          <div>
            <label htmlFor={`${baseId}-unit`} className="block text-xs font-semibold text-slate-700 dark:text-slate-200 mb-1">
              Unit
            </label>
            <input
              id={`${baseId}-unit`}
              type="text"
              name="unit"
              value={formData.unit}
              onChange={handleChange}
              className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 p-2 text-xs"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label htmlFor={`${baseId}-status`} className="block text-xs font-semibold text-slate-700 dark:text-slate-200 mb-1">
              Status Classification *
            </label>
            <select
              id={`${baseId}-status`}
              name="status"
              value={formData.status}
              onChange={handleChange}
              className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 p-2 text-xs"
            >
              {LAB_STATUSES.map((s) => (
                <option key={s} value={s}>{s}</option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor={`${baseId}-doc`} className="block text-xs font-semibold text-slate-700 dark:text-slate-200 mb-1">
              Ordering Doctor
            </label>
            <input
              id={`${baseId}-doc`}
              type="text"
              name="doctorName"
              value={formData.doctorName}
              onChange={handleChange}
              className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 p-2 text-xs"
            />
          </div>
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
            {loading ? 'Saving...' : lab ? 'Update Lab Result' : 'Log Lab Result'}
          </button>
        </div>
      </form>
    </Modal>
  );
};

export default LabModal;
