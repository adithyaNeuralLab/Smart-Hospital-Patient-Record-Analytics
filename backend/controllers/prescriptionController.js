const Prescription = require('../models/Prescription');
const { generateUniqueId } = require('../utils/idGenerator');
const { buildSearchRegex } = require('../utils/regexHelper');
const { parsePagination, pickAllowedFields } = require('../utils/queryHelper');

const ALLOWED_RX_FIELDS = [
  'patientId',
  'doctorName',
  'medicineName',
  'dosage',
  'frequency',
  'duration',
  'prescribedDate',
];

// @desc    Get prescriptions with pagination & search
// @route   GET /api/prescriptions
// @access  Private
const getPrescriptions = async (req, res) => {
  try {
    const { page, limit, skip } = parsePagination(req.query);
    const searchRegex = buildSearchRegex(req.query.search);

    const query = {};

    if (req.user.role === 'patient') {
      if (!req.user.patientId) return res.json({ prescriptions: [], page: 1, pages: 1, total: 0 });
      query.patientId = req.user.patientId;
    }

    if (searchRegex) {
      query.$or = [
        { prescriptionId: searchRegex },
        { doctorName: searchRegex },
        { medicineName: searchRegex },
      ];
    }

    const [total, prescriptions] = await Promise.all([
      Prescription.countDocuments(query),
      Prescription.find(query)
        .populate('patientId', 'patientId firstName lastName age gender phone')
        .sort({ prescribedDate: -1 })
        .skip(skip)
        .limit(limit),
    ]);

    return res.json({
      prescriptions,
      page,
      pages: Math.ceil(total / limit) || 1,
      total,
    });
  } catch (error) {
    return res.status(500).json({ message: error.message });
  }
};

// @desc    Create prescription
// @route   POST /api/prescriptions
// @access  Private (Admin / Doctor)
const createPrescription = async (req, res) => {
  try {
    const safeBody = pickAllowedFields(req.body, ALLOWED_RX_FIELDS);
    const prescriptionId = await generateUniqueId(Prescription, 'prescriptionId', 'RX');

    const prescription = new Prescription({
      ...safeBody,
      prescriptionId,
      frequency: safeBody.frequency || 'Once daily',
      duration: safeBody.duration || '7 days',
      prescribedDate: safeBody.prescribedDate || new Date(),
    });

    const createdPrescription = await prescription.save();
    return res.status(201).json(createdPrescription);
  } catch (error) {
    return res.status(400).json({ message: error.message });
  }
};

// @desc    Update prescription
// @route   PUT /api/prescriptions/:id
// @access  Private (Admin / Doctor)
const updatePrescription = async (req, res) => {
  try {
    const rx = await Prescription.findById(req.params.id);
    if (!rx) {
      return res.status(404).json({ message: 'Prescription not found' });
    }

    const safeUpdates = pickAllowedFields(req.body, ALLOWED_RX_FIELDS);
    Object.assign(rx, safeUpdates);
    const updatedRx = await rx.save();
    return res.json(updatedRx);
  } catch (error) {
    return res.status(400).json({ message: error.message });
  }
};

// @desc    Delete prescription
// @route   DELETE /api/prescriptions/:id
// @access  Private (Admin)
const deletePrescription = async (req, res) => {
  try {
    const rx = await Prescription.findByIdAndDelete(req.params.id);
    if (!rx) {
      return res.status(404).json({ message: 'Prescription not found' });
    }
    return res.json({ message: 'Prescription deleted successfully' });
  } catch (error) {
    return res.status(500).json({ message: error.message });
  }
};

module.exports = {
  getPrescriptions,
  createPrescription,
  updatePrescription,
  deletePrescription,
};
