const mongoose = require('mongoose');
const Appointment = require('../models/Appointment');
const Notification = require('../models/Notification');
const { generateUniqueId } = require('../utils/idGenerator');
const { buildSearchRegex } = require('../utils/regexHelper');
const { parsePagination, pickAllowedFields, getStringFilter } = require('../utils/queryHelper');
const { APPOINTMENT_TIME_SLOTS } = require('../config/constants');
const { emitRealtimeEvent } = require('../realtime/socketServer');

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
  'waitlisted',
  'recurrencePattern',
  'reminderChannels',
  'branchId',
];

const TIME_SLOTS = APPOINTMENT_TIME_SLOTS || ['09:00 AM', '10:30 AM', '11:45 AM', '02:00 PM', '03:30 PM', '05:00 PM'];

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
    const doctorName = getStringFilter(req.query.doctorName);

    const query = {};

    if (req.user.role === 'patient') {
      if (!req.user.patientId) return res.json({ appointments: [], page: 1, pages: 1, total: 0 });
      query.patientId = req.user.patientId;
    }

    if (department) query.department = department;
    if (status) query.status = status;
    if (type) query.type = type;
    if (doctorName) query.doctorName = doctorName;

    if (searchRegex) {
      query.$or = [
        { appointmentId: searchRegex },
        { queueToken: searchRegex },
        { doctorName: searchRegex },
        { department: searchRegex },
        { reason: searchRegex },
      ];
    }

    const [total, appointments] = await Promise.all([
      Appointment.countDocuments(query),
      Appointment.find(query)
        .populate('patientId', 'patientId firstName lastName phone age gender email')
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

// @desc    Check doctor's available time slots on a given date
// @route   GET /api/appointments/availability
// @access  Private
const getDoctorAvailability = async (req, res) => {
  try {
    const { doctorName, date } = req.query;
    if (!doctorName || !date) {
      return res.status(400).json({ message: 'doctorName and date are required' });
    }
    const dayStart = new Date(date);
    dayStart.setHours(0, 0, 0, 0);
    const dayEnd = new Date(date);
    dayEnd.setHours(23, 59, 59, 999);

    const booked = await Appointment.find({
      doctorName: String(doctorName),
      appointmentDate: mongoose.trusted({ $gte: dayStart, $lte: dayEnd }),
      status: mongoose.trusted({ $in: ['Scheduled', 'Confirmed'] }),
    }).select('timeSlot queueToken');

    const bookedSlots = new Set(booked.map((b) => b.timeSlot));
    const slots = TIME_SLOTS.map((slot) => ({
      timeSlot: slot,
      available: !bookedSlots.has(slot),
    }));

    return res.json({
      doctorName,
      date,
      bookedCount: booked.length,
      estimatedWaitMinutes: booked.length * 12,
      slots,
    });
  } catch (error) {
    return res.status(500).json({ message: error.message });
  }
};

// @desc    Create appointment (with queue token, wait time, telemedicine room, and optional recurrence)
// @route   POST /api/appointments
// @access  Private
const createAppointment = async (req, res) => {
  try {
    const safeBody = pickAllowedFields(req.body, ALLOWED_APPOINTMENT_FIELDS);

    if (req.user.role === 'patient') {
      if (!req.user.patientId) {
        return res.status(403).json({ message: 'Patient profile not linked' });
      }
      safeBody.patientId = req.user.patientId;
      safeBody.status = safeBody.waitlisted ? 'Waitlisted' : 'Scheduled';
    }

    const baseDate = new Date(safeBody.appointmentDate);
    const dayStart = new Date(baseDate);
    dayStart.setHours(0, 0, 0, 0);
    const dayEnd = new Date(baseDate);
    dayEnd.setHours(23, 59, 59, 999);

    const existingSameDay = await Appointment.countDocuments({
      doctorName: safeBody.doctorName,
      appointmentDate: mongoose.trusted({ $gte: dayStart, $lte: dayEnd }),
      status: mongoose.trusted({ $ne: 'Cancelled' }),
    });

    const appointmentId = await generateUniqueId(Appointment, 'appointmentId', 'APT');
    const queueToken = `TKN-${String(existingSameDay + 1).padStart(3, '0')}`;
    const estimatedWaitMinutes = existingSameDay * 12 + 10;
    const telemedicineRoomId =
      safeBody.type === 'Telehealth' ? `telemed-${appointmentId.toLowerCase()}` : '';

    const appointment = await Appointment.create({
      ...safeBody,
      appointmentId,
      queueToken,
      estimatedWaitMinutes,
      telemedicineRoomId,
      status: safeBody.waitlisted ? 'Waitlisted' : safeBody.status || 'Scheduled',
      type: safeBody.type || 'Consultation',
      timeSlot: safeBody.timeSlot || '10:30 AM',
      reminderSentAt: new Date(),
    });

    // Generate recurring follow-up appointment if requested
    if (safeBody.recurrencePattern && safeBody.recurrencePattern !== 'None') {
      const daysStep =
        safeBody.recurrencePattern === 'Weekly'
          ? 7
          : safeBody.recurrencePattern === 'Biweekly'
          ? 14
          : 30;
      const followUpDate = new Date(baseDate.getTime() + daysStep * 24 * 60 * 60 * 1000);
      const followUpId = await generateUniqueId(Appointment, 'appointmentId', 'APT');
      await Appointment.create({
        ...safeBody,
        appointmentId: followUpId,
        appointmentDate: followUpDate,
        queueToken: 'TKN-001',
        estimatedWaitMinutes: 10,
        status: 'Scheduled',
        type: 'Follow-up',
        recurrencePattern: 'None',
        reason: `Recurring follow-up (${safeBody.recurrencePattern})`,
      });
    }

    const channels = Array.isArray(safeBody.reminderChannels) && safeBody.reminderChannels.length > 0
      ? safeBody.reminderChannels.join('/')
      : 'Email';

    await Notification.create({
      title: `Appointment Booked (${appointment.appointmentId})`,
      message: `Queue Token ${queueToken} with ${appointment.doctorName} on ${baseDate.toLocaleDateString()} at ${appointment.timeSlot} (${channels} reminder queued).`,
      type: 'Appointment',
      channel: safeBody.reminderChannels?.[0] || 'Email',
      targetRole: 'all',
      deliveryStatus: 'Simulated',
    });

    emitRealtimeEvent('appointment:updated', {
      action: 'created',
      appointmentId: appointment.appointmentId,
      doctorName: appointment.doctorName,
      queueToken,
    });

    return res.status(201).json(appointment);
  } catch (error) {
    return res.status(400).json({ message: error.message });
  }
};

// @desc    Update / reschedule appointment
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
      if (req.body.status === 'Cancelled' || req.body.appointmentDate || req.body.timeSlot) {
        if (req.body.status === 'Cancelled') appointment.status = 'Cancelled';
        if (req.body.appointmentDate) appointment.appointmentDate = req.body.appointmentDate;
        if (req.body.timeSlot) appointment.timeSlot = req.body.timeSlot;
        const updated = await appointment.save();
        emitRealtimeEvent('appointment:updated', { action: 'updated', appointmentId: updated.appointmentId });
        return res.json(updated);
      }
      return res.status(403).json({ message: 'Patients can only reschedule or cancel their own appointments' });
    }

    const safeUpdates = pickAllowedFields(req.body, ALLOWED_APPOINTMENT_FIELDS);
    if (safeUpdates.type === 'Telehealth' && !appointment.telemedicineRoomId) {
      safeUpdates.telemedicineRoomId = `telemed-${appointment.appointmentId.toLowerCase()}`;
    }
    Object.assign(appointment, safeUpdates);
    const updated = await appointment.save();

    emitRealtimeEvent('appointment:updated', {
      action: 'updated',
      appointmentId: updated.appointmentId,
      status: updated.status,
    });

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
  getDoctorAvailability,
  createAppointment,
  updateAppointment,
  deleteAppointment,
};
