const Invoice = require('../models/Invoice');
const Notification = require('../models/Notification');
const { generateUniqueId } = require('../utils/idGenerator');
const { buildSearchRegex } = require('../utils/regexHelper');
const { parsePagination, pickAllowedFields, getStringFilter } = require('../utils/queryHelper');
const { emitRealtimeEvent } = require('../realtime/socketServer');
const { generateRandomToken } = require('../utils/cryptoHelper');

const ALLOWED_INVOICE_FIELDS = [
  'patientId',
  'admissionId',
  'branchId',
  'items',
  'gstRate',
  'paidAmount',
  'refundAmount',
  'refundReason',
  'status',
  'paymentMethod',
  'paymentGatewayRef',
  'insuranceClaim',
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
        { 'insuranceClaim.policyNumber': searchRegex },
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
            totalGst: { $sum: '$gstAmount' },
            totalRefunded: { $sum: '$refundAmount' },
            count: { $sum: 1 },
          },
        },
      ]),
    ]);

    const summary = summaryAgg[0] || {
      totalBilled: 0,
      totalCollected: 0,
      totalGst: 0,
      totalRefunded: 0,
      count: 0,
    };

    return res.json({
      invoices,
      page,
      pages: Math.ceil(total / limit) || 1,
      total,
      summary: {
        totalBilled: summary.totalBilled || 0,
        totalCollected: summary.totalCollected || 0,
        totalGst: summary.totalGst || 0,
        totalRefunded: summary.totalRefunded || 0,
        outstanding: Math.max(0, (summary.totalBilled || 0) - (summary.totalCollected || 0)),
      },
    });
  } catch (error) {
    return res.status(500).json({ message: error.message });
  }
};

// @desc    Create GST-compliant invoice (with optional insurance claim)
// @route   POST /api/billing
// @access  Private (Admin / Doctor)
const createInvoice = async (req, res) => {
  try {
    const safeBody = pickAllowedFields(req.body, ALLOWED_INVOICE_FIELDS);
    const invoiceId = await generateUniqueId(Invoice, 'invoiceId', 'INV');

    const invoice = new Invoice({
      ...safeBody,
      invoiceId,
      gstRate: Number(safeBody.gstRate) || 0,
      totalAmount: 0,
      paidAmount: Number(safeBody.paidAmount) || 0,
      issuedDate: safeBody.issuedDate || new Date(),
    });

    const created = await invoice.save();
    emitRealtimeEvent('billing:transaction', {
      invoiceId: created.invoiceId,
      totalAmount: created.totalAmount,
      status: created.status,
    });

    return res.status(201).json(created);
  } catch (error) {
    return res.status(400).json({ message: error.message });
  }
};

// @desc    Update invoice / process payment gateway / insurance claim / refund
// @route   PUT /api/billing/:id
// @access  Private (Admin / Doctor / Patient payment)
const updateInvoice = async (req, res) => {
  try {
    const invoice = await Invoice.findById(req.params.id);
    if (!invoice) {
      return res.status(404).json({ message: 'Invoice not found' });
    }

    if (req.user.role === 'patient') {
      if (!req.user.patientId || invoice.patientId.toString() !== req.user.patientId.toString()) {
        return res.status(403).json({ message: 'Not authorized to pay this invoice' });
      }
      // Allow patient to settle their own invoice via gateway simulation
      if (req.body.payOnline) {
        invoice.paidAmount = invoice.totalAmount;
        invoice.paymentMethod = 'Gateway';
        invoice.paymentGatewayRef = `PG-${generateRandomToken(6).toUpperCase()}`;
        const updated = await invoice.save();
        emitRealtimeEvent('billing:transaction', {
          invoiceId: updated.invoiceId,
          totalAmount: updated.totalAmount,
          status: updated.status,
        });
        return res.json(updated);
      }
      return res.status(403).json({ message: 'Patients can only submit online payments' });
    }

    const safeUpdates = pickAllowedFields(req.body, ALLOWED_INVOICE_FIELDS);
    Object.assign(invoice, safeUpdates);
    if (safeUpdates.paymentMethod === 'Gateway' && !invoice.paymentGatewayRef) {
      invoice.paymentGatewayRef = `PG-${generateRandomToken(6).toUpperCase()}`;
    }

    const updated = await invoice.save();

    if (updated.refundAmount > 0) {
      await Notification.create({
        title: `Refund Processed (${updated.invoiceId})`,
        message: `Refund of ₹${updated.refundAmount} processed for invoice ${updated.invoiceId}.`,
        type: 'Billing',
        priority: 'Normal',
      });
    }

    emitRealtimeEvent('billing:transaction', {
      invoiceId: updated.invoiceId,
      totalAmount: updated.totalAmount,
      status: updated.status,
    });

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
