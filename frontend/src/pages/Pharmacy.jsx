import React, { useEffect, useState } from 'react';
import { Pill, AlertTriangle, Plus, ShoppingCart, CheckCircle2, ShieldAlert } from 'lucide-react';
import {
  createMedicineApi,
  createPurchaseOrderApi,
  createSupplierApi,
  dispenseMedicineApi,
  getDispenseHistoryApi,
  getMedicinesApi,
  getPurchaseOrdersApi,
  getSuppliersApi,
  receivePurchaseOrderApi,
} from '../services/api';
import { useToast } from '../context/ToastContext';
import PatientSelector from '../components/PatientSelector';
import Modal from '../components/Modal';

const Pharmacy = () => {
  const { showToast } = useToast();
  const [tab, setTab] = useState('inventory');
  const [medicines, setMedicines] = useState([]);
  const [alerts, setAlerts] = useState({ lowStockCount: 0, expiringSoonCount: 0 });
  const [suppliers, setSuppliers] = useState([]);
  const [purchaseOrders, setPurchaseOrders] = useState([]);
  const [dispenseHistory, setDispenseHistory] = useState([]);
  const [alertOnly, setAlertOnly] = useState(false);

  // Dispense form
  const [dispenseForm, setDispenseForm] = useState({ patientId: '', medicineId: '', quantity: 2, autoBill: true });
  const [dispenseResult, setDispenseResult] = useState(null);

  // Add Medicine Modal
  const [addMedOpen, setAddMedOpen] = useState(false);
  const [medForm, setMedForm] = useState({
    name: '',
    genericName: '',
    category: 'Tablet',
    batchNumber: '',
    expiryDate: '2027-08-31',
    stockQuantity: 100,
    reorderLevel: 25,
    unitPrice: 40,
  });

  // Add Supplier / PO state
  const [supForm, setSupForm] = useState({ name: '', contactPerson: '', phone: '', gstin: '' });
  const [poForm, setPoForm] = useState({ supplierId: '', medicineId: '', quantity: 100, unitCost: 30 });

  const loadAll = async () => {
    try {
      const [mRes, sRes, poRes, dRes] = await Promise.all([
        getMedicinesApi({ alertOnly, limit: 100 }),
        getSuppliersApi(),
        getPurchaseOrdersApi(),
        getDispenseHistoryApi(),
      ]);
      const meds = mRes.data?.medicines || [];
      setMedicines(meds);
      setAlerts(mRes.data?.alerts || { lowStockCount: 0, expiringSoonCount: 0 });
      setSuppliers(sRes.data || []);
      setPurchaseOrders(poRes.data || []);
      setDispenseHistory(dRes.data || []);
      if (!dispenseForm.medicineId && meds.length) {
        setDispenseForm((prev) => ({ ...prev, medicineId: meds[0]._id }));
      }
      if (!poForm.supplierId && sRes.data?.length) {
        setPoForm((prev) => ({ ...prev, supplierId: sRes.data[0]._id }));
      }
      if (!poForm.medicineId && meds.length) {
        setPoForm((prev) => ({ ...prev, medicineId: meds[0]._id }));
      }
    } catch (err) {
      showToast(err.response?.data?.message || 'Failed to load pharmacy data', 'error');
    }
  };

  useEffect(() => {
    loadAll();
  }, [alertOnly]);

  const handleCreateMedicine = async (e) => {
    e.preventDefault();
    try {
      await createMedicineApi(medForm);
      showToast('Medicine batch added to inventory', 'success');
      setAddMedOpen(false);
      loadAll();
    } catch (err) {
      showToast(err.response?.data?.message || 'Failed to add medicine', 'error');
    }
  };

  const handleDispense = async (e) => {
    e.preventDefault();
    try {
      const res = await dispenseMedicineApi(dispenseForm);
      setDispenseResult(res.data);
      showToast(`Dispensed cleanly (${res.data.interactionWarnings?.length || 0} warning(s))`, 'success');
      loadAll();
    } catch (err) {
      showToast(err.response?.data?.message || 'Dispense failed', 'error');
    }
  };

  const handleCreateSupplier = async (e) => {
    e.preventDefault();
    try {
      await createSupplierApi(supForm);
      showToast('Supplier added', 'success');
      setSupForm({ name: '', contactPerson: '', phone: '', gstin: '' });
      loadAll();
    } catch (err) {
      showToast(err.response?.data?.message || 'Failed to add supplier', 'error');
    }
  };

  const handleCreatePo = async (e) => {
    e.preventDefault();
    const med = medicines.find((m) => m._id === poForm.medicineId);
    try {
      await createPurchaseOrderApi({
        supplierId: poForm.supplierId,
        items: [
          {
            medicineId: poForm.medicineId,
            medicineName: med?.name || 'Medicine Batch',
            quantity: Number(poForm.quantity),
            unitCost: Number(poForm.unitCost),
          },
        ],
      });
      showToast('Purchase order submitted', 'success');
      loadAll();
    } catch (err) {
      showToast(err.response?.data?.message || 'PO failed', 'error');
    }
  };

  const handleReceivePo = async (id) => {
    try {
      await receivePurchaseOrderApi(id);
      showToast('PO received & stock incremented automatically', 'success');
      loadAll();
    } catch (err) {
      showToast(err.response?.data?.message || 'Receive failed', 'error');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white flex items-center gap-2">
            <Pill className="h-6 w-6 text-sky-600 dark:text-sky-400" aria-hidden="true" />
            Pharmacy Inventory, Dispensing & Procurement
          </h1>
          <p className="text-xs text-slate-500 mt-1">
            Batch/expiry monitoring, drug-interaction & allergy screening, supplier POs, and automated GST billing.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setAddMedOpen(true)}
          className="inline-flex items-center gap-1.5 rounded-xl bg-sky-600 px-4 py-2 text-xs font-bold text-white hover:bg-sky-500"
        >
          <Plus className="h-4 w-4" aria-hidden="true" /> Add Medicine Batch
        </button>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4">
          <div className="text-xs text-slate-500">Catalog Batches</div>
          <div className="text-2xl font-bold mt-1">{medicines.length}</div>
        </div>
        <div className="rounded-2xl border border-amber-500/30 bg-amber-50/50 dark:bg-amber-950/20 p-4">
          <div className="text-xs text-amber-700 dark:text-amber-300 font-semibold">Low Stock Alerts</div>
          <div className="text-2xl font-bold text-amber-600 mt-1">{alerts.lowStockCount}</div>
        </div>
        <div className="rounded-2xl border border-rose-500/30 bg-rose-50/50 dark:bg-rose-950/20 p-4">
          <div className="text-xs text-rose-700 dark:text-rose-300 font-semibold">Expiring Within 30 Days</div>
          <div className="text-2xl font-bold text-rose-600 mt-1">{alerts.expiringSoonCount}</div>
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 p-1 text-xs font-semibold">
          {[
            { id: 'inventory', label: 'Medicine Inventory' },
            { id: 'dispense', label: 'Dispense & Safety Check' },
            { id: 'procurement', label: 'Suppliers & Purchase Orders' },
          ].map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id)}
              className={`px-3.5 py-1.5 rounded-lg ${tab === t.id ? 'bg-sky-600 text-white' : 'text-slate-600 dark:text-slate-300'}`}
            >
              {t.label}
            </button>
          ))}
        </div>

        {tab === 'inventory' && (
          <label className="inline-flex items-center gap-2 text-xs font-medium cursor-pointer">
            <input type="checkbox" checked={alertOnly} onChange={(e) => setAlertOnly(e.target.checked)} />
            Show Low-Stock / Expiring Only
          </label>
        )}
      </div>

      {tab === 'inventory' && (
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-sm">
          <div className="table-wrapper">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/60 text-slate-500 uppercase text-[11px]">
                <tr>
                  <th className="px-4 py-3">Code</th>
                  <th className="px-4 py-3">Medicine</th>
                  <th className="px-4 py-3">Batch #</th>
                  <th className="px-4 py-3">Expiry</th>
                  <th className="px-4 py-3">Stock</th>
                  <th className="px-4 py-3">Unit Price</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                {medicines.map((m) => {
                  const isLow = m.stockQuantity <= m.reorderLevel;
                  return (
                    <tr key={m._id} className="hover:bg-slate-50 dark:hover:bg-slate-800/40">
                      <td className="px-4 py-3 font-mono text-sky-600">{m.medicineCode}</td>
                      <td className="px-4 py-3">
                        <div className="font-semibold text-slate-900 dark:text-white">{m.name}</div>
                        <div className="text-[11px] text-slate-500">{m.genericName} · {m.category}</div>
                      </td>
                      <td className="px-4 py-3 font-mono">{m.batchNumber}</td>
                      <td className="px-4 py-3">{m.expiryDate ? new Date(m.expiryDate).toLocaleDateString() : '—'}</td>
                      <td className="px-4 py-3">
                        <span className={`font-bold ${isLow ? 'text-rose-600' : 'text-emerald-600'}`}>
                          {m.stockQuantity}
                        </span>
                        <span className="text-slate-400"> / min {m.reorderLevel}</span>
                      </td>
                      <td className="px-4 py-3 font-semibold">₹{m.unitPrice}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {tab === 'dispense' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <form
            onSubmit={handleDispense}
            className="lg:col-span-5 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-4 text-xs"
          >
            <h2 className="text-sm font-bold flex items-center gap-2">
              <ShoppingCart className="h-4 w-4 text-sky-500" aria-hidden="true" /> Dispense Medicine + Auto-Bill
            </h2>
            <PatientSelector
              value={dispenseForm.patientId}
              onChange={(val) => setDispenseForm({ ...dispenseForm, patientId: val })}
            />
            <div>
              <label htmlFor="disp-med" className="block font-medium mb-1">Select Medicine Batch</label>
              <select
                id="disp-med"
                value={dispenseForm.medicineId}
                onChange={(e) => setDispenseForm({ ...dispenseForm, medicineId: e.target.value })}
                className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2"
              >
                {medicines.map((m) => (
                  <option key={m._id} value={m._id}>
                    {m.name} (Batch {m.batchNumber} · Stock {m.stockQuantity} · ₹{m.unitPrice})
                  </option>
                ))}
              </select>
            </div>
            <div className="grid grid-cols-2 gap-3 items-center">
              <div>
                <label htmlFor="disp-qty" className="block font-medium mb-1">Quantity</label>
                <input
                  id="disp-qty"
                  type="number"
                  min={1}
                  value={dispenseForm.quantity}
                  onChange={(e) => setDispenseForm({ ...dispenseForm, quantity: e.target.value })}
                  className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2"
                />
              </div>
              <label className="flex items-center gap-2 pt-5 cursor-pointer">
                <input
                  type="checkbox"
                  checked={dispenseForm.autoBill}
                  onChange={(e) => setDispenseForm({ ...dispenseForm, autoBill: e.target.checked })}
                />
                Generate GST Invoice
              </label>
            </div>
            <button type="submit" className="w-full rounded-xl bg-sky-600 py-2.5 font-bold text-white hover:bg-sky-500">
              Verify Interactions & Dispense
            </button>
          </form>

          <div className="lg:col-span-7 space-y-4">
            {dispenseResult && (
              <div className="rounded-2xl border border-emerald-500/30 bg-white dark:bg-slate-900 p-4 space-y-2 text-xs">
                <div className="font-bold text-emerald-600 flex items-center gap-1.5">
                  <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                  Dispensed {dispenseResult.dispense?.dispenseId} · Total ₹{dispenseResult.dispense?.totalAmount}
                  {dispenseResult.invoiceCreated && ` · Auto GST Invoice Generated`}
                </div>
                {dispenseResult.interactionWarnings?.length > 0 && (
                  <div className="rounded-xl border border-amber-500/40 bg-amber-50 dark:bg-amber-950/30 p-3 text-amber-800 dark:text-amber-200 space-y-1">
                    <div className="font-bold flex items-center gap-1.5">
                      <ShieldAlert className="h-4 w-4" aria-hidden="true" /> Drug Interaction / Allergy Warnings
                    </div>
                    {dispenseResult.interactionWarnings.map((w, i) => (
                      <div key={i}>• {w}</div>
                    ))}
                  </div>
                )}
              </div>
            )}

            <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 text-xs">
              <h3 className="font-bold mb-3">Recent Dispense Audit Log</h3>
              <div className="space-y-2 max-h-72 overflow-y-auto">
                {dispenseHistory.map((d) => (
                  <div key={d._id} className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-2">
                    <div>
                      <span className="font-mono text-sky-600">{d.dispenseId}</span> · {d.medicineName} × {d.quantity}
                      {d.interactionWarnings?.length > 0 && (
                        <span className="ml-2 inline-flex items-center gap-0.5 text-amber-600">
                          <AlertTriangle className="h-3 w-3" aria-hidden="true" /> {d.interactionWarnings.length} warning(s)
                        </span>
                      )}
                    </div>
                    <span className="font-semibold">₹{d.totalAmount}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {tab === 'procurement' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 text-xs">
          <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-4">
            <h2 className="text-sm font-bold">Suppliers Directory</h2>
            <form onSubmit={handleCreateSupplier} className="grid grid-cols-2 gap-2">
              <input
                required
                placeholder="Supplier Name"
                value={supForm.name}
                onChange={(e) => setSupForm({ ...supForm, name: e.target.value })}
                className="rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-1.5"
              />
              <input
                placeholder="Contact Person"
                value={supForm.contactPerson}
                onChange={(e) => setSupForm({ ...supForm, contactPerson: e.target.value })}
                className="rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-1.5"
              />
              <input
                required
                placeholder="Phone *"
                value={supForm.phone}
                onChange={(e) => setSupForm({ ...supForm, phone: e.target.value })}
                className="rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-1.5"
              />
              <button type="submit" className="rounded-lg bg-sky-600 text-white font-semibold py-1.5">
                + Add Supplier
              </button>
            </form>
            <div className="space-y-2">
              {suppliers.map((s) => (
                <div key={s._id} className="rounded-xl border border-slate-200 dark:border-slate-800 p-3 flex justify-between">
                  <div>
                    <div className="font-bold">{s.name}</div>
                    <div className="text-slate-500">{s.supplierCode} · GSTIN: {s.gstin || 'N/A'}</div>
                  </div>
                  <span className="text-slate-500">{s.phone}</span>
                </div>
              ))}
            </div>
          </div>

          <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-4">
            <h2 className="text-sm font-bold">Purchase Orders (Auto-Restock on Receipt)</h2>
            <form onSubmit={handleCreatePo} className="grid grid-cols-2 gap-2">
              <select
                value={poForm.supplierId}
                onChange={(e) => setPoForm({ ...poForm, supplierId: e.target.value })}
                className="rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-2 py-1.5"
              >
                {suppliers.map((s) => (
                  <option key={s._id} value={s._id}>{s.name}</option>
                ))}
              </select>
              <select
                value={poForm.medicineId}
                onChange={(e) => setPoForm({ ...poForm, medicineId: e.target.value })}
                className="rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-2 py-1.5"
              >
                {medicines.map((m) => (
                  <option key={m._id} value={m._id}>{m.name}</option>
                ))}
              </select>
              <input
                type="number"
                min={1}
                placeholder="Qty"
                value={poForm.quantity}
                onChange={(e) => setPoForm({ ...poForm, quantity: e.target.value })}
                className="rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-1.5"
              />
              <button type="submit" className="rounded-lg bg-sky-600 text-white font-semibold py-1.5">
                Create PO
              </button>
            </form>
            <div className="space-y-2 max-h-64 overflow-y-auto">
              {purchaseOrders.map((po) => (
                <div key={po._id} className="rounded-xl border border-slate-200 dark:border-slate-800 p-3 flex items-center justify-between">
                  <div>
                    <div className="font-mono font-bold text-sky-600">{po.poNumber} · {po.status}</div>
                    <div className="text-slate-500">₹{po.totalCost}</div>
                  </div>
                  {po.status !== 'Received' && (
                    <button
                      type="button"
                      onClick={() => handleReceivePo(po._id)}
                      className="rounded-lg bg-emerald-600 px-3 py-1 font-semibold text-white"
                    >
                      Mark Received
                    </button>
                  )}
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      <Modal isOpen={addMedOpen} onClose={() => setAddMedOpen(false)} title="Add Medicine Batch">
        <form onSubmit={handleCreateMedicine} className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
          <input
            required
            placeholder="Medicine Name *"
            value={medForm.name}
            onChange={(e) => setMedForm({ ...medForm, name: e.target.value })}
            className="rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2"
          />
          <input
            placeholder="Generic Name"
            value={medForm.genericName}
            onChange={(e) => setMedForm({ ...medForm, genericName: e.target.value })}
            className="rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2"
          />
          <input
            required
            placeholder="Batch Number *"
            value={medForm.batchNumber}
            onChange={(e) => setMedForm({ ...medForm, batchNumber: e.target.value })}
            className="rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2"
          />
          <input
            required
            type="date"
            value={medForm.expiryDate}
            onChange={(e) => setMedForm({ ...medForm, expiryDate: e.target.value })}
            className="rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2"
          />
          <input
            type="number"
            placeholder="Stock Quantity"
            value={medForm.stockQuantity}
            onChange={(e) => setMedForm({ ...medForm, stockQuantity: Number(e.target.value) })}
            className="rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2"
          />
          <input
            type="number"
            placeholder="Unit Price (₹)"
            value={medForm.unitPrice}
            onChange={(e) => setMedForm({ ...medForm, unitPrice: Number(e.target.value) })}
            className="rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2"
          />
          <div className="sm:col-span-2 flex justify-end gap-2 mt-2">
            <button type="button" onClick={() => setAddMedOpen(false)} className="rounded-xl border border-slate-300 px-4 py-2">
              Cancel
            </button>
            <button type="submit" className="rounded-xl bg-sky-600 px-4 py-2 font-bold text-white">
              Save Medicine Batch
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
};

export default Pharmacy;
