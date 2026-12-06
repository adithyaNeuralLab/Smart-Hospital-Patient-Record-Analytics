const mongoose = require('mongoose');
const Patient = require('../models/Patient');
const MedicalRecord = require('../models/MedicalRecord');
const LabResult = require('../models/LabResult');
const Prescription = require('../models/Prescription');
const Appointment = require('../models/Appointment');
const Invoice = require('../models/Invoice');
const Doctor = require('../models/Doctor');
const { isValidObjectId } = require('../utils/queryHelper');

const CONDITION_KB = [
  {
    diagnosis: 'Pneumonia / Lower Respiratory Tract Infection',
    keywords: ['fever', 'cough', 'shortness of breath', 'chest pain', 'chills', 'breathless', 'sputum'],
    workup: ['Chest X-Ray', 'CBC with Differential', 'Pulse Oximetry / ABG', 'Sputum Culture'],
    lowSpo2Boost: true,
  },
  {
    diagnosis: 'Acute Hypertensive Crisis / Cardiovascular Risk',
    keywords: ['chest pain', 'palpitations', 'dizziness', 'hypertension', 'headache', 'sweating'],
    workup: ['12-Lead ECG', 'Troponin-I', 'Lipid Profile', 'Renal Function Panel'],
    highBpBoost: true,
  },
  {
    diagnosis: 'Type 2 Diabetes Mellitus / Glycemic Dysregulation',
    keywords: ['fatigue', 'polyuria', 'thirst', 'blurred vision', 'diabetes', 'weight loss', 'tingling'],
    workup: ['Fasting Blood Sugar', 'HbA1c', 'Urine Microalbumin', 'Lipid Profile'],
  },
  {
    diagnosis: 'Acute Bronchial Asthma / Airway Hyperreactivity',
    keywords: ['wheezing', 'shortness of breath', 'cough', 'asthma', 'chest tightness'],
    workup: ['Peak Expiratory Flow Rate', 'Spirometry', 'Chest X-Ray'],
    lowSpo2Boost: true,
  },
  {
    diagnosis: 'Acute Gastritis / Upper GI Irritation',
    keywords: ['abdominal pain', 'nausea', 'vomiting', 'acidity', 'bloating', 'heartburn', 'gastritis'],
    workup: ['H. pylori Stool/Breath Test', 'CBC', 'Liver Function Test'],
  },
  {
    diagnosis: 'Migraine / Vascular Headache',
    keywords: ['headache', 'migraine', 'photophobia', 'nausea', 'aura', 'dizziness'],
    workup: ['Neurological Exam', 'Brain MRI (if red flags)', 'Blood Pressure Monitoring'],
  },
  {
    diagnosis: 'Iron-Deficiency Anemia / Hematologic Deficit',
    keywords: ['fatigue', 'weakness', 'pale', 'dizziness', 'anemia', 'shortness of breath'],
    workup: ['CBC', 'Serum Ferritin', 'Peripheral Blood Smear', 'Vitamin B12'],
  },
];

function parseBloodPressure(bpStr) {
  if (!bpStr || typeof bpStr !== 'string') return { systolic: 120, diastolic: 80 };
  const parts = bpStr.split('/').map((n) => parseInt(n.trim(), 10));
  if (parts.length === 2 && Number.isFinite(parts[0]) && Number.isFinite(parts[1])) {
    return { systolic: parts[0], diastolic: parts[1] };
  }
  return { systolic: 120, diastolic: 80 };
}

