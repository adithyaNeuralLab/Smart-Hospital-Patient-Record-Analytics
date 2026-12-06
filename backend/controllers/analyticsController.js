const mongoose = require('mongoose');
const Patient = require('../models/Patient');
const Doctor = require('../models/Doctor');
const MedicalRecord = require('../models/MedicalRecord');
const LabResult = require('../models/LabResult');
const Admission = require('../models/Admission');
const Appointment = require('../models/Appointment');
const Invoice = require('../models/Invoice');
const { getStringFilter } = require('../utils/queryHelper');

const AGE_GROUP_RANGES = {
  '0-18': { $gte: 0, $lte: 18 },
  '19-30': { $gte: 19, $lte: 30 },
  '31-45': { $gte: 31, $lte: 45 },
  '46-60': { $gte: 46, $lte: 60 },
  '61+': { $gte: 61 },
};

function buildDateRange(startDate, endDate) {
  const range = {};
  if (startDate && !isNaN(new Date(startDate).getTime())) {
    range.$gte = new Date(startDate);
  }
  if (endDate && !isNaN(new Date(endDate).getTime())) {
    const end = new Date(endDate);
    end.setHours(23, 59, 59, 999);
    range.$lte = end;
  }
  return Object.keys(range).length > 0 ? range : null;
}

function buildPatientMatch(query, { forFind = false } = {}) {
  const match = {};
  const gender = getStringFilter(query.gender);
  const city = getStringFilter(query.city);
  const ageGroup = getStringFilter(query.ageGroup);
  const dateRange = buildDateRange(query.startDate, query.endDate);

  if (gender) match.gender = gender;
  if (city) match.city = city;
  if (ageGroup && AGE_GROUP_RANGES[ageGroup]) {
    match.age = forFind ? mongoose.trusted({ ...AGE_GROUP_RANGES[ageGroup] }) : { ...AGE_GROUP_RANGES[ageGroup] };
  }
  if (dateRange) {
    match.registrationDate = forFind ? mongoose.trusted(dateRange) : dateRange;
  }
  return match;
}

function buildMedicalRecordMatch(query, { forFind = false } = {}) {
  const match = {};
  const department = getStringFilter(query.department);
  const diagnosis = getStringFilter(query.diagnosis);
  const doctor = getStringFilter(query.doctor);
  const dateRange = buildDateRange(query.startDate, query.endDate);

  if (department) match.department = department;
  if (diagnosis) match.diagnosis = diagnosis;
  if (doctor) match.doctorName = doctor;
  if (dateRange) match.visitDate = forFind ? mongoose.trusted(dateRange) : dateRange;
  return match;
}

function buildAdmissionMatch(query, { forFind = false } = {}) {
  const match = {};
  const department = getStringFilter(query.department);
  const diagnosis = getStringFilter(query.diagnosis);
  const doctor = getStringFilter(query.doctor);
  const status = getStringFilter(query.status);
  const dateRange = buildDateRange(query.startDate, query.endDate);

  if (department) match.department = department;
  if (diagnosis) match.diagnosis = diagnosis;
  if (doctor) match.doctorName = doctor;
  if (status) match.status = status;
  if (dateRange) match.admissionDate = forFind ? mongoose.trusted(dateRange) : dateRange;
  return match;
}

// @desc    Overview KPI Metrics
// @route   GET /api/analytics/overview
// @access  Private
const getOverview = async (req, res) => {
  try {
    const patientMatch = buildPatientMatch(req.query, { forFind: true });
    const recordMatch = buildMedicalRecordMatch(req.query, { forFind: true });
    const admissionCountMatch = buildAdmissionMatch(req.query, { forFind: true });
    const admissionAggMatch = buildAdmissionMatch(req.query);
    const department = getStringFilter(req.query.department);
    const doctor = getStringFilter(req.query.doctor);

    const [
      totalPatients,
      totalDoctors,
      totalAdmissions,
      currentAdmitted,
      totalMedicalRecords,
      totalLabTests,
      criticalLabTests,
      totalAppointments,
      scheduledAppointments,
      avgStayResult,
      billingSummary,
    ] = await Promise.all([
      Patient.countDocuments(patientMatch),
      Doctor.countDocuments(department ? { department } : {}),
      Admission.countDocuments(admissionCountMatch),
      Admission.countDocuments({ ...admissionCountMatch, status: 'Admitted' }),
      MedicalRecord.countDocuments(recordMatch),
      LabResult.countDocuments(doctor ? { doctorName: doctor } : {}),
      LabResult.countDocuments({ status: mongoose.trusted({ $in: ['Abnormal', 'Critical'] }) }),
      Appointment.countDocuments(department ? { department } : {}),
      Appointment.countDocuments({
        status: mongoose.trusted({ $in: ['Scheduled', 'Confirmed'] }),
        ...(department && { department }),
      }),
      Admission.aggregate([
        { $match: admissionAggMatch },
        { $group: { _id: null, avgStay: { $avg: '$lengthOfStay' } } },
      ]),
      Invoice.aggregate([
        {
          $group: {
            _id: null,
            totalRevenue: { $sum: '$totalAmount' },
            collectedRevenue: { $sum: '$paidAmount' },
          },
        },
      ]),
    ]);

    const avgLengthOfStay =
      avgStayResult.length > 0 && avgStayResult[0].avgStay != null
        ? parseFloat(avgStayResult[0].avgStay.toFixed(1))
        : 0;

    const rev = billingSummary[0] || { totalRevenue: 0, collectedRevenue: 0 };

    return res.json({
      totalPatients,
      totalDoctors,
      totalAdmissions,
      currentAdmitted,
      totalMedicalRecords,
      totalLabTests,
      criticalLabTests,
      totalAppointments,
      scheduledAppointments,
      avgLengthOfStay,
      totalRevenue: rev.totalRevenue || 0,
      collectedRevenue: rev.collectedRevenue || 0,
    });
  } catch (error) {
    return res.status(500).json({ message: error.message });
  }
};

