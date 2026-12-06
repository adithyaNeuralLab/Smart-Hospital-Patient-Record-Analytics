const mongoose = require('mongoose');
const Patient = require('../models/Patient');
const MedicalRecord = require('../models/MedicalRecord');
const LabResult = require('../models/LabResult');
const Admission = require('../models/Admission');
const Prescription = require('../models/Prescription');
const Appointment = require('../models/Appointment');
const Invoice = require('../models/Invoice');
const EhrDocument = require('../models/EhrDocument');
const Consent = require('../models/Consent');
const { generateUniqueId } = require('../utils/idGenerator');
const { buildSearchRegex } = require('../utils/regexHelper');
const { parsePagination, pickAllowedFields, getStringFilter } = require('../utils/queryHelper');
const { encryptField, decryptField } = require('../utils/cryptoHelper');
const { recordAuditEvent } = require('../middleware/auditMiddleware');

const ALLOWED_PATIENT_FIELDS = [
  'firstName',
  'lastName',
  'age',
  'gender',
  'dateOfBirth',
  'bloodGroup',
  'phone',
  'email',
  'address',
  'city',
  'state',
  'emergencyContact',
  'insuranceType',
  'allergies',
  'chronicConditions',
  'branchId',
  'archived',
];

// @desc    Get all patients with pagination, search, and filtering
// @route   GET /api/patients
// @access  Private
const getPatients = async (req, res) => {
  try {
    const { page, limit, skip } = parsePagination(req.query);
    const searchRegex = buildSearchRegex(req.query.search);
    const gender = getStringFilter(req.query.gender);
    const city = getStringFilter(req.query.city);
    const insuranceType = getStringFilter(req.query.insuranceType);
    const branchId = getStringFilter(req.query.branchId);

    const query = { archived: mongoose.trusted({ $ne: true }) };

    if (req.user.role === 'patient') {
      if (!req.user.patientId) {
        return res.json({ patients: [], page: 1, pages: 1, total: 0 });
      }
      query._id = req.user.patientId;
    }

    if (searchRegex) {
      query.$or = [
        { patientId: searchRegex },
        { firstName: searchRegex },
        { lastName: searchRegex },
        { phone: searchRegex },
        { email: searchRegex },
        { city: searchRegex },
      ];
    }

    if (gender) query.gender = gender;
    if (city) query.city = city;
    if (insuranceType) query.insuranceType = insuranceType;
    if (branchId) query.branchId = branchId;

    const [total, patients] = await Promise.all([
      Patient.countDocuments(query),
      Patient.find(query)
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit),
    ]);

    return res.json({
      patients,
      page,
      pages: Math.ceil(total / limit) || 1,
      total,
    });
  } catch (error) {
    return res.status(500).json({ message: error.message });
  }
};

// @desc    Get patient 360 profile by ID (decrypts encryptedClinicalNotes)
// @route   GET /api/patients/:id
// @access  Private
const getPatientById = async (req, res) => {
  try {
    if (
      req.user.role === 'patient' &&
      (!req.user.patientId || req.user.patientId.toString() !== req.params.id)
    ) {
      return res.status(403).json({ message: 'Not authorized to view another patient record' });
    }

    const patientDoc = await Patient.findById(req.params.id);
    if (!patientDoc) {
      return res.status(404).json({ message: 'Patient not found' });
    }

    const patient = patientDoc.toObject();
    if (patient.encryptedClinicalNotes) {
      patient.clinicalNotes = decryptField(patient.encryptedClinicalNotes);
    }

    const [medicalRecords, labResults, admissions, prescriptions, appointments, invoices, ehrDocuments, consents] =
      await Promise.all([
        MedicalRecord.find({ patientId: patient._id }).sort({ visitDate: -1 }),
        LabResult.find({ patientId: patient._id }).sort({ testDate: -1 }),
        Admission.find({ patientId: patient._id }).sort({ admissionDate: -1 }),
        Prescription.find({ patientId: patient._id }).sort({ prescribedDate: -1 }),
        Appointment.find({ patientId: patient._id }).sort({ appointmentDate: -1 }),
        Invoice.find({ patientId: patient._id }).sort({ issuedDate: -1 }),
        EhrDocument.find({ patientId: patient._id }).sort({ documentDate: -1 }).select('-fileContentBase64'),
        Consent.find({ patientId: patient._id }).sort({ signedAt: -1 }),
      ]);

    await recordAuditEvent({
      user: req.user,
      action: 'VIEW_PATIENT_360',
      resourceType: 'Patient',
      resourceId: patient._id,
      ipAddress: req.ip,
    });

    return res.json({
      patient,
      medicalRecords,
      labResults,
      admissions,
      prescriptions,
      appointments,
      invoices,
      ehrDocuments,
      consents,
    });
  } catch (error) {
    return res.status(500).json({ message: error.message });
  }
};

