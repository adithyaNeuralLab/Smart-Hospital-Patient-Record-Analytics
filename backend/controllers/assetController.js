const Asset = require('../models/Asset');
const { generateUniqueId } = require('../utils/idGenerator');
const { buildSearchRegex } = require('../utils/regexHelper');
const { getStringFilter } = require('../utils/queryHelper');

const getAssets = async (req, res) => {
  try {
    const category = getStringFilter(req.query.category);
    const status = getStringFilter(req.query.status);
    const searchRegex = buildSearchRegex(req.query.search);

    const query = {};
    if (category) query.category = category;
    if (status) query.status = status;
    if (searchRegex) {
      query.$or = [{ assetCode: searchRegex }, { name: searchRegex }, { vendorName: searchRegex }];
    }

    const assets = await Asset.find(query).sort({ createdAt: -1 });
    return res.json(assets);
  } catch (error) {
    return res.status(500).json({ message: error.message });
  }
};

const createAsset = async (req, res) => {
  try {
    const assetCode = await generateUniqueId(Asset, 'assetCode', 'AST');
    const asset = await Asset.create({
      assetCode,
      name: req.body.name,
      category: req.body.category || 'Monitoring',
      department: req.body.department || 'General Medicine',
      serialNumber: req.body.serialNumber || '',
      vendorName: req.body.vendorName || '',
      vendorContact: req.body.vendorContact || '',
      quantity: Number(req.body.quantity) || 1,
      minThreshold: Number(req.body.minThreshold) || 1,
      procurementCost: Number(req.body.procurementCost) || 0,
      nextMaintenanceDate: req.body.nextMaintenanceDate || undefined,
      status: req.body.status || 'Operational',
    });
    return res.status(201).json(asset);
  } catch (error) {
    return res.status(400).json({ message: error.message });
  }
};

const logMaintenance = async (req, res) => {
  try {
    const asset = await Asset.findById(req.params.id);
    if (!asset) return res.status(404).json({ message: 'Asset not found' });

    asset.maintenanceLogs.unshift({
      date: new Date(),
      notes: req.body.notes || 'Routine calibration & preventive check',
      cost: Number(req.body.cost) || 0,
      technician: req.body.technician || req.user.name,
    });
    if (req.body.status) asset.status = req.body.status;
    if (req.body.nextMaintenanceDate) asset.nextMaintenanceDate = req.body.nextMaintenanceDate;
    await asset.save();
    return res.json(asset);
  } catch (error) {
    return res.status(400).json({ message: error.message });
  }
};

module.exports = { getAssets, createAsset, logMaintenance };
