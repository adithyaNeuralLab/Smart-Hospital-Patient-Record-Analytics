const Patient = require('../models/Patient');
const MedicalRecord = require('../models/MedicalRecord');
const LabResult = require('../models/LabResult');
const Admission = require('../models/Admission');
const Appointment = require('../models/Appointment');
const Invoice = require('../models/Invoice');
const Medicine = require('../models/Medicine');
const EmergencyCase = require('../models/EmergencyCase');

const COLLECTION_MAP = {
  patients: {
    model: Patient,
    groupFields: ['gender', 'city', 'bloodGroup', 'insuranceType'],
    numericFields: ['age'],
    dateField: 'registrationDate',
  },
  medicalrecords: {
    model: MedicalRecord,
    groupFields: ['department', 'diagnosis', 'doctorName', 'admissionStatus'],
    numericFields: [],
    dateField: 'visitDate',
  },
  labresults: {
    model: LabResult,
    groupFields: ['category', 'status', 'workflowStatus', 'testName'],
    numericFields: [],
    dateField: 'testDate',
  },
  admissions: {
    model: Admission,
    groupFields: ['department', 'wardType', 'status', 'diagnosis'],
    numericFields: ['lengthOfStay'],
    dateField: 'admissionDate',
  },
  appointments: {
    model: Appointment,
    groupFields: ['department', 'type', 'status', 'doctorName'],
    numericFields: ['estimatedWaitMinutes'],
    dateField: 'appointmentDate',
  },
  invoices: {
    model: Invoice,
    groupFields: ['status', 'paymentMethod'],
    numericFields: ['totalAmount', 'paidAmount', 'gstAmount'],
    dateField: 'issuedDate',
  },
  medicines: {
    model: Medicine,
    groupFields: ['category'],
    numericFields: ['stockQuantity', 'unitPrice'],
    dateField: 'expiryDate',
  },
  emergencycases: {
    model: EmergencyCase,
    groupFields: ['triageLevel', 'status'],
    numericFields: ['age'],
    dateField: 'arrivalTime',
  },
};

// @desc    Return available schema metadata for Custom Report Builder
// @route   GET /api/reports/metadata
// @access  Private (Admin / Doctor)
const getReportMetadata = (req, res) => {
  const schema = Object.entries(COLLECTION_MAP).map(([key, cfg]) => ({
    collection: key,
    groupFields: cfg.groupFields,
    numericFields: cfg.numericFields,
    dateField: cfg.dateField,
  }));
  return res.json(schema);
};

// @desc    Execute dynamic safe aggregation pipeline from UI parameters
// @route   POST /api/reports/query
// @access  Private (Admin / Doctor)
const runCustomReport = async (req, res) => {
  try {
    const {
      collection = 'patients',
      groupBy = 'city',
      metric = 'count',
      metricField = '',
      filterField = '',
      filterValue = '',
      startDate = '',
      endDate = '',
      limit = 20,
    } = req.body;

    const cfg = COLLECTION_MAP[collection];
    if (!cfg) {
      return res.status(400).json({ message: 'Unsupported collection selected' });
    }

    const safeGroupField = cfg.groupFields.includes(groupBy) ? groupBy : cfg.groupFields[0];
    const match = {};

    if (filterField && cfg.groupFields.includes(filterField) && filterValue && filterValue !== 'All') {
      match[filterField] = String(filterValue);
    }

    if (startDate || endDate) {
      const range = {};
      if (startDate && !isNaN(new Date(startDate).getTime())) range.$gte = new Date(startDate);
      if (endDate && !isNaN(new Date(endDate).getTime())) {
        const end = new Date(endDate);
        end.setHours(23, 59, 59, 999);
        range.$lte = end;
      }
      if (Object.keys(range).length > 0) match[cfg.dateField] = range;
    }

    const safeNumeric = cfg.numericFields.includes(metricField) ? metricField : cfg.numericFields[0];
    let accumulator = { $sum: 1 };
    if (metric === 'sum' && safeNumeric) {
      accumulator = { $sum: `$${safeNumeric}` };
    } else if (metric === 'avg' && safeNumeric) {
      accumulator = { $avg: `$${safeNumeric}` };
    }

    const pipeline = [
      { $match: match },
      { $group: { _id: `$${safeGroupField}`, value: accumulator, count: { $sum: 1 } } },
      { $sort: { value: -1 } },
      { $limit: Math.min(50, Math.max(1, Number(limit) || 20)) },
      {
        $project: {
          label: { $ifNull: ['$_id', 'Unspecified'] },
          value: { $round: ['$value', 2] },
          count: 1,
          _id: 0,
        },
      },
    ];

    const rows = await cfg.model.aggregate(pipeline);
    return res.json({
      collection,
      groupBy: safeGroupField,
      metric,
      metricField: metric === 'count' ? 'records' : safeNumeric,
      pipelinePreview: pipeline,
      rows,
    });
  } catch (error) {
    return res.status(400).json({ message: error.message });
  }
};

module.exports = { getReportMetadata, runCustomReport };