// @desc    Create new patient
// @route   POST /api/patients
// @access  Private (Admin / Doctor / Nurse)
const createPatient = async (req, res) => {
  try {
    const safeBody = pickAllowedFields(req.body, ALLOWED_PATIENT_FIELDS);
    const patientId = await generateUniqueId(Patient, 'patientId', 'PAT');

    const parsedAge = Number(safeBody.age);
    let dob = safeBody.dateOfBirth;
    if (!dob) {
      const approx = new Date();
      approx.setFullYear(approx.getFullYear() - parsedAge);
      dob = approx;
    }

    const patient = new Patient({
      ...safeBody,
      patientId,
      age: parsedAge,
      dateOfBirth: dob,
      lastName: safeBody.lastName || '',
      email: safeBody.email || '',
      address: safeBody.address || '',
      state: safeBody.state || '',
      emergencyContact: safeBody.emergencyContact || {},
      insuranceType: safeBody.insuranceType || 'Self-Pay',
      encryptedClinicalNotes: req.body.clinicalNotes ? encryptField(req.body.clinicalNotes) : '',
    });

    const createdPatient = await patient.save();
    await recordAuditEvent({
      user: req.user,
      action: 'CREATE_PATIENT',
      resourceType: 'Patient',
      resourceId: createdPatient._id,
      ipAddress: req.ip,
    });
    return res.status(201).json(createdPatient);
  } catch (error) {
    return res.status(400).json({ message: error.message });
  }
};

// @desc    Update patient
// @route   PUT /api/patients/:id
// @access  Private (Admin / Doctor)
const updatePatient = async (req, res) => {
  try {
    const patient = await Patient.findById(req.params.id);
    if (!patient) {
      return res.status(404).json({ message: 'Patient not found' });
    }

    const safeUpdates = pickAllowedFields(req.body, ALLOWED_PATIENT_FIELDS);
    if (req.body.clinicalNotes !== undefined) {
      safeUpdates.encryptedClinicalNotes = encryptField(req.body.clinicalNotes);
    }
    Object.assign(patient, safeUpdates);
    const updatedPatient = await patient.save();

    await recordAuditEvent({
      user: req.user,
      action: 'UPDATE_PATIENT',
      resourceType: 'Patient',
      resourceId: patient._id,
      ipAddress: req.ip,
    });

    return res.json(updatedPatient);
  } catch (error) {
    return res.status(400).json({ message: error.message });
  }
};

// @desc    Delete patient
// @route   DELETE /api/patients/:id
// @access  Private (Admin only)
const deletePatient = async (req, res) => {
  try {
    const patient = await Patient.findById(req.params.id);
    if (!patient) {
      return res.status(404).json({ message: 'Patient not found' });
    }

    await Promise.all([
      MedicalRecord.deleteMany({ patientId: patient._id }),
      LabResult.deleteMany({ patientId: patient._id }),
      Admission.deleteMany({ patientId: patient._id }),
      Prescription.deleteMany({ patientId: patient._id }),
      Appointment.deleteMany({ patientId: patient._id }),
      Invoice.deleteMany({ patientId: patient._id }),
      EhrDocument.deleteMany({ patientId: patient._id }),
      Consent.deleteMany({ patientId: patient._id }),
      Patient.findByIdAndDelete(req.params.id),
    ]);

    await recordAuditEvent({
      user: req.user,
      action: 'DELETE_PATIENT',
      resourceType: 'Patient',
      resourceId: patient._id,
      ipAddress: req.ip,
    });

    return res.json({ message: 'Patient and all associated records deleted successfully' });
  } catch (error) {
    return res.status(500).json({ message: error.message });
  }
};

module.exports = {
  getPatients,
  getPatientById,
  createPatient,
  updatePatient,
  deletePatient,
};
