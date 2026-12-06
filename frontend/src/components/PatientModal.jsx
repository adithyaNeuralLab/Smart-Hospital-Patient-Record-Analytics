import React, { useState, useEffect, useId } from 'react';
import Modal from './Modal';
import { createPatientApi, updatePatientApi } from '../services/api';
import { useToast } from '../context/ToastContext';
import { BLOOD_GROUPS, GENDERS, INSURANCE_TYPES } from '../constants/hospitalData';

const PatientModal = ({ isOpen, onClose, patient, onSuccess }) => {
  const { showToast } = useToast();
  const baseId = useId();
  const [formData, setFormData] = useState({
    firstName: '',
    lastName: '',
    age: '',
    gender: 'Male',
    dateOfBirth: '',
    bloodGroup: 'A+',
    phone: '',
    email: '',
    address: '',
    city: 'Mumbai',
    state: 'Maharashtra',
    insuranceType: 'Self-Pay',
    emergencyContactName: '',
    emergencyContactRelation: 'Spouse',
    emergencyContactPhone: '',
  });

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    setError('');
    if (patient) {
      setFormData({
        firstName: patient.firstName || '',
        lastName: patient.lastName || '',
        age: patient.age ?? '',
        gender: patient.gender || 'Male',
        dateOfBirth: patient.dateOfBirth ? patient.dateOfBirth.split('T')[0] : '',
        bloodGroup: patient.bloodGroup || 'A+',
        phone: patient.phone || '',
        email: patient.email || '',
        address: patient.address || '',
        city: patient.city || 'Mumbai',
        state: patient.state || 'Maharashtra',
        insuranceType: patient.insuranceType || 'Self-Pay',
        emergencyContactName: patient.emergencyContact?.name || '',
        emergencyContactRelation: patient.emergencyContact?.relation || 'Spouse',
        emergencyContactPhone: patient.emergencyContact?.phone || '',
      });
    } else {
      setFormData({
        firstName: '',
        lastName: '',
        age: '',
        gender: 'Male',
        dateOfBirth: '',
        bloodGroup: 'A+',
        phone: '',
        email: '',
        address: '',
        city: 'Mumbai',
        state: 'Maharashtra',
        insuranceType: 'Self-Pay',
        emergencyContactName: '',
        emergencyContactRelation: 'Spouse',
        emergencyContactPhone: '',
      });
    }
  }, [patient, isOpen]);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');

    const payload = {
      firstName: formData.firstName,
      lastName: formData.lastName,
      age: Number(formData.age),
      gender: formData.gender,
      dateOfBirth: formData.dateOfBirth || undefined,
      bloodGroup: formData.bloodGroup,
      phone: formData.phone,
      email: formData.email,
      address: formData.address,
      city: formData.city,
      state: formData.state,
      insuranceType: formData.insuranceType,
      emergencyContact: {
        name: formData.emergencyContactName,
        relation: formData.emergencyContactRelation,
        phone: formData.emergencyContactPhone,
      },
    };

    try {
      if (patient) {
        await updatePatientApi(patient._id, payload);
        showToast('Patient record updated successfully!', 'success');
      } else {
        await createPatientApi(payload);
        showToast('New patient registered successfully!', 'success');
      }
      setLoading(false);
      onSuccess();
      onClose();
    } catch (err) {
      setLoading(false);
      setError(err.response?.data?.message || 'Failed to save patient record');
    }
  };

  return (
    <Modal isOpen={isOpen} onClose={onClose} title={patient ? 'Edit Patient Record' : 'Register New Patient'}>
      {error && (
        <div role="alert" className="mb-4 rounded-lg bg-rose-50 dark:bg-rose-950/60 p-3 text-xs font-semibold text-rose-600 dark:text-rose-300 border border-rose-200 dark:border-rose-800">
          {error}
        </div>
      )}
      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label htmlFor={`${baseId}-fn`} className="block text-xs font-semibold text-slate-700 dark:text-slate-200 mb-1">
              First Name *
            </label>
            <input
              id={`${baseId}-fn`}
              type="text"
              name="firstName"
              required
              autoFocus
              value={formData.firstName}
              onChange={handleChange}
              placeholder="e.g. Aarav"
              className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 p-2 text-xs"
            />
          </div>
          <div>
            <label htmlFor={`${baseId}-ln`} className="block text-xs font-semibold text-slate-700 dark:text-slate-200 mb-1">
              Last Name
            </label>
            <input
              id={`${baseId}-ln`}
              type="text"
              name="lastName"
              value={formData.lastName}
              onChange={handleChange}
              placeholder="e.g. Sharma (Optional)"
              className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 p-2 text-xs"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div>
            <label htmlFor={`${baseId}-age`} className="block text-xs font-semibold text-slate-700 dark:text-slate-200 mb-1">
              Age *
            </label>
            <input
              id={`${baseId}-age`}
              type="number"
              name="age"
              required
              min="0"
              max="130"
              value={formData.age}
              onChange={handleChange}
              placeholder="35"
              className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 p-2 text-xs"
            />
          </div>
          <div>
            <label htmlFor={`${baseId}-gender`} className="block text-xs font-semibold text-slate-700 dark:text-slate-200 mb-1">
              Gender *
            </label>
            <select
              id={`${baseId}-gender`}
              name="gender"
              value={formData.gender}
              onChange={handleChange}
              className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 p-2 text-xs"
            >
              {GENDERS.map((g) => (
                <option key={g} value={g}>{g}</option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor={`${baseId}-bg`} className="block text-xs font-semibold text-slate-700 dark:text-slate-200 mb-1">
              Blood Group *
            </label>
            <select
              id={`${baseId}-bg`}
              name="bloodGroup"
              value={formData.bloodGroup}
              onChange={handleChange}
              className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 p-2 text-xs"
            >
              {BLOOD_GROUPS.map((bg) => (
                <option key={bg} value={bg}>{bg}</option>
              ))}
            </select>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label htmlFor={`${baseId}-phone`} className="block text-xs font-semibold text-slate-700 dark:text-slate-200 mb-1">
              Phone Number *
            </label>
            <input
              id={`${baseId}-phone`}
              type="tel"
              name="phone"
              required
              autoComplete="tel"
              value={formData.phone}
              onChange={handleChange}
              placeholder="e.g. 9820012345"
              className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 p-2 text-xs"
            />
          </div>
          <div>
            <label htmlFor={`${baseId}-email`} className="block text-xs font-semibold text-slate-700 dark:text-slate-200 mb-1">
              Email Address
            </label>
            <input
              id={`${baseId}-email`}
              type="email"
              name="email"
              autoComplete="email"
              value={formData.email}
              onChange={handleChange}
              placeholder="patient@example.com"
              className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 p-2 text-xs"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div>
            <label htmlFor={`${baseId}-city`} className="block text-xs font-semibold text-slate-700 dark:text-slate-200 mb-1">
              City *
            </label>
            <input
              id={`${baseId}-city`}
              type="text"
              name="city"
              required
              value={formData.city}
              onChange={handleChange}
              className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 p-2 text-xs"
            />
          </div>
          <div>
            <label htmlFor={`${baseId}-state`} className="block text-xs font-semibold text-slate-700 dark:text-slate-200 mb-1">
              State
            </label>
            <input
              id={`${baseId}-state`}
              type="text"
              name="state"
              value={formData.state}
              onChange={handleChange}
              className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 p-2 text-xs"
            />
          </div>
          <div>
            <label htmlFor={`${baseId}-ins`} className="block text-xs font-semibold text-slate-700 dark:text-slate-200 mb-1">
              Insurance Type
            </label>
            <select
              id={`${baseId}-ins`}
              name="insuranceType"
              value={formData.insuranceType}
              onChange={handleChange}
              className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 p-2 text-xs"
            >
              {INSURANCE_TYPES.map((ins) => (
                <option key={ins} value={ins}>{ins}</option>
              ))}
            </select>
          </div>
        </div>

        <div>
          <label htmlFor={`${baseId}-addr`} className="block text-xs font-semibold text-slate-700 dark:text-slate-200 mb-1">
            Address
          </label>
          <input
            id={`${baseId}-addr`}
            type="text"
            name="address"
            autoComplete="street-address"
            value={formData.address}
            onChange={handleChange}
            placeholder="Flat 302, Sunrise Towers..."
            className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 p-2 text-xs"
          />
        </div>

        <fieldset className="rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/50 dark:bg-slate-800/40 p-3">
          <legend className="text-xs font-bold text-slate-700 dark:text-slate-200 px-1">
            Emergency Contact Information
          </legend>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 mt-1">
            <div>
              <label htmlFor={`${baseId}-ec-name`} className="block text-[11px] text-slate-600 dark:text-slate-400 mb-0.5">
                Contact Name
              </label>
              <input
                id={`${baseId}-ec-name`}
                type="text"
                name="emergencyContactName"
                value={formData.emergencyContactName}
                onChange={handleChange}
                className="w-full rounded-lg border border-slate-300 dark:border-slate-700 p-1.5 text-xs bg-white dark:bg-slate-900"
              />
            </div>
            <div>
              <label htmlFor={`${baseId}-ec-rel`} className="block text-[11px] text-slate-600 dark:text-slate-400 mb-0.5">
                Relation
              </label>
              <input
                id={`${baseId}-ec-rel`}
                type="text"
                name="emergencyContactRelation"
                value={formData.emergencyContactRelation}
                onChange={handleChange}
                className="w-full rounded-lg border border-slate-300 dark:border-slate-700 p-1.5 text-xs bg-white dark:bg-slate-900"
              />
            </div>
            <div>
              <label htmlFor={`${baseId}-ec-phone`} className="block text-[11px] text-slate-600 dark:text-slate-400 mb-0.5">
                Phone
              </label>
              <input
                id={`${baseId}-ec-phone`}
                type="tel"
                name="emergencyContactPhone"
                value={formData.emergencyContactPhone}
                onChange={handleChange}
                className="w-full rounded-lg border border-slate-300 dark:border-slate-700 p-1.5 text-xs bg-white dark:bg-slate-900"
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
            {loading ? 'Saving...' : patient ? 'Update Patient' : 'Save Patient'}
          </button>
        </div>
      </form>
    </Modal>
  );
};

export default PatientModal;
