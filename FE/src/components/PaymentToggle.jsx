import React from 'react';
import { CheckCircle2, Clock, Loader2 } from 'lucide-react';

export default function PaymentToggle({ isPaid, loading = false, onToggle }) {
  return (
    <button
      type="button"
      disabled={loading}
      onClick={onToggle}
      title={isPaid ? 'Bấm để chuyển sang Chưa thanh toán' : 'Bấm để xác nhận Đã thanh toán'}
      className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold transition-all cursor-pointer disabled:opacity-60 ${
        isPaid
          ? 'bg-emerald-100 text-emerald-800 ring-1 ring-emerald-300 hover:bg-emerald-200'
          : 'bg-amber-100 text-amber-900 ring-1 ring-amber-300 hover:bg-amber-200'
      }`}
    >
      {loading ? (
        <Loader2 className="h-3.5 w-3.5 animate-spin" />
      ) : isPaid ? (
        <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />
      ) : (
        <Clock className="h-3.5 w-3.5 text-amber-600" />
      )}
      <span>{isPaid ? 'Đã thanh toán' : 'Chưa thanh toán'}</span>
    </button>
  );
}
