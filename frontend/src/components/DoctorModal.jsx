import React, { useState, useEffect, useId } from 'react';
import Modal from './Modal';
import { createDoctorApi, updateDoctorApi } from '../services/api';
import { useToast } from '../context/ToastContext';
import { DEPARTMENTS } from '../constants/hospitalData';

const DoctorModal = ({ isOpen, onClose, doctor, onSuccess }) => {
  const { showToast } = useToast();
  const baseId = useId();
  const [formData, setFormData] = useState({
    firstName: '',
    lastName: '',
    email: '',
    phone: '',
    department: 'General Medicine',
    specialization: '',
    qualification: 'MBBS, MD',
    experienceYears: '5',
    consultationFee: '500',
    roomNumber: '101',
    status: 'Active',
  });

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    setError('');
    if (doctor) {
      setFormData({
        firstName: doctor.firstName || '',
        lastName: doctor.lastName || '',
        email: doctor.email || '',
        phone: doctor.phone || '',
        department: doctor.department || 'General Medicine',
        specialization: doctor.specialization || '',
        qualification: doctor.qualification || 'MBBS, MD',
        experienceYears: doctor.experienceYears !== undefined ? String(doctor.experienceYears) : '5',
        consultationFee: doctor.consultationFee !== undefined ? String(doctor.consultationFee) : '500',
        roomNumber: doctor.roomNumber || '101',
        status: doctor.status || 'Active',
      });
    } else {
      setFormData({
        firstName: '',
        lastName: '',
        email: '',
        phone: '',
        department: 'General Medicine',
        specialization: '',
        qualification: 'MBBS, MD',
        experienceYears: '5',
        consultationFee: '500',
        roomNumber: '101',
        status: 'Active',
      });
    }
  }, [doctor, isOpen]);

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
      email: formData.email,
      phone: formData.phone,
      department: formData.department,
      specialization: formData.specialization || `${formData.department} Specialist`,
      qualification: formData.qualification,
      experienceYears: Number(formData.experienceYears),
      consultationFee: Number(formData.consultationFee),
      roomNumber: formData.roomNumber,
      status: formData.status,
    };

    try {
      if (doctor) {
        await updateDoctorApi(doctor._id, payload);
        showToast('Doctor record updated successfully!', 'success');
      } else {
        await createDoctorApi(payload);
        showToast('New doctor registered successfully!', 'success');
      }
      setLoading(false);
      onSuccess();
      onClose();
    } catch (err) {
      setLoading(false);
      setError(err.response?.data?.message || 'Failed to save doctor record');
    }
  };

  return (
    <Modal isOpen={isOpen} onClose={onClose} title={doctor ? 'Edit Doctor Record' : 'Register New Doctor'}>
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
              placeholder="e.g. Sunita"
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
              placeholder="e.g. Rao"
              className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 p-2 text-xs"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label htmlFor={`${baseId}-email`} className="block text-xs font-semibold text-slate-700 dark:text-slate-200 mb-1">
              Email Address *
            </label>
            <input
              id={`${baseId}-email`}
              type="email"
              name="email"
              required
              value={formData.email}
              onChange={handleChange}
              placeholder="doctor@smarthospital.com"
              className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 p-2 text-xs"
            />
          </div>
          <div>
            <label htmlFor={`${baseId}-phone`} className="block text-xs font-semibold text-slate-700 dark:text-slate-200 mb-1">
              Phone Number *
            </label>
            <input
              id={`${baseId}-phone`}
              type="tel"
              name="phone"
              required
              value={formData.phone}
              onChange={handleChange}
              placeholder="e.g. 9820012345"
              className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 p-2 text-xs"
            />
          </div>
        </div>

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
              {DEPARTMENTS.map((dept) => (
                <option key={dept} value={dept}>{dept}</option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor={`${baseId}-spec`} className="block text-xs font-semibold text-slate-700 dark:text-slate-200 mb-1">
              Specialization
            </label>
            <input
              id={`${baseId}-spec`}
              type="text"
              name="specialization"
              value={formData.specialization}
              onChange={handleChange}
              placeholder="e.g. Senior Cardiologist"
              className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 p-2 text-xs"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div>
            <label htmlFor={`${baseId}-qual`} className="block text-xs font-semibold text-slate-700 dark:text-slate-200 mb-1">
              Qualification
            </label>
            <input
              id={`${baseId}-qual`}
              type="text"
              name="qualification"
              value={formData.qualification}
              onChange={handleChange}
              className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 p-2 text-xs"
            />
          </div>
          <div>
            <label htmlFor={`${baseId}-exp`} className="block text-xs font-semibold text-slate-700 dark:text-slate-200 mb-1">
              Experience (Yrs)
            </label>
            <input
              id={`${baseId}-exp`}
              type="number"
              name="experienceYears"
              min="0"
              max="60"
              value={formData.experienceYears}
              onChange={handleChange}
              className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 p-2 text-xs"
            />
          </div>
          <div>
            <label htmlFor={`${baseId}-fee`} className="block text-xs font-semibold text-slate-700 dark:text-slate-200 mb-1">
              Fee (₹)
            </label>
            <input
              id={`${baseId}-fee`}
              type="number"
              name="consultationFee"
              min="0"
              value={formData.consultationFee}
              onChange={handleChange}
              className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 p-2 text-xs"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label htmlFor={`${baseId}-room`} className="block text-xs font-semibold text-slate-700 dark:text-slate-200 mb-1">
              Room / Cabin No.
            </label>
            <input
              id={`${baseId}-room`}
              type="text"
              name="roomNumber"
              value={formData.roomNumber}
              onChange={handleChange}
              className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 p-2 text-xs"
            />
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
              <option value="Active">Active</option>
              <option value="On Leave">On Leave</option>
              <option value="Inactive">Inactive</option>
            </select>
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
            {loading ? 'Saving...' : doctor ? 'Update Doctor' : 'Save Doctor'}
          </button>
        </div>
      </form>
    </Modal>
  );
};

export default DoctorModal;
