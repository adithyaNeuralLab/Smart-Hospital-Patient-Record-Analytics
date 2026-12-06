import React, { useEffect, useState } from 'react';
import { Wrench, MessageSquareWarning, FileSignature, Star, Plus, CheckCircle2 } from 'lucide-react';
import {
  createAssetApi,
  createConsentApi,
  createFeedbackApi,
  getAssetsApi,
  getConsentsApi,
  getFeedbackApi,
  logAssetMaintenanceApi,
  resolveFeedbackApi,
  toggleConsentApi,
} from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import PatientSelector from '../components/PatientSelector';

const OperationsHub = () => {
  const { isStaff, user } = useAuth();
  const { showToast } = useToast();
  const [tab, setTab] = useState(isStaff ? 'assets' : 'consents');

  const [assets, setAssets] = useState([]);
  const [assetForm, setAssetForm] = useState({ name: '', category: 'Monitoring', department: 'ICU', quantity: 1, procurementCost: 50000, vendorName: '' });

  const [feedbackData, setFeedbackData] = useState({ feedback: [], summary: { total: 0, avgRating: 5, openTickets: 0 } });
  const [fbForm, setFbForm] = useState({ category: 'Doctor Review', doctorName: 'Dr. Sunita Rao', rating: 5, comments: '' });

  const [consents, setConsents] = useState([]);
  const [consentForm, setConsentForm] = useState({
    patientId: user?.patientId || '',
    consentType: 'General Treatment',
    title: 'Digital Treatment, Lab & Telemedicine Authorization',
    authorizedHospitals: 'Smart Hospital — Bengaluru Central, Smart Hospital — Mumbai West',
  });

  const loadAll = async () => {
    try {
      const [fRes, cRes] = await Promise.all([getFeedbackApi(), getConsentsApi()]);
      setFeedbackData(fRes.data || { feedback: [], summary: {} });
      setConsents(cRes.data || []);
      if (isStaff) {
        const aRes = await getAssetsApi();
        setAssets(aRes.data || []);
      }
    } catch (err) {
      showToast(err.response?.data?.message || 'Load failed', 'error');
    }
  };

  useEffect(() => {
    loadAll();
  }, [isStaff]);

  const handleAddAsset = async (e) => {
    e.preventDefault();
    try {
      await createAssetApi(assetForm);
      showToast('Medical equipment/asset registered', 'success');
      setAssetForm({ name: '', category: 'Monitoring', department: 'ICU', quantity: 1, procurementCost: 50000, vendorName: '' });
      loadAll();
    } catch (err) {
      showToast(err.response?.data?.message || 'Failed to add asset', 'error');
    }
  };

  const handleMaintenance = async (id) => {
    try {
      await logAssetMaintenanceApi(id, { notes: 'Preventive calibration & electrical safety check completed', cost: 2500, status: 'Operational' });
      showToast('Maintenance log recorded', 'success');
      loadAll();
    } catch {}
  };

  const handleAddFeedback = async (e) => {
    e.preventDefault();
    try {
      await createFeedbackApi(fbForm);
      showToast('Feedback / grievance submitted', 'success');
      setFbForm({ category: 'Doctor Review', doctorName: 'Dr. Sunita Rao', rating: 5, comments: '' });
      loadAll();
    } catch (err) {
      showToast(err.response?.data?.message || 'Submission failed', 'error');
    }
  };

  const handleResolveFeedback = async (id) => {
    try {
      await resolveFeedbackApi(id, { status: 'Resolved', resolutionNotes: 'Reviewed by Quality & Grievance Cell' });
      showToast('Ticket resolved', 'success');
      loadAll();
    } catch {}
  };

  const handleCreateConsent = async (e) => {
    e.preventDefault();
    try {
      await createConsentApi({
        ...consentForm,
        authorizedHospitals: consentForm.authorizedHospitals.split(',').map((h) => h.trim()).filter(Boolean),
      });
      showToast('Digital consent signed & recorded', 'success');
      loadAll();
    } catch (err) {
      showToast(err.response?.data?.message || 'Failed to record consent', 'error');
    }
  };

  const handleToggleConsent = async (id, nextGranted) => {
    try {
      await toggleConsentApi(id, nextGranted);
      showToast(nextGranted ? 'Consent granted' : 'Consent revoked', 'info');
      loadAll();
    } catch {}
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900 dark:text-white">
          Biomedical Assets, Digital Consents & Grievance Redressal
        </h1>
        <p className="text-xs text-slate-500 mt-1">
          Equipment maintenance lifecycle, HIPAA/DISHA digital patient consents, and service-quality feedback tracking.
        </p>
      </div>

      <div className="inline-flex flex-wrap rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 p-1 text-xs font-semibold">
        {isStaff && (
          <button type="button" onClick={() => setTab('assets')} className={`px-3.5 py-1.5 rounded-lg flex items-center gap-1.5 ${tab === 'assets' ? 'bg-sky-600 text-white' : ''}`}>
            <Wrench className="h-3.5 w-3.5" /> Biomedical Assets & Inventory
          </button>
        )}
        <button type="button" onClick={() => setTab('consents')} className={`px-3.5 py-1.5 rounded-lg flex items-center gap-1.5 ${tab === 'consents' ? 'bg-sky-600 text-white' : ''}`}>
          <FileSignature className="h-3.5 w-3.5" /> Consent & Privacy Preferences
        </button>
        <button type="button" onClick={() => setTab('feedback')} className={`px-3.5 py-1.5 rounded-lg flex items-center gap-1.5 ${tab === 'feedback' ? 'bg-sky-600 text-white' : ''}`}>
          <MessageSquareWarning className="h-3.5 w-3.5" /> Feedback & Grievances
        </button>
      </div>

      {tab === 'assets' && isStaff && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 text-xs">
          <form onSubmit={handleAddAsset} className="lg:col-span-4 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-3">
            <h2 className="text-sm font-bold flex items-center gap-1.5"><Plus className="h-4 w-4 text-sky-500" /> Register Medical Asset</h2>
            <input required placeholder="Equipment / Consumable Name" value={assetForm.name} onChange={(e) => setAssetForm({ ...assetForm, name: e.target.value })} className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2" />
            <select value={assetForm.category} onChange={(e) => setAssetForm({ ...assetForm, category: e.target.value })} className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2">
              <option value="Imaging">Imaging</option>
              <option value="Life Support">Life Support</option>
              <option value="Monitoring">Monitoring</option>
              <option value="Surgical">Surgical</option>
              <option value="Consumables">Consumables</option>
            </select>
            <input placeholder="Department" value={assetForm.department} onChange={(e) => setAssetForm({ ...assetForm, department: e.target.value })} className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2" />
            <input placeholder="Vendor Name" value={assetForm.vendorName} onChange={(e) => setAssetForm({ ...assetForm, vendorName: e.target.value })} className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2" />
            <button type="submit" className="w-full rounded-xl bg-sky-600 py-2 font-bold text-white">Save Asset</button>
          </form>
          <div className="lg:col-span-8 space-y-3">
            {assets.map((a) => (
              <div key={a._id} className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 flex flex-wrap items-center justify-between gap-3">
                <div>
                  <div className="font-bold text-sm">{a.assetCode} · {a.name}</div>
                  <div className="text-slate-500">{a.category} · {a.department} · Qty {a.quantity} · Vendor: {a.vendorName || 'N/A'} · Status: <strong>{a.status}</strong></div>
                </div>
                <button type="button" onClick={() => handleMaintenance(a._id)} className="rounded-xl border border-sky-500/40 px-3 py-1.5 font-semibold text-sky-600 hover:bg-sky-50 dark:hover:bg-sky-950/30">
                  Log Maintenance
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {tab === 'consents' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 text-xs">
          <form onSubmit={handleCreateConsent} className="lg:col-span-5 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-3">
            <h2 className="text-sm font-bold">Sign Digital Consent & Data Sharing Authorization</h2>
            {isStaff && (
              <PatientSelector value={consentForm.patientId} onChange={(val) => setConsentForm({ ...consentForm, patientId: val })} />
            )}
            <select value={consentForm.consentType} onChange={(e) => setConsentForm({ ...consentForm, consentType: e.target.value })} className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2">
              <option value="General Treatment">General Treatment</option>
              <option value="Surgical Authorization">Surgical Authorization</option>
              <option value="Telemedicine">Telemedicine</option>
              <option value="Data Sharing">Data Sharing</option>
              <option value="AI Research Imaging">AI Research Imaging</option>
            </select>
            <input required value={consentForm.title} onChange={(e) => setConsentForm({ ...consentForm, title: e.target.value })} className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2" />
            <input placeholder="Authorized Hospitals (comma-separated)" value={consentForm.authorizedHospitals} onChange={(e) => setConsentForm({ ...consentForm, authorizedHospitals: e.target.value })} className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2" />
            <button type="submit" className="w-full rounded-xl bg-sky-600 py-2 font-bold text-white">Authorize & Sign Consent</button>
          </form>
          <div className="lg:col-span-7 space-y-3">
            {consents.map((c) => (
              <div key={c._id} className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 flex items-center justify-between gap-3">
                <div>
                  <div className="font-bold">{c.consentId} · {c.consentType}</div>
                  <div className="text-slate-600 dark:text-slate-300">{c.title}</div>
                  <div className="text-[11px] text-slate-400">Signed by {c.signedByName} · {c.granted ? 'Active' : 'Revoked'}</div>
                </div>
                <button
                  type="button"
                  onClick={() => handleToggleConsent(c._id, !c.granted)}
                  className={`rounded-xl px-3 py-1.5 font-semibold text-white ${c.granted ? 'bg-rose-600' : 'bg-emerald-600'}`}
                >
                  {c.granted ? 'Revoke' : 'Re-Grant'}
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {tab === 'feedback' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 text-xs">
          <form onSubmit={handleAddFeedback} className="lg:col-span-4 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-3">
            <h2 className="text-sm font-bold">Submit Rating or Grievance</h2>
            <select value={fbForm.category} onChange={(e) => setFbForm({ ...fbForm, category: e.target.value })} className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2">
              <option value="Doctor Review">Doctor Review</option>
              <option value="Service Quality">Service Quality</option>
              <option value="Billing">Billing</option>
              <option value="Facility">Facility</option>
              <option value="Grievance">Grievance</option>
            </select>
            <input placeholder="Doctor / Department" value={fbForm.doctorName} onChange={(e) => setFbForm({ ...fbForm, doctorName: e.target.value })} className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2" />
            <div>
              <label htmlFor="fb-rating" className="block font-medium mb-1">Rating (1–5 Stars)</label>
              <input id="fb-rating" type="number" min={1} max={5} value={fbForm.rating} onChange={(e) => setFbForm({ ...fbForm, rating: Number(e.target.value) })} className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2" />
            </div>
            <textarea required rows={3} placeholder="Share feedback or complaint details..." value={fbForm.comments} onChange={(e) => setFbForm({ ...fbForm, comments: e.target.value })} className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2" />
            <button type="submit" className="w-full rounded-xl bg-sky-600 py-2 font-bold text-white">Submit Ticket</button>
          </form>

          <div className="lg:col-span-8 space-y-3">
            <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 flex flex-wrap gap-6">
              <div>Avg Rating: <strong className="text-amber-500">{feedbackData.summary?.avgRating || 5} / 5</strong></div>
              <div>Total Tickets: <strong>{feedbackData.summary?.total || 0}</strong></div>
              <div>Open Grievances: <strong>{feedbackData.summary?.openTickets || 0}</strong></div>
            </div>
            {(feedbackData.feedback || []).map((f) => (
              <div key={f._id} className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 flex items-start justify-between gap-3">
                <div>
                  <div className="flex items-center gap-2 font-bold">
                    <span className="font-mono text-sky-600">{f.ticketId}</span>
                    <span>{f.category}</span>
                    <span className="inline-flex items-center gap-0.5 text-amber-500"><Star className="h-3 w-3 fill-amber-400" /> {f.rating}</span>
                    <span className="rounded-full bg-slate-100 dark:bg-slate-800 px-2 py-0.5 text-[10px]">{f.status}</span>
                  </div>
                  <p className="text-slate-600 dark:text-slate-300 mt-1">{f.comments}</p>
                </div>
                {isStaff && f.status !== 'Resolved' && (
                  <button type="button" onClick={() => handleResolveFeedback(f._id)} className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-3 py-1.5 font-semibold text-white">
                    <CheckCircle2 className="h-3.5 w-3.5" /> Resolve
                  </button>
                )}
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};

export default OperationsHub;
