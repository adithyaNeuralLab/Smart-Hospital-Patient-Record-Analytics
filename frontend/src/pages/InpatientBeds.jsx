import React, { useEffect, useState } from 'react';
import { BedDouble, Plus, Activity, HeartPulse, FileText } from 'lucide-react';
import {
  addAdmissionNoteApi,
  createWardBedApi,
  getWardBedsApi,
  updateWardBedApi,
} from '../services/api';
import { useToast } from '../context/ToastContext';
import Modal from '../components/Modal';

const InpatientBeds = () => {
  const { showToast } = useToast();
  const [beds, setBeds] = useState([]);
  const [occupancy, setOccupancy] = useState({ totalBeds: 0, occupied: 0, available: 0, occupancyRate: 0, icuTotal: 0, icuOccupied: 0 });
  const [wardFilter, setWardFilter] = useState('');
  const [addOpen, setAddOpen] = useState(false);
  const [bedForm, setBedForm] = useState({ bedNumber: '', wardName: 'ICU Wing A', wardType: 'ICU', department: 'Cardiology', floor: '3rd Floor', dailyRate: 6500, hasVentilator: true });

  const [noteTarget, setNoteTarget] = useState(null);
  const [noteForm, setNoteForm] = useState({ type: 'nursing', note: '' });

  const loadBeds = async () => {
    try {
      const res = await getWardBedsApi({ wardType: wardFilter || undefined });
      setBeds(res.data?.beds || []);
      setOccupancy(res.data?.occupancy || {});
    } catch (err) {
      showToast(err.response?.data?.message || 'Failed to load ward beds', 'error');
    }
  };

  useEffect(() => {
    loadBeds();
  }, [wardFilter]);

  const handleStatusChange = async (bedId, nextStatus) => {
    try {
      await updateWardBedApi(bedId, { status: nextStatus });
      showToast(`Bed marked ${nextStatus}`, 'success');
      loadBeds();
    } catch (err) {
      showToast(err.response?.data?.message || 'Update failed', 'error');
    }
  };

  const handleCreateBed = async (e) => {
    e.preventDefault();
    try {
      await createWardBedApi(bedForm);
      showToast('Ward bed added', 'success');
      setAddOpen(false);
      loadBeds();
    } catch (err) {
      showToast(err.response?.data?.message || 'Failed to add bed', 'error');
    }
  };

  const handleAddNote = async (e) => {
    e.preventDefault();
    if (!noteTarget?.currentAdmissionId?._id) return;
    try {
      await addAdmissionNoteApi(noteTarget.currentAdmissionId._id, noteForm);
      showToast('Clinical progress/nursing note logged', 'success');
      setNoteTarget(null);
      setNoteForm({ type: 'nursing', note: '' });
    } catch (err) {
      showToast(err.response?.data?.message || 'Could not log note', 'error');
    }
  };

  const badgeColors = {
    Available: 'border-emerald-500/40 bg-emerald-50 dark:bg-emerald-950/20 text-emerald-700 dark:text-emerald-300',
    Occupied: 'border-rose-500/40 bg-rose-50 dark:bg-rose-950/20 text-rose-700 dark:text-rose-300',
    Cleaning: 'border-amber-500/40 bg-amber-50 dark:bg-amber-950/20 text-amber-700 dark:text-amber-300',
    Maintenance: 'border-slate-400/40 bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300',
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white flex items-center gap-2">
            <BedDouble className="h-6 w-6 text-sky-600 dark:text-sky-400" aria-hidden="true" />
            Inpatient Ward Allocation, ICU Monitoring & Nursing Notes
          </h1>
          <p className="text-xs text-slate-500 mt-1">
            Real-time bed occupancy grid, ventilator availability, transfers, and bedside daily clinical progress notes.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setAddOpen(true)}
          className="inline-flex items-center gap-1.5 rounded-xl bg-sky-600 px-4 py-2 text-xs font-bold text-white"
        >
          <Plus className="h-4 w-4" aria-hidden="true" /> Add Ward Bed
        </button>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4">
          <div className="text-xs text-slate-500">Total Capacity</div>
          <div className="text-2xl font-bold mt-1">{occupancy.totalBeds} Beds</div>
        </div>
        <div className="rounded-2xl border border-emerald-500/30 bg-white dark:bg-slate-900 p-4">
          <div className="text-xs text-slate-500">Available Now</div>
          <div className="text-2xl font-bold text-emerald-600 mt-1">{occupancy.available}</div>
        </div>
        <div className="rounded-2xl border border-sky-500/30 bg-white dark:bg-slate-900 p-4">
          <div className="text-xs text-slate-500">Occupancy Rate</div>
          <div className="text-2xl font-bold text-sky-600 mt-1">{occupancy.occupancyRate}%</div>
        </div>
        <div className="rounded-2xl border border-rose-500/30 bg-white dark:bg-slate-900 p-4">
          <div className="text-xs text-slate-500">ICU Occupied</div>
          <div className="text-2xl font-bold text-rose-600 mt-1">
            {occupancy.icuOccupied} / {occupancy.icuTotal}
          </div>
        </div>
      </div>

      <div className="flex flex-wrap gap-2">
        {['', 'General', 'ICU', 'NICU', 'Private', 'Semi-Private', 'Emergency'].map((wt) => (
          <button
            key={wt || 'all'}
            type="button"
            onClick={() => setWardFilter(wt)}
            className={`rounded-xl px-3.5 py-1.5 text-xs font-semibold border ${
              wardFilter === wt
                ? 'border-sky-600 bg-sky-600 text-white'
                : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900'
            }`}
          >
            {wt || 'All Wards'}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {beds.map((bed) => (
          <div key={bed._id} className={`rounded-2xl border p-4 space-y-3 text-xs ${badgeColors[bed.status] || ''}`}>
            <div className="flex items-center justify-between">
              <span className="text-sm font-bold">{bed.bedNumber}</span>
              <span className="rounded-full bg-white/80 dark:bg-slate-900/70 px-2 py-0.5 text-[10px] font-bold">
                {bed.wardType} · {bed.status}
              </span>
            </div>
            <div>
              <div className="font-semibold">{bed.wardName}</div>
              <div className="opacity-80">{bed.floor} · ₹{bed.dailyRate}/day</div>
            </div>
            {(bed.hasVentilator || bed.hasCardiacMonitor) && (
              <div className="flex gap-2 text-[10px] font-semibold">
                {bed.hasVentilator && <span className="inline-flex items-center gap-1"><Activity className="h-3 w-3" /> Ventilator</span>}
                {bed.hasCardiacMonitor && <span className="inline-flex items-center gap-1"><HeartPulse className="h-3 w-3" /> Monitor</span>}
              </div>
            )}
            {bed.currentPatientId && (
              <div className="rounded-xl bg-white/70 dark:bg-slate-950/60 p-2 text-[11px]">
                <div className="font-bold">
                  {bed.currentPatientId.firstName} {bed.currentPatientId.lastName}
                </div>
                <div className="opacity-75">
                  {bed.currentAdmissionId?.admissionId} · {bed.currentAdmissionId?.diagnosis}
                </div>
              </div>
            )}
            <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
              <select
                aria-label={`Change status for bed ${bed.bedNumber}`}
                value={bed.status}
                onChange={(e) => handleStatusChange(bed._id, e.target.value)}
                className="rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-2 py-1 text-[11px] text-slate-800 dark:text-slate-100"
              >
                <option value="Available">Available</option>
                <option value="Occupied">Occupied</option>
                <option value="Cleaning">Cleaning</option>
                <option value="Maintenance">Maintenance</option>
              </select>
              {bed.currentAdmissionId?._id && (
                <button
                  type="button"
                  onClick={() => setNoteTarget(bed)}
                  className="inline-flex items-center gap-1 rounded-lg bg-slate-900 dark:bg-sky-600 px-2.5 py-1 text-[11px] font-semibold text-white"
                >
                  <FileText className="h-3 w-3" /> Add Note
                </button>
              )}
            </div>
          </div>
        ))}
      </div>

      <Modal isOpen={addOpen} onClose={() => setAddOpen(false)} title="Provision Ward / ICU Bed">
        <form onSubmit={handleCreateBed} className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
          <input
            required
            placeholder="Bed Number (e.g. ICU-109)"
            value={bedForm.bedNumber}
            onChange={(e) => setBedForm({ ...bedForm, bedNumber: e.target.value })}
            className="rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2"
          />
          <input
            required
            placeholder="Ward Name"
            value={bedForm.wardName}
            onChange={(e) => setBedForm({ ...bedForm, wardName: e.target.value })}
            className="rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2"
          />
          <select
            value={bedForm.wardType}
            onChange={(e) => setBedForm({ ...bedForm, wardType: e.target.value })}
            className="rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2"
          >
            <option value="General">General</option>
            <option value="ICU">ICU</option>
            <option value="NICU">NICU</option>
            <option value="Private">Private</option>
            <option value="Emergency">Emergency</option>
          </select>
          <input
            type="number"
            placeholder="Daily Rate (₹)"
            value={bedForm.dailyRate}
            onChange={(e) => setBedForm({ ...bedForm, dailyRate: Number(e.target.value) })}
            className="rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2"
          />
          <div className="sm:col-span-2 flex justify-end gap-2 mt-2">
            <button type="button" onClick={() => setAddOpen(false)} className="rounded-xl border border-slate-300 px-4 py-2">Cancel</button>
            <button type="submit" className="rounded-xl bg-sky-600 px-4 py-2 font-bold text-white">Create Bed</button>
          </div>
        </form>
      </Modal>

      <Modal isOpen={Boolean(noteTarget)} onClose={() => setNoteTarget(null)} title={`Log Clinical / Nursing Note — ${noteTarget?.bedNumber || ''}`}>
        <form onSubmit={handleAddNote} className="space-y-3 text-xs">
          <select
            value={noteForm.type}
            onChange={(e) => setNoteForm({ ...noteForm, type: e.target.value })}
            className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2"
          >
            <option value="nursing">Nursing Note</option>
            <option value="progress">Daily Physician Progress Note</option>
          </select>
          <textarea
            required
            rows={4}
            placeholder="Enter bedside vitals observation, IV status, or clinical progress..."
            value={noteForm.note}
            onChange={(e) => setNoteForm({ ...noteForm, note: e.target.value })}
            className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2"
          />
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setNoteTarget(null)} className="rounded-xl border border-slate-300 px-4 py-2">Cancel</button>
            <button type="submit" className="rounded-xl bg-sky-600 px-4 py-2 font-bold text-white">Save Note</button>
          </div>
        </form>
      </Modal>
    </div>
  );
};

export default InpatientBeds;
