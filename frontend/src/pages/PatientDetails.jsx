import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { getPatientByIdApi, updateAdmissionApi } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import RecordModal from '../components/RecordModal';
import LabModal from '../components/LabModal';
import AdmissionModal from '../components/AdmissionModal';
import PrescriptionModal from '../components/PrescriptionModal';
import AppointmentModal from '../components/AppointmentModal';
import InvoiceModal from '../components/InvoiceModal';
import StatusBadge from '../components/StatusBadge';
import { formatCurrency, formatDate } from '../utils/formatters';
import {
  Phone,
  Mail,
  MapPin,
  Shield,
  FileText,
  TestTube,
  Bed,
  Pill,
  ArrowLeft,
  Plus,
  Calendar,
  Printer,
  CalendarClock,
  Receipt,
  HeartPulse,
} from 'lucide-react';
import { ResponsiveContainer, LineChart, Line, XAxis, YAxis, Tooltip, CartesianGrid, Legend } from 'recharts';

const PatientDetails = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { isStaff } = useAuth();
  const { showToast } = useToast();

  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('medicalHistory');

  const [recordModalOpen, setRecordModalOpen] = useState(false);
  const [labModalOpen, setLabModalOpen] = useState(false);
  const [admissionModalOpen, setAdmissionModalOpen] = useState(false);
  const [prescriptionModalOpen, setPrescriptionModalOpen] = useState(false);
  const [appointmentModalOpen, setAppointmentModalOpen] = useState(false);
  const [invoiceModalOpen, setInvoiceModalOpen] = useState(false);

  const fetchPatientDetails = async () => {
    setLoading(true);
    try {
      const response = await getPatientByIdApi(id);
      setData(response.data);
    } catch (error) {
      console.error('Error fetching patient 360 profile:', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchPatientDetails();
  }, [id]);

  const handleQuickDischarge = async (admissionId) => {
    try {
      await updateAdmissionApi(admissionId, { status: 'Discharged', dischargeDate: new Date() });
      showToast('Patient discharged successfully!', 'success');
      fetchPatientDetails();
    } catch (err) {
      showToast(err.response?.data?.message || 'Failed to discharge', 'error');
    }
  };

  if (loading) {
    return (
      <div className="flex h-64 items-center justify-center">
        <div className="flex flex-col items-center gap-2 text-slate-500">
          <div className="h-8 w-8 animate-spin rounded-full border-4 border-hospital-600 border-t-transparent" />
          <p className="text-xs font-medium">Fetching Patient 360 Healthcare Record...</p>
        </div>
      </div>
    );
  }

  if (!data || !data.patient) {
    return (
      <div className="p-8 text-center text-slate-500">
        <p className="text-sm font-medium">Patient profile not found or access denied.</p>
        <button
          type="button"
          onClick={() => navigate('/patients')}
          className="mt-4 rounded-lg bg-hospital-600 px-4 py-2 text-xs font-semibold text-white"
        >
          Back to Patients Directory
        </button>
      </div>
    );
  }

  const {
    patient,
    medicalRecords = [],
    labResults = [],
    admissions = [],
    prescriptions = [],
    appointments = [],
    invoices = [],
  } = data;

  const vitalsData = [...medicalRecords]
    .reverse()
    .map((mr) => ({
      date: formatDate(mr.visitDate),
      heartRate: mr.vitalSigns?.heartRate || 72,
      oxygenSat: mr.vitalSigns?.oxygenSat || 98,
    }));

  const tabs = [
    { id: 'medicalHistory', label: `Visits (${medicalRecords.length})`, icon: FileText },
    { id: 'labResults', label: `Labs (${labResults.length})`, icon: TestTube },
    { id: 'admissions', label: `Admissions (${admissions.length})`, icon: Bed },
    { id: 'prescriptions', label: `Rx (${prescriptions.length})`, icon: Pill },
    { id: 'appointments', label: `Appointments (${appointments.length})`, icon: CalendarClock },
    { id: 'invoices', label: `Billing (${invoices.length})`, icon: Receipt },
  ];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => navigate(-1)}
            aria-label="Go back"
            className="no-print rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 p-2 text-slate-600 dark:text-slate-300 hover:bg-slate-50"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          </button>
          <div>
            <h1 className="text-xl font-bold text-slate-900 dark:text-white tracking-tight flex flex-wrap items-center gap-2">
              <span>{patient.firstName} {patient.lastName}</span>
              <span className="font-mono text-sm text-hospital-700 dark:text-hospital-300 bg-hospital-50 dark:bg-hospital-950/60 border border-hospital-200 dark:border-hospital-800 px-2.5 py-0.5 rounded-md">
                {patient.patientId}
              </span>
            </h1>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Registered {formatDate(patient.registrationDate)} • {patient.city}, {patient.state}
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => window.print()}
          className="no-print inline-flex items-center gap-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3.5 py-2 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50"
        >
          <Printer className="h-4 w-4" aria-hidden="true" />
          <span>Print 360 Summary</span>
        </button>
      </div>

      {/* Patient Banner */}
      <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 shadow-sm">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">Demographics</p>
            <div className="mt-2 space-y-1">
              <p className="text-sm font-semibold text-slate-800 dark:text-slate-100">{patient.age} Years • {patient.gender}</p>
              <p className="text-xs text-slate-500">DOB: {formatDate(patient.dateOfBirth)}</p>
              <span className="inline-flex rounded-md bg-rose-50 dark:bg-rose-950/60 px-2 py-0.5 text-xs font-bold text-rose-600 dark:text-rose-300 border border-rose-100 dark:border-rose-800">
                Blood Group: {patient.bloodGroup}
              </span>
            </div>
          </div>

          <div>
            <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">Contact Details</p>
            <div className="mt-2 space-y-1.5 text-xs text-slate-600 dark:text-slate-300">
              <div className="flex items-center gap-1.5"><Phone className="h-3.5 w-3.5 text-slate-400" aria-hidden="true" /><span>{patient.phone}</span></div>
              <div className="flex items-center gap-1.5"><Mail className="h-3.5 w-3.5 text-slate-400" aria-hidden="true" /><span>{patient.email || 'No email'}</span></div>
              <div className="flex items-center gap-1.5"><MapPin className="h-3.5 w-3.5 text-slate-400" aria-hidden="true" /><span>{patient.address || `${patient.city}, ${patient.state}`}</span></div>
            </div>
          </div>

          <div>
            <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">Emergency Contact</p>
            <div className="mt-2 space-y-1 text-xs text-slate-600 dark:text-slate-300">
              <p className="font-semibold text-slate-800 dark:text-slate-100">{patient.emergencyContact?.name || 'N/A'}</p>
              <p className="text-slate-500">{patient.emergencyContact?.relation || 'Relation'}</p>
              <p className="font-mono">{patient.emergencyContact?.phone || '-'}</p>
            </div>
          </div>

          <div>
            <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">Insurance Coverage</p>
            <div className="mt-2">
              <span className="inline-flex items-center gap-1 rounded-md bg-sky-50 dark:bg-sky-950/60 px-2.5 py-1 text-xs font-semibold text-sky-700 dark:text-sky-300 border border-sky-200 dark:border-sky-800">
                <Shield className="h-3.5 w-3.5" aria-hidden="true" />
                {patient.insuranceType} Insurance
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Vitals Trend Chart (if visits exist) */}
      {vitalsData.length > 0 && (
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 shadow-sm">
          <h2 className="text-sm font-bold text-slate-800 dark:text-white flex items-center gap-2 mb-3">
            <HeartPulse className="h-4 w-4 text-rose-500" aria-hidden="true" />
            Vital Signs Trend Across Visits
          </h2>
          <div className="h-48">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={vitalsData}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} strokeOpacity={0.2} />
                <XAxis dataKey="date" tick={{ fontSize: 10 }} />
                <YAxis tick={{ fontSize: 10 }} domain={[50, 120]} />
                <Tooltip />
                <Legend />
                <Line type="monotone" dataKey="heartRate" name="Heart Rate (BPM)" stroke="#ec4899" strokeWidth={2} />
                <Line type="monotone" dataKey="oxygenSat" name="SpO2 (%)" stroke="#0284c7" strokeWidth={2} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>
      )}

      {/* Tabs & Actions */}
      <div className="no-print border-b border-slate-200 dark:border-slate-800 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div className="flex flex-wrap gap-1" role="tablist">
          {tabs.map((tab) => {
            const Icon = tab.icon;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={activeTab === tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`flex items-center gap-1.5 border-b-2 px-3.5 py-2.5 text-xs font-semibold transition-all ${
                  activeTab === tab.id
                    ? 'border-hospital-600 text-hospital-600 dark:text-hospital-400 bg-white dark:bg-slate-900 rounded-t-lg'
                    : 'border-transparent text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200'
                }`}
              >
                <Icon className="h-4 w-4" aria-hidden="true" />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>

        <div className="pb-2 lg:pb-0">
          {isStaff && activeTab === 'medicalHistory' && (
            <button type="button" onClick={() => setRecordModalOpen(true)} className="inline-flex items-center gap-1.5 rounded-lg bg-hospital-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-hospital-700">
              <Plus className="h-4 w-4" aria-hidden="true" /> Add Medical Visit
            </button>
          )}
          {isStaff && activeTab === 'labResults' && (
            <button type="button" onClick={() => setLabModalOpen(true)} className="inline-flex items-center gap-1.5 rounded-lg bg-hospital-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-hospital-700">
              <Plus className="h-4 w-4" aria-hidden="true" /> Log Lab Result
            </button>
          )}
          {isStaff && activeTab === 'admissions' && (
            <button type="button" onClick={() => setAdmissionModalOpen(true)} className="inline-flex items-center gap-1.5 rounded-lg bg-hospital-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-hospital-700">
              <Plus className="h-4 w-4" aria-hidden="true" /> New Admission
            </button>
          )}
          {isStaff && activeTab === 'prescriptions' && (
            <button type="button" onClick={() => setPrescriptionModalOpen(true)} className="inline-flex items-center gap-1.5 rounded-lg bg-hospital-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-hospital-700">
              <Plus className="h-4 w-4" aria-hidden="true" /> Issue Prescription
            </button>
          )}
          {activeTab === 'appointments' && (
            <button type="button" onClick={() => setAppointmentModalOpen(true)} className="inline-flex items-center gap-1.5 rounded-lg bg-hospital-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-hospital-700">
              <Plus className="h-4 w-4" aria-hidden="true" /> Book Appointment
            </button>
          )}
          {isStaff && activeTab === 'invoices' && (
            <button type="button" onClick={() => setInvoiceModalOpen(true)} className="inline-flex items-center gap-1.5 rounded-lg bg-hospital-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-hospital-700">
              <Plus className="h-4 w-4" aria-hidden="true" /> Generate Invoice
            </button>
          )}
        </div>
      </div>

      {/* Tab Contents */}
      {activeTab === 'medicalHistory' && (
        <div className="space-y-4">
          {medicalRecords.length === 0 ? (
            <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-8 text-center text-slate-500 text-xs">
              No medical visit records found.
            </div>
          ) : (
            medicalRecords.map((mr) => (
              <div key={mr._id} className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 shadow-sm space-y-3">
                <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-2">
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-xs font-bold text-hospital-700 dark:text-hospital-400">{mr.recordId}</span>
                    <span className="text-xs font-semibold text-slate-800 dark:text-slate-100">• {mr.department}</span>
                    <span className="rounded-md bg-purple-50 dark:bg-purple-950/60 px-2 py-0.5 text-[11px] font-semibold text-purple-700 dark:text-purple-300 border border-purple-100 dark:border-purple-800">
                      {mr.diagnosis}
                    </span>
                  </div>
                  <div className="flex items-center gap-1.5 text-xs text-slate-500">
                    <Calendar className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>{formatDate(mr.visitDate)}</span>
                  </div>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
                  <div>
                    <p className="font-semibold text-slate-700 dark:text-slate-200">Doctor</p>
                    <p className="text-slate-600 dark:text-slate-300">{mr.doctorName}</p>
                  </div>
                  <div>
                    <p className="font-semibold text-slate-700 dark:text-slate-200">Symptoms</p>
                    <p className="text-slate-600 dark:text-slate-300">{(mr.symptoms || []).join(', ') || '-'}</p>
                  </div>
                  <div>
                    <p className="font-semibold text-slate-700 dark:text-slate-200">Vital Signs</p>
                    <p className="text-slate-600 dark:text-slate-300">
                      BP: {mr.vitalSigns?.bloodPressure} | HR: {mr.vitalSigns?.heartRate} | Temp: {mr.vitalSigns?.temperature}°F | SpO2: {mr.vitalSigns?.oxygenSat}%
                    </p>
                  </div>
                </div>
                <div className="rounded-lg bg-slate-50 dark:bg-slate-800/50 p-3 text-xs text-slate-700 dark:text-slate-300">
                  <p className="font-semibold text-slate-800 dark:text-slate-100">Treatment Plan:</p>
                  <p className="mt-0.5">{mr.treatment}</p>
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {activeTab === 'labResults' && (
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-sm overflow-hidden">
          {labResults.length === 0 ? (
            <div className="p-8 text-center text-slate-500 text-xs">No laboratory test results recorded.</div>
          ) : (
            <div className="table-wrapper" tabIndex={0} role="region" aria-label="Patient lab results">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/70 font-semibold uppercase text-slate-500">
                  <tr>
                    <th scope="col" className="px-4 py-3">Test ID</th>
                    <th scope="col" className="px-4 py-3">Test Name</th>
                    <th scope="col" className="px-4 py-3">Category</th>
                    <th scope="col" className="px-4 py-3">Result</th>
                    <th scope="col" className="px-4 py-3">Range</th>
                    <th scope="col" className="px-4 py-3">Status</th>
                    <th scope="col" className="px-4 py-3">Date</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {labResults.map((lab) => (
                    <tr key={lab._id}>
                      <td className="px-4 py-3 font-mono font-bold text-hospital-700 dark:text-hospital-400">{lab.testId}</td>
                      <td className="px-4 py-3 font-semibold">{lab.testName}</td>
                      <td className="px-4 py-3">{lab.category}</td>
                      <td className="px-4 py-3 font-medium">{lab.result}</td>
                      <td className="px-4 py-3 text-slate-500">{lab.normalRange} {lab.unit}</td>
                      <td className="px-4 py-3"><StatusBadge status={lab.status} /></td>
                      <td className="px-4 py-3 text-slate-500">{formatDate(lab.testDate)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {activeTab === 'admissions' && (
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-sm overflow-hidden">
          {admissions.length === 0 ? (
            <div className="p-8 text-center text-slate-500 text-xs">No hospital admission history recorded.</div>
          ) : (
            <div className="table-wrapper" tabIndex={0} role="region" aria-label="Patient admissions">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/70 font-semibold uppercase text-slate-500">
                  <tr>
                    <th scope="col" className="px-4 py-3">ID</th>
                    <th scope="col" className="px-4 py-3">Department</th>
                    <th scope="col" className="px-4 py-3">Room</th>
                    <th scope="col" className="px-4 py-3">Admitted</th>
                    <th scope="col" className="px-4 py-3">Discharged</th>
                    <th scope="col" className="px-4 py-3">Stay</th>
                    <th scope="col" className="px-4 py-3">Status</th>
                    {isStaff && <th scope="col" className="px-4 py-3 text-right">Action</th>}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {admissions.map((adm) => (
                    <tr key={adm._id}>
                      <td className="px-4 py-3 font-mono font-bold text-hospital-700 dark:text-hospital-400">{adm.admissionId}</td>
                      <td className="px-4 py-3 font-semibold">{adm.department}</td>
                      <td className="px-4 py-3">{adm.roomNumber}</td>
                      <td className="px-4 py-3">{formatDate(adm.admissionDate)}</td>
                      <td className="px-4 py-3">{adm.dischargeDate ? formatDate(adm.dischargeDate) : 'In Hospital'}</td>
                      <td className="px-4 py-3 font-bold">{adm.lengthOfStay || 0} Days</td>
                      <td className="px-4 py-3"><StatusBadge status={adm.status} /></td>
                      {isStaff && (
                        <td className="px-4 py-3 text-right">
                          {adm.status === 'Admitted' && (
                            <button
                              type="button"
                              onClick={() => handleQuickDischarge(adm._id)}
                              className="rounded-lg bg-emerald-50 dark:bg-emerald-950/60 px-2.5 py-1 text-[11px] font-semibold text-emerald-700 dark:text-emerald-300"
                            >
                              Discharge
                            </button>
                          )}
                        </td>
                      )}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {activeTab === 'prescriptions' && (
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-sm overflow-hidden">
          {prescriptions.length === 0 ? (
            <div className="p-8 text-center text-slate-500 text-xs">No prescriptions recorded.</div>
          ) : (
            <div className="table-wrapper" tabIndex={0} role="region" aria-label="Patient prescriptions">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/70 font-semibold uppercase text-slate-500">
                  <tr>
                    <th scope="col" className="px-4 py-3">Rx ID</th>
                    <th scope="col" className="px-4 py-3">Medicine</th>
                    <th scope="col" className="px-4 py-3">Dosage</th>
                    <th scope="col" className="px-4 py-3">Frequency</th>
                    <th scope="col" className="px-4 py-3">Duration</th>
                    <th scope="col" className="px-4 py-3">Doctor</th>
                    <th scope="col" className="px-4 py-3">Date</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {prescriptions.map((rx) => (
                    <tr key={rx._id}>
                      <td className="px-4 py-3 font-mono font-bold text-hospital-700 dark:text-hospital-400">{rx.prescriptionId}</td>
                      <td className="px-4 py-3 font-bold">{rx.medicineName}</td>
                      <td className="px-4 py-3">{rx.dosage}</td>
                      <td className="px-4 py-3">{rx.frequency}</td>
                      <td className="px-4 py-3">{rx.duration}</td>
                      <td className="px-4 py-3">{rx.doctorName}</td>
                      <td className="px-4 py-3 text-slate-500">{formatDate(rx.prescribedDate)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {activeTab === 'appointments' && (
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-sm overflow-hidden">
          {appointments.length === 0 ? (
            <div className="p-8 text-center text-slate-500 text-xs">No appointments scheduled.</div>
          ) : (
            <div className="table-wrapper" tabIndex={0} role="region" aria-label="Patient appointments">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/70 font-semibold uppercase text-slate-500">
                  <tr>
                    <th scope="col" className="px-4 py-3">ID</th>
                    <th scope="col" className="px-4 py-3">Doctor</th>
                    <th scope="col" className="px-4 py-3">Department</th>
                    <th scope="col" className="px-4 py-3">Date & Time</th>
                    <th scope="col" className="px-4 py-3">Type</th>
                    <th scope="col" className="px-4 py-3">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {appointments.map((apt) => (
                    <tr key={apt._id}>
                      <td className="px-4 py-3 font-mono font-bold text-hospital-700 dark:text-hospital-400">{apt.appointmentId}</td>
                      <td className="px-4 py-3 font-semibold">{apt.doctorName}</td>
                      <td className="px-4 py-3">{apt.department}</td>
                      <td className="px-4 py-3">{formatDate(apt.appointmentDate)} • {apt.timeSlot}</td>
                      <td className="px-4 py-3">{apt.type}</td>
                      <td className="px-4 py-3"><StatusBadge status={apt.status} /></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {activeTab === 'invoices' && (
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-sm overflow-hidden">
          {invoices.length === 0 ? (
            <div className="p-8 text-center text-slate-500 text-xs">No invoices recorded.</div>
          ) : (
            <div className="table-wrapper" tabIndex={0} role="region" aria-label="Patient invoices">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/70 font-semibold uppercase text-slate-500">
                  <tr>
                    <th scope="col" className="px-4 py-3">Invoice ID</th>
                    <th scope="col" className="px-4 py-3">Total</th>
                    <th scope="col" className="px-4 py-3">Paid</th>
                    <th scope="col" className="px-4 py-3">Method</th>
                    <th scope="col" className="px-4 py-3">Status</th>
                    <th scope="col" className="px-4 py-3">Date</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {invoices.map((inv) => (
                    <tr key={inv._id}>
                      <td className="px-4 py-3 font-mono font-bold text-hospital-700 dark:text-hospital-400">{inv.invoiceId}</td>
                      <td className="px-4 py-3 font-bold">{formatCurrency(inv.totalAmount)}</td>
                      <td className="px-4 py-3 text-emerald-600 font-semibold">{formatCurrency(inv.paidAmount)}</td>
                      <td className="px-4 py-3">{inv.paymentMethod}</td>
                      <td className="px-4 py-3"><StatusBadge status={inv.status} /></td>
                      <td className="px-4 py-3 text-slate-500">{formatDate(inv.issuedDate)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* Action Modals */}
      <RecordModal isOpen={recordModalOpen} onClose={() => setRecordModalOpen(false)} patientId={patient._id} onSuccess={fetchPatientDetails} />
      <LabModal isOpen={labModalOpen} onClose={() => setLabModalOpen(false)} patientId={patient._id} onSuccess={fetchPatientDetails} />
      <AdmissionModal isOpen={admissionModalOpen} onClose={() => setAdmissionModalOpen(false)} patientId={patient._id} onSuccess={fetchPatientDetails} />
      <PrescriptionModal isOpen={prescriptionModalOpen} onClose={() => setPrescriptionModalOpen(false)} patientId={patient._id} onSuccess={fetchPatientDetails} />
      <AppointmentModal isOpen={appointmentModalOpen} onClose={() => setAppointmentModalOpen(false)} patientId={patient._id} onSuccess={fetchPatientDetails} />
      <InvoiceModal isOpen={invoiceModalOpen} onClose={() => setInvoiceModalOpen(false)} patientId={patient._id} onSuccess={fetchPatientDetails} />
    </div>
  );
};

export default PatientDetails;
