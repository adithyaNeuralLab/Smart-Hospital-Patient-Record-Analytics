import React, { useState, useEffect } from 'react';
import { getInvoicesApi, updateInvoiceApi, deleteInvoiceApi } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import InvoiceModal from '../components/InvoiceModal';
import ConfirmModal from '../components/ConfirmModal';
import Pagination from '../components/Pagination';
import KpiCard from '../components/KpiCard';
import StatusBadge from '../components/StatusBadge';
import EmptyState from '../components/EmptyState';
import { INVOICE_STATUSES, PAYMENT_METHODS } from '../constants/hospitalData';
import { exportToCsv } from '../utils/exportCsv';
import { formatCurrency, formatDate, formatPatientName } from '../utils/formatters';
import { Receipt, Search, Plus, Edit, Trash2, CheckCircle, IndianRupee, Clock, Download, Printer } from 'lucide-react';

const Billing = () => {
  const { showToast } = useToast();
  const { isAdmin, isStaff } = useAuth();

  const [invoices, setInvoices] = useState([]);
  const [summary, setSummary] = useState({ totalBilled: 0, totalCollected: 0, outstanding: 0 });
  const [page, setPage] = useState(1);
  const [pages, setPages] = useState(1);
  const [total, setTotal] = useState(0);

  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('All');
  const [paymentMethod, setPaymentMethod] = useState('All');
  const [loading, setLoading] = useState(true);

  const [modalOpen, setModalOpen] = useState(false);
  const [selectedInvoice, setSelectedInvoice] = useState(null);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [toDelete, setToDelete] = useState(null);
  const [deleteLoading, setDeleteLoading] = useState(false);

  const fetchInvoices = async () => {
    setLoading(true);
    try {
      const res = await getInvoicesApi({ page, limit: 10, search, status, paymentMethod });
      setInvoices(res.data.invoices || []);
      setPages(res.data.pages || 1);
      setTotal(res.data.total || 0);
      setSummary(res.data.summary || { totalBilled: 0, totalCollected: 0, outstanding: 0 });
    } catch (err) {
      console.error('Error fetching invoices:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchInvoices();
  }, [page, search, status, paymentMethod]);

  const handleMarkPaid = async (inv) => {
    try {
      const payload = isStaff
        ? { paidAmount: inv.totalAmount, status: 'Paid' }
        : { payOnline: true };
      await updateInvoiceApi(inv._id, payload);
      showToast(`Invoice ${inv.invoiceId} marked as Paid!`, 'success');
      fetchInvoices();
    } catch (err) {
      showToast(err.response?.data?.message || 'Failed to update invoice', 'error');
    }
  };

  const handleConfirmDelete = async () => {
    if (!toDelete) return;
    setDeleteLoading(true);
    try {
      await deleteInvoiceApi(toDelete._id);
      showToast(`Invoice ${toDelete.invoiceId} deleted`, 'success');
      setConfirmOpen(false);
      setToDelete(null);
      fetchInvoices();
    } catch (err) {
      showToast(err.response?.data?.message || 'Failed to delete invoice', 'error');
    } finally {
      setDeleteLoading(false);
    }
  };

  const handleExport = () => {
    exportToCsv(
      'hospital-invoices.csv',
      [
        { key: 'invoiceId', label: 'Invoice ID' },
        { key: 'patient', label: 'Patient', format: (r) => formatPatientName(r.patientId) },
        { key: 'totalAmount', label: 'Total Amount' },
        { key: 'paidAmount', label: 'Paid Amount' },
        { key: 'paymentMethod', label: 'Method' },
        { key: 'status', label: 'Status' },
        { key: 'issuedDate', label: 'Issued Date', format: (r) => formatDate(r.issuedDate) },
      ],
      invoices
    );
    showToast('Invoices exported to CSV', 'success');
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 border-b border-slate-200 dark:border-slate-800 pb-4">
        <div>
          <h1 className="text-xl font-bold text-slate-900 dark:text-white tracking-tight flex items-center gap-2">
            <Receipt className="h-5 w-5 text-hospital-600" aria-hidden="true" />
            Billing & Financial Invoices
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Track patient charges, insurance settlements, and payment collections
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handleExport}
            disabled={invoices.length === 0}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2.5 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 disabled:opacity-40"
          >
            <Download className="h-4 w-4" aria-hidden="true" />
            <span>Export CSV</span>
          </button>
          {isStaff && (
            <button
              type="button"
              onClick={() => { setSelectedInvoice(null); setModalOpen(true); }}
              className="inline-flex items-center gap-2 rounded-xl bg-hospital-600 px-4 py-2.5 text-xs font-semibold text-white shadow-sm hover:bg-hospital-700"
            >
              <Plus className="h-4 w-4" aria-hidden="true" />
              <span>Generate Invoice</span>
            </button>
          )}
        </div>
      </div>

      {/* Billing Summary KPIs */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-5">
        <KpiCard title="Total Billed" value={formatCurrency(summary.totalBilled)} subtitle={`${total} total invoices`} icon={Receipt} color="blue" />
        <KpiCard title="Collected Revenue" value={formatCurrency(summary.totalCollected)} subtitle="Settled payments" icon={IndianRupee} color="emerald" />
        <KpiCard title="Outstanding Balance" value={formatCurrency(summary.outstanding)} subtitle="Pending / Partial dues" icon={Clock} color="amber" />
      </div>

      {/* Filters */}
      <div role="search" aria-label="Filter invoices">
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 shadow-sm flex flex-col md:flex-row items-center justify-between gap-4">
          <div className="relative w-full md:w-80">
            <Search className="absolute left-3.5 top-2.5 h-4 w-4 text-slate-400" aria-hidden="true" />
            <input
              type="search"
              aria-label="Search invoices"
              placeholder="Search Invoice ID or notes..."
              value={search}
              onChange={(e) => { setSearch(e.target.value); setPage(1); }}
              className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 pl-10 pr-4 py-2 text-xs"
            />
          </div>
          <div className="flex flex-wrap items-center gap-2.5 w-full md:w-auto">
            <select
              aria-label="Filter by payment method"
              value={paymentMethod}
              onChange={(e) => { setPaymentMethod(e.target.value); setPage(1); }}
              className="rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 py-2 text-xs"
            >
              <option value="All">All Methods</option>
              {PAYMENT_METHODS.map((m) => <option key={m} value={m}>{m}</option>)}
            </select>
            <select
              aria-label="Filter by invoice status"
              value={status}
              onChange={(e) => { setStatus(e.target.value); setPage(1); }}
              className="rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 py-2 text-xs"
            >
              <option value="All">All Statuses</option>
              {INVOICE_STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
            </select>
          </div>
        </div>
      </div>

      {/* Table */}
      <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-sm overflow-hidden">
        {loading ? (
          <div className="p-12 text-center text-slate-500 text-xs">Loading invoices...</div>
        ) : invoices.length === 0 ? (
          <EmptyState title="No invoices found" />
        ) : (
          <div className="table-wrapper" tabIndex={0} role="region" aria-label="Hospital invoices table">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/70 font-semibold uppercase text-slate-500 dark:text-slate-400">
                <tr>
                  <th scope="col" className="px-4 py-3">Invoice ID</th>
                  <th scope="col" className="px-4 py-3">Patient</th>
                  <th scope="col" className="px-4 py-3">Items</th>
                  <th scope="col" className="px-4 py-3">Total & GST</th>
                  <th scope="col" className="px-4 py-3">Paid</th>
                  <th scope="col" className="px-4 py-3">Method & Claim</th>
                  <th scope="col" className="px-4 py-3">Status</th>
                  <th scope="col" className="px-4 py-3">Issued</th>
                  <th scope="col" className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {invoices.map((inv) => (
                  <tr key={inv._id} className="hover:bg-slate-50 dark:hover:bg-slate-800/40 transition-colors">
                    <td className="px-4 py-3 font-mono font-bold text-hospital-700 dark:text-hospital-400">
                      {inv.invoiceId}
                    </td>
                    <td className="px-4 py-3 font-semibold text-slate-900 dark:text-slate-100">
                      {formatPatientName(inv.patientId)}
                    </td>
                    <td className="px-4 py-3 text-slate-600 dark:text-slate-300">
                      {inv.items?.length || 0} item(s)
                    </td>
                    <td className="px-4 py-3">
                      <div className="font-bold text-slate-900 dark:text-white">{formatCurrency(inv.totalAmount)}</div>
                      {inv.gstAmount > 0 && (
                        <div className="text-[10px] text-slate-400">Incl. GST {formatCurrency(inv.gstAmount)}</div>
                      )}
                    </td>
                    <td className="px-4 py-3 font-semibold text-emerald-700 dark:text-emerald-400">
                      {formatCurrency(inv.paidAmount)}
                    </td>
                    <td className="px-4 py-3 text-slate-600 dark:text-slate-300">
                      <div>{inv.paymentMethod}</div>
                      {inv.insuranceClaim?.claimStatus && inv.insuranceClaim.claimStatus !== 'None' && (
                        <div className="text-[10px] text-sky-600 dark:text-sky-400 font-semibold">
                          Claim: {inv.insuranceClaim.claimStatus} {inv.insuranceClaim.isCashless ? '(Cashless)' : ''}
                        </div>
                      )}
                    </td>
                    <td className="px-4 py-3"><StatusBadge status={inv.status} /></td>
                    <td className="px-4 py-3 text-slate-500">{formatDate(inv.issuedDate)}</td>
                    <td className="px-4 py-3 text-right">
                      <div className="flex items-center justify-end gap-1.5">
                        <button
                          type="button"
                          onClick={() => window.print()}
                          aria-label={`Print GST invoice ${inv.invoiceId}`}
                          className="no-print rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-slate-700"
                        >
                          <Printer className="h-3.5 w-3.5" aria-hidden="true" />
                        </button>
                        {inv.status !== 'Paid' && (
                          <button
                            type="button"
                            onClick={() => handleMarkPaid(inv)}
                            className="inline-flex items-center gap-1 rounded-lg bg-emerald-50 dark:bg-emerald-950/60 px-2 py-1 text-[11px] font-semibold text-emerald-700 dark:text-emerald-300 hover:bg-emerald-100"
                          >
                            <CheckCircle className="h-3 w-3" aria-hidden="true" />
                            {isStaff ? 'Pay Full' : 'Pay Online'}
                          </button>
                        )}
                        {isStaff && (
                          <button
                            type="button"
                            onClick={() => { setSelectedInvoice(inv); setModalOpen(true); }}
                            aria-label={`Edit invoice ${inv.invoiceId}`}
                            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-slate-700"
                          >
                            <Edit className="h-4 w-4" aria-hidden="true" />
                          </button>
                        )}
                        {isAdmin && (
                          <button
                            type="button"
                            onClick={() => { setToDelete(inv); setConfirmOpen(true); }}
                            aria-label={`Delete invoice ${inv.invoiceId}`}
                            className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 dark:hover:bg-rose-950/50 hover:text-rose-600"
                          >
                            <Trash2 className="h-4 w-4" aria-hidden="true" />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        <Pagination page={page} pages={pages} total={total} onPageChange={setPage} />
      </div>

      <InvoiceModal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        invoice={selectedInvoice}
        onSuccess={fetchInvoices}
      />

      <ConfirmModal
        isOpen={confirmOpen}
        onClose={() => setConfirmOpen(false)}
        onConfirm={handleConfirmDelete}
        title="Delete Invoice"
        message={`Permanently delete invoice ${toDelete?.invoiceId}?`}
        loading={deleteLoading}
      />
    </div>
  );
};

export default Billing;
