const LabResult = require('../models/LabResult');
const { generateUniqueId } = require('../utils/idGenerator');
const { buildSearchRegex } = require('../utils/regexHelper');
const { parsePagination, pickAllowedFields, getStringFilter } = require('../utils/queryHelper');

const ALLOWED_LAB_FIELDS = [
  'patientId',
  'testDate',
  'testName',
  'category',
  'result',
  'normalRange',
  'unit',
  'status',
  'doctorName',
];

// @desc    Get lab results with filtering & pagination
// @route   GET /api/labs
// @access  Private
const getLabResults = async (req, res) => {
  try {
    const { page, limit, skip } = parsePagination(req.query);
    const searchRegex = buildSearchRegex(req.query.search);
    const category = getStringFilter(req.query.category);
    const status = getStringFilter(req.query.status);

    const query = {};

    if (req.user.role === 'patient') {
      if (!req.user.patientId) return res.json({ labs: [], page: 1, pages: 1, total: 0 });
      query.patientId = req.user.patientId;
    }

    if (category) query.category = category;
    if (status) query.status = status;

    if (searchRegex) {
      query.$or = [
        { testId: searchRegex },
        { testName: searchRegex },
        { doctorName: searchRegex },
        { result: searchRegex },
      ];
    }

    const [total, labs] = await Promise.all([
      LabResult.countDocuments(query),
      LabResult.find(query)
        .populate('patientId', 'patientId firstName lastName age gender phone')
        .sort({ testDate: -1 })
        .skip(skip)
        .limit(limit),
    ]);

    return res.json({
      labs,
      page,
      pages: Math.ceil(total / limit) || 1,
      total,
    });
  } catch (error) {
    return res.status(500).json({ message: error.message });
  }
};

// @desc    Create lab test result
// @route   POST /api/labs
// @access  Private (Admin / Doctor)
const createLabResult = async (req, res) => {
  try {
    const safeBody = pickAllowedFields(req.body, ALLOWED_LAB_FIELDS);
    const testId = await generateUniqueId(LabResult, 'testId', 'LAB');

    const lab = new LabResult({
      ...safeBody,
      testId,
      testDate: safeBody.testDate || new Date(),
      status: safeBody.status || 'Normal',
    });

    const createdLab = await lab.save();
    return res.status(201).json(createdLab);
  } catch (error) {
    return res.status(400).json({ message: error.message });
  }
};

// @desc    Update lab test result
// @route   PUT /api/labs/:id
// @access  Private (Admin / Doctor)
const updateLabResult = async (req, res) => {
  try {
    const lab = await LabResult.findById(req.params.id);
    if (!lab) {
      return res.status(404).json({ message: 'Lab result not found' });
    }

    const safeUpdates = pickAllowedFields(req.body, ALLOWED_LAB_FIELDS);
    Object.assign(lab, safeUpdates);
    const updatedLab = await lab.save();
    return res.json(updatedLab);
  } catch (error) {
    return res.status(400).json({ message: error.message });
  }
};

// @desc    Delete lab result
// @route   DELETE /api/labs/:id
// @access  Private (Admin)
const deleteLabResult = async (req, res) => {
  try {
    const lab = await LabResult.findByIdAndDelete(req.params.id);
    if (!lab) {
      return res.status(404).json({ message: 'Lab result not found' });
    }
    return res.json({ message: 'Lab result deleted' });
  } catch (error) {
    return res.status(500).json({ message: error.message });
  }
};

module.exports = {
  getLabResults,
  createLabResult,
  updateLabResult,
  deleteLabResult,
};
