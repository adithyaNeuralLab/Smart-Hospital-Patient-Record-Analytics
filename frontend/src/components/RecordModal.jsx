import React, { useState, useEffect, useId } from 'react';
import Modal from './Modal';
import PatientSelector from './PatientSelector';
import { createMedicalRecordApi, updateMedicalRecordApi } from '../services/api';
import { useToast } from '../context/ToastContext';
import { DEPARTMENTS, DIAGNOSES, DOCTORS_LIST } from '../constants/hospitalData';

const RecordModal = ({ isOpen, onClose, record, patientId: initialPatientId, onSuccess }) => {
  const { showToast } = useToast();
  const baseId = useId();
  const [selectedPatientId, setSelectedPatientId] = useState(initialPatientId || '');

  const [formData, setFormData] = useState({
    doctorName: DOCTORS_LIST[5],
    department: 'General Medicine',
    symptoms: 'Fever, Fatigue',
    diagnosis: 'Fever',
    treatment: 'Prescribed antipyretics and bed rest for 3 days.',
    prescription: 'Paracetamol 500mg - Twice Daily',
    labTests: 'CBC, Blood Sugar',
    bloodPressure: '120/80',
    heartRate: '75',
    temperature: '98.6',
    oxygenSat: '98',
    admissionStatus: 'Outpatient',
  });

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (initialPatientId) setSelectedPatientId(initialPatientId);
  }, [initialPatientId]);

  useEffect(() => {
    setError('');
    if (record) {
      setSelectedPatientId(record.patientId?._id || record.patientId || initialPatientId || '');
      setFormData({
        doctorName: record.doctorName || DOCTORS_LIST[5],
        department: record.department || 'General Medicine',
        symptoms: Array.isArray(record.symptoms) ? record.symptoms.join(', ') : record.symptoms || '',
        diagnosis: record.diagnosis || 'Fever',
        treatment: record.treatment || '',
        prescription: record.prescription || '',
        labTests: Array.isArray(record.labTests) ? record.labTests.join(', ') : record.labTests || '',
        bloodPressure: record.vitalSigns?.bloodPressure || '120/80',
        heartRate: String(record.vitalSigns?.heartRate ?? '75'),
        temperature: String(record.vitalSigns?.temperature ?? '98.6'),
        oxygenSat: String(record.vitalSigns?.oxygenSat ?? '98'),
        admissionStatus: record.admissionStatus || 'Outpatient',
      });
    } else {
      setFormData({
        doctorName: DOCTORS_LIST[5],
        department: 'General Medicine',
        symptoms: 'Fever, Fatigue',
        diagnosis: 'Fever',
        treatment: 'Prescribed antipyretics and bed rest for 3 days.',
        prescription: 'Paracetamol 500mg - Twice Daily',
        labTests: 'CBC, Blood Sugar',
        bloodPressure: '120/80',
        heartRate: '75',
        temperature: '98.6',
        oxygenSat: '98',
        admissionStatus: 'Outpatient',
      });
    }
  }, [record, isOpen, initialPatientId]);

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
      doctorName: formData.doctorName,
      department: formData.department,
      symptoms: formData.symptoms ? formData.symptoms.split(',').map((s) => s.trim()).filter(Boolean) : [],
      diagnosis: formData.diagnosis,
      treatment: formData.treatment,
      prescription: formData.prescription,
      labTests: formData.labTests ? formData.labTests.split(',').map((t) => t.trim()).filter(Boolean) : [],
      vitalSigns: {
        bloodPressure: formData.bloodPressure,
        heartRate: Number(formData.heartRate),
        temperature: Number(formData.temperature),
        oxygenSat: Number(formData.oxygenSat),
      },
      admissionStatus: formData.admissionStatus,
    };

    try {
      if (record) {
        await updateMedicalRecordApi(record._id, payload);
        showToast('Medical record updated successfully!', 'success');
      } else {
        await createMedicalRecordApi(payload);
        showToast('New medical visit record saved!', 'success');
      }
      setLoading(false);
      onSuccess();
      onClose();
    } catch (err) {
      setLoading(false);
      setError(err.response?.data?.message || 'Failed to save medical record');
    }
  };

  return (
    <Modal isOpen={isOpen} onClose={onClose} title={record ? 'Edit Medical Record' : 'Add New Medical Record'}>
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
            <label htmlFor={`${baseId}-doc`} className="block text-xs font-semibold text-slate-700 dark:text-slate-200 mb-1">
              Attending Doctor *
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
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label htmlFor={`${baseId}-diag`} className="block text-xs font-semibold text-slate-700 dark:text-slate-200 mb-1">
              Diagnosis *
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
              Admission Status
            </label>
            <select
              id={`${baseId}-status`}
              name="admissionStatus"
              value={formData.admissionStatus}
              onChange={handleChange}
              className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 p-2 text-xs"
            >
              <option value="Outpatient">Outpatient</option>
              <option value="Admitted">Admitted</option>
              <option value="Discharged">Discharged</option>
            </select>
          </div>
        </div>

        <div>
          <label htmlFor={`${baseId}-sym`} className="block text-xs font-semibold text-slate-700 dark:text-slate-200 mb-1">
            Symptoms (comma separated)
          </label>
          <input
            id={`${baseId}-sym`}
            type="text"
            name="symptoms"
            value={formData.symptoms}
            onChange={handleChange}
            className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 p-2 text-xs"
          />
        </div>

        <div>
          <label htmlFor={`${baseId}-treat`} className="block text-xs font-semibold text-slate-700 dark:text-slate-200 mb-1">
            Treatment Plan
          </label>
          <textarea
            id={`${baseId}-treat`}
            name="treatment"
            rows={2}
            value={formData.treatment}
            onChange={handleChange}
            className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 p-2 text-xs"
          />
        </div>

        <fieldset className="rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/50 dark:bg-slate-800/40 p-3">
          <legend className="text-xs font-bold text-slate-700 dark:text-slate-200 px-1">Patient Vital Signs</legend>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mt-1">
            <div>
              <label htmlFor={`${baseId}-bp`} className="block text-[11px] text-slate-600 dark:text-slate-400 mb-0.5">
                BP (mmHg)
              </label>
              <input
                id={`${baseId}-bp`}
                type="text"
                name="bloodPressure"
                value={formData.bloodPressure}
                onChange={handleChange}
                className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 p-1.5 text-xs"
              />
            </div>
            <div>
              <label htmlFor={`${baseId}-hr`} className="block text-[11px] text-slate-600 dark:text-slate-400 mb-0.5">
                Heart Rate (BPM)
              </label>
              <input
                id={`${baseId}-hr`}
                type="number"
                name="heartRate"
                value={formData.heartRate}
                onChange={handleChange}
                className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 p-1.5 text-xs"
              />
            </div>
            <div>
              <label htmlFor={`${baseId}-temp`} className="block text-[11px] text-slate-600 dark:text-slate-400 mb-0.5">
                Temp (°F)
              </label>
              <input
                id={`${baseId}-temp`}
                type="number"
                step="0.1"
                name="temperature"
                value={formData.temperature}
                onChange={handleChange}
                className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 p-1.5 text-xs"
              />
            </div>
            <div>
              <label htmlFor={`${baseId}-spo2`} className="block text-[11px] text-slate-600 dark:text-slate-400 mb-0.5">
                SpO2 (%)
              </label>
              <input
                id={`${baseId}-spo2`}
                type="number"
                name="oxygenSat"
                value={formData.oxygenSat}
                onChange={handleChange}
                className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 p-1.5 text-xs"
              />
            </div>
          </div>
        </fieldset>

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
            {loading ? 'Saving...' : record ? 'Update Medical Record' : 'Create Medical Record'}
          </button>
        </div>
      </form>
    </Modal>
  );
};

export default RecordModal;
