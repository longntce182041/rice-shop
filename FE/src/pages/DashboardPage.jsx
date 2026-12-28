import React, { useCallback, useEffect, useRef, useState } from 'react';
import dayjs from 'dayjs';
import {
  ChevronLeft,
  ChevronRight,
  Download,
  Upload,
  FileText,
  Wallet,
  CheckCircle2,
  AlertTriangle,
  ArrowRight,
  AlertCircle,
} from 'lucide-react';
import axiosClient, { getApiErrorMessage } from '../api/axiosClient';
import RevenueChart from '../components/RevenueChart';
import { formatCurrencyVnd } from '../utils/formatters';

const PERIODS = [
  { id: 'week', label: 'Theo Tuần' },
  { id: 'month', label: 'Theo Tháng' },
  { id: 'year', label: 'Theo Năm' },
];

export default function DashboardPage({ onInspectCustomerDebt }) {
  const [period, setPeriod] = useState('month');
  const [selectedDate, setSelectedDate] = useState(dayjs().format('YYYY-MM-DD'));
  const [report, setReport] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [downloading, setDownloading] = useState(false);
  const [restoring, setRestoring] = useState(false);
  const [backupMessage, setBackupMessage] = useState(null);
  const fileInputRef = useRef(null);

  const fetchReport = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const { data } = await axiosClient.get('/reports/summary', {
        params: { period, date: selectedDate },
      });
      setReport(data);
    } catch (err) {
      setError(getApiErrorMessage(err, 'Không thể tải báo cáo thống kê.'));
    } finally {
      setLoading(false);
    }
  }, [period, selectedDate]);

  useEffect(() => {
    fetchReport();
  }, [fetchReport]);

  const shiftDate = (direction) => {
    const current = dayjs(selectedDate);
    if (period === 'week') {
      setSelectedDate(current.add(direction * 7, 'day').format('YYYY-MM-DD'));
    } else if (period === 'month') {
      setSelectedDate(current.add(direction, 'month').format('YYYY-MM-DD'));
    } else {
      setSelectedDate(current.add(direction, 'year').format('YYYY-MM-DD'));
    }
  };

  const handleDownloadBackup = async () => {
    setDownloading(true);
    setBackupMessage(null);
    try {
      const response = await axiosClient.get('/backup/download', {
        responseType: 'blob',
      });
      const disposition = response.headers['content-disposition'] || '';
      const match = disposition.match(/filename="?([^"]+)"?/i);
      const filename =
        match?.[1] || `mong_tham_backup_${dayjs().format('YYYYMMDD_HHmm')}.db`;

      const url = window.URL.createObjectURL(new Blob([response.data]));
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', filename);
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(url);

      setBackupMessage({
        type: 'success',
        text: `Đã tải xuống bản sao lưu "${filename}". Nên chép thêm vào USB hoặc Google Drive để an toàn.`,
      });
    } catch (err) {
      setBackupMessage({
        type: 'error',
        text: getApiErrorMessage(err, 'Không thể tải bản sao lưu dữ liệu.'),
      });
    } finally {
      setDownloading(false);
    }
  };

  const handleFileSelected = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    const confirmed = window.confirm(
      `Bạn chắc chắn muốn KHÔI PHỤC dữ liệu từ file "${file.name}"?\n\nDữ liệu hiện tại trên máy sẽ được thay thế bằng nội dung của file này (hệ thống sẽ tự động lưu 1 bản dự phòng trong thư mục BE/prisma/backups/ trước khi ghi đè).`
    );
    if (!confirmed) return;

    setRestoring(true);
    setBackupMessage(null);
    try {
      const formData = new FormData();
      formData.append('file', file);

      const { data } = await axiosClient.post('/backup/restore', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });

      setBackupMessage({
        type: 'success',
        text: `${data.message} (${data.counts?.invoices ?? 0} hóa đơn, ${
          data.counts?.products ?? 0
        } mặt hàng). Bản dự phòng cũ đã lưu tại ${data.backupFile}.`,
      });
      await fetchReport();
    } catch (err) {
      setBackupMessage({
        type: 'error',
        text: getApiErrorMessage(err, 'Không thể khôi phục dữ liệu từ file đã chọn.'),
      });
    } finally {
      setRestoring(false);
    }
  };

  const kpi = report?.kpi || {
    totalInvoices: 0,
    totalRevenue: 0,
    paidAmount: 0,
    unpaidAmount: 0,
  };

  return (
    <div className="mx-auto max-w-[1440px] space-y-4 px-4 py-4">
      {/* Top Toolbar: Period selector + Backup/Restore */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
        <div className="flex flex-wrap items-center gap-3">
          <div className="inline-flex rounded-lg bg-slate-100 p-1 text-sm font-semibold">
            {PERIODS.map((p) => (
              <button
                key={p.id}
                type="button"
                onClick={() => setPeriod(p.id)}
                className={`rounded-md px-3.5 py-1.5 transition-colors cursor-pointer ${
                  period === p.id
                    ? 'bg-emerald-700 text-white shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {p.label}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => shiftDate(-1)}
              className="rounded-lg border border-slate-300 p-2 text-slate-700 hover:bg-slate-100 cursor-pointer"
              title="Kỳ trước"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>

            <input
              type="date"
              value={selectedDate}
              onChange={(e) => {
                if (e.target.value) setSelectedDate(e.target.value);
              }}
              className="rounded-lg border border-slate-300 px-3 py-1.5 text-sm font-medium text-slate-800 focus:border-emerald-600 focus:outline-none"
            />

            <button
              type="button"
              onClick={() => setSelectedDate(dayjs().format('YYYY-MM-DD'))}
              className="rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100 cursor-pointer"
            >
              Hôm nay
            </button>

            <button
              type="button"
              onClick={() => shiftDate(1)}
              className="rounded-lg border border-slate-300 p-2 text-slate-700 hover:bg-slate-100 cursor-pointer"
              title="Kỳ sau"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Backup & Restore actions */}
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            disabled={downloading}
            onClick={handleDownloadBackup}
            className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-700 px-3.5 py-2 text-xs font-bold text-white shadow-sm hover:bg-emerald-800 disabled:opacity-50 cursor-pointer"
          >
            <Download className="h-4 w-4" />
            {downloading ? 'Đang tạo file...' : 'Tải bản sao lưu (.db)'}
          </button>

          <input
            ref={fileInputRef}
            type="file"
            accept=".db,.sqlite,.sqlite3"
            onChange={handleFileSelected}
            className="hidden"
          />
          <button
            type="button"
            disabled={restoring}
            onClick={() => fileInputRef.current?.click()}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-bold text-slate-700 hover:bg-slate-100 disabled:opacity-50 cursor-pointer"
          >
            <Upload className="h-4 w-4" />
            {restoring ? 'Đang khôi phục...' : 'Khôi phục dữ liệu (.db)'}
          </button>
        </div>
      </div>

      {backupMessage && (
        <div
          className={`flex items-center gap-2 rounded-xl border px-4 py-3 text-sm font-medium ${
            backupMessage.type === 'success'
              ? 'border-emerald-200 bg-emerald-50 text-emerald-900'
              : 'border-red-200 bg-red-50 text-red-700'
          }`}
        >
          {backupMessage.type === 'success' ? (
            <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" />
          ) : (
            <AlertCircle className="h-4 w-4 shrink-0 text-red-600" />
          )}
          <span>{backupMessage.text}</span>
        </div>
      )}

      {error && (
        <div className="flex items-center gap-2 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-700">
          <AlertCircle className="h-4 w-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* Period heading */}
      {report?.range?.label && (
        <div className="flex items-baseline justify-between px-1">
          <h2 className="text-lg font-bold text-slate-900">
            Báo cáo doanh thu: <span className="text-emerald-800">{report.range.label}</span>
          </h2>
          <span className="text-xs text-slate-500">
            Tính theo ngày lập hóa đơn (Tổng doanh thu = Đã thu + Công nợ chưa thu)
          </span>
        </div>
      )}

      {/* 4 KPI Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase text-slate-500">
              Tổng số hóa đơn
            </span>
            <FileText className="h-5 w-5 text-slate-400" />
          </div>
          <div className="mt-2 text-2xl font-extrabold text-slate-900">
            {loading ? '...' : kpi.totalInvoices}
          </div>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase text-slate-500">
              Tổng doanh thu
            </span>
            <Wallet className="h-5 w-5 text-blue-600" />
          </div>
          <div className="mt-2 text-2xl font-extrabold text-slate-900">
            {loading ? '...' : formatCurrencyVnd(kpi.totalRevenue)}
          </div>
        </div>

        <div className="rounded-xl border border-emerald-200 bg-emerald-50/70 p-4 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase text-emerald-700">
              Tổng tiền đã thu
            </span>
            <CheckCircle2 className="h-5 w-5 text-emerald-600" />
          </div>
          <div className="mt-2 text-2xl font-extrabold text-emerald-800">
            {loading ? '...' : formatCurrencyVnd(kpi.paidAmount)}
          </div>
        </div>

        <div className="rounded-xl border border-amber-200 bg-amber-50/70 p-4 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase text-amber-800">
              Tổng công nợ chưa thu
            </span>
            <AlertTriangle className="h-5 w-5 text-amber-600" />
          </div>
          <div className="mt-2 text-2xl font-extrabold text-amber-900">
            {loading ? '...' : formatCurrencyVnd(kpi.unpaidAmount)}
          </div>
        </div>
      </div>

      {/* Chart + Top Debtors */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm lg:col-span-8">
          <h3 className="mb-3 text-sm font-bold uppercase tracking-wide text-slate-700">
            Biểu đồ doanh thu &amp; công nợ
          </h3>
          {loading ? (
            <div className="flex h-80 items-center justify-center text-sm text-slate-500">
              Đang tải dữ liệu biểu đồ...
            </div>
          ) : (
            <RevenueChart data={report?.series || []} />
          )}
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm lg:col-span-4">
          <h3 className="mb-3 text-sm font-bold uppercase tracking-wide text-slate-700">
            Khách còn nợ trong kỳ
          </h3>

          {!report?.topDebtors || report.topDebtors.length === 0 ? (
            <div className="flex h-64 flex-col items-center justify-center text-center text-sm text-slate-500">
              <CheckCircle2 className="mb-2 h-8 w-8 text-emerald-400" />
              Không có hóa đơn công nợ nào trong kỳ này.
            </div>
          ) : (
            <ul className="divide-y divide-slate-100">
              {report.topDebtors.map((debtor) => (
                <li
                  key={debtor.customerName}
                  className="flex items-center justify-between gap-2 py-2.5"
                >
                  <div>
                    <div className="text-sm font-semibold text-slate-900">
                      {debtor.customerName}
                    </div>
                    <div className="text-xs text-slate-500">
                      {debtor.unpaidCount} hóa đơn chưa thanh toán
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-bold text-amber-800">
                      {formatCurrencyVnd(debtor.unpaidAmount)}
                    </span>
                    <button
                      type="button"
                      onClick={() => onInspectCustomerDebt(debtor.customerName)}
                      title="Xem các hóa đơn chưa thanh toán của khách này"
                      className="rounded-md bg-amber-50 p-1.5 text-amber-800 hover:bg-amber-100 cursor-pointer"
                    >
                      <ArrowRight className="h-4 w-4" />
                    </button>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </div>
  );
}
