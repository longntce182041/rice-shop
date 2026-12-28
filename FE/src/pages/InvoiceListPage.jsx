import React, { useCallback, useEffect, useState } from 'react';
import {
  Search,
  Printer,
  Pencil,
  Trash2,
  X,
  RotateCcw,
  FileText,
  AlertCircle,
} from 'lucide-react';
import axiosClient, { getApiErrorMessage } from '../api/axiosClient';
import PaymentToggle from '../components/PaymentToggle';
import InvoicePrintView from '../components/InvoicePrintView';
import { formatCurrency, formatCurrencyVnd, formatDateTime } from '../utils/formatters';

export default function InvoiceListPage({
  onEditInvoice,
  initialFilter,
  onClearInitialFilter,
  paperSize,
  onChangePaperSize,
}) {
  const [searchInput, setSearchInput] = useState(initialFilter?.customerName || '');
  const [debouncedSearch, setDebouncedSearch] = useState(initialFilter?.customerName || '');
  const [statusFilter, setStatusFilter] = useState(initialFilter?.status || 'all');
  const [fromDate, setFromDate] = useState('');
  const [toDate, setToDate] = useState('');

  const [invoices, setInvoices] = useState([]);
  const [summary, setSummary] = useState({
    count: 0,
    totalAmount: 0,
    paidAmount: 0,
    unpaidAmount: 0,
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [togglingId, setTogglingId] = useState(null);
  const [deletingId, setDeletingId] = useState(null);
  const [previewInvoice, setPreviewInvoice] = useState(null);

  useEffect(() => {
    if (initialFilter) {
      setSearchInput(initialFilter.customerName || '');
      setDebouncedSearch(initialFilter.customerName || '');
      setStatusFilter(initialFilter.status || 'all');
      if (onClearInitialFilter) onClearInitialFilter();
    }
  }, [initialFilter, onClearInitialFilter]);

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(searchInput.trim());
    }, 300);
    return () => clearTimeout(timer);
  }, [searchInput]);

  const fetchInvoices = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const params = {};
      if (debouncedSearch) params.customerName = debouncedSearch;
      if (statusFilter === 'paid') params.isPaid = 'true';
      if (statusFilter === 'unpaid') params.isPaid = 'false';
      if (fromDate) params.fromDate = fromDate;
      if (toDate) params.toDate = toDate;

      const { data } = await axiosClient.get('/invoices', { params });
      setInvoices(data.invoices || []);
      setSummary(
        data.summary || { count: 0, totalAmount: 0, paidAmount: 0, unpaidAmount: 0 }
      );
    } catch (err) {
      setError(getApiErrorMessage(err, 'Không thể tải danh sách hóa đơn.'));
    } finally {
      setLoading(false);
    }
  }, [debouncedSearch, statusFilter, fromDate, toDate]);

  useEffect(() => {
    fetchInvoices();
  }, [fetchInvoices]);

  const handleTogglePayment = async (invoice) => {
    setTogglingId(invoice.id);
    setError('');
    try {
      const { data: updated } = await axiosClient.patch(
        `/invoices/${invoice.id}/payment`,
        { isPaid: !invoice.isPaid }
      );
      setInvoices((prev) =>
        prev.map((inv) => (inv.id === updated.id ? updated : inv))
      );
      if (previewInvoice && previewInvoice.id === updated.id) {
        setPreviewInvoice(updated);
      }
      // Refresh summary & status filters cleanly
      await fetchInvoices();
    } catch (err) {
      setError(getApiErrorMessage(err, 'Không thể đổi trạng thái thanh toán.'));
    } finally {
      setTogglingId(null);
    }
  };

  const handleDelete = async (invoice) => {
    const confirmed = window.confirm(
      `Bạn chắc chắn muốn xóa hóa đơn ${invoice.invoiceCode} của "${invoice.customerName}" (${formatCurrencyVnd(
        invoice.totalAmount
      )})?\n\nThao tác này không thể hoàn tác.`
    );
    if (!confirmed) return;

    setDeletingId(invoice.id);
    setError('');
    try {
      await axiosClient.delete(`/invoices/${invoice.id}`);
      if (previewInvoice && previewInvoice.id === invoice.id) {
        setPreviewInvoice(null);
      }
      await fetchInvoices();
    } catch (err) {
      setError(getApiErrorMessage(err, 'Không thể xóa hóa đơn.'));
    } finally {
      setDeletingId(null);
    }
  };

  const handleResetFilters = () => {
    setSearchInput('');
    setDebouncedSearch('');
    setStatusFilter('all');
    setFromDate('');
    setToDate('');
  };

  const hasActiveFilter =
    Boolean(debouncedSearch) || statusFilter !== 'all' || Boolean(fromDate) || Boolean(toDate);

  return (
    <div className="mx-auto max-w-[1440px] px-4 py-4">
      <div className="no-print space-y-4">
        {/* Filter Bar */}
        <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
          <div className="grid grid-cols-1 gap-3 md:grid-cols-12 items-end">
            <div className="md:col-span-4">
              <label className="mb-1 block text-xs font-bold uppercase text-slate-600">
                Tìm tên người mua / Số HĐ
              </label>
              <div className="relative">
                <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
                <input
                  type="text"
                  value={searchInput}
                  onChange={(e) => setSearchInput(e.target.value)}
                  placeholder="Gõ tên khách hoặc mã hóa đơn..."
                  className="w-full rounded-lg border border-slate-300 py-2 pl-9 pr-8 text-sm focus:border-emerald-600 focus:outline-none focus:ring-1 focus:ring-emerald-600"
                />
                {searchInput && (
                  <button
                    type="button"
                    onClick={() => setSearchInput('')}
                    className="absolute right-2.5 top-2.5 text-slate-400 hover:text-slate-600 cursor-pointer"
                  >
                    <X className="h-4 w-4" />
                  </button>
                )}
              </div>
            </div>

            <div className="md:col-span-3">
              <label className="mb-1 block text-xs font-bold uppercase text-slate-600">
                Trạng thái thanh toán
              </label>
              <div className="grid grid-cols-3 gap-1 rounded-lg bg-slate-100 p-1 text-xs font-semibold">
                {[
                  { id: 'all', label: 'Tất cả' },
                  { id: 'paid', label: 'Đã TT' },
                  { id: 'unpaid', label: 'Chưa TT' },
                ].map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setStatusFilter(opt.id)}
                    className={`rounded-md py-1.5 transition-colors cursor-pointer ${
                      statusFilter === opt.id
                        ? 'bg-white text-emerald-800 shadow-sm'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="md:col-span-2">
              <label className="mb-1 block text-xs font-bold uppercase text-slate-600">
                Từ ngày
              </label>
              <input
                type="date"
                value={fromDate}
                onChange={(e) => setFromDate(e.target.value)}
                className="w-full rounded-lg border border-slate-300 px-2.5 py-2 text-sm focus:border-emerald-600 focus:outline-none focus:ring-1 focus:ring-emerald-600"
              />
            </div>

            <div className="md:col-span-2">
              <label className="mb-1 block text-xs font-bold uppercase text-slate-600">
                Đến ngày
              </label>
              <input
                type="date"
                value={toDate}
                onChange={(e) => setToDate(e.target.value)}
                className="w-full rounded-lg border border-slate-300 px-2.5 py-2 text-sm focus:border-emerald-600 focus:outline-none focus:ring-1 focus:ring-emerald-600"
              />
            </div>

            <div className="md:col-span-1">
              <button
                type="button"
                disabled={!hasActiveFilter}
                onClick={handleResetFilters}
                title="Xóa bộ lọc"
                className="flex w-full items-center justify-center gap-1 rounded-lg border border-slate-300 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100 disabled:opacity-40 cursor-pointer"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                Xóa lọc
              </button>
            </div>
          </div>
        </div>

        {/* Summary strip */}
        <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
          <div className="rounded-xl border border-slate-200 bg-white px-4 py-3 shadow-sm">
            <div className="text-xs font-semibold uppercase text-slate-500">Số hóa đơn</div>
            <div className="mt-0.5 text-xl font-extrabold text-slate-900">{summary.count}</div>
          </div>
          <div className="rounded-xl border border-slate-200 bg-white px-4 py-3 shadow-sm">
            <div className="text-xs font-semibold uppercase text-slate-500">Tổng thành tiền</div>
            <div className="mt-0.5 text-xl font-extrabold text-slate-900">
              {formatCurrencyVnd(summary.totalAmount)}
            </div>
          </div>
          <div className="rounded-xl border border-emerald-200 bg-emerald-50/70 px-4 py-3 shadow-sm">
            <div className="text-xs font-semibold uppercase text-emerald-700">Đã thanh toán</div>
            <div className="mt-0.5 text-xl font-extrabold text-emerald-800">
              {formatCurrencyVnd(summary.paidAmount)}
            </div>
          </div>
          <div className="rounded-xl border border-amber-200 bg-amber-50/70 px-4 py-3 shadow-sm">
            <div className="text-xs font-semibold uppercase text-amber-800">Công nợ chưa thu</div>
            <div className="mt-0.5 text-xl font-extrabold text-amber-900">
              {formatCurrencyVnd(summary.unpaidAmount)}
            </div>
          </div>
        </div>

        {error && (
          <div className="flex items-center gap-2 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-700">
            <AlertCircle className="h-4 w-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {/* Invoices Table */}
        <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-slate-50 text-xs font-bold uppercase text-slate-600 border-b border-slate-200">
                <tr>
                  <th className="px-4 py-3 text-left">Số HĐ</th>
                  <th className="px-4 py-3 text-left">Ngày giờ tạo</th>
                  <th className="px-4 py-3 text-left">Người mua hàng</th>
                  <th className="px-4 py-3 text-left">Chi tiết hàng</th>
                  <th className="px-4 py-3 text-right">Tổng tiền</th>
                  <th className="px-4 py-3 text-center">Trạng thái</th>
                  <th className="px-4 py-3 text-right">Thao tác</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {loading ? (
                  <tr>
                    <td colSpan={7} className="py-12 text-center text-slate-500">
                      Đang tải danh sách hóa đơn...
                    </td>
                  </tr>
                ) : invoices.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="py-12 text-center text-slate-500">
                      <FileText className="mx-auto mb-2 h-8 w-8 text-slate-300" />
                      Không có hóa đơn nào phù hợp với bộ lọc.
                    </td>
                  </tr>
                ) : (
                  invoices.map((inv) => {
                    const itemPreview = (inv.items || [])
                      .slice(0, 2)
                      .map((it) => `${it.productName} (${it.quantity})`)
                      .join(', ');
                    const extraCount = (inv.items?.length || 0) - 2;

                    return (
                      <tr key={inv.id} className="hover:bg-slate-50/80">
                        <td className="whitespace-nowrap px-4 py-3 font-mono text-xs font-bold text-emerald-800">
                          {inv.invoiceCode}
                        </td>
                        <td className="whitespace-nowrap px-4 py-3 text-slate-600">
                          {formatDateTime(inv.createdAt)}
                        </td>
                        <td className="px-4 py-3">
                          <div className="font-semibold text-slate-900">
                            {inv.customerName}
                          </div>
                          {inv.note && (
                            <div className="text-xs text-slate-500 truncate max-w-[220px]">
                              Ghi chú: {inv.note}
                            </div>
                          )}
                        </td>
                        <td className="px-4 py-3 text-xs text-slate-600 max-w-[260px]">
                          <span className="line-clamp-2">
                            {itemPreview}
                            {extraCount > 0 ? ` +${extraCount} món khác` : ''}
                          </span>
                        </td>
                        <td className="whitespace-nowrap px-4 py-3 text-right font-bold text-slate-900">
                          {formatCurrency(inv.totalAmount)} đ
                        </td>
                        <td className="whitespace-nowrap px-4 py-3 text-center">
                          <PaymentToggle
                            isPaid={inv.isPaid}
                            loading={togglingId === inv.id}
                            onToggle={() => handleTogglePayment(inv)}
                          />
                        </td>
                        <td className="whitespace-nowrap px-4 py-3 text-right">
                          <div className="inline-flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() => setPreviewInvoice(inv)}
                              className="inline-flex items-center gap-1 rounded-lg bg-slate-100 px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-emerald-50 hover:text-emerald-800 cursor-pointer"
                              title="Xem & In lại hóa đơn"
                            >
                              <Printer className="h-3.5 w-3.5" />
                              Xem / In
                            </button>
                            <button
                              type="button"
                              onClick={() => onEditInvoice(inv)}
                              className="inline-flex items-center gap-1 rounded-lg bg-slate-100 px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-amber-50 hover:text-amber-800 cursor-pointer"
                              title="Sửa hóa đơn"
                            >
                              <Pencil className="h-3.5 w-3.5" />
                              Sửa
                            </button>
                            <button
                              type="button"
                              disabled={deletingId === inv.id}
                              onClick={() => handleDelete(inv)}
                              className="rounded-lg p-1.5 text-slate-400 hover:bg-red-50 hover:text-red-600 disabled:opacity-50 cursor-pointer"
                              title="Xóa hóa đơn"
                            >
                              <Trash2 className="h-4 w-4" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* Reprint / Preview Modal (print-safe!) */}
      {previewInvoice && (
        <div className="print-only-container fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4 print:static print:block print:bg-transparent print:p-0">
          <div className="flex max-h-[92vh] w-full max-w-3xl flex-col rounded-xl bg-slate-100 shadow-2xl print:max-h-none print:max-w-none print:bg-white print:shadow-none">
            {/* Modal Toolbar (hidden when printing) */}
            <div className="no-print flex flex-wrap items-center justify-between gap-2 rounded-t-xl border-b border-slate-200 bg-white px-5 py-3">
              <div className="flex items-center gap-3">
                <h3 className="text-base font-bold text-slate-900">
                  Hóa đơn {previewInvoice.invoiceCode}
                </h3>
                <PaymentToggle
                  isPaid={previewInvoice.isPaid}
                  loading={togglingId === previewInvoice.id}
                  onToggle={() => handleTogglePayment(previewInvoice)}
                />
              </div>

              <div className="flex items-center gap-2">
                <div className="inline-flex rounded-lg bg-slate-100 p-0.5 text-xs font-semibold">
                  <button
                    type="button"
                    onClick={() => onChangePaperSize('A5')}
                    className={`rounded-md px-2.5 py-1 cursor-pointer ${
                      paperSize === 'A5'
                        ? 'bg-white text-emerald-800 shadow-sm'
                        : 'text-slate-600'
                    }`}
                  >
                    A5 dọc
                  </button>
                  <button
                    type="button"
                    onClick={() => onChangePaperSize('A4')}
                    className={`rounded-md px-2.5 py-1 cursor-pointer ${
                      paperSize === 'A4'
                        ? 'bg-white text-emerald-800 shadow-sm'
                        : 'text-slate-600'
                    }`}
                  >
                    A4 dọc
                  </button>
                </div>

                <button
                  type="button"
                  onClick={() => window.print()}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-700 px-3.5 py-1.5 text-xs font-bold text-white hover:bg-emerald-800 cursor-pointer"
                >
                  <Printer className="h-4 w-4" />
                  In hóa đơn
                </button>
                <button
                  type="button"
                  onClick={() => setPreviewInvoice(null)}
                  className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 cursor-pointer"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>
            </div>

            {/* Paper content */}
            <div className="flex-1 overflow-y-auto p-5 print:overflow-visible print:p-0">
              <InvoicePrintView
                invoiceCode={previewInvoice.invoiceCode}
                customerName={previewInvoice.customerName}
                items={previewInvoice.items || []}
                totalAmount={previewInvoice.totalAmount}
                createdAt={previewInvoice.createdAt}
                paperSize={paperSize}
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
