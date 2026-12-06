const mongoose = require('mongoose');
const Medicine = require('../models/Medicine');
const Supplier = require('../models/Supplier');
const PurchaseOrder = require('../models/PurchaseOrder');
const DispenseRecord = require('../models/DispenseRecord');
const Patient = require('../models/Patient');
const Prescription = require('../models/Prescription');
const Invoice = require('../models/Invoice');
const Notification = require('../models/Notification');
const { generateUniqueId } = require('../utils/idGenerator');
const { buildSearchRegex } = require('../utils/regexHelper');
const { parsePagination, pickAllowedFields } = require('../utils/queryHelper');

const ALLOWED_MED_FIELDS = [
  'name',
  'genericName',
  'category',
  'batchNumber',
  'expiryDate',
  'stockQuantity',
  'reorderLevel',
  'unitPrice',
  'manufacturer',
  'supplierId',
  'interactions',
  'allergyTags',
];

const KNOWN_INTERACTION_PAIRS = [
  ['ibuprofen', 'losartan', 'NSAID + ARB interaction: may reduce antihypertensive efficacy and affect renal function.'],
  ['ibuprofen', 'amlodipine', 'Monitor blood pressure; NSAIDs can blunt antihypertensive response.'],
  ['metformin', 'contrast', 'Hold Metformin 48h around iodinated contrast studies (lactic acidosis risk).'],
  ['atorvastatin', 'amoxicillin', 'Low-moderate interaction; monitor liver enzymes if prolonged therapy.'],
  ['paracetamol', 'ibuprofen', 'Additive hepatorenal caution if high cumulative doses are taken.'],
];

// @desc    List pharmacy inventory with low-stock & expiry flags
// @route   GET /api/pharmacy/medicines
// @access  Private
const getMedicines = async (req, res) => {
  try {
    const { page, limit, skip } = parsePagination(req.query);
    const searchRegex = buildSearchRegex(req.query.search);
    const alertOnly = req.query.alertOnly === 'true';

    const query = {};
    if (searchRegex) {
      query.$or = [
        { medicineCode: searchRegex },
        { name: searchRegex },
        { genericName: searchRegex },
        { batchNumber: searchRegex },
      ];
    }

    const thirtyDaysOut = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000);
    const lowStockIdsAgg = await Medicine.aggregate([
      { $match: { $expr: { $lte: ['$stockQuantity', '$reorderLevel'] } } },
      { $project: { _id: 1 } },
    ]);
    const lowStockIds = lowStockIdsAgg.map((item) => item._id);

    if (alertOnly) {
      query.$or = [
        { _id: mongoose.trusted({ $in: lowStockIds }) },
        { expiryDate: mongoose.trusted({ $lte: thirtyDaysOut }) },
      ];
    }

    const [total, medicines, expiringSoonCount] = await Promise.all([
      Medicine.countDocuments(query),
      Medicine.find(query).populate('supplierId', 'name').sort({ expiryDate: 1 }).skip(skip).limit(limit),
      Medicine.countDocuments({ expiryDate: mongoose.trusted({ $lte: thirtyDaysOut }) }),
    ]);

    return res.json({
      medicines,
      page,
      pages: Math.ceil(total / limit) || 1,
      total,
      alerts: { lowStockCount: lowStockIds.length, expiringSoonCount },
    });
  } catch (error) {
    return res.status(500).json({ message: error.message });
  }
};

const createMedicine = async (req, res) => {
  try {
    const safeBody = pickAllowedFields(req.body, ALLOWED_MED_FIELDS);
    const medicineCode = await generateUniqueId(Medicine, 'medicineCode', 'MED');
    const med = await Medicine.create({ ...safeBody, medicineCode });
    return res.status(201).json(med);
  } catch (error) {
    return res.status(400).json({ message: error.message });
  }
};

const updateMedicine = async (req, res) => {
  try {
    const med = await Medicine.findById(req.params.id);
    if (!med) return res.status(404).json({ message: 'Medicine not found' });
    Object.assign(med, pickAllowedFields(req.body, ALLOWED_MED_FIELDS));
    await med.save();
    return res.json(med);
  } catch (error) {
    return res.status(400).json({ message: error.message });
  }
};

const getSuppliers = async (req, res) => {
  try {
    const suppliers = await Supplier.find().sort({ name: 1 });
    return res.json(suppliers);
  } catch (error) {
    return res.status(500).json({ message: error.message });
  }
};

const createSupplier = async (req, res) => {
  try {
    const supplierCode = await generateUniqueId(Supplier, 'supplierCode', 'SUP');
    const supplier = await Supplier.create({
      supplierCode,
      name: req.body.name,
      contactPerson: req.body.contactPerson || '',
      phone: req.body.phone,
      email: req.body.email || '',
      address: req.body.address || '',
      gstin: req.body.gstin || '',
    });
    return res.status(201).json(supplier);
  } catch (error) {
    return res.status(400).json({ message: error.message });
  }
};

const getPurchaseOrders = async (req, res) => {
  try {
    const orders = await PurchaseOrder.find().populate('supplierId', 'name supplierCode').sort({ createdAt: -1 });
    return res.json(orders);
  } catch (error) {
    return res.status(500).json({ message: error.message });
  }
};