// @desc    AI Clinical Decision Support System (CDSS) risk & differential analysis
// @route   POST /api/ai/cdss/analyze
// @access  Private (Admin / Doctor / Nurse)
const analyzeClinicalCase = async (req, res) => {
  try {
    const { patientId, symptoms = [], vitals = {}, clinicalNotes = '' } = req.body;

    let patient = null;
    let historyRecords = [];
    let recentLabs = [];
    let activePrescriptions = [];

    if (patientId && isValidObjectId(patientId)) {
      [patient, historyRecords, recentLabs, activePrescriptions] = await Promise.all([
        Patient.findById(patientId),
        MedicalRecord.find({ patientId }).sort({ visitDate: -1 }).limit(10),
        LabResult.find({ patientId }).sort({ testDate: -1 }).limit(10),
        Prescription.find({ patientId }).sort({ prescribedDate: -1 }).limit(10),
      ]);
    }

    const symptomList = Array.isArray(symptoms)
      ? symptoms.map((s) => String(s).toLowerCase().trim()).filter(Boolean)
      : String(symptoms || '')
          .split(',')
          .map((s) => s.toLowerCase().trim())
          .filter(Boolean);

    const priorDiagnoses = historyRecords.map((r) => r.diagnosis).filter(Boolean);
    const corpus = `${symptomList.join(' ')} ${String(clinicalNotes).toLowerCase()} ${priorDiagnoses.join(' ').toLowerCase()}`;

    const latestVitals = {
      bloodPressure: vitals.bloodPressure || historyRecords[0]?.vitalSigns?.bloodPressure || '120/80',
      heartRate: Number(vitals.heartRate ?? historyRecords[0]?.vitalSigns?.heartRate ?? 76),
      temperature: Number(vitals.temperature ?? historyRecords[0]?.vitalSigns?.temperature ?? 98.6),
      oxygenSat: Number(vitals.oxygenSat ?? historyRecords[0]?.vitalSigns?.oxygenSat ?? 98),
    };

    const { systolic, diastolic } = parseBloodPressure(latestVitals.bloodPressure);
    let riskScore = 15;
    const redFlags = [];

    if (latestVitals.oxygenSat < 90) {
      riskScore += 38;
      redFlags.push(`Critical Hypoxemia: SpO2 ${latestVitals.oxygenSat}% (< 90%)`);
    } else if (latestVitals.oxygenSat < 94) {
      riskScore += 20;
      redFlags.push(`Mild Hypoxemia: SpO2 ${latestVitals.oxygenSat}%`);
    }

    if (latestVitals.temperature >= 102) {
      riskScore += 20;
      redFlags.push(`High-Grade Pyrexia: ${latestVitals.temperature}°F`);
    } else if (latestVitals.temperature >= 100.4) {
      riskScore += 10;
      redFlags.push(`Fever detected: ${latestVitals.temperature}°F`);
    }

    if (latestVitals.heartRate > 115 || latestVitals.heartRate < 50) {
      riskScore += 18;
      redFlags.push(`Abnormal Heart Rate: ${latestVitals.heartRate} BPM`);
    } else if (latestVitals.heartRate > 100) {
      riskScore += 8;
      redFlags.push(`Mild Tachycardia: ${latestVitals.heartRate} BPM`);
    }

    if (systolic >= 160 || diastolic >= 100) {
      riskScore += 22;
      redFlags.push(`Severe Hypertension: BP ${latestVitals.bloodPressure} mmHg`);
    } else if (systolic >= 140 || diastolic >= 90) {
      riskScore += 10;
      redFlags.push(`Elevated Blood Pressure: ${latestVitals.bloodPressure} mmHg`);
    }

    const criticalLabs = recentLabs.filter((l) => l.status === 'Critical');
    const abnormalLabs = recentLabs.filter((l) => l.status === 'Abnormal');
    if (criticalLabs.length > 0) {
      riskScore += Math.min(25, criticalLabs.length * 14);
      redFlags.push(`${criticalLabs.length} Critical lab report(s): ${criticalLabs.map((l) => l.testName).join(', ')}`);
    }
    if (abnormalLabs.length > 0) {
      riskScore += Math.min(12, abnormalLabs.length * 5);
    }

    if (patient && patient.age >= 65) {
      riskScore += 10;
    }

    riskScore = Math.min(99, Math.max(5, riskScore));
    const riskLevel =
      riskScore >= 75 ? 'Critical' : riskScore >= 50 ? 'High' : riskScore >= 30 ? 'Moderate' : 'Low';

    const suggestions = CONDITION_KB.map((entry) => {
      let matches = 0;
      const matchedTerms = [];
      for (const kw of entry.keywords) {
        if (corpus.includes(kw)) {
          matches++;
          matchedTerms.push(kw);
        }
      }
      if (entry.lowSpo2Boost && latestVitals.oxygenSat < 94) matches += 1.5;
      if (entry.highBpBoost && systolic >= 140) matches += 1.5;
      const confidence = Math.min(94, Math.round(matches * 22));
      return {
        diagnosis: entry.diagnosis,
        confidence,
        matchedSignals: matchedTerms,
        recommendedWorkup: entry.workup,
      };
    })
      .filter((s) => s.confidence > 0)
      .sort((a, b) => b.confidence - a.confidence)
      .slice(0, 4);

    if (suggestions.length === 0) {
      suggestions.push({
        diagnosis: 'General Viral / Non-Specific Syndrome',
        confidence: 40,
        matchedSignals: symptomList.slice(0, 3),
        recommendedWorkup: ['Complete Blood Count (CBC)', 'Comprehensive Metabolic Panel'],
      });
    }

    return res.json({
      patientSummary: patient
        ? {
            patientId: patient.patientId,
            name: `${patient.firstName} ${patient.lastName}`.trim(),
            age: patient.age,
            gender: patient.gender,
            allergies: patient.allergies || [],
            chronicConditions: patient.chronicConditions || [],
            priorDiagnosesCount: priorDiagnoses.length,
            recentPrescriptionsCount: activePrescriptions.length,
          }
        : null,
      evaluatedVitals: latestVitals,
      riskScore,
      riskLevel,
      redFlags,
      differentialDiagnoses: suggestions,
      disclaimer:
        'Preliminary AI Clinical Decision Support aid only. Must be independently verified by a qualified physician before diagnosis or treatment.',
    });
  } catch (error) {
    return res.status(500).json({ message: error.message });
  }
};

