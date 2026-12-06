const LabResult = require('../models/LabResult');
const Notification = require('../models/Notification');
const { generateUniqueId } = require('../utils/idGenerator');
const { buildSearchRegex } = require('../utils/regexHelper');
const { parsePagination, pickAllowedFields, getStringFilter } = require('../utils/queryHelper');
const { emitRealtimeEvent } = require('../realtime/socketServer');

const ALLOWED_LAB_FIELDS = [
  'patientId',
  'testDate',
  'testName',
  'category',
  'result',
  'normalRange',
  'unit',
  'status',
  'workflowStatus',
  'sampleType',
  'sampleCollectedAt',
  'barcode',
  'doctorName',
  'reportFileName',
  'reportDataUrl',
  'verifiedBy',
  'branchId',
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
    const workflowStatus = getStringFilter(req.query.workflowStatus);

    const query = {};

    if (req.user.role === 'patient') {
      if (!req.user.patientId) return res.json({ labs: [], page: 1, pages: 1, total: 0 });
      query.patientId = req.user.patientId;
    }

    if (category) query.category = category;
    if (status) query.status = status;
    if (workflowStatus) query.workflowStatus = workflowStatus;

    if (searchRegex) {
      query.$or = [
        { testId: searchRegex },
        { barcode: searchRegex },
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

// @desc    Create / Book lab test result with barcode & optional critical notification
// @route   POST /api/labs
// @access  Private (Admin / Doctor / Lab Tech)
const createLabResult = async (req, res) => {
  try {
    const safeBody = pickAllowedFields(req.body, ALLOWED_LAB_FIELDS);
    const testId = await generateUniqueId(LabResult, 'testId', 'LAB');
    const barcode = safeBody.barcode || `SMP-${testId.replace(/[^0-9]/g, '')}`;

    const lab = new LabResult({
      ...safeBody,
      testId,
      barcode,
      testDate: safeBody.testDate || new Date(),
      status: safeBody.status || 'Normal',
      workflowStatus: safeBody.workflowStatus || (safeBody.result && safeBody.result !== 'Pending' ? 'Completed' : 'Booked'),
      sampleCollectedAt: safeBody.workflowStatus === 'Sample Collected' ? new Date() : safeBody.sampleCollectedAt,
    });

    const createdLab = await lab.save();

    if (['Critical', 'Abnormal'].includes(createdLab.status)) {
      const msg = `${createdLab.status} lab result (${createdLab.testName}: ${createdLab.result}) for ${createdLab.testId}`;
      await Notification.create({
        title: `${createdLab.status} Lab Alert`,
        message: msg,
        type: 'Critical Lab',
        channel: 'In-App',
        targetRole: 'doctor',
        priority: createdLab.status === 'Critical' ? 'Critical' : 'High',
      });
      emitRealtimeEvent('lab:critical', { testId: createdLab.testId, status: createdLab.status, message: msg });
    }

    return res.status(201).json(createdLab);
  } catch (error) {
    return res.status(400).json({ message: error.message });
  }
};

// @desc    Update lab test result / LIMS workflow stage
// @route   PUT /api/labs/:id
// @access  Private (Admin / Doctor / Lab Tech)
const updateLabResult = async (req, res) => {
  try {
    const lab = await LabResult.findById(req.params.id);
    if (!lab) {
      return res.status(404).json({ message: 'Lab result not found' });
    }

    const safeUpdates = pickAllowedFields(req.body, ALLOWED_LAB_FIELDS);
    if (safeUpdates.workflowStatus === 'Sample Collected' && !lab.sampleCollectedAt) {
      safeUpdates.sampleCollectedAt = new Date();
    }
    if (safeUpdates.workflowStatus === 'Verified' && !safeUpdates.verifiedBy) {
      safeUpdates.verifiedBy = req.user.name;
    }

    Object.assign(lab, safeUpdates);
    const updatedLab = await lab.save();

    if (['Completed', 'Verified'].includes(updatedLab.workflowStatus)) {
      const msg = `Lab report ${updatedLab.testId} (${updatedLab.testName}) is ${updatedLab.workflowStatus}.`;
      emitRealtimeEvent('lab:ready', { testId: updatedLab.testId, status: updatedLab.status, message: msg });
      if (updatedLab.status === 'Critical') {
        await Notification.create({
          title: 'Critical Lab Report Ready',
          message: msg,
          type: 'Critical Lab',
          priority: 'Critical',
          targetRole: 'doctor',
        });
      }
    }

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
