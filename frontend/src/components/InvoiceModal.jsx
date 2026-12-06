import React, { useState, useEffect, useId } from 'react';
import Modal from './Modal';
import PatientSelector from './PatientSelector';
import { createInvoiceApi, updateInvoiceApi } from '../services/api';
import { useToast } from '../context/ToastContext';
import { INVOICE_CATEGORIES, PAYMENT_METHODS } from '../constants/hospitalData';
import { formatCurrency } from '../utils/formatters';
import { Plus, Trash2 } from 'lucide-react';

const InvoiceModal = ({ isOpen, onClose, invoice, patientId: initialPatientId, onSuccess }) => {
  const { showToast } = useToast();
  const baseId = useId();
  const [selectedPatientId, setSelectedPatientId] = useState(initialPatientId || '');
  const [items, setItems] = useState([
    { description: 'General Consultation Fee', category: 'Consultation', quantity: 1, unitPrice: 600 },
  ]);
  const [paidAmount, setPaidAmount] = useState('0');
  const [paymentMethod, setPaymentMethod] = useState('UPI');
  const [notes, setNotes] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (initialPatientId) setSelectedPatientId(initialPatientId);
  }, [initialPatientId]);

  useEffect(() => {
    setError('');
    if (invoice) {
      setSelectedPatientId(invoice.patientId?._id || invoice.patientId || initialPatientId || '');
      setItems(
        invoice.items?.length
          ? invoice.items
          : [{ description: 'Consultation Fee', category: 'Consultation', quantity: 1, unitPrice: 500 }]
      );
      setPaidAmount(String(invoice.paidAmount ?? 0));
      setPaymentMethod(invoice.paymentMethod || 'Cash');
      setNotes(invoice.notes || '');
    } else {
      setItems([{ description: 'General Consultation Fee', category: 'Consultation', quantity: 1, unitPrice: 600 }]);
      setPaidAmount('0');
      setPaymentMethod('UPI');
      setNotes('');
    }
  }, [invoice, isOpen, initialPatientId]);

  const totalAmount = items.reduce(
    (sum, item) => sum + (Number(item.quantity) || 1) * (Number(item.unitPrice) || 0),
    0
  );

  const updateItem = (idx, field, value) => {
    setItems((prev) => prev.map((it, i) => (i === idx ? { ...it, [field]: value } : it)));
  };

  const addItem = () => {
    setItems((prev) => [...prev, { description: '', category: 'Laboratory', quantity: 1, unitPrice: 0 }]);
  };

  const removeItem = (idx) => {
    if (items.length <= 1) return;
    setItems((prev) => prev.filter((_, i) => i !== idx));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!selectedPatientId) {
      setError('Please select a patient');
      return;
    }

    setLoading(true);
    setError('');
    try {
      const payload = {
        patientId: selectedPatientId,
        items: items.map((it) => ({
          description: it.description.trim(),
          category: it.category,
          quantity: Number(it.quantity) || 1,
          unitPrice: Number(it.unitPrice) || 0,
        })),
        paidAmount: Number(paidAmount) || 0,
        paymentMethod,
        notes,
      };

      if (invoice) {
        await updateInvoiceApi(invoice._id, payload);
        showToast('Invoice updated successfully!', 'success');
      } else {
        await createInvoiceApi(payload);
        showToast('Invoice generated successfully!', 'success');
      }
      setLoading(false);
      onSuccess();
      onClose();
    } catch (err) {
      setLoading(false);
      setError(err.response?.data?.message || 'Failed to save invoice');
    }
  };

  return (
    <Modal isOpen={isOpen} onClose={onClose} title={invoice ? `Edit Invoice (${invoice.invoiceId})` : 'Generate Hospital Invoice'}>
      {error && (
        <div role="alert" className="mb-4 rounded-lg bg-rose-50 dark:bg-rose-950/60 p-3 text-xs font-semibold text-rose-600 dark:text-rose-300 border border-rose-200 dark:border-rose-800">
          {error}
        </div>
      )}
      <form onSubmit={handleSubmit} className="space-y-4">
        {!initialPatientId && (
          <PatientSelector value={selectedPatientId} onChange={setSelectedPatientId} />
        )}

        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-700 dark:text-slate-200">Billing Line Items</span>
            <button
              type="button"
              onClick={addItem}
              className="inline-flex items-center gap-1 rounded-lg bg-slate-100 dark:bg-slate-800 px-2.5 py-1 text-[11px] font-semibold text-hospital-700 dark:text-hospital-300 hover:bg-hospital-50"
            >
              <Plus className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Add Charge</span>
            </button>
          </div>

          <div className="space-y-2">
            {items.map((item, idx) => (
              <div key={idx} className="grid grid-cols-12 gap-2 items-center rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-800/40 p-2">
                <input
                  type="text"
                  required
                  aria-label={`Item ${idx + 1} description`}
                  placeholder="Service description"
                  value={item.description}
                  onChange={(e) => updateItem(idx, 'description', e.target.value)}
                  className="col-span-5 rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-2 py-1.5 text-xs"
                />
                <select
                  aria-label={`Item ${idx + 1} category`}
                  value={item.category}
                  onChange={(e) => updateItem(idx, 'category', e.target.value)}
                  className="col-span-3 rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-2 py-1.5 text-xs"
                >
                  {INVOICE_CATEGORIES.map((c) => (
                    <option key={c} value={c}>{c}</option>
                  ))}
                </select>
                <input
                  type="number"
                  min={1}
                  aria-label={`Item ${idx + 1} quantity`}
                  value={item.quantity}
                  onChange={(e) => updateItem(idx, 'quantity', e.target.value)}
                  className="col-span-1 rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-1.5 py-1.5 text-xs text-center"
                />
                <input
                  type="number"
                  min={0}
                  required
                  aria-label={`Item ${idx + 1} unit price`}
                  value={item.unitPrice}
                  onChange={(e) => updateItem(idx, 'unitPrice', e.target.value)}
                  className="col-span-2 rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-2 py-1.5 text-xs"
                />
                <button
                  type="button"
                  onClick={() => removeItem(idx)}
                  disabled={items.length <= 1}
                  aria-label={`Remove line item ${idx + 1}`}
                  className="col-span-1 flex justify-center text-slate-400 hover:text-rose-600 disabled:opacity-30"
                >
                  <Trash2 className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/60 p-3">
          <div>
            <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400">Computed Total</p>
            <p className="text-lg font-extrabold text-slate-900 dark:text-white">{formatCurrency(totalAmount)}</p>
          </div>
          <div>
            <label htmlFor={`${baseId}-paid`} className="block text-[11px] font-semibold text-slate-600 dark:text-slate-300 mb-1">
              Paid Amount (₹)
            </label>
            <input
              id={`${baseId}-paid`}
              type="number"
              min={0}
              value={paidAmount}
              onChange={(e) => setPaidAmount(e.target.value)}
              className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-2.5 py-1.5 text-xs"
            />
          </div>
          <div>
            <label htmlFor={`${baseId}-method`} className="block text-[11px] font-semibold text-slate-600 dark:text-slate-300 mb-1">
              Payment Method
            </label>
            <select
              id={`${baseId}-method`}
              value={paymentMethod}
              onChange={(e) => setPaymentMethod(e.target.value)}
              className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-2.5 py-1.5 text-xs"
            >
              {PAYMENT_METHODS.map((m) => (
                <option key={m} value={m}>{m}</option>
              ))}
            </select>
          </div>
        </div>

        <div>
          <label htmlFor={`${baseId}-notes`} className="block text-xs font-semibold text-slate-700 dark:text-slate-200 mb-1">
            Billing Notes
          </label>
          <input
            id={`${baseId}-notes`}
            type="text"
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="Optional insurance claim reference or notes..."
            className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 p-2 text-xs"
          />
        </div>

        <div className="flex justify-end gap-3 pt-3 border-t border-slate-100 dark:border-slate-800">
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg border border-slate-300 dark:border-slate-700 px-4 py-2 text-xs font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={loading}
            className="rounded-lg bg-hospital-600 px-5 py-2 text-xs font-semibold text-white hover:bg-hospital-700 disabled:opacity-50"
          >
            {loading ? 'Saving...' : invoice ? 'Update Invoice' : 'Generate Invoice'}
          </button>
        </div>
      </form>
    </Modal>
  );
};

export default InvoiceModal;