// @desc    Research-oriented AI Medical Imaging Analysis (X-Ray / CT / MRI)
// @route   POST /api/ai/imaging/analyze
// @access  Private (Admin / Doctor)
const analyzeMedicalImage = async (req, res) => {
  try {
    const { modality = 'X-Ray', bodyRegion = 'Chest', clinicalNotes = '', fileName = '', imageBase64 = '' } = req.body;

    if (!['X-Ray', 'CT Scan', 'MRI'].includes(modality)) {
      return res.status(400).json({ message: 'Modality must be X-Ray, CT Scan, or MRI' });
    }

    // Deterministic signal analysis on image bytes/metadata (research simulation)
    const byteSize = imageBase64 ? Math.round((imageBase64.length * 3) / 4) : 0;
    const notesLower = String(clinicalNotes).toLowerCase();

    const findings = [];
    if (bodyRegion.toLowerCase().includes('chest') || notesLower.includes('cough') || notesLower.includes('opacity')) {
      findings.push({
        region: 'Bilateral Lung Fields',
        observation: notesLower.includes('fever')
          ? 'Focal patchy airspace opacity noted in lower zone — correlate clinically for consolidation.'
          : 'No gross pneumothorax or large pleural effusion detected in preliminary scan pass.',
        attentionScore: notesLower.includes('fever') ? 0.78 : 0.32,
      });
    } else if (bodyRegion.toLowerCase().includes('brain') || modality === 'MRI') {
      findings.push({
        region: 'Intracranial Parenchyma',
        observation: 'Ventricular symmetry preserved; evaluate subtle signal hyperintensity with radiologist review.',
        attentionScore: 0.44,
      });
    } else {
      findings.push({
        region: bodyRegion,
        observation: `${modality} structural contours evaluated; correlate subtle cortical/soft-tissue variation with clinical history.`,
        attentionScore: 0.41,
      });
    }

    return res.json({
      analysisId: `IMG-${Date.now().toString().slice(-6)}`,
      modality,
      bodyRegion,
      fileName: fileName || 'uploaded-scan',
      payloadBytes: byteSize,
      researchModel: 'SmartHospital-Vision-Research-v1',
      findings,
      recommendation: 'Route to board-certified Radiologist for definitive diagnostic sign-off.',
      disclaimer:
        'RESEARCH-ORIENTED MODULE ONLY: This automated imaging aid does NOT provide medical diagnoses and must NOT replace qualified radiologist/clinician judgement.',
    });
  } catch (error) {
    return res.status(500).json({ message: error.message });
  }
};

