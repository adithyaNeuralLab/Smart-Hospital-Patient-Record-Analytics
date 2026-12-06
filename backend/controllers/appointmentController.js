const Appointment = require('../models/Appointment');
const { generateUniqueId } = require('../utils/idGenerator');
const { buildSearchRegex } = require('../utils/regexHelper');
const { parsePagination, pickAllowedFields, getStringFilter } = require('../utils/queryHelper');

const ALLOWED_APPOINTMENT_FIELDS = [
  'patientId',
  'doctorId',
  'doctorName',
  'department',
  'appointmentDate',
  'timeSlot',
  'type',
  'status',
  'reason',
  'notes',
];

// @desc    Get appointments with filtering & pagination
// @route   GET /api/appointments
// @access  Private
const getAppointments = async (req, res) => {
  try {
    const { page, limit, skip } = parsePagination(req.query);
    const searchRegex = buildSearchRegex(req.query.search);
    const department = getStringFilter(req.query.department);
    const status = getStringFilter(req.query.status);
    const type = getStringFilter(req.query.type);

    const query = {};

    if (req.user.role === 'patient') {
      if (!req.user.patientId) return res.json({ appointments: [], page: 1, pages: 1, total: 0 });
      query.patientId = req.user.patientId;
    }

    if (department) query.department = department;
    if (status) query.status = status;
    if (type) query.type = type;

    if (searchRegex) {
      query.$or = [
        { appointmentId: searchRegex },
        { doctorName: searchRegex },
        { department: searchRegex },
        { reason: searchRegex },
      ];
    }

    const [total, appointments] = await Promise.all([
      Appointment.countDocuments(query),
      Appointment.find(query)
        .populate('patientId', 'patientId firstName lastName phone age gender')
        .sort({ appointmentDate: -1 })
        .skip(skip)
        .limit(limit),
    ]);

    return res.json({
      appointments,
      page,
      pages: Math.ceil(total / limit) || 1,
      total,
    });
  } catch (error) {
    return res.status(500).json({ message: error.message });
  }
};

// @desc    Create appointment
// @route   POST /api/appointments
// @access  Private
const createAppointment = async (req, res) => {
  try {
    const safeBody = pickAllowedFields(req.body, ALLOWED_APPOINTMENT_FIELDS);

    // Patients can only book appointments for themselves
    if (req.user.role === 'patient') {
      if (!req.user.patientId) {
        return res.status(403).json({ message: 'Patient profile not linked' });
      }
      safeBody.patientId = req.user.patientId;
      safeBody.status = 'Scheduled';
    }

    const appointmentId = await generateUniqueId(Appointment, 'appointmentId', 'APT');
    const appointment = new Appointment({
      ...safeBody,
      appointmentId,
      status: safeBody.status || 'Scheduled',
      type: safeBody.type || 'Consultation',
      timeSlot: safeBody.timeSlot || '10:00 AM',
    });

    const created = await appointment.save();
    return res.status(201).json(created);
  } catch (error) {
    return res.status(400).json({ message: error.message });
  }
};

// @desc    Update appointment
// @route   PUT /api/appointments/:id
// @access  Private
const updateAppointment = async (req, res) => {
  try {
    const appointment = await Appointment.findById(req.params.id);
    if (!appointment) {
      return res.status(404).json({ message: 'Appointment not found' });
    }

    if (req.user.role === 'patient') {
      if (!req.user.patientId || appointment.patientId.toString() !== req.user.patientId.toString()) {
        return res.status(403).json({ message: 'Not authorized to modify this appointment' });
      }
      // Patients can only cancel their own appointments
      if (req.body.status === 'Cancelled') {
        appointment.status = 'Cancelled';
        const updated = await appointment.save();
        return res.json(updated);
      }
      return res.status(403).json({ message: 'Patients can only cancel scheduled appointments' });
    }

    const safeUpdates = pickAllowedFields(req.body, ALLOWED_APPOINTMENT_FIELDS);
    Object.assign(appointment, safeUpdates);
    const updated = await appointment.save();
    return res.json(updated);
  } catch (error) {
    return res.status(400).json({ message: error.message });
  }
};

// @desc    Delete appointment
// @route   DELETE /api/appointments/:id
// @access  Private (Admin)
const deleteAppointment = async (req, res) => {
  try {
    const appointment = await Appointment.findByIdAndDelete(req.params.id);
    if (!appointment) {
      return res.status(404).json({ message: 'Appointment not found' });
    }
    return res.json({ message: 'Appointment deleted successfully' });
  } catch (error) {
    return res.status(500).json({ message: error.message });
  }
};

module.exports = {
  getAppointments,
  createAppointment,
  updateAppointment,
  deleteAppointment,
};
