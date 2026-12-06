const EhrDocument = require('../models/EhrDocument');
const Consent = require('../models/Consent');
const { generateUniqueId } = require('../utils/idGenerator');
const { generateRandomToken } = require('../utils/cryptoHelper');
const { parsePagination, getStringFilter } = require('../utils/queryHelper');
const { buildSearchRegex } = require('../utils/regexHelper');
const { recordAuditEvent } = require('../middleware/auditMiddleware');

const ALLOWED_MIME_TYPES = new Set([
  'text/plain',
  'application/pdf',
  'image/png',
  'image/jpeg',
  'image/webp',
  'application/json',
]);

// @desc    List EHR documents
// @route   GET /api/ehr
// @access  Private
const getEhrDocuments = async (req, res) => {
  try {
    const { page, limit, skip } = parsePagination(req.query);
    const patientId = getStringFilter(req.query.patientId);
    const docType = getStringFilter(req.query.docType);
    const searchRegex = buildSearchRegex(req.query.search);

    const query = {};
    if (req.user.role === 'patient') {
      if (!req.user.patientId) return res.json({ documents: [], page: 1, pages: 1, total: 0 });
      query.patientId = req.user.patientId;
    } else if (patientId) {
      query.patientId = patientId;
    }

    if (docType) query.docType = docType;
    if (searchRegex) {
      query.$or = [{ documentId: searchRegex }, { title: searchRegex }, { doctorName: searchRegex }];
    }

    const [total, documents] = await Promise.all([
      EhrDocument.countDocuments(query),
      EhrDocument.find(query)
        .select('-fileContentBase64')
        .populate('patientId', 'patientId firstName lastName')
        .sort({ documentDate: -1 })
        .skip(skip)
        .limit(limit),
    ]);

    return res.json({ documents, page, pages: Math.ceil(total / limit) || 1, total });
  } catch (error) {
    return res.status(500).json({ message: error.message });
  }
};

// @desc    Upload EHR document / certificate / scanned prescription / discharge summary
// @route   POST /api/ehr
// @access  Private (Admin / Doctor / Nurse)
const createEhrDocument = async (req, res) => {
  try {
    const { patientId, docType, title, summary, doctorName, department, fileName, mimeType, fileContentBase64 } = req.body;
    if (!patientId || !title) {
      return res.status(400).json({ message: 'patientId and title are required' });
    }

    const safeMime = ALLOWED_MIME_TYPES.has(mimeType) ? mimeType : 'text/plain';
    const safeFileName = String(fileName || 'record.txt').replace(/[^a-zA-Z0-9._-]/g, '_');

    const documentId = await generateUniqueId(EhrDocument, 'documentId', 'EHR');
    const doc = await EhrDocument.create({
      documentId,
      patientId,
      docType: docType || 'Clinical Note',
      title: String(title).trim(),
      summary: String(summary || ''),
      doctorName: doctorName || req.user.name,
      department: department || req.user.department || 'General Medicine',
      fileName: safeFileName,
      mimeType: safeMime,
      fileContentBase64: typeof fileContentBase64 === 'string' ? fileContentBase64.slice(0, 120000) : '',
    });

    await recordAuditEvent({
      user: req.user,
      action: 'UPLOAD_EHR_DOCUMENT',
      resourceType: 'EhrDocument',
      resourceId: doc._id,
    });

    return res.status(201).json(doc);
  } catch (error) {
    return res.status(400).json({ message: error.message });
  }
};

// @desc    Generate secure time-limited share token for authorized hospital exchange
// @route   POST /api/ehr/:id/share
// @access  Private
const shareEhrDocument = async (req, res) => {
  try {
    const { targetHospital, expiresHours = 48 } = req.body;
    if (!targetHospital) {
      return res.status(400).json({ message: 'Target authorized hospital name is required' });
    }

    const doc = await EhrDocument.findById(req.params.id);
    if (!doc) return res.status(404).json({ message: 'EHR document not found' });

    if (req.user.role === 'patient' && doc.patientId.toString() !== req.user.patientId?.toString()) {
      return res.status(403).json({ message: 'Not authorized to share this document' });
    }

    const token = generateRandomToken(24);
    const expiresAt = new Date(Date.now() + Math.min(168, Math.max(1, Number(expiresHours))) * 3600 * 1000);
    doc.shareTokens.push({
      token,
      targetHospital: String(targetHospital).trim(),
      sharedBy: req.user.name,
      expiresAt,
    });
    await doc.save();

    await Consent.updateMany(
      { patientId: doc.patientId },
      {
        $push: {
          accessHistory: {
            accessedBy: `${req.user.name} -> ${targetHospital}`,
            purpose: `Shared EHR ${doc.documentId}`,
            accessedAt: new Date(),
          },
        },
      }
    );

    return res.json({
      shareToken: token,
      shareUrl: `/api/ehr/shared/${token}`,
      targetHospital,
      expiresAt,
    });
  } catch (error) {
    return res.status(500).json({ message: error.message });
  }
};

// @desc    Access shared EHR document via time-limited token
// @route   GET /api/ehr/shared/:token
// @access  Public (Token-authenticated)
const accessSharedEhr = async (req, res) => {
  try {
    const doc = await EhrDocument.findOne({ 'shareTokens.token': req.params.token }).populate(
      'patientId',
      'patientId firstName lastName age gender bloodGroup'
    );
    if (!doc) return res.status(404).json({ message: 'Invalid or expired share token' });

    const entry = doc.shareTokens.find((t) => t.token === req.params.token);
    if (!entry || entry.expiresAt < new Date()) {
      return res.status(410).json({ message: 'Share link has expired' });
    }

    entry.accessCount += 1;
    await doc.save();

    return res.json({
      documentId: doc.documentId,
      title: doc.title,
      docType: doc.docType,
      summary: doc.summary,
      doctorName: doc.doctorName,
      department: doc.department,
      documentDate: doc.documentDate,
      patient: doc.patientId,
      authorizedFor: entry.targetHospital,
      accessCount: entry.accessCount,
    });
  } catch (error) {
    return res.status(500).json({ message: error.message });
  }
};

// @desc    Delete EHR document
// @route   DELETE /api/ehr/:id
// @access  Private (Admin)
const deleteEhrDocument = async (req, res) => {
  try {
    const doc = await EhrDocument.findByIdAndDelete(req.params.id);
    if (!doc) return res.status(404).json({ message: 'Document not found' });
    return res.json({ message: 'EHR document deleted' });
  } catch (error) {
    return res.status(500).json({ message: error.message });
  }
};

module.exports = {
  getEhrDocuments,
  createEhrDocument,
  shareEhrDocument,
  accessSharedEhr,
  deleteEhrDocument,
};
