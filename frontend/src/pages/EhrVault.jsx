import React, { useEffect, useState } from 'react';
import { FolderLock, Plus, Share2, Trash2, UploadCloud } from 'lucide-react';
import {
  createEhrDocumentApi,
  deleteEhrDocumentApi,
  getEhrDocumentsApi,
  shareEhrDocumentApi,
} from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import PatientSelector from '../components/PatientSelector';
import Modal from '../components/Modal';

const DOC_TYPES = ['Discharge Summary', 'Scanned Prescription', 'Medical Certificate', 'Lab Report', 'Imaging Scan', 'Clinical Note'];

const EhrVault = () => {
  const { isStaff } = useAuth();
  const { showToast } = useToast();

  const [docs, setDocs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [docTypeFilter, setDocTypeFilter] = useState('');

  const [uploadOpen, setUploadOpen] = useState(false);
  const [form, setForm] = useState({
    patientId: '',
    docType: 'Discharge Summary',
    title: '',
    summary: '',
    fileName: '',
    mimeType: 'text/plain',
    fileContentBase64: '',
  });

  const [shareModal, setShareModal] = useState(null);
  const [shareHospital, setShareHospital] = useState('Apollo Specialty Referral Centre');
  const [shareDays, setShareDays] = useState(7);
  const [generatedShare, setGeneratedShare] = useState(null);

  const loadDocs = async () => {
    setLoading(true);
    try {
      const res = await getEhrDocumentsApi({
        search: search || undefined,
        docType: docTypeFilter || undefined,
        limit: 50,
      });
      setDocs(res.data?.documents || []);
    } catch (err) {
      showToast(err.response?.data?.message || 'Failed to load EHR vault', 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadDocs();
  }, [docTypeFilter]);

  const handleFileChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const val = String(reader.result || '');
      const b64 = val.includes(',') ? val.split(',')[1] : val;
      setForm((prev) => ({
        ...prev,
        fileName: file.name,
        mimeType: file.type || 'text/plain',
        fileContentBase64: b64.slice(0, 100000),
      }));
    };
    reader.readAsDataURL(file);
  };

  const handleUpload = async (e) => {
    e.preventDefault();
    try {
      await createEhrDocumentApi(form);
      showToast('EHR document uploaded & audited', 'success');
      setUploadOpen(false);
      setForm({
        patientId: '',
        docType: 'Discharge Summary',
        title: '',
        summary: '',
        fileName: '',
        mimeType: 'text/plain',
        fileContentBase64: '',
      });
      loadDocs();
    } catch (err) {
      showToast(err.response?.data?.message || 'Upload failed', 'error');
    }
  };

  const handleShare = async (e) => {
    e.preventDefault();
    if (!shareModal) return;
    try {
      const res = await shareEhrDocumentApi(shareModal._id, {
        targetHospital: shareHospital,
        expiresHours: Number(shareDays) * 24,
      });
      setGeneratedShare(res.data);
      showToast('Encrypted hospital share token created', 'success');
      loadDocs();
    } catch (err) {
      showToast(err.response?.data?.message || 'Could not generate share link', 'error');
    }
  };

  const handleDelete = async (id) => {
    try {
      await deleteEhrDocumentApi(id);
      showToast('Document removed from EHR vault', 'success');
      loadDocs();
    } catch (err) {
      showToast(err.response?.data?.message || 'Delete failed', 'error');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white flex items-center gap-2">
            <FolderLock className="h-6 w-6 text-sky-600 dark:text-sky-400" aria-hidden="true" />
            Electronic Health Record (EHR) Vault & Inter-Hospital Sharing
          </h1>
          <p className="text-xs text-slate-500 mt-1">
            Chronological health archives, discharge summaries, scanned prescriptions, medical certificates, and time-limited hospital sharing tokens.
          </p>
        </div>

        {isStaff && (
          <button
            type="button"
            onClick={() => setUploadOpen(true)}
            className="inline-flex items-center gap-1.5 rounded-xl bg-sky-600 px-4 py-2 text-xs font-bold text-white hover:bg-sky-500"
          >
            <Plus className="h-4 w-4" aria-hidden="true" /> Upload EHR Document
          </button>
        )}
      </div>

      <div className="flex flex-wrap items-center gap-3 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4">
        <input
          type="search"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && loadDocs()}
          placeholder="Search by document ID, title, or clinician..."
          className="flex-1 min-w-[200px] rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-xs"
        />
        <select
          value={docTypeFilter}
          onChange={(e) => setDocTypeFilter(e.target.value)}
          aria-label="Filter by document type"
          className="rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-xs"
        >
          <option value="">All Document Types</option>
          {DOC_TYPES.map((dt) => (
            <option key={dt} value={dt}>
              {dt}
            </option>
          ))}
        </select>
        <button
          type="button"
          onClick={loadDocs}
          className="rounded-xl bg-slate-900 dark:bg-sky-600 px-4 py-2 text-xs font-semibold text-white"
        >
          Filter
        </button>
      </div>

      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-sm">
        <div className="table-wrapper">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/60 text-slate-500 uppercase text-[11px]">
              <tr>
                <th className="px-4 py-3">Document ID</th>
                <th className="px-4 py-3">Patient</th>
                <th className="px-4 py-3">Type</th>
                <th className="px-4 py-3">Title & Summary</th>
                <th className="px-4 py-3">Clinician</th>
                <th className="px-4 py-3">Date</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
              {loading ? (
                <tr>
                  <td colSpan={7} className="px-4 py-8 text-center text-slate-500">
                    Loading EHR records...
                  </td>
                </tr>
              ) : docs.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-4 py-8 text-center text-slate-500">
                    No EHR documents found.
                  </td>
                </tr>
              ) : (
                docs.map((doc) => (
                  <tr key={doc._id} className="hover:bg-slate-50 dark:hover:bg-slate-800/40">
                    <td className="px-4 py-3 font-mono font-semibold text-sky-600 dark:text-sky-400">
                      {doc.documentId}
                    </td>
                    <td className="px-4 py-3">
                      {doc.patientId ? `${doc.patientId.firstName} ${doc.patientId.lastName}` : '—'}
                    </td>
                    <td className="px-4 py-3">
                      <span className="rounded-full bg-sky-500/10 px-2.5 py-0.5 text-[11px] font-semibold text-sky-700 dark:text-sky-300">
                        {doc.docType}
                      </span>
                    </td>
                    <td className="px-4 py-3 max-w-xs">
                      <div className="font-semibold text-slate-900 dark:text-white">{doc.title}</div>
                      <div className="text-[11px] text-slate-500 truncate">{doc.summary}</div>
                    </td>
                    <td className="px-4 py-3">{doc.doctorName}</td>
                    <td className="px-4 py-3">{new Date(doc.documentDate).toLocaleDateString()}</td>
                    <td className="px-4 py-3 text-right space-x-2">
                      <button
                        type="button"
                        onClick={() => {
                          setShareModal(doc);
                          setGeneratedShare(null);
                        }}
                        className="inline-flex items-center gap-1 rounded-lg border border-sky-500/30 px-2.5 py-1 text-[11px] font-semibold text-sky-600 hover:bg-sky-50 dark:hover:bg-sky-950/30"
                      >
                        <Share2 className="h-3 w-3" aria-hidden="true" /> Share
                      </button>
                      {isStaff && (
                        <button
                          type="button"
                          onClick={() => handleDelete(doc._id)}
                          aria-label={`Delete ${doc.title}`}
                          className="inline-flex items-center rounded-lg border border-rose-500/30 p-1 text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/30"
                        >
                          <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                        </button>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      <Modal isOpen={uploadOpen} onClose={() => setUploadOpen(false)} title="Upload Clinical EHR Document">
        <form onSubmit={handleUpload} className="space-y-4 text-xs">
          <PatientSelector value={form.patientId} onChange={(val) => setForm({ ...form, patientId: val })} />
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label htmlFor="ehr-type" className="block font-medium mb-1">Document Type</label>
              <select
                id="ehr-type"
                value={form.docType}
                onChange={(e) => setForm({ ...form, docType: e.target.value })}
                className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2"
              >
                {DOC_TYPES.map((dt) => (
                  <option key={dt} value={dt}>{dt}</option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="ehr-title" className="block font-medium mb-1">Title *</label>
              <input
                id="ehr-title"
                required
                value={form.title}
                onChange={(e) => setForm({ ...form, title: e.target.value })}
                placeholder="e.g. Cardiology Discharge Summary"
                className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2"
              />
            </div>
          </div>
          <div>
            <label htmlFor="ehr-summary" className="block font-medium mb-1">Clinical Summary</label>
            <textarea
              id="ehr-summary"
              rows={3}
              value={form.summary}
              onChange={(e) => setForm({ ...form, summary: e.target.value })}
              className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2"
            />
          </div>
          <div>
            <label htmlFor="ehr-file" className="block font-medium mb-1">Attach File (PDF / Image / Text)</label>
            <input id="ehr-file" type="file" onChange={handleFileChange} className="w-full text-slate-500" />
          </div>
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setUploadOpen(false)} className="rounded-xl border border-slate-300 px-4 py-2">
              Cancel
            </button>
            <button type="submit" className="inline-flex items-center gap-1.5 rounded-xl bg-sky-600 px-4 py-2 font-bold text-white">
              <UploadCloud className="h-4 w-4" aria-hidden="true" /> Upload & Encrypt Metadata
            </button>
          </div>
        </form>
      </Modal>

      <Modal
        isOpen={Boolean(shareModal)}
        onClose={() => setShareModal(null)}
        title={`Authorize Hospital Record Sharing (${shareModal?.documentId || ''})`}
      >
        <form onSubmit={handleShare} className="space-y-4 text-xs">
          <div>
            <label htmlFor="share-hosp" className="block font-medium mb-1">Receiving Hospital / Authorized Clinic</label>
            <input
              id="share-hosp"
              required
              value={shareHospital}
              onChange={(e) => setShareHospital(e.target.value)}
              className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2"
            />
          </div>
          <div>
            <label htmlFor="share-days" className="block font-medium mb-1">Token Expiry (Days)</label>
            <input
              id="share-days"
              type="number"
              min={1}
              max={90}
              value={shareDays}
              onChange={(e) => setShareDays(e.target.value)}
              className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2"
            />
          </div>
          {generatedShare && (
            <div className="rounded-xl border border-emerald-500/40 bg-emerald-50 dark:bg-emerald-950/30 p-3 space-y-1">
              <div className="font-bold text-emerald-700 dark:text-emerald-300">Share Token Issued:</div>
              <code className="block break-all font-mono text-[11px]">{generatedShare.shareToken}</code>
              <div className="text-[11px] text-slate-500">
                Expires: {new Date(generatedShare.expiresAt).toLocaleString()}
              </div>
            </div>
          )}
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setShareModal(null)} className="rounded-xl border border-slate-300 px-4 py-2">
              Close
            </button>
            <button type="submit" className="rounded-xl bg-sky-600 px-4 py-2 font-bold text-white">
              Generate Share Token
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
};

export default EhrVault;
