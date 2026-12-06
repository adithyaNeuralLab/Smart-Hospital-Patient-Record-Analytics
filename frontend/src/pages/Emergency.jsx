import React, { useEffect, useState } from 'react';
import { Ambulance, Siren, PhoneCall, Plus } from 'lucide-react';
import {
  createAmbulanceApi,
  createEmergencyCaseApi,
  getAmbulancesApi,
  getEmergencyCasesApi,
  updateAmbulanceApi,
  updateEmergencyCaseApi,
} from '../services/api';
import { useToast } from '../context/ToastContext';

const Emergency = () => {
  const { showToast } = useToast();
  const [cases, setCases] = useState([]);
  const [ambulances, setAmbulances] = useState([]);
  const [caseForm, setCaseForm] = useState({
    patientName: '',
    age: 42,
    triageLevel: 'ESI-1 Resuscitation',
    chiefComplaint: '',
    emergencyContactPhone: '',
    assignedDoctor: 'Dr. Deepak Joshi',
    ambulanceId: '',
  });
  const [ambForm, setAmbForm] = useState({ vehicleNumber: '', driverName: '', driverPhone: '', currentLocation: 'Hospital Bay' });

  const loadData = async () => {
    try {
      const [cRes, aRes] = await Promise.all([getEmergencyCasesApi(), getAmbulancesApi()]);
      setCases(cRes.data || []);
      setAmbulances(aRes.data || []);
    } catch (err) {
      showToast(err.response?.data?.message || 'Failed to load Emergency EMS', 'error');
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleCreateCase = async (e) => {
    e.preventDefault();
    try {
      await createEmergencyCaseApi(caseForm);
      showToast('Emergency triage case prioritized & doctor alerted', 'success');
      setCaseForm({ patientName: '', age: 42, triageLevel: 'ESI-1 Resuscitation', chiefComplaint: '', emergencyContactPhone: '', assignedDoctor: 'Dr. Deepak Joshi', ambulanceId: '' });
      loadData();
    } catch (err) {
      showToast(err.response?.data?.message || 'Registration failed', 'error');
    }
  };

  const handleUpdateCaseStatus = async (id, status) => {
    try {
      await updateEmergencyCaseApi(id, { status });
      showToast(`Case updated to ${status}`, 'success');
      loadData();
    } catch (err) {
      showToast(err.response?.data?.message || 'Update failed', 'error');
    }
  };

  const handleCreateAmb = async (e) => {
    e.preventDefault();
    try {
      await createAmbulanceApi(ambForm);
      showToast('Ambulance added to fleet', 'success');
      setAmbForm({ vehicleNumber: '', driverName: '', driverPhone: '', currentLocation: 'Hospital Bay' });
      loadData();
    } catch (err) {
      showToast(err.response?.data?.message || 'Could not add ambulance', 'error');
    }
  };

  const handleUpdateAmb = async (id, status) => {
    try {
      await updateAmbulanceApi(id, { status, etaMinutes: status === 'Dispatched' ? 10 : 0 });
      showToast(`Ambulance ${status}`, 'info');
      loadData();
    } catch {}
  };

  const triageColor = (lvl) => {
    if (lvl?.startsWith('ESI-1')) return 'bg-rose-600 text-white';
    if (lvl?.startsWith('ESI-2')) return 'bg-orange-500 text-white';
    if (lvl?.startsWith('ESI-3')) return 'bg-amber-500 text-white';
    return 'bg-emerald-600 text-white';
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900 dark:text-white flex items-center gap-2">
          <Siren className="h-6 w-6 text-rose-600" aria-hidden="true" />
          Emergency Triage Queue & Ambulance Fleet Dispatch
        </h1>
        <p className="text-xs text-slate-500 mt-1">
          ESI-1..4 priority queue sorting, rapid trauma registration, emergency contact alerts, and live ambulance ETA tracking.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <form
          onSubmit={handleCreateCase}
          className="lg:col-span-4 rounded-2xl border border-rose-500/30 bg-white dark:bg-slate-900 p-5 space-y-3 text-xs shadow-sm"
        >
          <h2 className="text-sm font-bold text-rose-600 flex items-center gap-1.5">
            <Plus className="h-4 w-4" aria-hidden="true" /> Rapid Emergency Intake
          </h2>
          <input
            required
            placeholder="Patient Name / Unidentified"
            value={caseForm.patientName}
            onChange={(e) => setCaseForm({ ...caseForm, patientName: e.target.value })}
            className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2"
          />
          <div className="grid grid-cols-2 gap-2">
            <input
              type="number"
              placeholder="Age"
              value={caseForm.age}
              onChange={(e) => setCaseForm({ ...caseForm, age: Number(e.target.value) })}
              className="rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2"
            />
            <select
              value={caseForm.triageLevel}
              onChange={(e) => setCaseForm({ ...caseForm, triageLevel: e.target.value })}
              className="rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-2.5 py-2"
            >
              <option value="ESI-1 Resuscitation">ESI-1 Resuscitation</option>
              <option value="ESI-2 Emergent">ESI-2 Emergent</option>
              <option value="ESI-3 Urgent">ESI-3 Urgent</option>
              <option value="ESI-4 Less Urgent">ESI-4 Less Urgent</option>
            </select>
          </div>
          <textarea
            required
            rows={2}
            placeholder="Chief Complaint & Vitals..."
            value={caseForm.chiefComplaint}
            onChange={(e) => setCaseForm({ ...caseForm, chiefComplaint: e.target.value })}
            className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2"
          />
          <input
            placeholder="Emergency Family Contact Phone"
            value={caseForm.emergencyContactPhone}
            onChange={(e) => setCaseForm({ ...caseForm, emergencyContactPhone: e.target.value })}
            className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2"
          />
          <select
            value={caseForm.ambulanceId}
            onChange={(e) => setCaseForm({ ...caseForm, ambulanceId: e.target.value })}
            className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2"
          >
            <option value="">Walk-in (No Ambulance Dispatch)</option>
            {ambulances.filter((a) => a.status === 'Available').map((a) => (
              <option key={a._id} value={a._id}>
                Dispatch {a.vehicleNumber} ({a.driverName})
              </option>
            ))}
          </select>
          <button type="submit" className="w-full rounded-xl bg-rose-600 py-2.5 font-bold text-white hover:bg-rose-500">
            Log & Prioritize Emergency Case
          </button>
        </form>

        <div className="lg:col-span-8 space-y-4">
          <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-3">
            <h2 className="text-sm font-bold">Active Triage Priority Queue</h2>
            <div className="space-y-2.5">
              {cases.map((c) => (
                <div key={c._id} className="rounded-xl border border-slate-200 dark:border-slate-800 p-3.5 text-xs flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono font-bold text-sky-600">{c.caseId}</span>
                      <span className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold ${triageColor(c.triageLevel)}`}>
                        {c.triageLevel}
                      </span>
                      <span className="font-bold text-slate-900 dark:text-white">{c.patientName} ({c.age}y)</span>
                    </div>
                    <div className="text-slate-600 dark:text-slate-300">{c.chiefComplaint}</div>
                    <div className="text-[11px] text-slate-400 flex flex-wrap gap-3">
                      <span>Assigned: {c.assignedDoctor}</span>
                      {c.contactNotified && (
                        <span className="inline-flex items-center gap-1 text-emerald-600">
                          <PhoneCall className="h-3 w-3" /> Contact Notified
                        </span>
                      )}
                    </div>
                  </div>
                  <select
                    aria-label={`Status for ${c.caseId}`}
                    value={c.status}
                    onChange={(e) => handleUpdateCaseStatus(c._id, e.target.value)}
                    className="rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-2.5 py-1.5 text-xs font-semibold"
                  >
                    <option value="Triage">Triage</option>
                    <option value="In Treatment">In Treatment</option>
                    <option value="Admitted">Admitted</option>
                    <option value="Stabilized">Stabilized</option>
                  </select>
                </div>
              ))}
            </div>
          </div>

          <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-3 text-xs">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-sm font-bold flex items-center gap-2">
                <Ambulance className="h-4 w-4 text-sky-500" aria-hidden="true" /> Ambulance Fleet Tracking
              </h2>
              <form onSubmit={handleCreateAmb} className="flex flex-wrap gap-2">
                <input
                  required
                  placeholder="Vehicle #"
                  value={ambForm.vehicleNumber}
                  onChange={(e) => setAmbForm({ ...ambForm, vehicleNumber: e.target.value })}
                  className="rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-2.5 py-1"
                />
                <input
                  required
                  placeholder="Driver *"
                  value={ambForm.driverName}
                  onChange={(e) => setAmbForm({ ...ambForm, driverName: e.target.value })}
                  className="rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-2.5 py-1"
                />
                <input
                  required
                  placeholder="Driver Phone *"
                  value={ambForm.driverPhone}
                  onChange={(e) => setAmbForm({ ...ambForm, driverPhone: e.target.value })}
                  className="rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-2.5 py-1"
                />
                <button type="submit" className="rounded-lg bg-sky-600 px-3 py-1 font-semibold text-white">
                  + Unit
                </button>
              </form>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {ambulances.map((a) => (
                <div key={a._id} className="rounded-xl border border-slate-200 dark:border-slate-800 p-3 flex items-center justify-between">
                  <div>
                    <div className="font-bold">{a.vehicleNumber} · {a.status}</div>
                    <div className="text-slate-500">
                      Driver: {a.driverName} · {a.currentLocation} {a.etaMinutes > 0 && `· ETA ${a.etaMinutes}m`}
                    </div>
                  </div>
                  <select
                    aria-label={`Status for ${a.vehicleNumber}`}
                    value={a.status}
                    onChange={(e) => handleUpdateAmb(a._id, e.target.value)}
                    className="rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-2 py-1"
                  >
                    <option value="Available">Available</option>
                    <option value="Dispatched">Dispatched</option>
                    <option value="En Route">En Route</option>
                    <option value="Maintenance">Maintenance</option>
                  </select>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Emergency;
