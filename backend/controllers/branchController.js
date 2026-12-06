const Branch = require('../models/Branch');
const Referral = require('../models/Referral');
const Patient = require('../models/Patient');
const Doctor = require('../models/Doctor');
const Admission = require('../models/Admission');
const { generateUniqueId } = require('../utils/idGenerator');

const getBranches = async (req, res) => {
  try {
    const branches = await Branch.find().sort({ isHeadquarters: -1, name: 1 });
    const [totalPatients, totalDoctors, totalAdmissions] = await Promise.all([
      Patient.countDocuments(),
      Doctor.countDocuments(),
      Admission.countDocuments({ status: 'Admitted' }),
    ]);
    return res.json({
      branches,
      consolidated: {
        branchCount: branches.length,
        totalPatients,
        totalDoctors,
        activeInpatients: totalAdmissions,
      },
    });
  } catch (error) {
    return res.status(500).json({ message: error.message });
  }
};

const createBranch = async (req, res) => {
  try {
    const branchCode = req.body.branchCode || (await generateUniqueId(Branch, 'branchCode', 'BRN'));
    const branch = await Branch.create({
      branchCode,
      name: req.body.name,
      city: req.body.city,
      state: req.body.state || '',
      address: req.body.address || '',
      phone: req.body.phone || '',
      email: req.body.email || '',
      totalBeds: Number(req.body.totalBeds) || 100,
      icuBeds: Number(req.body.icuBeds) || 20,
      isHeadquarters: Boolean(req.body.isHeadquarters),
    });
    return res.status(201).json(branch);
  } catch (error) {
    return res.status(400).json({ message: error.message });
  }
};

const getReferrals = async (req, res) => {
  try {
    const referrals = await Referral.find()
      .populate('patientId', 'patientId firstName lastName')
      .populate('fromBranchId', 'name city')
      .populate('toBranchId', 'name city')
      .sort({ createdAt: -1 });
    return res.json(referrals);
  } catch (error) {
    return res.status(500).json({ message: error.message });
  }
};

const createReferral = async (req, res) => {
  try {
    const referralId = await generateUniqueId(Referral, 'referralId', 'REF');
    const referral = await Referral.create({
      referralId,
      patientId: req.body.patientId,
      fromBranchId: req.body.fromBranchId || undefined,
      toBranchId: req.body.toBranchId || undefined,
      toHospitalName: req.body.toHospitalName,
      department: req.body.department,
      reason: req.body.reason,
      referredBy: req.body.referredBy || req.user.name,
    });
    return res.status(201).json(referral);
  } catch (error) {
    return res.status(400).json({ message: error.message });
  }
};

module.exports = { getBranches, createBranch, getReferrals, createReferral };
