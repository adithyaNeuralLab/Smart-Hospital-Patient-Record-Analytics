import React, { useState } from 'react';
import { Brain, ScanLine, AlertTriangle, Activity, Sparkles, ShieldAlert } from 'lucide-react';
import { analyzeCdssApi, analyzeImagingApi } from '../services/api';
import { useToast } from '../context/ToastContext';
import PatientSelector from '../components/PatientSelector';

const AiClinicalSuite = () => {
  const { showToast } = useToast();
  const [tab, setTab] = useState('cdss');

  // CDSS state
  const [patientId, setPatientId] = useState('');
  const [symptoms, setSymptoms] = useState('Fever, persistent cough, dyspnea');
  const [vitals, setVitals] = useState({
    bloodPressure: '148/94',
    heartRate: '108',
    temperature: '101.8',
    oxygenSat: '93',
  });
  const [cdssBusy, setCdssBusy] = useState(false);
  const [cdssResult, setCdssResult] = useState(null);

  // Imaging state
  const [imgForm, setImgForm] = useState({
    modality: 'X-Ray',
    bodyRegion: 'Chest',
    clinicalNotes: 'Fever with productive cough; rule out lower zone opacity',
    fileName: 'chest-pa-study.png',
    imageBase64: '',
  });
  const [imgBusy, setImgBusy] = useState(false);
  const [imgResult, setImgResult] = useState(null);

  const handleRunCdss = async (e) => {
    e.preventDefault();
    setCdssBusy(true);
    try {
      const payload = {
        patientId: patientId || undefined,
        symptoms: symptoms
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean),
        vitals: {
          bloodPressure: vitals.bloodPressure,
          heartRate: Number(vitals.heartRate),
          temperature: Number(vitals.temperature),
          oxygenSat: Number(vitals.oxygenSat),
        },
      };
      const res = await analyzeCdssApi(payload);
      setCdssResult(res.data);
      showToast('AI Clinical Decision Support evaluation complete', 'success');
    } catch (err) {
      showToast(err.response?.data?.message || 'CDSS evaluation failed', 'error');
    } finally {
      setCdssBusy(false);
    }
  };

  const handleFileRead = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setImgForm((prev) => ({ ...prev, fileName: file.name }));
    const reader = new FileReader();
    reader.onload = () => {
      const result = String(reader.result || '');
      const base64 = result.includes(',') ? result.split(',')[1] : result;
      setImgForm((prev) => ({ ...prev, imageBase64: base64.slice(0, 80000) }));
    };
    reader.readAsDataURL(file);
  };

  const handleRunImaging = async (e) => {
    e.preventDefault();
    setImgBusy(true);
    try {
      const res = await analyzeImagingApi(imgForm);
      setImgResult(res.data);
      showToast('Research imaging pass complete', 'info');
    } catch (err) {
      showToast(err.response?.data?.message || 'Imaging analysis failed', 'error');
    } finally {
      setImgBusy(false);
    }
  };

  const riskBadgeClass = (level) => {
    if (level === 'Critical') return 'bg-rose-600 text-white';
    if (level === 'High') return 'bg-orange-500 text-white';
    if (level === 'Moderate') return 'bg-amber-500 text-white';
    return 'bg-emerald-600 text-white';
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white flex items-center gap-2">
            <Brain className="h-6 w-6 text-sky-600 dark:text-sky-400" aria-hidden="true" />
            AI Clinical Decision Support & Research Imaging
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            Preliminary risk stratification, differential workup suggestions, and optional research imaging analysis for qualified clinicians.
          </p>
        </div>

        <div className="inline-flex rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 p-1">
          <button
            type="button"
            onClick={() => setTab('cdss')}
            className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold transition ${
              tab === 'cdss' ? 'bg-sky-600 text-white' : 'text-slate-600 dark:text-slate-300'
            }`}
          >
            Clinical Decision Support (CDSS)
          </button>
          <button
            type="button"
            onClick={() => setTab('imaging')}
            className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold transition ${
              tab === 'imaging' ? 'bg-sky-600 text-white' : 'text-slate-600 dark:text-slate-300'
            }`}
          >
            Research Imaging (X-Ray / CT / MRI)
          </button>
        </div>
      </div>

      {tab === 'cdss' ? (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <form
            onSubmit={handleRunCdss}
            className="lg:col-span-5 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-4 shadow-sm"
          >
            <h2 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <Activity className="h-4 w-4 text-sky-500" aria-hidden="true" /> Patient Clinical Inputs
            </h2>

            <PatientSelector value={patientId} onChange={setPatientId} />

            <div>
              <label htmlFor="cdss-symptoms" className="block text-xs font-semibold text-slate-700 dark:text-slate-200 mb-1">
                Presenting Symptoms (comma-separated)
              </label>
              <textarea
                id="cdss-symptoms"
                rows={3}
                value={symptoms}
                onChange={(e) => setSymptoms(e.target.value)}
                className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-xs"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label htmlFor="cdss-bp" className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                  Blood Pressure (mmHg)
                </label>
                <input
                  id="cdss-bp"
                  value={vitals.bloodPressure}
                  onChange={(e) => setVitals({ ...vitals, bloodPressure: e.target.value })}
                  className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-xs"
                />
              </div>
              <div>
                <label htmlFor="cdss-hr" className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                  Heart Rate (BPM)
                </label>
                <input
                  id="cdss-hr"
                  type="number"
                  value={vitals.heartRate}
                  onChange={(e) => setVitals({ ...vitals, heartRate: e.target.value })}
                  className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-xs"
                />
              </div>
              <div>
                <label htmlFor="cdss-temp" className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                  Temperature (°F)
                </label>
                <input
                  id="cdss-temp"
                  type="number"
                  step="0.1"
                  value={vitals.temperature}
                  onChange={(e) => setVitals({ ...vitals, temperature: e.target.value })}
                  className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-xs"
                />
              </div>
              <div>
                <label htmlFor="cdss-spo2" className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                  SpO2 (%)
                </label>
                <input
                  id="cdss-spo2"
                  type="number"
                  value={vitals.oxygenSat}
                  onChange={(e) => setVitals({ ...vitals, oxygenSat: e.target.value })}
                  className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-xs"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={cdssBusy}
              className="w-full flex items-center justify-center gap-2 rounded-xl bg-sky-600 py-2.5 text-xs font-bold text-white hover:bg-sky-500 disabled:opacity-50"
            >
              <Sparkles className="h-4 w-4" aria-hidden="true" />
              {cdssBusy ? 'Analyzing History, Labs & Vitals...' : 'Run AI Risk & Differential Assessment'}
            </button>
          </form>

          <div className="lg:col-span-7 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 shadow-sm space-y-4">
            {!cdssResult ? (
              <div className="py-16 text-center text-xs text-slate-500">
                Select a patient and vitals, then run AI CDSS to review preliminary risk scores, red flags, and differential suggestions.
              </div>
            ) : (
              <>
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 dark:border-slate-800 pb-4">
                  <div>
                    <div className="text-xs text-slate-500">Evaluated Patient</div>
                    <div className="text-base font-bold text-slate-900 dark:text-white">
                      {cdssResult.patientSummary?.name || 'Walk-in Evaluation'}{' '}
                      {cdssResult.patientSummary?.patientId && (
                        <span className="text-xs font-mono text-sky-600">({cdssResult.patientSummary.patientId})</span>
                      )}
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-semibold text-slate-500">Composite Risk Score:</span>
                    <span className={`rounded-full px-3 py-1 text-xs font-bold ${riskBadgeClass(cdssResult.riskLevel)}`}>
                      {cdssResult.riskScore}/100 · {cdssResult.riskLevel}
                    </span>
                  </div>
                </div>

                {cdssResult.redFlags?.length > 0 && (
                  <div className="rounded-xl border border-rose-500/30 bg-rose-50 dark:bg-rose-950/30 p-3.5 space-y-1">
                    <div className="flex items-center gap-1.5 text-xs font-bold text-rose-700 dark:text-rose-300">
                      <AlertTriangle className="h-4 w-4" aria-hidden="true" /> Clinical Red Flags
                    </div>
                    <ul className="list-disc pl-5 text-xs text-rose-700 dark:text-rose-200 space-y-0.5">
                      {cdssResult.redFlags.map((rf, i) => (
                        <li key={i}>{rf}</li>
                      ))}
                    </ul>
                  </div>
                )}

                <div>
                  <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-2">
                    Possible Differential Diagnoses & Workup
                  </h3>
                  <div className="space-y-2.5">
                    {cdssResult.differentialDiagnoses?.map((diff, idx) => (
                      <div key={idx} className="rounded-xl border border-slate-200 dark:border-slate-800 p-3.5 space-y-1.5">
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-sm font-bold text-slate-900 dark:text-white">{diff.diagnosis}</span>
                          <span className="rounded-full bg-sky-500/15 px-2.5 py-0.5 text-xs font-bold text-sky-600 dark:text-sky-300">
                            {diff.confidence}% signal match
                          </span>
                        </div>
                        <div className="text-xs text-slate-500">
                          Recommended Workup: {diff.recommendedWorkup?.join(' · ')}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="rounded-xl border border-amber-500/30 bg-amber-50 dark:bg-amber-950/30 p-3 text-[11px] text-amber-800 dark:text-amber-200 flex items-start gap-2">
                  <ShieldAlert className="h-4 w-4 shrink-0 mt-0.5" aria-hidden="true" />
                  <span>{cdssResult.disclaimer}</span>
                </div>
              </>
            )}
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <form
            onSubmit={handleRunImaging}
            className="lg:col-span-5 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-4 shadow-sm"
          >
            <h2 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <ScanLine className="h-4 w-4 text-sky-500" aria-hidden="true" /> Research Radiology Upload
            </h2>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label htmlFor="img-modality" className="block text-xs font-medium mb-1">
                  Modality
                </label>
                <select
                  id="img-modality"
                  value={imgForm.modality}
                  onChange={(e) => setImgForm({ ...imgForm, modality: e.target.value })}
                  className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-xs"
                >
                  <option value="X-Ray">X-Ray</option>
                  <option value="CT Scan">CT Scan</option>
                  <option value="MRI">MRI</option>
                </select>
              </div>
              <div>
                <label htmlFor="img-region" className="block text-xs font-medium mb-1">
                  Body Region
                </label>
                <input
                  id="img-region"
                  value={imgForm.bodyRegion}
                  onChange={(e) => setImgForm({ ...imgForm, bodyRegion: e.target.value })}
                  className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-xs"
                />
              </div>
            </div>

            <div>
              <label htmlFor="img-file" className="block text-xs font-medium mb-1">
                Optional Image File (PNG/JPG/DICOM preview)
              </label>
              <input
                id="img-file"
                type="file"
                accept="image/*"
                onChange={handleFileRead}
                className="w-full text-xs text-slate-500 file:mr-3 file:rounded-lg file:border-0 file:bg-sky-50 file:px-3 file:py-1.5 file:text-xs file:font-semibold file:text-sky-700"
              />
            </div>

            <div>
              <label htmlFor="img-notes" className="block text-xs font-medium mb-1">
                Radiology Request Notes
              </label>
              <textarea
                id="img-notes"
                rows={3}
                value={imgForm.clinicalNotes}
                onChange={(e) => setImgForm({ ...imgForm, clinicalNotes: e.target.value })}
                className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-xs"
              />
            </div>

            <button
              type="submit"
              disabled={imgBusy}
              className="w-full rounded-xl bg-sky-600 py-2.5 text-xs font-bold text-white hover:bg-sky-500 disabled:opacity-50"
            >
              {imgBusy ? 'Running Vision Pass...' : 'Run Research Imaging Assist'}
            </button>
          </form>

          <div className="lg:col-span-7 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 shadow-sm space-y-4">
            {!imgResult ? (
              <div className="py-16 text-center text-xs text-slate-500">
                Upload a scan or provide clinical notes for experimental imaging region highlighting.
              </div>
            ) : (
              <>
                <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 pb-3">
                  <div>
                    <div className="text-xs font-mono text-sky-600">{imgResult.analysisId}</div>
                    <div className="text-base font-bold">
                      {imgResult.modality} · {imgResult.bodyRegion}
                    </div>
                  </div>
                  <span className="rounded-full bg-purple-500/15 px-3 py-1 text-xs font-semibold text-purple-600 dark:text-purple-300">
                    {imgResult.researchModel}
                  </span>
                </div>

                <div className="space-y-2.5">
                  {imgResult.findings?.map((f, i) => (
                    <div key={i} className="rounded-xl border border-slate-200 dark:border-slate-800 p-3.5 text-xs space-y-1">
                      <div className="flex justify-between font-bold">
                        <span>{f.region}</span>
                        <span className="text-sky-600">Attention: {Math.round((f.attentionScore || 0) * 100)}%</span>
                      </div>
                      <p className="text-slate-600 dark:text-slate-300">{f.observation}</p>
                    </div>
                  ))}
                </div>

                <div className="text-xs font-medium text-slate-700 dark:text-slate-300">
                  Recommendation: {imgResult.recommendation}
                </div>

                <div className="rounded-xl border border-amber-500/40 bg-amber-50 dark:bg-amber-950/30 p-3 text-[11px] text-amber-800 dark:text-amber-200">
                  {imgResult.disclaimer}
                </div>
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

export default AiClinicalSuite;
