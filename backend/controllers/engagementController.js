const Notification = require('../models/Notification');
const Feedback = require('../models/Feedback');
const Consent = require('../models/Consent');
const { generateUniqueId } = require('../utils/idGenerator');
const { emitRealtimeEvent } = require('../realtime/socketServer');

// --- Notifications ---
const getNotifications = async (req, res) => {
  try {
    const roleFilter = req.user.role === 'super_admin' || req.user.role === 'admin'
      ? {}
      : { $or: [{ targetRole: 'all' }, { targetRole: req.user.role }, { targetUserId: req.user._id }] };

    const items = await Notification.find(roleFilter).sort({ createdAt: -1 }).limit(50);
    const unreadCount = items.filter((n) => !n.readBy?.some((id) => id.toString() === req.user._id.toString())).length;
    return res.json({ notifications: items, unreadCount });
  } catch (error) {
    return res.status(500).json({ message: error.message });
  }
};

const createNotification = async (req, res) => {
  try {
    const { title, message, type = 'Announcement', channel = 'In-App', targetRole = 'all', priority = 'Normal' } = req.body;
    if (!title || !message) return res.status(400).json({ message: 'title and message are required' });

    const note = await Notification.create({
      title,
      message,
      type,
      channel,
      targetRole,
      priority,
      deliveryStatus: channel === 'In-App' ? 'Delivered' : 'Simulated',
    });
    emitRealtimeEvent('notification:new', { title: note.title, message: note.message, priority: note.priority });
    return res.status(201).json(note);
  } catch (error) {
    return res.status(400).json({ message: error.message });
  }
};

const markNotificationRead = async (req, res) => {
  try {
    await Notification.findByIdAndUpdate(req.params.id, { $addToSet: { readBy: req.user._id } });
    return res.json({ message: 'Marked as read' });
  } catch (error) {
    return res.status(500).json({ message: error.message });
  }
};

// --- Feedback & Grievances ---
const getFeedback = async (req, res) => {
  try {
    const query = req.user.role === 'patient' && req.user.patientId ? { patientId: req.user.patientId } : {};
    const items = await Feedback.find(query).sort({ createdAt: -1 }).limit(100);
    const avgRating =
      items.length > 0 ? Number((items.reduce((s, f) => s + (f.rating || 5), 0) / items.length).toFixed(2)) : 5;
    return res.json({
      feedback: items,
      summary: {
        total: items.length,
        avgRating,
        openTickets: items.filter((f) => f.status !== 'Resolved').length,
      },
    });
  } catch (error) {
    return res.status(500).json({ message: error.message });
  }
};

const createFeedback = async (req, res) => {
  try {
    const ticketId = await generateUniqueId(Feedback, 'ticketId', 'FBK');
    const fb = await Feedback.create({
      ticketId,
      patientId: req.user.patientId || req.body.patientId || undefined,
      patientName: req.body.patientName || req.user.name,
      category: req.body.category || 'Service Quality',
      doctorName: req.body.doctorName || '',
      department: req.body.department || 'General Medicine',
      rating: Math.min(5, Math.max(1, Number(req.body.rating) || 5)),
      comments: req.body.comments,
    });
    return res.status(201).json(fb);
  } catch (error) {
    return res.status(400).json({ message: error.message });
  }
};

const resolveFeedback = async (req, res) => {
  try {
    const fb = await Feedback.findById(req.params.id);
    if (!fb) return res.status(404).json({ message: 'Feedback ticket not found' });
    fb.status = req.body.status || 'Resolved';
    fb.resolutionNotes = req.body.resolutionNotes || '';
    fb.resolvedBy = req.user.name;
    if (fb.status === 'Resolved') fb.resolvedAt = new Date();
    await fb.save();
    return res.json(fb);
  } catch (error) {
    return res.status(400).json({ message: error.message });
  }
};

// --- Digital Consent Management ---
const getConsents = async (req, res) => {
  try {
    const query = {};
    if (req.user.role === 'patient') {
      if (!req.user.patientId) return res.json([]);
      query.patientId = req.user.patientId;
    } else if (req.query.patientId) {
      query.patientId = req.query.patientId;
    }
    const items = await Consent.find(query).populate('patientId', 'patientId firstName lastName').sort({ signedAt: -1 });
    return res.json(items);
  } catch (error) {
    return res.status(500).json({ message: error.message });
  }
};

const createConsent = async (req, res) => {
  try {
    const consentId = await generateUniqueId(Consent, 'consentId', 'CNS');
    const targetPatientId = req.user.role === 'patient' ? req.user.patientId : req.body.patientId;
    const consent = await Consent.create({
      consentId,
      patientId: targetPatientId,
      consentType: req.body.consentType || 'General Treatment',
      title: req.body.title || 'Digital Treatment & Privacy Consent',
      granted: req.body.granted !== false,
      signedByName: req.body.signedByName || req.user.name,
      authorizedHospitals: Array.isArray(req.body.authorizedHospitals) ? req.body.authorizedHospitals : [],
      privacyPreferences: req.body.privacyPreferences || {},
      accessHistory: [{ accessedBy: req.user.name, purpose: 'Consent Signed', accessedAt: new Date() }],
    });
    return res.status(201).json(consent);
  } catch (error) {
    return res.status(400).json({ message: error.message });
  }
};

const toggleConsent = async (req, res) => {
  try {
    const consent = await Consent.findById(req.params.id);
    if (!consent) return res.status(404).json({ message: 'Consent record not found' });
    if (req.user.role === 'patient' && consent.patientId.toString() !== req.user.patientId?.toString()) {
      return res.status(403).json({ message: 'Not authorized' });
    }
    consent.granted = Boolean(req.body.granted);
    consent.revokedAt = consent.granted ? null : new Date();
    consent.accessHistory.unshift({
      accessedBy: req.user.name,
      purpose: consent.granted ? 'Consent Re-Granted' : 'Consent Revoked',
      accessedAt: new Date(),
    });
    await consent.save();
    return res.json(consent);
  } catch (error) {
    return res.status(400).json({ message: error.message });
  }
};

module.exports = {
  getNotifications,
  createNotification,
  markNotificationRead,
  getFeedback,
  createFeedback,
  resolveFeedback,
  getConsents,
  createConsent,
  toggleConsent,
};