// @desc    Patient Demographics Analytics (Gender Split, Age Buckets, Insurance)
// @route   GET /api/analytics/demographics
// @access  Private
const getDemographics = async (req, res) => {
  try {
    const matchFilter = buildPatientMatch(req.query);

    const pipeline = [
      { $match: matchFilter },
      {
        $facet: {
          genderDistribution: [
            { $group: { _id: '$gender', count: { $sum: 1 } } },
            { $project: { gender: '$_id', count: 1, _id: 0 } },
          ],
          ageGroups: [
            {
              $bucket: {
                groupBy: '$age',
                boundaries: [0, 19, 31, 46, 61, 131],
                default: '61+',
                output: { count: { $sum: 1 } },
              },
            },
            {
              $project: {
                ageGroup: {
                  $switch: {
                    branches: [
                      { case: { $eq: ['$_id', 0] }, then: '0-18' },
                      { case: { $eq: ['$_id', 19] }, then: '19-30' },
                      { case: { $eq: ['$_id', 31] }, then: '31-45' },
                      { case: { $eq: ['$_id', 46] }, then: '46-60' },
                      { case: { $eq: ['$_id', 61] }, then: '61+' },
                    ],
                    default: '61+',
                  },
                },
                count: 1,
                _id: 0,
              },
            },
          ],
          insuranceDistribution: [
            { $group: { _id: '$insuranceType', count: { $sum: 1 } } },
            { $project: { insurance: '$_id', count: 1, _id: 0 } },
          ],
        },
      },
    ];

    const result = await Patient.aggregate(pipeline);
    return res.json(result[0] || { genderDistribution: [], ageGroups: [], insuranceDistribution: [] });
  } catch (error) {
    return res.status(500).json({ message: error.message });
  }
};

// @desc    Disease Analysis Pipeline
// @route   GET /api/analytics/diseases
// @access  Private
const getDiseaseAnalytics = async (req, res) => {
  try {
    const matchFilter = buildMedicalRecordMatch(req.query);

    const pipeline = [
      { $match: matchFilter },
      {
        $facet: {
          topDiseases: [
            { $group: { _id: '$diagnosis', count: { $sum: 1 } } },
            { $sort: { count: -1 } },
            { $limit: 10 },
            { $project: { disease: '$_id', count: 1, _id: 0 } },
          ],
          diseaseByDepartment: [
            { $group: { _id: { department: '$department', diagnosis: '$diagnosis' }, count: { $sum: 1 } } },
            { $sort: { count: -1 } },
            { $limit: 15 },
            {
              $project: {
                department: '$_id.department',
                diagnosis: '$_id.diagnosis',
                count: 1,
                _id: 0,
              },
            },
          ],
        },
      },
    ];

    const result = await MedicalRecord.aggregate(pipeline);
    return res.json(result[0] || { topDiseases: [], diseaseByDepartment: [] });
  } catch (error) {
    return res.status(500).json({ message: error.message });
  }
};

