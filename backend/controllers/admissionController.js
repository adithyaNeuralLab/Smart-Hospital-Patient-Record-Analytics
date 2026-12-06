const Admission = require('../models/Admission');
const WardBed = require('../models/WardBed');
const { generateUniqueId } = require('../utils/idGenerator');
const { buildSearchRegex } = require('../utils/regexHelper');
const { parsePagination, pickAllowedFields, getStringFilter } = require('../utils/queryHelper');
const { emitRealtimeEvent } = require('../realtime/socketServer');

const ALLOWED_ADMISSION_FIELDS = [
  'patientId',
  'bedId',
  'wardType',
  'admissionDate',
  'dischargeDate',
  'department',
  'doctorName',
  'roomNumber',
  'reason',
  'diagnosis',
  'status',
  'dischargePlan',
  'branchId',
];

// @desc    Get admissions with filtering & pagination
// @route   GET /api/admissions
// @access  Private
const getAdmissions = async (req, res) => {
  try {
    const { page, limit, skip } = parsePagination(req.query);
    const searchRegex = buildSearchRegex(req.query.search);
    const department = getStringFilter(req.query.department);
    const status = getStringFilter(req.query.status);

    const query = {};

    if (req.user.role === 'patient') {
      if (!req.user.patientId) return res.json({ admissions: [], page: 1, pages: 1, total: 0 });
      query.patientId = req.user.patientId;
    }

    if (department) query.department = department;
    if (status) query.status = status;

    if (searchRegex) {
      query.$or = [
        { admissionId: searchRegex },
        { doctorName: searchRegex },
        { roomNumber: searchRegex },
        { diagnosis: searchRegex },
      ];
    }

    const [total, admissions] = await Promise.all([
      Admission.countDocuments(query),
      Admission.find(query)
        .populate('patientId', 'patientId firstName lastName age gender phone')
        .populate('bedId', 'bedNumber wardName wardType')
        .sort({ admissionDate: -1 })
        .skip(skip)
        .limit(limit),
    ]);

    return res.json({
      admissions,
      page,
      pages: Math.ceil(total / limit) || 1,
      total,
    });
  } catch (error) {
    return res.status(500).json({ message: error.message });
  }
};

// @desc    Create new admission (links optional WardBed and broadcasts realtime event)
// @route   POST /api/admissions
// @access  Private (Admin / Doctor)
const createAdmission = async (req, res) => {
  try {
    const safeBody = pickAllowedFields(req.body, ALLOWED_ADMISSION_FIELDS);
    const admissionId = await generateUniqueId(Admission, 'admissionId', 'ADM');

    const admission = new Admission({
      ...safeBody,
      admissionId,
      admissionDate: safeBody.admissionDate || new Date(),
      status: safeBody.status || 'Admitted',
    });

    const createdAdmission = await admission.save();

    if (safeBody.bedId && createdAdmission.status === 'Admitted') {
      await WardBed.findByIdAndUpdate(safeBody.bedId, {
        status: 'Occupied',
        currentPatientId: createdAdmission.patientId,
        currentAdmissionId: createdAdmission._id,
      });
      emitRealtimeEvent('bed:updated', { bedId: safeBody.bedId, status: 'Occupied' });
    }

    emitRealtimeEvent('admission:created', {
      admissionId: createdAdmission.admissionId,
      department: createdAdmission.department,
      wardType: createdAdmission.wardType,
    });

    return res.status(201).json(createdAdmission);
  } catch (error) {
    return res.status(400).json({ message: error.message });
  }
};

// @desc    Update admission / Discharge patient / Bed transfer
// @route   PUT /api/admissions/:id
// @access  Private (Admin / Doctor / Nurse)
const updateAdmission = async (req, res) => {
  try {
    const admission = await Admission.findById(req.params.id);
    if (!admission) {
      return res.status(404).json({ message: 'Admission record not found' });
    }

    const prevBedId = admission.bedId?.toString();
    const safeUpdates = pickAllowedFields(req.body, ALLOWED_ADMISSION_FIELDS);
    if (safeUpdates.status === 'Discharged' && !safeUpdates.dischargeDate && !admission.dischargeDate) {
      safeUpdates.dischargeDate = new Date();
    }
    Object.assign(admission, safeUpdates);
    const updatedAdmission = await admission.save();

    // Release bed on discharge or transfer
    if (prevBedId && (updatedAdmission.status === 'Discharged' || (safeUpdates.bedId && safeUpdates.bedId !== prevBedId))) {
      await WardBed.findByIdAndUpdate(prevBedId, {
        status: 'Available',
        currentPatientId: null,
        currentAdmissionId: null,
      });
      emitRealtimeEvent('bed:updated', { bedId: prevBedId, status: 'Available' });
    }

    if (safeUpdates.bedId && updatedAdmission.status === 'Admitted' && safeUpdates.bedId !== prevBedId) {
      await WardBed.findByIdAndUpdate(safeUpdates.bedId, {
        status: 'Occupied',
        currentPatientId: updatedAdmission.patientId,
        currentAdmissionId: updatedAdmission._id,
      });
      emitRealtimeEvent('bed:updated', { bedId: safeUpdates.bedId, status: 'Occupied' });
    }

    return res.json(updatedAdmission);
  } catch (error) {
    return res.status(400).json({ message: error.message });
  }
};

// @desc    Add nursing note or daily progress report to admission
// @route   POST /api/admissions/:id/notes
// @access  Private (Admin / Doctor / Nurse)
const addAdmissionNote = async (req, res) => {
  try {
    const admission = await Admission.findById(req.params.id);
    if (!admission) {
      return res.status(404).json({ message: 'Admission record not found' });
    }

    const { type = 'nursing', note, vitalsSummary } = req.body;
    if (!note || typeof note !== 'string' || !note.trim()) {
      return res.status(400).json({ message: 'Note text is required' });
    }

    if (type === 'progress') {
      admission.dailyProgress.unshift({
        summary: note.trim(),
        doctor: req.user.name,
        date: new Date(),
      });
    } else {
      admission.nursingNotes.unshift({
        note: note.trim(),
        author: req.user.name,
        vitalsSummary: vitalsSummary || '',
        createdAt: new Date(),
      });
    }

    await admission.save();
    return res.status(201).json(admission);
  } catch (error) {
    return res.status(400).json({ message: error.message });
  }
};

// @desc    Delete admission
// @route   DELETE /api/admissions/:id
// @access  Private (Admin only)
const deleteAdmission = async (req, res) => {
  try {
    const admission = await Admission.findByIdAndDelete(req.params.id);
    if (!admission) {
      return res.status(404).json({ message: 'Admission record not found' });
    }
    if (admission.bedId) {
      await WardBed.findByIdAndUpdate(admission.bedId, {
        status: 'Available',
        currentPatientId: null,
        currentAdmissionId: null,
      });
    }
    return res.json({ message: 'Admission record deleted successfully' });
  } catch (error) {
    return res.status(500).json({ message: error.message });
  }
};

module.exports = {
  getAdmissions,
  createAdmission,
  updateAdmission,
  addAdmissionNote,
  deleteAdmission,
};