const createPurchaseOrder = async (req, res) => {
  try {
    const { supplierId, items = [], expectedDate } = req.body;
    if (!supplierId || !Array.isArray(items) || items.length === 0) {
      return res.status(400).json({ message: 'supplierId and items are required' });
    }
    const poNumber = await generateUniqueId(PurchaseOrder, 'poNumber', 'PO');
    const totalCost = items.reduce((s, it) => s + Number(it.quantity) * Number(it.unitCost), 0);
    const po = await PurchaseOrder.create({ supplierId, items, totalCost, poNumber, expectedDate });
    return res.status(201).json(po);
  } catch (error) {
    return res.status(400).json({ message: error.message });
  }
};

const receivePurchaseOrder = async (req, res) => {
  try {
    const po = await PurchaseOrder.findById(req.params.id);
    if (!po) return res.status(404).json({ message: 'Purchase order not found' });
    if (po.status === 'Received') return res.status(400).json({ message: 'Purchase order already received' });

    for (const item of po.items) {
      if (item.medicineId) {
        await Medicine.findByIdAndUpdate(item.medicineId, { $inc: { stockQuantity: Number(item.quantity) || 0 } });
      }
    }
    po.status = 'Received';
    po.receivedDate = new Date();
    await po.save();
    return res.json(po);
  } catch (error) {
    return res.status(500).json({ message: error.message });
  }
};

async function detectInteractions(patientId, medicineName) {
  const warnings = [];
  const [patient, recentRx] = await Promise.all([
    Patient.findById(patientId),
    Prescription.find({ patientId }).sort({ prescribedDate: -1 }).limit(10),
  ]);

  const targetLower = String(medicineName).toLowerCase();
  if (patient?.allergies?.length) {
    for (const allergy of patient.allergies) {
      if (targetLower.includes(allergy.toLowerCase())) {
        warnings.push(`ALLERGY ALERT: Patient has documented allergy to "${allergy}".`);
      }
    }
  }

  const activeNames = recentRx.map((r) => r.medicineName.toLowerCase());
  for (const [drugA, drugB, msg] of KNOWN_INTERACTION_PAIRS) {
    if (
      (targetLower.includes(drugA) && activeNames.some((n) => n.includes(drugB))) ||
      (targetLower.includes(drugB) && activeNames.some((n) => n.includes(drugA)))
    ) {
      warnings.push(msg);
    }
  }
  return warnings;
}

// @desc    Dispense medicine, check interactions, decrement stock, and auto-create invoice
// @route   POST /api/pharmacy/dispense
// @access  Private (Admin / Doctor / Pharmacist)
const dispenseMedicine = async (req, res) => {
  try {
    const { patientId, medicineId, quantity = 1, prescriptionId, autoBill = true } = req.body;
    const qty = Math.max(1, Number(quantity));

    const med = await Medicine.findById(medicineId);
    if (!med) return res.status(404).json({ message: 'Medicine not found' });
    if (med.expiryDate && new Date(med.expiryDate) < new Date()) {
      return res.status(400).json({ message: `Batch ${med.batchNumber} of ${med.name} is expired!` });
    }
    if (med.stockQuantity < qty) {
      return res.status(400).json({ message: `Insufficient stock for ${med.name} (${med.stockQuantity} available)` });
    }

    const warnings = await detectInteractions(patientId, med.name);

    med.stockQuantity -= qty;
    await med.save();

    if (med.stockQuantity <= med.reorderLevel) {
      await Notification.create({
        title: `Low Stock Alert: ${med.name}`,
        message: `${med.name} (Batch ${med.batchNumber}) has ${med.stockQuantity} units remaining.`,
        type: 'Prescription',
        targetRole: 'pharmacist',
        priority: 'High',
      });
    }

    const totalAmount = qty * med.unitPrice;
    let linkedInvoiceId = null;

    if (autoBill) {
      const invoiceId = await generateUniqueId(Invoice, 'invoiceId', 'INV');
      const invoice = await Invoice.create({
        invoiceId,
        patientId,
        items: [
          {
            description: `${med.name} (Batch ${med.batchNumber})`,
            category: 'Pharmacy',
            quantity: qty,
            unitPrice: med.unitPrice,
            gstApplicable: true,
          },
        ],
        gstRate: 5,
        totalAmount,
        paidAmount: 0,
        notes: 'Auto-generated from Pharmacy Dispense',
      });
      linkedInvoiceId = invoice._id;
    }

    const dispenseId = await generateUniqueId(DispenseRecord, 'dispenseId', 'DSP');
    const record = await DispenseRecord.create({
      dispenseId,
      patientId,
      medicineId: med._id,
      medicineName: med.name,
      prescriptionId: prescriptionId || undefined,
      quantity: qty,
      unitPrice: med.unitPrice,
      totalAmount,
      invoiceId: linkedInvoiceId,
      dispensedBy: req.user.name,
      interactionWarnings: warnings,
    });

    return res.status(201).json({
      dispense: record,
      interactionWarnings: warnings,
      remainingStock: med.stockQuantity,
      invoiceCreated: Boolean(linkedInvoiceId),
    });
  } catch (error) {
    return res.status(400).json({ message: error.message });
  }
};

const getDispenseHistory = async (req, res) => {
  try {
    const records = await DispenseRecord.find()
      .populate('patientId', 'patientId firstName lastName')
      .sort({ dispensedAt: -1 })
      .limit(50);
    return res.json(records);
  } catch (error) {
    return res.status(500).json({ message: error.message });
  }
};

module.exports = {
  getMedicines,
  createMedicine,
  updateMedicine,
  getSuppliers,
  createSupplier,
  getPurchaseOrders,
  createPurchaseOrder,
  receivePurchaseOrder,
  dispenseMedicine,
  getDispenseHistory,
};
