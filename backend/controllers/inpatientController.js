const WardBed = require('../models/WardBed');
const { getStringFilter } = require('../utils/queryHelper');
const { emitRealtimeEvent } = require('../realtime/socketServer');

// @desc    Get all ward & ICU beds with live occupancy summary
// @route   GET /api/inpatient/beds
// @access  Private
const getBeds = async (req, res) => {
  try {
    const wardType = getStringFilter(req.query.wardType);
    const status = getStringFilter(req.query.status);
    const query = {};
    if (wardType) query.wardType = wardType;
    if (status) query.status = status;

    const beds = await WardBed.find(query)
      .populate('currentPatientId', 'patientId firstName lastName age gender')
      .populate('currentAdmissionId', 'admissionId diagnosis admissionDate')
      .sort({ bedNumber: 1 });

    const allBeds = await WardBed.find();
    const totalBeds = allBeds.length;
    const occupied = allBeds.filter((b) => b.status === 'Occupied').length;
    const icuTotal = allBeds.filter((b) => b.wardType === 'ICU' || b.wardType === 'NICU').length;
    const icuOccupied = allBeds.filter((b) => (b.wardType === 'ICU' || b.wardType === 'NICU') && b.status === 'Occupied').length;

    return res.json({
      beds,
      occupancy: {
        totalBeds,
        occupied,
        available: allBeds.filter((b) => b.status === 'Available').length,
        occupancyRate: totalBeds > 0 ? Math.round((occupied / totalBeds) * 100) : 0,
        icuTotal,
        icuOccupied,
      },
    });
  } catch (error) {
    return res.status(500).json({ message: error.message });
  }
};

const createBed = async (req, res) => {
  try {
    const bed = await WardBed.create({
      bedNumber: req.body.bedNumber,
      wardName: req.body.wardName,
      wardType: req.body.wardType || 'General',
      department: req.body.department || 'General Medicine',
      floor: req.body.floor || '1st Floor',
      dailyRate: Number(req.body.dailyRate) || 1500,
      hasVentilator: Boolean(req.body.hasVentilator),
      hasCardiacMonitor: Boolean(req.body.hasCardiacMonitor),
      status: req.body.status || 'Available',
    });
    emitRealtimeEvent('bed:updated', { bedNumber: bed.bedNumber, status: bed.status });
    return res.status(201).json(bed);
  } catch (error) {
    return res.status(400).json({ message: error.message });
  }
};

const updateBed = async (req, res) => {
  try {
    const bed = await WardBed.findById(req.params.id);
    if (!bed) return res.status(404).json({ message: 'Bed not found' });

    const allowed = ['wardName', 'wardType', 'department', 'floor', 'dailyRate', 'hasVentilator', 'hasCardiacMonitor', 'status', 'currentPatientId', 'currentAdmissionId'];
    for (const key of allowed) {
      if (req.body[key] !== undefined) bed[key] = req.body[key];
    }
    if (bed.status === 'Available') {
      bed.currentPatientId = null;
      bed.currentAdmissionId = null;
    }
    await bed.save();
    emitRealtimeEvent('bed:updated', { bedNumber: bed.bedNumber, status: bed.status });
    return res.json(bed);
  } catch (error) {
    return res.status(400).json({ message: error.message });
  }
};

module.exports = { getBeds, createBed, updateBed };
