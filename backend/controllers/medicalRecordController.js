const MedicalRecord = require('../models/MedicalRecord');
const { generateUniqueId } = require('../utils/idGenerator');
const { buildSearchRegex } = require('../utils/regexHelper');
const { parsePagination, pickAllowedFields, getStringFilter } = require('../utils/queryHelper');

const ALLOWED_RECORD_FIELDS = [
  'patientId',
  'visitDate',
  'doctorName',
  'department',
  'symptoms',
  'diagnosis',
  'treatment',
  'prescription',
  'labTests',
  'vitalSigns',
  'admissionStatus',
  'dischargeDate',
  'followUpDate',
];

// @desc    Get all medical records
// @route   GET /api/medical-records
// @access  Private
const getMedicalRecords = async (req, res) => {
  try {
    const { page, limit, skip } = parsePagination(req.query);
    const searchRegex = buildSearchRegex(req.query.search);
    const department = getStringFilter(req.query.department);
    const diagnosis = getStringFilter(req.query.diagnosis);

    const query = {};

    if (req.user.role === 'patient') {
      if (!req.user.patientId) return res.json({ records: [], page: 1, pages: 1, total: 0 });
      query.patientId = req.user.patientId;
    }

    if (department) query.department = department;
    if (diagnosis) query.diagnosis = diagnosis;

    if (searchRegex) {
      query.$or = [
        { recordId: searchRegex },
        { doctorName: searchRegex },
        { diagnosis: searchRegex },
        { department: searchRegex },
      ];
    }

    const [total, records] = await Promise.all([
      MedicalRecord.countDocuments(query),
      MedicalRecord.find(query)
        .populate('patientId', 'patientId firstName lastName age gender phone')
        .sort({ visitDate: -1 })
        .skip(skip)
        .limit(limit),
    ]);

    return res.json({
      records,
      page,
      pages: Math.ceil(total / limit) || 1,
      total,
    });
  } catch (error) {
    return res.status(500).json({ message: error.message });
  }
};

// @desc    Get medical record by ID
// @route   GET /api/medical-records/:id
// @access  Private
const getMedicalRecordById = async (req, res) => {
  try {
    const record = await MedicalRecord.findById(req.params.id).populate('patientId');
    if (!record) {
      return res.status(404).json({ message: 'Medical record not found' });
    }
    if (
      req.user.role === 'patient' &&
      (!req.user.patientId || record.patientId?._id?.toString() !== req.user.patientId.toString())
    ) {
      return res.status(403).json({ message: 'Not authorized to view this medical record' });
    }
    return res.json(record);
  } catch (error) {
    return res.status(500).json({ message: error.message });
  }
};

// @desc    Create a medical record
// @route   POST /api/medical-records
// @access  Private (Admin / Doctor)
const createMedicalRecord = async (req, res) => {
  try {
    const safeBody = pickAllowedFields(req.body, ALLOWED_RECORD_FIELDS);
    const recordId = await generateUniqueId(MedicalRecord, 'recordId', 'MR');

    const record = new MedicalRecord({
      ...safeBody,
      recordId,
      visitDate: safeBody.visitDate || new Date(),
      symptoms: Array.isArray(safeBody.symptoms)
        ? safeBody.symptoms
        : safeBody.symptoms
        ? String(safeBody.symptoms).split(',').map((s) => s.trim()).filter(Boolean)
        : [],
      labTests: Array.isArray(safeBody.labTests)
        ? safeBody.labTests
        : safeBody.labTests
        ? String(safeBody.labTests).split(',').map((t) => t.trim()).filter(Boolean)
        : [],
      vitalSigns: safeBody.vitalSigns || {},
      admissionStatus: safeBody.admissionStatus || 'Outpatient',
    });

    const createdRecord = await record.save();
    return res.status(201).json(createdRecord);
  } catch (error) {
    return res.status(400).json({ message: error.message });
  }
};

// @desc    Update medical record
// @route   PUT /api/medical-records/:id
// @access  Private (Admin / Doctor)
const updateMedicalRecord = async (req, res) => {
  try {
    const record = await MedicalRecord.findById(req.params.id);
    if (!record) {
      return res.status(404).json({ message: 'Medical record not found' });
    }

    const safeUpdates = pickAllowedFields(req.body, ALLOWED_RECORD_FIELDS);
    Object.assign(record, safeUpdates);
    const updatedRecord = await record.save();
    return res.json(updatedRecord);
  } catch (error) {
    return res.status(400).json({ message: error.message });
  }
};

// @desc    Delete medical record
// @route   DELETE /api/medical-records/:id
// @access  Private (Admin)
const deleteMedicalRecord = async (req, res) => {
  try {
    const record = await MedicalRecord.findByIdAndDelete(req.params.id);
    if (!record) {
      return res.status(404).json({ message: 'Medical record not found' });
    }
    return res.json({ message: 'Medical record deleted' });
  } catch (error) {
    return res.status(500).json({ message: error.message });
  }
};

module.exports = {
  getMedicalRecords,
  getMedicalRecordById,
  createMedicalRecord,
  updateMedicalRecord,
  deleteMedicalRecord,
};
