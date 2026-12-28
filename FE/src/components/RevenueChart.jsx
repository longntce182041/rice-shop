import React from 'react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
} from 'recharts';
import { formatCurrencyVnd } from '../utils/formatters';

function formatYAxis(val) {
  if (val >= 1_000_000_000) return `${(val / 1_000_000_000).toFixed(1)}tỷ`;
  if (val >= 1_000_000) return `${(val / 1_000_000).toFixed(val % 1_000_000 === 0 ? 0 : 1)}tr`;
  if (val >= 1_000) return `${Math.round(val / 1_000)}k`;
  return String(val);
}

function CustomTooltip({ active, payload }) {
  if (!active || !payload || payload.length === 0) return null;
  const point = payload[0]?.payload;
  if (!point) return null;

  return (
    <div className="rounded-lg border border-slate-200 bg-white p-3 text-xs shadow-lg">
      <div className="mb-1.5 font-bold text-slate-900">{point.fullLabel}</div>
      <div className="space-y-1">
        <div className="flex items-center justify-between gap-4">
          <span className="text-slate-600">Số hóa đơn:</span>
          <span className="font-semibold text-slate-900">{point.count}</span>
        </div>
        <div className="flex items-center justify-between gap-4">
          <span className="text-slate-600">Tổng doanh thu:</span>
          <span className="font-bold text-slate-900">{formatCurrencyVnd(point.revenue)}</span>
        </div>
        <div className="flex items-center justify-between gap-4">
          <span className="text-emerald-700">Đã thu:</span>
          <span className="font-semibold text-emerald-700">{formatCurrencyVnd(point.paid)}</span>
        </div>
        <div className="flex items-center justify-between gap-4">
          <span className="text-amber-700">Công nợ chưa thu:</span>
          <span className="font-semibold text-amber-700">{formatCurrencyVnd(point.unpaid)}</span>
        </div>
      </div>
    </div>
  );
}

export default function RevenueChart({ data = [] }) {
  const hasAnyRevenue = data.some((d) => d.revenue > 0);

  if (!hasAnyRevenue) {
    return (
      <div className="flex h-72 items-center justify-center rounded-lg border border-dashed border-slate-200 bg-slate-50/70 text-sm text-slate-500">
        Chưa có hóa đơn nào trong khoảng thời gian này.
      </div>
    );
  }

  return (
    <div className="h-80 w-full">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} margin={{ top: 10, right: 16, left: 6, bottom: 4 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
          <XAxis
            dataKey="label"
            tick={{ fontSize: 12, fill: '#475569' }}
            axisLine={{ stroke: '#cbd5e1' }}
            tickLine={false}
          />
          <YAxis
            tickFormatter={formatYAxis}
            tick={{ fontSize: 12, fill: '#475569' }}
            axisLine={false}
            tickLine={false}
            width={56}
          />
          <Tooltip content={<CustomTooltip />} />
          <Legend
            wrapperStyle={{ fontSize: '13px', paddingTop: '8px' }}
          />
          <Bar
            dataKey="paid"
            name="Đã thu"
            stackId="rev"
            fill="#059669"
            radius={[0, 0, 0, 0]}
            maxBarSize={42}
          />
          <Bar
            dataKey="unpaid"
            name="Chưa thanh toán (Công nợ)"
            stackId="rev"
            fill="#f59e0b"
            radius={[4, 4, 0, 0]}
            maxBarSize={42}
          />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
