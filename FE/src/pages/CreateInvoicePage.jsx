import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Plus,
  Trash2,
  Save,
  Printer,
  RotateCcw,
  Settings2,
  CheckCircle2,
  Clock,
  AlertCircle,
  X,
} from 'lucide-react';
import axiosClient, { getApiErrorMessage } from '../api/axiosClient';
import ProductQuickSelect from '../components/ProductQuickSelect';
import ProductManagerModal from '../components/ProductManagerModal';
import CustomerAutocomplete from '../components/CustomerAutocomplete';
import InvoicePrintView from '../components/InvoicePrintView';
import { formatCurrency } from '../utils/formatters';
import { numberToVietnamese } from '../utils/numberToVietnamese';

let rowCounter = 1;
function createEmptyRow() {
  rowCounter += 1;
  return {
    rowKey: `row-${Date.now()}-${rowCounter}`,
    productId: null,
    productName: '',
    quantity: '',
    unitPrice: '',
  };
}

function parsePriceInput(raw) {
  const digits = String(raw || '').replace(/[^\d]/g, '');
  return digits ? Number(digits) : '';
}

function formatPriceInput(val) {
  if (val === '' || val === null || val === undefined) return '';
  const num = Number(val);
  if (!Number.isFinite(num) || num === 0) return val === 0 ? '0' : '';
  return Math.round(num).toLocaleString('vi-VN');
}

function parseQtyValue(raw) {
  if (raw === '' || raw === null || raw === undefined) return 0;
  const normalized = String(raw).replace(',', '.');
  const num = Number(normalized);
  return Number.isFinite(num) ? num : 0;
}