// @desc    Hospital Admissions & Stay Duration Analytics
// @route   GET /api/analytics/admissions
// @access  Private
const getAdmissionAnalytics = async (req, res) => {
  try {
    const matchFilter = buildAdmissionMatch(req.query);

    const pipeline = [
      { $match: matchFilter },
      {
        $facet: {
          admissionsByDepartment: [
            { $group: { _id: '$department', count: { $sum: 1 } } },
            { $project: { department: '$_id', count: 1, _id: 0 } },
            { $sort: { count: -1 } },
          ],
          avgStayByDepartment: [
            {
              $group: {
                _id: '$department',
                avgStay: { $avg: '$lengthOfStay' },
              },
            },
            {
              $project: {
                department: '$_id',
                avgStay: { $round: ['$avgStay', 1] },
                _id: 0,
              },
            },
            { $sort: { avgStay: -1 } },
          ],
          statusBreakdown: [
            { $group: { _id: '$status', count: { $sum: 1 } } },
            { $project: { status: '$_id', count: 1, _id: 0 } },
          ],
          doctorPatientCount: [
            { $group: { _id: '$doctorName', count: { $sum: 1 } } },
            { $sort: { count: -1 } },
            { $limit: 8 },
            { $project: { doctor: '$_id', count: 1, _id: 0 } },
          ],
        },
      },
    ];

    const result = await Admission.aggregate(pipeline);
    return res.json(
      result[0] || {
        admissionsByDepartment: [],
        avgStayByDepartment: [],
        statusBreakdown: [],
        doctorPatientCount: [],
      }
    );
  } catch (error) {
    return res.status(500).json({ message: error.message });
  }
};

// @desc    Laboratory Analytics (Status, Categories, Frequent Tests)
// @route   GET /api/analytics/labs
// @access  Private
const getLabAnalytics = async (req, res) => {
  try {
    const matchFilter = {};
    const doctor = getStringFilter(req.query.doctor);
    const dateRange = buildDateRange(req.query.startDate, req.query.endDate);
    if (doctor) matchFilter.doctorName = doctor;
    if (dateRange) matchFilter.testDate = dateRange;

    const pipeline = [
      { $match: matchFilter },
      {
        $facet: {
          statusBreakdown: [
            { $group: { _id: '$status', count: { $sum: 1 } } },
            { $project: { status: '$_id', count: 1, _id: 0 } },
          ],
          topTestNames: [
            { $group: { _id: '$testName', count: { $sum: 1 } } },
            { $sort: { count: -1 } },
            { $limit: 10 },
            { $project: { testName: '$_id', count: 1, _id: 0 } },
          ],
          testCategories: [
            { $group: { _id: '$category', count: { $sum: 1 } } },
            { $sort: { count: -1 } },
            { $project: { category: '$_id', count: 1, _id: 0 } },
          ],
        },
      },
    ];

    const result = await LabResult.aggregate(pipeline);
    return res.json(result[0] || { statusBreakdown: [], topTestNames: [], testCategories: [] });
  } catch (error) {
    return res.status(500).json({ message: error.message });
  }
};

// @desc    Time Series Trends (Monthly Registrations & Monthly Admissions)
// @route   GET /api/analytics/trends
// @access  Private
const getTrends = async (req, res) => {
  try {
    const patientMatch = buildPatientMatch(req.query);
    const admissionMatch = buildAdmissionMatch(req.query);

    const [patientTrends, admissionTrends] = await Promise.all([
      Patient.aggregate([
        { $match: patientMatch },
        {
          $group: {
            _id: { $dateToString: { format: '%Y-%m', date: '$registrationDate' } },
            count: { $sum: 1 },
          },
        },
        { $sort: { _id: 1 } },
        { $project: { month: '$_id', registrations: '$count', _id: 0 } },
      ]),
      Admission.aggregate([
        { $match: admissionMatch },
        {
          $group: {
            _id: { $dateToString: { format: '%Y-%m', date: '$admissionDate' } },
            count: { $sum: 1 },
          },
        },
        { $sort: { _id: 1 } },
        { $project: { month: '$_id', admissions: '$count', _id: 0 } },
      ]),
    ]);

    return res.json({
      patientTrends,
      admissionTrends,
    });
  } catch (error) {
    return res.status(500).json({ message: error.message });
  }
};

// @desc    Department analytics breakdown
// @route   GET /api/analytics/departments
// @access  Private
const getDepartmentAnalytics = async (req, res) => {
  try {
    const matchFilter = buildMedicalRecordMatch(req.query);

    const departmentStats = await MedicalRecord.aggregate([
      { $match: matchFilter },
      { $group: { _id: '$department', totalVisits: { $sum: 1 } } },
      { $sort: { totalVisits: -1 } },
      { $project: { department: '$_id', totalVisits: 1, _id: 0 } },
    ]);

    return res.json(departmentStats);
  } catch (error) {
    return res.status(500).json({ message: error.message });
  }
};

module.exports = {
  getOverview,
  getDemographics,
  getDiseaseAnalytics,
  getAdmissionAnalytics,
  getLabAnalytics,
  getTrends,
  getDepartmentAnalytics,
};
