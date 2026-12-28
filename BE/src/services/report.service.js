const dayjs = require('dayjs');
const { getPrisma } = require('../utils/prismaClient');

const WEEKDAY_LABELS = ['T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'CN'];

function getPeriodRange(period, dateStr) {
  const parsed = dateStr ? dayjs(dateStr) : dayjs();
  const target = parsed.isValid() ? parsed : dayjs();

  if (period === 'week') {
    const dayOfWeek = target.day();
    const diffToMonday = dayOfWeek === 0 ? -6 : 1 - dayOfWeek;
    const start = target.add(diffToMonday, 'day').startOf('day');
    const end = start.add(6, 'day').endOf('day');
    return {
      period: 'week',
      start,
      end,
      label: `Tuần ${start.format('DD/MM/YYYY')} – ${end.format('DD/MM/YYYY')}`,
    };
  }

  if (period === 'year') {
    const start = target.startOf('year');
    const end = target.endOf('year');
    return {
      period: 'year',
      start,
      end,
      label: `Năm ${start.format('YYYY')}`,
    };
  }

  const start = target.startOf('month');
  const end = target.endOf('month');
  return {
    period: 'month',
    start,
    end,
    label: `Tháng ${start.format('MM/YYYY')}`,
  };
}

function buildBuckets(period, start, end) {
  const buckets = [];
  const bucketMap = new Map();

  if (period === 'week') {
    for (let i = 0; i < 7; i += 1) {
      const current = start.add(i, 'day');
      const key = current.format('YYYY-MM-DD');
      const bucket = {
        dateKey: key,
        label: WEEKDAY_LABELS[i],
        fullLabel: `${WEEKDAY_LABELS[i]} (${current.format('DD/MM')})`,
        revenue: 0,
        paid: 0,
        unpaid: 0,
        count: 0,
      };
      buckets.push(bucket);
      bucketMap.set(key, bucket);
    }
  } else if (period === 'month') {
    const days = end.date();
    for (let d = 1; d <= days; d += 1) {
      const current = start.date(d);
      const key = current.format('YYYY-MM-DD');
      const bucket = {
        dateKey: key,
        label: String(d).padStart(2, '0'),
        fullLabel: current.format('DD/MM/YYYY'),
        revenue: 0,
        paid: 0,
        unpaid: 0,
        count: 0,
      };
      buckets.push(bucket);
      bucketMap.set(key, bucket);
    }
  } else {
    for (let m = 0; m < 12; m += 1) {
      const current = start.month(m);
      const key = current.format('YYYY-MM');
      const bucket = {
        dateKey: key,
        label: `T${m + 1}`,
        fullLabel: `Tháng ${m + 1}/${current.format('YYYY')}`,
        revenue: 0,
        paid: 0,
        unpaid: 0,
        count: 0,
      };
      buckets.push(bucket);
      bucketMap.set(key, bucket);
    }
  }

  return { buckets, bucketMap };
}

async function getRevenueSummary({ period = 'month', date } = {}) {
  const normalizedPeriod = ['week', 'month', 'year'].includes(period) ? period : 'month';
  const { start, end, label } = getPeriodRange(normalizedPeriod, date);

  const prisma = getPrisma();
  const invoices = await prisma.invoice.findMany({
    where: {
      createdAt: {
        gte: start.toDate(),
        lte: end.toDate(),
      },
    },
    orderBy: { createdAt: 'asc' },
  });

  const { buckets, bucketMap } = buildBuckets(normalizedPeriod, start, end);
  const debtorMap = new Map();

  let totalRevenue = 0;
  let paidAmount = 0;
  let unpaidAmount = 0;

  for (const inv of invoices) {
    const amount = Math.round(Number(inv.totalAmount) || 0);
    totalRevenue += amount;

    if (inv.isPaid) {
      paidAmount += amount;
    } else {
      unpaidAmount += amount;
      const existingDebtor = debtorMap.get(inv.customerName) || {
        customerName: inv.customerName,
        unpaidAmount: 0,
        unpaidCount: 0,
      };
      existingDebtor.unpaidAmount += amount;
      existingDebtor.unpaidCount += 1;
      debtorMap.set(inv.customerName, existingDebtor);
    }

    const created = dayjs(inv.createdAt);
    const key =
      normalizedPeriod === 'year'
        ? created.format('YYYY-MM')
        : created.format('YYYY-MM-DD');
    const bucket = bucketMap.get(key);
    if (bucket) {
      bucket.revenue += amount;
      bucket.count += 1;
      if (inv.isPaid) {
        bucket.paid += amount;
      } else {
        bucket.unpaid += amount;
      }
    }
  }

  const topDebtors = Array.from(debtorMap.values())
    .sort((a, b) => b.unpaidAmount - a.unpaidAmount)
    .slice(0, 10);

  return {
    period: normalizedPeriod,
    range: {
      start: start.format('YYYY-MM-DD'),
      end: end.format('YYYY-MM-DD'),
      label,
    },
    kpi: {
      totalInvoices: invoices.length,
      totalRevenue,
      paidAmount,
      unpaidAmount,
    },
    series: buckets,
    topDebtors,
  };
}

module.exports = {
  getRevenueSummary,
  getPeriodRange,
};
