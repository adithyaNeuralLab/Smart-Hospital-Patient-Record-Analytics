const Invoice = require('../models/Invoice');
const { generateUniqueId } = require('../utils/idGenerator');
const { buildSearchRegex } = require('../utils/regexHelper');
const { parsePagination, pickAllowedFields, getStringFilter } = require('../utils/queryHelper');

const ALLOWED_INVOICE_FIELDS = [
  'patientId',
  'admissionId',
  'items',
  'paidAmount',
  'status',
  'paymentMethod',
  'issuedDate',
  'dueDate',
  'notes',
];

// @desc    Get invoices with pagination & filters
// @route   GET /api/billing
// @access  Private
const getInvoices = async (req, res) => {
  try {
    const { page, limit, skip } = parsePagination(req.query);
    const searchRegex = buildSearchRegex(req.query.search);
    const status = getStringFilter(req.query.status);
    const paymentMethod = getStringFilter(req.query.paymentMethod);

    const query = {};

    if (req.user.role === 'patient') {
      if (!req.user.patientId) return res.json({ invoices: [], page: 1, pages: 1, total: 0, summary: {} });
      query.patientId = req.user.patientId;
    }

    if (status) query.status = status;
    if (paymentMethod) query.paymentMethod = paymentMethod;

    if (searchRegex) {
      query.$or = [
        { invoiceId: searchRegex },
        { notes: searchRegex },
      ];
    }

    const [total, invoices, summaryAgg] = await Promise.all([
      Invoice.countDocuments(query),
      Invoice.find(query)
        .populate('patientId', 'patientId firstName lastName phone insuranceType')
        .sort({ issuedDate: -1 })
        .skip(skip)
        .limit(limit),
      Invoice.aggregate([
        { $match: req.user.role === 'patient' && req.user.patientId ? { patientId: req.user.patientId } : {} },
        {
          $group: {
            _id: null,
            totalBilled: { $sum: '$totalAmount' },
            totalCollected: { $sum: '$paidAmount' },
            count: { $sum: 1 },
          },
        },
      ]),
    ]);

    const summary = summaryAgg[0] || { totalBilled: 0, totalCollected: 0, count: 0 };

    return res.json({
      invoices,
      page,
      pages: Math.ceil(total / limit) || 1,
      total,
      summary: {
        totalBilled: summary.totalBilled || 0,
        totalCollected: summary.totalCollected || 0,
        outstanding: Math.max(0, (summary.totalBilled || 0) - (summary.totalCollected || 0)),
      },
    });
  } catch (error) {
    return res.status(500).json({ message: error.message });
  }
};

// @desc    Create invoice
// @route   POST /api/billing
// @access  Private (Admin / Doctor)
const createInvoice = async (req, res) => {
  try {
    const safeBody = pickAllowedFields(req.body, ALLOWED_INVOICE_FIELDS);
    const invoiceId = await generateUniqueId(Invoice, 'invoiceId', 'INV');

    const totalAmount = (safeBody.items || []).reduce(
      (sum, item) => sum + (Number(item.quantity) || 1) * (Number(item.unitPrice) || 0),
      0
    );

    const invoice = new Invoice({
      ...safeBody,
      invoiceId,
      totalAmount,
      paidAmount: Number(safeBody.paidAmount) || 0,
      issuedDate: safeBody.issuedDate || new Date(),
    });

    const created = await invoice.save();
    return res.status(201).json(created);
  } catch (error) {
    return res.status(400).json({ message: error.message });
  }
};

// @desc    Update invoice / record payment
// @route   PUT /api/billing/:id
// @access  Private (Admin / Doctor)
const updateInvoice = async (req, res) => {
  try {
    const invoice = await Invoice.findById(req.params.id);
    if (!invoice) {
      return res.status(404).json({ message: 'Invoice not found' });
    }

    const safeUpdates = pickAllowedFields(req.body, ALLOWED_INVOICE_FIELDS);
    Object.assign(invoice, safeUpdates);
    const updated = await invoice.save();
    return res.json(updated);
  } catch (error) {
    return res.status(400).json({ message: error.message });
  }
};

// @desc    Delete invoice
// @route   DELETE /api/billing/:id
// @access  Private (Admin)
const deleteInvoice = async (req, res) => {
  try {
    const invoice = await Invoice.findByIdAndDelete(req.params.id);
    if (!invoice) {
      return res.status(404).json({ message: 'Invoice not found' });
    }
    return res.json({ message: 'Invoice deleted successfully' });
  } catch (error) {
    return res.status(500).json({ message: error.message });
  }
};

module.exports = {
  getInvoices,
  createInvoice,
  updateInvoice,
  deleteInvoice,
};
