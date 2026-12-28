const DIGITS = ['không', 'một', 'hai', 'ba', 'bốn', 'năm', 'sáu', 'bảy', 'tám', 'chín'];
const SCALES = ['', 'nghìn', 'triệu', 'tỷ', 'nghìn tỷ', 'triệu tỷ'];

function readThreeDigits(num, showZeroHundred) {
  const hundred = Math.floor(num / 100);
  const ten = Math.floor((num % 100) / 10);
  const unit = num % 10;

  const parts = [];

  if (hundred > 0 || showZeroHundred) {
    parts.push(`${DIGITS[hundred]} trăm`);
  }

  if (ten > 1) {
    parts.push(`${DIGITS[ten]} mươi`);
    if (unit === 1) {
      parts.push('mốt');
    } else if (unit === 4) {
      parts.push('tư');
    } else if (unit === 5) {
      parts.push('lăm');
    } else if (unit > 0) {
      parts.push(DIGITS[unit]);
    }
  } else if (ten === 1) {
    parts.push('mười');
    if (unit === 5) {
      parts.push('lăm');
    } else if (unit > 0) {
      parts.push(DIGITS[unit]);
    }
  } else if (unit > 0) {
    if (hundred > 0 || showZeroHundred) {
      parts.push('lẻ');
    }
    parts.push(DIGITS[unit]);
  }

  return parts.join(' ');
}

export function numberToVietnamese(amount) {
  const rounded = Math.round(Number(amount) || 0);
  if (rounded === 0) {
    return 'Không đồng';
  }

  const isNegative = rounded < 0;
  let remaining = Math.abs(rounded);

  const groups = [];
  while (remaining > 0) {
    groups.push(remaining % 1000);
    remaining = Math.floor(remaining / 1000);
  }

  const words = [];
  for (let i = groups.length - 1; i >= 0; i -= 1) {
    const groupValue = groups[i];
    if (groupValue === 0) continue;

    const showZeroHundred = i < groups.length - 1;
    const chunk = readThreeDigits(groupValue, showZeroHundred);
    const scale = SCALES[i] || '';
    words.push(scale ? `${chunk} ${scale}` : chunk);
  }

  let result = words.join(' ').replace(/\s+/g, ' ').trim();
  if (isNegative) {
    result = `âm ${result}`;
  }
  result = result.charAt(0).toUpperCase() + result.slice(1);
  return `${result} đồng`;
}

export default numberToVietnamese;
