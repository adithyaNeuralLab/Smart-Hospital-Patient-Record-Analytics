const EmergencyCase = require('../models/EmergencyCase');
const Ambulance = require('../models/Ambulance');
const Notification = require('../models/Notification');
const { generateUniqueId } = require('../utils/idGenerator');
const { emitRealtimeEvent } = require('../realtime/socketServer');

const TRIAGE_PRIORITY = {
  'ESI-1 Resuscitation': 1,
  'ESI-2 Emergent': 2,
  'ESI-3 Urgent': 3,
  'ESI-4 Less Urgent': 4,
};

const getEmergencyCases = async (req, res) => {
  try {
    const cases = await EmergencyCase.find()
      .populate('patientId', 'patientId firstName lastName bloodGroup')
      .populate('ambulanceId', 'vehicleNumber status etaMinutes')
      .sort({ arrivalTime: -1 })
      .limit(100);

    // Prioritize active cases by ESI triage severity
    const prioritized = [...cases].sort((a, b) => {
      if (a.status === 'Stabilized' && b.status !== 'Stabilized') return 1;
      if (b.status === 'Stabilized' && a.status !== 'Stabilized') return -1;
      return (TRIAGE_PRIORITY[a.triageLevel] || 9) - (TRIAGE_PRIORITY[b.triageLevel] || 9);
    });

    return res.json(prioritized);
  } catch (error) {
    return res.status(500).json({ message: error.message });
  }
};

const createEmergencyCase = async (req, res) => {
  try {
    const caseId = await generateUniqueId(EmergencyCase, 'caseId', 'EMG');
    const emergencyCase = await EmergencyCase.create({
      caseId,
      patientId: req.body.patientId || undefined,
      patientName: req.body.patientName,
      age: Number(req.body.age) || 30,
      gender: req.body.gender || 'Male',
      contactPhone: req.body.contactPhone || '',
      emergencyContactPhone: req.body.emergencyContactPhone || '',
      triageLevel: req.body.triageLevel || 'ESI-2 Emergent',
      chiefComplaint: req.body.chiefComplaint,
      vitals: req.body.vitals || {},
      assignedDoctor: req.body.assignedDoctor || 'Dr. Deepak Joshi',
      ambulanceId: req.body.ambulanceId || undefined,
      status: req.body.status || 'Triage',
      contactNotified: Boolean(req.body.emergencyContactPhone),
    });

    if (req.body.ambulanceId) {
      await Ambulance.findByIdAndUpdate(req.body.ambulanceId, {
        status: 'Dispatched',
        activeCaseId: emergencyCase._id,
        etaMinutes: 12,
      });
    }

    const msg = `Emergency ${caseId} (${emergencyCase.triageLevel}): ${emergencyCase.patientName} — ${emergencyCase.chiefComplaint}`;
    await Notification.create({
      title: `Emergency Triage: ${emergencyCase.triageLevel}`,
      message: msg,
      type: 'Emergency',
      priority: 'Critical',
      targetRole: 'doctor',
    });
    emitRealtimeEvent('emergency:triage', { caseId, triageLevel: emergencyCase.triageLevel, message: msg });

    return res.status(201).json(emergencyCase);
  } catch (error) {
    return res.status(400).json({ message: error.message });
  }
};

const updateEmergencyCase = async (req, res) => {
  try {
    const ec = await EmergencyCase.findById(req.params.id);
    if (!ec) return res.status(404).json({ message: 'Emergency case not found' });

    const allowed = ['triageLevel', 'vitals', 'assignedDoctor', 'status', 'contactNotified'];
    for (const k of allowed) {
      if (req.body[k] !== undefined) ec[k] = req.body[k];
    }
    await ec.save();
    if (ec.status === 'Stabilized' && ec.ambulanceId) {
      await Ambulance.findByIdAndUpdate(ec.ambulanceId, { status: 'Available', activeCaseId: null, etaMinutes: 0 });
    }
    emitRealtimeEvent('emergency:triage', { caseId: ec.caseId, status: ec.status });
    return res.json(ec);
  } catch (error) {
    return res.status(400).json({ message: error.message });
  }
};

const getAmbulances = async (req, res) => {
  try {
    const fleet = await Ambulance.find().populate('activeCaseId', 'caseId patientName triageLevel').sort({ vehicleNumber: 1 });
    return res.json(fleet);
  } catch (error) {
    return res.status(500).json({ message: error.message });
  }
};

const createAmbulance = async (req, res) => {
  try {
    const amb = await Ambulance.create({
      vehicleNumber: req.body.vehicleNumber,
      driverName: req.body.driverName,
      driverPhone: req.body.driverPhone,
      paramedicName: req.body.paramedicName || '',
      type: req.body.type || 'ALS (ICU)',
      status: req.body.status || 'Available',
      currentLocation: req.body.currentLocation || 'Hospital Bay 1',
    });
    return res.status(201).json(amb);
  } catch (error) {
    return res.status(400).json({ message: error.message });
  }
};

const updateAmbulance = async (req, res) => {
  try {
    const amb = await Ambulance.findById(req.params.id);
    if (!amb) return res.status(404).json({ message: 'Ambulance not found' });
    const allowed = ['status', 'currentLocation', 'etaMinutes', 'driverName', 'driverPhone', 'paramedicName'];
    for (const k of allowed) {
      if (req.body[k] !== undefined) amb[k] = req.body[k];
    }
    await amb.save();
    return res.json(amb);
  } catch (error) {
    return res.status(400).json({ message: error.message });
  }
};

module.exports = {
  getEmergencyCases,
  createEmergencyCase,
  updateEmergencyCase,
  getAmbulances,
  createAmbulance,
  updateAmbulance,
};
