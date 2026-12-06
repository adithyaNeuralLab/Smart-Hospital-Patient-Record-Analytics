const Doctor = require('../models/Doctor');
const { generateUniqueId } = require('../utils/idGenerator');
const { buildSearchRegex } = require('../utils/regexHelper');
const { parsePagination, pickAllowedFields, getStringFilter } = require('../utils/queryHelper');

const ALLOWED_DOCTOR_FIELDS = [
  'firstName',
  'lastName',
  'email',
  'phone',
  'department',
  'specialization',
  'qualification',
  'experienceYears',
  'consultationFee',
  'roomNumber',
  'status',
];

// @desc    Get all doctors with pagination, search, and filtering
// @route   GET /api/doctors
// @access  Private
const getDoctors = async (req, res) => {
  try {
    const { page, limit, skip } = parsePagination(req.query);
    const searchRegex = buildSearchRegex(req.query.search);
    const department = getStringFilter(req.query.department);
    const status = getStringFilter(req.query.status);

    const query = {};

    if (searchRegex) {
      query.$or = [
        { doctorId: searchRegex },
        { firstName: searchRegex },
        { lastName: searchRegex },
        { email: searchRegex },
        { phone: searchRegex },
        { specialization: searchRegex },
        { department: searchRegex },
      ];
    }

    if (department) query.department = department;
    if (status) query.status = status;

    const [total, doctors] = await Promise.all([
      Doctor.countDocuments(query),
      Doctor.find(query)
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit),
    ]);

    return res.json({
      doctors,
      page,
      pages: Math.ceil(total / limit) || 1,
      total,
    });
  } catch (error) {
    return res.status(500).json({ message: error.message });
  }
};

// @desc    Get doctor by ID
// @route   GET /api/doctors/:id
// @access  Private
const getDoctorById = async (req, res) => {
  try {
    const doctor = await Doctor.findById(req.params.id);
    if (!doctor) {
      return res.status(404).json({ message: 'Doctor not found' });
    }
    return res.json(doctor);
  } catch (error) {
    return res.status(500).json({ message: error.message });
  }
};

// @desc    Create new doctor
// @route   POST /api/doctors
// @access  Private (Admin / Doctor)
const createDoctor = async (req, res) => {
  try {
    const safeBody = pickAllowedFields(req.body, ALLOWED_DOCTOR_FIELDS);
    const doctorId = await generateUniqueId(Doctor, 'doctorId', 'DOC');

    const doctor = new Doctor({
      ...safeBody,
      doctorId,
      lastName: safeBody.lastName || '',
      email: safeBody.email ? safeBody.email.toLowerCase() : '',
      specialization: safeBody.specialization || `${safeBody.department} Specialist`,
      qualification: safeBody.qualification || 'MBBS, MD',
      experienceYears: Number(safeBody.experienceYears) || 0,
      consultationFee: Number(safeBody.consultationFee) || 500,
      roomNumber: safeBody.roomNumber || '101',
      status: safeBody.status || 'Active',
    });

    const createdDoctor = await doctor.save();
    return res.status(201).json(createdDoctor);
  } catch (error) {
    return res.status(400).json({ message: error.message });
  }
};

// @desc    Update doctor
// @route   PUT /api/doctors/:id
// @access  Private (Admin / Doctor)
const updateDoctor = async (req, res) => {
  try {
    const doctor = await Doctor.findById(req.params.id);
    if (!doctor) {
      return res.status(404).json({ message: 'Doctor not found' });
    }

    const safeUpdates = pickAllowedFields(req.body, ALLOWED_DOCTOR_FIELDS);
    Object.assign(doctor, safeUpdates);
    const updatedDoctor = await doctor.save();
    return res.json(updatedDoctor);
  } catch (error) {
    return res.status(400).json({ message: error.message });
  }
};

// @desc    Delete doctor
// @route   DELETE /api/doctors/:id
// @access  Private (Admin only)
const deleteDoctor = async (req, res) => {
  try {
    const doctor = await Doctor.findById(req.params.id);
    if (!doctor) {
      return res.status(404).json({ message: 'Doctor not found' });
    }

    await Doctor.findByIdAndDelete(req.params.id);
    return res.json({ message: 'Doctor deleted successfully' });
  } catch (error) {
    return res.status(500).json({ message: error.message });
  }
};

module.exports = {
  getDoctors,
  getDoctorById,
  createDoctor,
  updateDoctor,
  deleteDoctor,
};