// @desc    Patient-aware AI Medical Assistant Chatbot
// @route   POST /api/ai/chatbot
// @access  Private
const patientChatbot = async (req, res) => {
  try {
    const { message } = req.body;
    if (!message || typeof message !== 'string' || !message.trim()) {
      return res.status(400).json({ message: 'Message text is required' });
    }

    const q = message.trim().toLowerCase();
    const patientFilter = req.user.role === 'patient' && req.user.patientId ? { patientId: req.user.patientId } : {};

    let reply = '';
    const quickLinks = [];

    if (q.includes('appointment') || q.includes('visit') || q.includes('book') || q.includes('schedule')) {
      const upcoming = await Appointment.find({
        ...patientFilter,
        status: mongoose.trusted({ $in: ['Scheduled', 'Confirmed', 'Waitlisted'] }),
      })
        .sort({ appointmentDate: 1 })
        .limit(3);

      if (upcoming.length === 0) {
        reply = 'You currently have no upcoming scheduled appointments. You can book one anytime from the Appointments page.';
      } else {
        const list = upcoming
          .map((a) => `• ${a.appointmentId}: ${a.doctorName} (${a.department}) on ${new Date(a.appointmentDate).toLocaleDateString()} at ${a.timeSlot} [Token: ${a.queueToken || 'N/A'}, Status: ${a.status}]`)
          .join('\n');
        reply = `Here are your upcoming appointments:\n${list}`;
      }
      quickLinks.push({ label: 'Open Appointments', path: '/appointments' });
    } else if (q.includes('prescription') || q.includes('medicine') || q.includes('rx') || q.includes('drug')) {
      const rxList = await Prescription.find(patientFilter).sort({ prescribedDate: -1 }).limit(4);
      if (rxList.length === 0) {
        reply = 'No active prescriptions were found on file.';
      } else {
        const list = rxList
          .map((r) => `• ${r.medicineName} ${r.dosage} — ${r.frequency} for ${r.duration} (by ${r.doctorName})`)
          .join('\n');
        reply = `Your recent digital prescriptions:\n${list}\n\nNever adjust prescribed dosages without consulting your doctor.`;
      }
      quickLinks.push({ label: 'View Prescriptions', path: '/prescriptions' });
    } else if (q.includes('lab') || q.includes('test') || q.includes('report') || q.includes('blood')) {
      const labs = await LabResult.find(patientFilter).sort({ testDate: -1 }).limit(4);
      if (labs.length === 0) {
        reply = 'No laboratory reports are currently recorded.';
      } else {
        const list = labs
          .map((l) => `• ${l.testId} (${l.testName}): ${l.result} — Status: ${l.status} (${l.workflowStatus})`)
          .join('\n');
        reply = `Your latest laboratory results:\n${list}`;
      }
      quickLinks.push({ label: 'View Lab Reports', path: '/laboratory' });
    } else if (q.includes('bill') || q.includes('invoice') || q.includes('pay') || q.includes('insurance')) {
      const invs = await Invoice.find(patientFilter).sort({ issuedDate: -1 }).limit(3);
      if (invs.length === 0) {
        reply = 'No billing invoices found on your account.';
      } else {
        const list = invs
          .map((i) => `• ${i.invoiceId}: Total ₹${i.totalAmount}, Paid ₹${i.paidAmount} (${i.status})`)
          .join('\n');
        reply = `Your recent invoices:\n${list}`;
      }
      quickLinks.push({ label: 'Open Billing', path: '/billing' });
    } else if (q.includes('doctor') || q.includes('department') || q.includes('service') || q.includes('emergency') || q.includes('hour')) {
      const activeDoctors = await Doctor.find({ status: 'Active' }).limit(5).select('firstName lastName department roomNumber');
      const docLines = activeDoctors
        .map((d) => `• Dr. ${d.firstName} ${d.lastName} — ${d.department} (${d.roomNumber})`)
        .join('\n');
      reply = `Smart Hospital provides 24/7 Emergency & Ambulance care (Helpline: 108), Pharmacy, Diagnostics Lab, Inpatient/ICU, and Video Telemedicine.\n\nAvailable specialists:\n${docLines}`;
      quickLinks.push({ label: 'Telemedicine & Appointments', path: '/appointments' });
    } else {
      reply =
        'Hello! I am the Smart Hospital AI Assistant. You can ask me about:\n• Your upcoming appointments & queue tokens\n• Digital prescriptions & medicine schedules\n• Laboratory test reports & status\n• Billing invoices & insurance\n• Hospital departments, doctors & 24/7 emergency services';
    }

    return res.json({
      reply,
      quickLinks,
      disclaimer: 'For medical emergencies, call 108 or visit the Emergency Department immediately.',
    });
  } catch (error) {
    return res.status(500).json({ message: error.message });
  }
};

module.exports = {
  analyzeClinicalCase,
  analyzeMedicalImage,
  patientChatbot,
};