export default function CreateInvoicePage({
  editingInvoice,
  onCancelEdit,
  onSavedSuccess,
  paperSize,
  onChangePaperSize,
}) {
  const [products, setProducts] = useState([]);
  const [customers, setCustomers] = useState([]);
  const [customerName, setCustomerName] = useState('');
  const [isPaid, setIsPaid] = useState(true);
  const [note, setNote] = useState('');
  const [items, setItems] = useState([createEmptyRow()]);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [savedBanner, setSavedBanner] = useState(null);
  const [previewMeta, setPreviewMeta] = useState({ invoiceCode: '', createdAt: null });
  const [productModalOpen, setProductModalOpen] = useState(false);

  const selectRefs = useRef({});
  const qtyRefs = useRef({});
  const priceRefs = useRef({});

  const fetchCatalogs = useCallback(async () => {
    try {
      const [prodRes, custRes] = await Promise.all([
        axiosClient.get('/products'),
        axiosClient.get('/invoices/customers'),
      ]);
      setProducts(prodRes.data || []);
      setCustomers(custRes.data || []);
    } catch (err) {
      setError(getApiErrorMessage(err, 'Không thể tải danh mục hàng hóa.'));
    }
  }, []);

  useEffect(() => {
    fetchCatalogs();
  }, [fetchCatalogs]);

  // Populate form when switching into edit mode
  useEffect(() => {
    if (editingInvoice) {
      setCustomerName(
        editingInvoice.customerName === 'Khách lẻ' ? '' : editingInvoice.customerName || ''
      );
      setIsPaid(Boolean(editingInvoice.isPaid));
      setNote(editingInvoice.note || '');
      setItems(
        editingInvoice.items && editingInvoice.items.length > 0
          ? editingInvoice.items.map((it) => ({
              rowKey: `edit-${it.id}-${Math.random()}`,
              productId: it.productId || null,
              productName: it.productName || '',
              quantity: String(it.quantity ?? ''),
              unitPrice: it.unitPrice ?? '',
            }))
          : [createEmptyRow()]
      );
      setPreviewMeta({
        invoiceCode: editingInvoice.invoiceCode || '',
        createdAt: editingInvoice.createdAt || null,
      });
      setSavedBanner(null);
      setError('');
    }
  }, [editingInvoice]);

  const computedItems = useMemo(
    () =>
      items.map((item) => {
        const qty = parseQtyValue(item.quantity);
        const price = item.unitPrice === '' ? 0 : Number(item.unitPrice) || 0;
        const lineTotal = qty > 0 && price >= 0 ? Math.round(qty * price) : 0;
        return {
          ...item,
          numericQty: qty,
          numericPrice: price,
          lineTotal,
        };
      }),
    [items]
  );

  const totalAmount = useMemo(
    () => computedItems.reduce((sum, item) => sum + item.lineTotal, 0),
    [computedItems]
  );

  const handleResetForm = () => {
    setCustomerName('');
    setIsPaid(true);
    setNote('');
    setItems([createEmptyRow()]);
    setError('');
    setSavedBanner(null);
    setPreviewMeta({ invoiceCode: '', createdAt: null });
    if (editingInvoice && onCancelEdit) {
      onCancelEdit();
    }
  };

  const handleUpdateRow = (rowKey, patch) => {
    setItems((prev) =>
      prev.map((row) => (row.rowKey === rowKey ? { ...row, ...patch } : row))
    );
    if (savedBanner) {
      setSavedBanner(null);
      if (!editingInvoice) {
        setPreviewMeta({ invoiceCode: '', createdAt: null });
      }
    }
  };

  const handleAddRow = (shouldFocus = false) => {
    const newRow = createEmptyRow();
    setItems((prev) => [...prev, newRow]);
    if (shouldFocus) {
      setTimeout(() => {
        selectRefs.current[newRow.rowKey]?.focus();
      }, 30);
    }
  };

  const handleRemoveRow = (rowKey) => {
    setItems((prev) => {
      if (prev.length <= 1) {
        return [createEmptyRow()];
      }
      return prev.filter((row) => row.rowKey !== rowKey);
    });
  };

  const handleProductCreated = (created) => {
    setProducts((prev) => {
      if (prev.some((p) => p.id === created.id)) return prev;
      return [...prev, created].sort((a, b) => a.name.localeCompare(b.name, 'vi'));
    });
  };

  const buildPayload = () => {
    const nonEmptyRows = computedItems.filter(
      (row) =>
        row.productName.trim() !== '' ||
        row.quantity !== '' ||
        row.unitPrice !== ''
    );

    if (nonEmptyRows.length === 0) {
      setError('Vui lòng nhập ít nhất một mặt hàng vào hóa đơn.');
      return null;
    }

    for (let i = 0; i < nonEmptyRows.length; i += 1) {
      const row = nonEmptyRows[i];
      if (!row.productName.trim()) {
        setError(`Dòng ${i + 1}: Vui lòng chọn hoặc nhập Tên Hàng.`);
        return null;
      }
      if (!Number.isFinite(row.numericQty) || row.numericQty <= 0) {
        setError(`Dòng ${i + 1} (${row.productName}): Số lượng phải lớn hơn 0.`);
        return null;
      }
      if (row.unitPrice === '' || !Number.isFinite(Number(row.unitPrice)) || Number(row.unitPrice) < 0) {
        setError(`Dòng ${i + 1} (${row.productName}): Vui lòng nhập GIÁ đơn vị.`);
        return null;
      }
    }

    return {
      customerName: customerName.trim() || 'Khách lẻ',
      isPaid,
      note: note.trim() || null,
      items: nonEmptyRows.map((row) => ({
        productId: row.productId,
        productName: row.productName.trim(),
        quantity: row.numericQty,
        unitPrice: Math.round(Number(row.unitPrice)),
      })),
    };
  };

  const handleSave = async ({ shouldPrint = false } = {}) => {
    setError('');
    const payload = buildPayload();
    if (!payload) return;

    setSaving(true);
    try {
      let response;
      if (editingInvoice) {
        response = await axiosClient.put(`/invoices/${editingInvoice.id}`, payload);
      } else {
        response = await axiosClient.post('/invoices', payload);
      }

      const saved = response.data;
      setPreviewMeta({
        invoiceCode: saved.invoiceCode,
        createdAt: saved.createdAt,
      });
      setSavedBanner({
        invoice: saved,
        mode: editingInvoice ? 'updated' : 'created',
      });

      await fetchCatalogs();
      if (onSavedSuccess) {
        onSavedSuccess(saved);
      }

      if (shouldPrint) {
        setTimeout(() => {
          window.print();
        }, 180);
      }
    } catch (err) {
      setError(getApiErrorMessage(err, 'Không thể lưu hóa đơn.'));
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="mx-auto max-w-[1440px] px-4 py-4">
      {editingInvoice && (
        <div className="no-print mb-4 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-amber-300 bg-amber-50 px-4 py-3 text-sm text-amber-950">
          <div>
            <strong>Đang chỉnh sửa hóa đơn {editingInvoice.invoiceCode}</strong>
            <span className="ml-2 text-amber-800">
              (Mã hóa đơn và ngày giờ lập ban đầu sẽ được giữ nguyên)
            </span>
          </div>
          <button
            type="button"
            onClick={handleResetForm}
            className="inline-flex items-center gap-1.5 rounded-lg bg-white px-3 py-1.5 text-xs font-semibold text-amber-900 ring-1 ring-amber-300 hover:bg-amber-100 cursor-pointer"
          >
            <X className="h-3.5 w-3.5" />
            Hủy sửa &amp; Lập hóa đơn mới
          </button>
        </div>
      )}

      {savedBanner && (
        <div className="no-print mb-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-emerald-300 bg-emerald-50 px-4 py-3 text-sm text-emerald-950 shadow-sm">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="h-5 w-5 text-emerald-600 shrink-0" />
            <span>
              {savedBanner.mode === 'updated'
                ? 'Đã cập nhật hóa đơn'
                : 'Đã lưu thành công hóa đơn'}{' '}
              <strong>{savedBanner.invoice.invoiceCode}</strong> – Tổng tiền:{' '}
              <strong>{formatCurrency(savedBanner.invoice.totalAmount)} đ</strong>
            </span>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-700 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-800 cursor-pointer"
            >
              <Printer className="h-3.5 w-3.5" />
              In lại hóa đơn này
            </button>
            <button
              type="button"
              onClick={handleResetForm}
              className="inline-flex items-center gap-1.5 rounded-lg bg-white px-3 py-1.5 text-xs font-semibold text-emerald-900 ring-1 ring-emerald-300 hover:bg-emerald-100 cursor-pointer"
            >
              <Plus className="h-3.5 w-3.5" />
              Lập hóa đơn mới
            </button>
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 gap-5 xl:grid-cols-12 items-start">
        {/* LEFT COLUMN: Fast entry form */}
        <section className="no-print xl:col-span-7 space-y-4">
          <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
              <h2 className="text-base font-bold text-slate-900">
                {editingInvoice
                  ? `Chỉnh sửa hóa đơn ${editingInvoice.invoiceCode}`
                  : 'Thông tin hóa đơn mới'}
              </h2>
              <button
                type="button"
                onClick={handleResetForm}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-600 hover:bg-slate-100 cursor-pointer"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                Làm mới phiếu
              </button>
            </div>

            {error && (
              <div className="flex items-start gap-2 rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-sm font-medium text-red-700">
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                <span>{error}</span>
              </div>
            )}

            {/* Customer + Payment Status */}
            <div className="grid grid-cols-1 gap-4 md:grid-cols-12">
              <div className="md:col-span-7">
                <label className="mb-1.5 block text-xs font-bold uppercase tracking-wide text-slate-600">
                  Họ và tên người mua hàng
                </label>
                <CustomerAutocomplete
                  value={customerName}
                  onChange={setCustomerName}
                  customers={customers}
                  onEnterNext={() => {
                    const firstRow = items[0];
                    if (firstRow) selectRefs.current[firstRow.rowKey]?.focus();
                  }}
                />
              </div>

              <div className="md:col-span-5">
                <label className="mb-1.5 block text-xs font-bold uppercase tracking-wide text-slate-600">
                  Trạng thái thanh toán
                </label>
                <div className="grid grid-cols-2 gap-1.5 rounded-lg bg-slate-100 p-1">
                  <button
                    type="button"
                    onClick={() => setIsPaid(true)}
                    className={`flex items-center justify-center gap-1.5 rounded-md py-1.5 text-xs font-bold transition-all cursor-pointer ${
                      isPaid
                        ? 'bg-emerald-600 text-white shadow-sm'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    Đã thanh toán
                  </button>
                  <button
                    type="button"
                    onClick={() => setIsPaid(false)}
                    className={`flex items-center justify-center gap-1.5 rounded-md py-1.5 text-xs font-bold transition-all cursor-pointer ${
                      !isPaid
                        ? 'bg-amber-500 text-white shadow-sm'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    <Clock className="h-3.5 w-3.5" />
                    Chưa thanh toán
                  </button>
                </div>
              </div>
            </div>

            {/* Items Table */}
            <div>
              <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs font-bold uppercase tracking-wide text-slate-600">
                  Chi tiết hàng hóa (nhấn Enter để nhảy ô nhanh)
                </span>
                <button
                  type="button"
                  onClick={() => setProductModalOpen(true)}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs font-semibold text-slate-700 hover:border-emerald-300 hover:bg-emerald-50 hover:text-emerald-800 cursor-pointer"
                >
                  <Settings2 className="h-3.5 w-3.5" />
                  Quản lý tên hàng ({products.length})
                </button>
              </div>

              <div className="overflow-x-auto rounded-lg border border-slate-200">
                <table className="w-full text-sm">
                  <thead className="bg-slate-50 text-xs font-bold uppercase text-slate-600">
                    <tr>
                      <th className="w-10 px-2 py-2.5 text-center">#</th>
                      <th className="min-w-[210px] px-2 py-2.5 text-left">Tên Hàng</th>
                      <th className="w-24 px-2 py-2.5 text-center">Số Lượng</th>
                      <th className="w-32 px-2 py-2.5 text-right">Giá Đơn Vị</th>
                      <th className="w-32 px-2 py-2.5 text-right">Thành Tiền</th>
                      <th className="w-10 px-2 py-2.5 text-center"></th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {computedItems.map((row, idx) => (
                      <tr key={row.rowKey} className="hover:bg-slate-50/70">
                        <td className="px-2 py-2 text-center font-semibold text-slate-500">
                          {idx + 1}
                        </td>
                        <td className="px-2 py-2">
                          <ProductQuickSelect
                            products={products}
                            value={{
                              productId: row.productId,
                              productName: row.productName,
                            }}
                            selectRef={(el) => {
                              selectRefs.current[row.rowKey] = el;
                            }}
                            onChange={({ productId, productName }) =>
                              handleUpdateRow(row.rowKey, { productId, productName })
                            }
                            onProductCreated={handleProductCreated}
                            onAfterSelect={() => {
                              qtyRefs.current[row.rowKey]?.focus();
                            }}
                            onError={(msg) => setError(msg)}
                          />
                        </td>
                        <td className="px-2 py-2">
                          <input
                            ref={(el) => {
                              qtyRefs.current[row.rowKey] = el;
                            }}
                            type="text"
                            inputMode="decimal"
                            value={row.quantity}
                            onChange={(e) => {
                              const cleaned = e.target.value.replace(/[^0-9.,]/g, '');
                              handleUpdateRow(row.rowKey, { quantity: cleaned });
                            }}
                            onKeyDown={(e) => {
                              if (e.key === 'Enter') {
                                e.preventDefault();
                                priceRefs.current[row.rowKey]?.focus();
                              }
                            }}
                            placeholder="VD: 10"
                            className="w-full rounded-lg border border-slate-300 px-2.5 py-2 text-center text-sm font-medium focus:border-emerald-600 focus:outline-none focus:ring-1 focus:ring-emerald-600"
                          />
                        </td>
                        <td className="px-2 py-2">
                          <input
                            ref={(el) => {
                              priceRefs.current[row.rowKey] = el;
                            }}
                            type="text"
                            inputMode="numeric"
                            value={formatPriceInput(row.unitPrice)}
                            onChange={(e) => {
                              handleUpdateRow(row.rowKey, {
                                unitPrice: parsePriceInput(e.target.value),
                              });
                            }}
                            onKeyDown={(e) => {
                              if (e.key === 'Enter') {
                                e.preventDefault();
                                const nextRow = items[idx + 1];
                                if (nextRow) {
                                  selectRefs.current[nextRow.rowKey]?.focus();
                                } else {
                                  handleAddRow(true);
                                }
                              }
                            }}
                            placeholder="Tự nhập giá"
                            className="w-full rounded-lg border border-slate-300 px-2.5 py-2 text-right text-sm font-medium focus:border-emerald-600 focus:outline-none focus:ring-1 focus:ring-emerald-600"
                          />
                        </td>
                        <td className="px-2 py-2 text-right font-bold text-slate-900">
                          {row.lineTotal > 0 ? formatCurrency(row.lineTotal) : '0'}
                        </td>
                        <td className="px-2 py-2 text-center">
                          <button
                            type="button"
                            onClick={() => handleRemoveRow(row.rowKey)}
                            tabIndex={-1}
                            title="Xóa dòng này"
                            className="rounded-md p-1.5 text-slate-400 hover:bg-red-50 hover:text-red-600 cursor-pointer"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2">
                <button
                  type="button"
                  onClick={() => handleAddRow(true)}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-dashed border-emerald-400 bg-emerald-50/70 px-3.5 py-2 text-sm font-semibold text-emerald-800 hover:bg-emerald-100 cursor-pointer"
                >
                  <Plus className="h-4 w-4" />
                  Thêm dòng hàng
                </button>

                <div className="text-right">
                  <div className="text-xs font-semibold uppercase text-slate-500">
                    Tổng cộng hóa đơn
                  </div>
                  <div className="text-2xl font-extrabold text-emerald-800">
                    {formatCurrency(totalAmount)} đ
                  </div>
                </div>
              </div>

              {totalAmount > 0 && (
                <div className="mt-2 rounded-lg bg-slate-50 px-3 py-2 text-xs text-slate-700">
                  <span className="font-semibold">Viết bằng chữ: </span>
                  <span className="italic">{numberToVietnamese(totalAmount)}</span>
                </div>
              )}
            </div>

            {/* Optional Note */}
            <div>
              <label className="mb-1 block text-xs font-bold uppercase tracking-wide text-slate-600">
                Ghi chú nội bộ (không in lên hóa đơn giấy)
              </label>
              <input
                type="text"
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder="VD: Giao chiều nay, hẹn cuối tuần trả..."
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-emerald-600 focus:outline-none focus:ring-1 focus:ring-emerald-600"
              />
            </div>

            {/* Action buttons */}
            <div className="flex flex-wrap items-center justify-end gap-2.5 border-t border-slate-100 pt-3">
              <button
                type="button"
                disabled={saving}
                onClick={() => handleSave({ shouldPrint: false })}
                className="inline-flex items-center gap-2 rounded-xl border border-emerald-700 bg-white px-5 py-2.5 text-sm font-bold text-emerald-800 hover:bg-emerald-50 disabled:opacity-50 cursor-pointer"
              >
                <Save className="h-4 w-4" />
                {saving
                  ? 'Đang lưu...'
                  : editingInvoice
                  ? 'Cập nhật hóa đơn'
                  : 'Lưu hóa đơn'}
              </button>
              <button
                type="button"
                disabled={saving}
                onClick={() => handleSave({ shouldPrint: true })}
                className="inline-flex items-center gap-2 rounded-xl bg-emerald-700 px-6 py-2.5 text-sm font-bold text-white shadow-sm hover:bg-emerald-800 disabled:opacity-50 cursor-pointer"
              >
                <Printer className="h-4 w-4" />
                {saving
                  ? 'Đang xử lý...'
                  : editingInvoice
                  ? 'Cập nhật & In'
                  : 'Lưu & In hóa đơn'}
              </button>
            </div>
          </div>
        </section>

        {/* RIGHT COLUMN: Real-time Invoice Print Preview */}
        <section className="print-only-container xl:col-span-5">
          <div className="no-print mb-2.5 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 shadow-sm">
            <span className="text-sm font-bold text-slate-800">
              Xem trước bản in thực tế
            </span>
            <div className="flex items-center gap-2">
              <div className="inline-flex rounded-lg bg-slate-100 p-0.5 text-xs font-semibold">
                <button
                  type="button"
                  onClick={() => onChangePaperSize('A5')}
                  className={`rounded-md px-2.5 py-1 cursor-pointer ${
                    paperSize === 'A5'
                      ? 'bg-white text-emerald-800 shadow-sm'
                      : 'text-slate-600 hover:text-slate-900'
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
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  A4 dọc
                </button>
              </div>
              <button
                type="button"
                onClick={() => window.print()}
                className="inline-flex items-center gap-1 rounded-lg bg-slate-800 px-3 py-1.5 text-xs font-semibold text-white hover:bg-slate-900 cursor-pointer"
                title="In nhanh bản xem trước hiện tại"
              >
                <Printer className="h-3.5 w-3.5" />
                In thử
              </button>
            </div>
          </div>

          <InvoicePrintView
            invoiceCode={previewMeta.invoiceCode}
            customerName={customerName}
            items={computedItems.map((it) => ({
              productName: it.productName,
              quantity: it.numericQty,
              unitPrice: it.unitPrice,
              lineTotal: it.lineTotal,
            }))}
            totalAmount={totalAmount}
            createdAt={previewMeta.createdAt}
            paperSize={paperSize}
          />
        </section>
      </div>

      <ProductManagerModal
        isOpen={productModalOpen}
        onClose={() => setProductModalOpen(false)}
        products={products}
        onProductsChanged={fetchCatalogs}
      />
    </div>
  );
}
