const StaffRecord = require('../models/StaffRecord');
const { generateUniqueId } = require('../utils/idGenerator');
const { buildSearchRegex } = require('../utils/regexHelper');
const { getStringFilter } = require('../utils/queryHelper');

const getStaffRecords = async (req, res) => {
  try {
    const role = getStringFilter(req.query.role);
    const department = getStringFilter(req.query.department);
    const searchRegex = buildSearchRegex(req.query.search);

    const query = {};
    if (role) query.role = role;
    if (department) query.department = department;
    if (searchRegex) {
      query.$or = [{ staffId: searchRegex }, { name: searchRegex }, { department: searchRegex }];
    }

    const staff = await StaffRecord.find(query).sort({ createdAt: -1 });
    return res.json(staff);
  } catch (error) {
    return res.status(500).json({ message: error.message });
  }
};

const createStaffRecord = async (req, res) => {
  try {
    const staffId = await generateUniqueId(StaffRecord, 'staffId', 'STF');
    const staff = await StaffRecord.create({
      staffId,
      name: req.body.name,
      role: req.body.role || 'Nurse',
      department: req.body.department || 'General Medicine',
      email: req.body.email,
      phone: req.body.phone,
      shift: req.body.shift || 'Morning (08:00-16:00)',
      status: req.body.status || 'On Duty',
      performanceScore: Number(req.body.performanceScore) || 92,
    });
    return res.status(201).json(staff);
  } catch (error) {
    return res.status(400).json({ message: error.message });
  }
};

const updateStaffRecord = async (req, res) => {
  try {
    const staff = await StaffRecord.findById(req.params.id);
    if (!staff) return res.status(404).json({ message: 'Staff record not found' });

    const allowed = ['name', 'role', 'department', 'phone', 'shift', 'status', 'performanceScore'];
    for (const k of allowed) {
      if (req.body[k] !== undefined) staff[k] = req.body[k];
    }
    await staff.save();
    return res.json(staff);
  } catch (error) {
    return res.status(400).json({ message: error.message });
  }
};

const clockAttendance = async (req, res) => {
  try {
    const staff = await StaffRecord.findById(req.params.id);
    if (!staff) return res.status(404).json({ message: 'Staff record not found' });

    const today = new Date().toISOString().split('T')[0];
    const nowTime = new Date().toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' });
    const existing = staff.attendanceLogs.find((a) => a.date === today);

    if (existing && !existing.checkOut) {
      existing.checkOut = nowTime;
      staff.status = 'Off Duty';
    } else {
      staff.attendanceLogs.unshift({ date: today, checkIn: nowTime, status: 'Present' });
      staff.status = 'On Duty';
    }
    await staff.save();
    return res.json(staff);
  } catch (error) {
    return res.status(400).json({ message: error.message });
  }
};

const requestLeave = async (req, res) => {
  try {
    const staff = await StaffRecord.findById(req.params.id);
    if (!staff) return res.status(404).json({ message: 'Staff record not found' });
    staff.leaveRequests.unshift({
      fromDate: req.body.fromDate,
      toDate: req.body.toDate,
      reason: req.body.reason || 'Personal Leave',
      status: 'Pending',
    });
    await staff.save();
    return res.status(201).json(staff);
  } catch (error) {
    return res.status(400).json({ message: error.message });
  }
};

const reviewLeave = async (req, res) => {
  try {
    const staff = await StaffRecord.findById(req.params.id);
    if (!staff) return res.status(404).json({ message: 'Staff record not found' });
    const leave = staff.leaveRequests.id(req.params.leaveId);
    if (!leave) return res.status(404).json({ message: 'Leave request not found' });
    leave.status = req.body.status === 'Approved' ? 'Approved' : 'Rejected';
    if (leave.status === 'Approved') staff.status = 'On Leave';
    await staff.save();
    return res.json(staff);
  } catch (error) {
    return res.status(400).json({ message: error.message });
  }
};

module.exports = {
  getStaffRecords,
  createStaffRecord,
  updateStaffRecord,
  clockAttendance,
  requestLeave,
  reviewLeave,
};
