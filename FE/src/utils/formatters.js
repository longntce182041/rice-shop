import dayjs from 'dayjs';

export function formatCurrency(value) {
  const num = Math.round(Number(value) || 0);
  return num.toLocaleString('vi-VN');
}

export function formatCurrencyVnd(value) {
  return `${formatCurrency(value)} đ`;
}

export function formatQuantity(value) {
  const num = Number(value);
  if (!Number.isFinite(num)) return '';
  if (Number.isInteger(num)) return String(num);
  return String(Number(num.toFixed(3)));
}

export function formatDateTime(value) {
  if (!value) return '';
  const d = dayjs(value);
  return d.isValid() ? d.format('DD/MM/YYYY HH:mm') : '';
}

export function formatDate(value) {
  if (!value) return '';
  const d = dayjs(value);
  return d.isValid() ? d.format('DD/MM/YYYY') : '';
}

export function normalizeVi(str) {
  if (!str) return '';
  return String(str)
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'D')
    .toLowerCase()
    .trim();
}
