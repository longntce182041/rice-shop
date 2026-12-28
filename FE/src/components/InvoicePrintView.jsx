import React from 'react';
import dayjs from 'dayjs';
import { formatCurrency, formatQuantity } from '../utils/formatters';
import { numberToVietnamese } from '../utils/numberToVietnamese';

const MIN_TABLE_ROWS = 10;

export default function InvoicePrintView({
  invoiceCode = '',
  customerName = '',
  items = [],
  totalAmount = 0,
  createdAt = null,
  paperSize = 'A5',
}) {
  const displayDate = createdAt ? dayjs(createdAt) : dayjs();
  const isA4 = paperSize === 'A4';

  const validItems = items.filter(
    (item) =>
      (item.productName && item.productName.trim() !== '') ||
      Number(item.quantity) > 0 ||
      Number(item.unitPrice) > 0
  );

  const rowCount = Math.max(MIN_TABLE_ROWS, validItems.length);
  const rows = Array.from({ length: rowCount }, (_, idx) => validItems[idx] || null);

  const normalizedCustomer = (customerName || '').trim();
  const printedCustomerName =
    normalizedCustomer && normalizedCustomer.toLowerCase() !== 'khách lẻ'
      ? normalizedCustomer
      : '';

  const amountWords = totalAmount > 0 ? numberToVietnamese(totalAmount) : '';

  return (
    <>
      <style>{`
        @media print {
          @page {
            size: ${isA4 ? 'A4 portrait' : 'A5 portrait'};
            margin: ${isA4 ? '12mm' : '8mm'};
          }
        }
      `}</style>

      <div
        id="printable-invoice"
        className={`invoice-paper mx-auto w-full border border-slate-300 bg-white shadow-sm ${
          isA4
            ? 'max-w-[794px] p-8 text-[14px] leading-[1.45]'
            : 'max-w-[560px] p-5 text-[12.5px] leading-[1.35]'
        }`}
      >
        {/* Header: 2 columns */}
        <div className="flex items-start justify-between gap-3 border-b border-black pb-2.5">
          {/* Top-left: Shop info */}
          <div className="w-[45%] text-left">
            <div className={isA4 ? 'text-[14px]' : 'text-[12px]'}>
              CỬA HÀNG{' '}
              <span className={`font-bold ${isA4 ? 'text-[18px]' : 'text-[15px]'}`}>
                MỘNG THẮM
              </span>
            </div>
            <div className="mt-0.5 font-bold">
              DĐ: <span className="tracking-wide">0919 745 506</span>
            </div>
            <div className={`mt-0.5 font-semibold uppercase ${isA4 ? 'text-[11px]' : 'text-[9.5px]'}`}>
              ĐƯỜNG HÙNG VƯƠNG – XÃ CHÂU THÀNH – TP. CẦN THƠ
            </div>
          </div>

          {/* Top-right: Invoice Title & Goods */}
          <div className="w-[55%] text-center">
            <div className={`font-bold uppercase tracking-wide ${isA4 ? 'text-[22px]' : 'text-[17px]'}`}>
              HÓA ĐƠN BÁN LẺ
            </div>
            <div className={`mt-0.5 italic ${isA4 ? 'text-[13px]' : 'text-[11.5px]'}`}>
              Số:{' '}
              <span className="font-bold not-italic">
                {invoiceCode || '.........................'}
              </span>
            </div>
            <div className={`mt-1 font-semibold uppercase leading-tight ${isA4 ? 'text-[10.5px]' : 'text-[9px]'}`}>
              BÁN LÚA, GẠO, TẤM CÁM, BỌC, LƯỚI, CAO SU, PƠ NHỰA, CHIẾU, BÁN BỌC NILON CÁC LOẠI
            </div>
          </div>
        </div>

        {/* Customer line */}
        <div className="mt-3 mb-2.5 flex items-baseline gap-1.5">
          <span className="whitespace-nowrap">Họ và tên người mua hàng:</span>
          <span className="flex-1 border-b border-dotted border-black px-1 font-semibold min-h-[1.25em]">
            {printedCustomerName}
          </span>
        </div>

        {/* Items 5-column table */}
        <table className="invoice-table">
          <thead>
            <tr className="text-center font-bold">
              <th className={`w-[8%] px-1 ${isA4 ? 'py-2' : 'py-1.5'}`}>SỐ TT</th>
              <th className={`w-[42%] px-1.5 ${isA4 ? 'py-2' : 'py-1.5'}`}>Tên Hàng</th>
              <th className={`w-[13%] px-1 ${isA4 ? 'py-2' : 'py-1.5'}`}>SỐ Lượng</th>
              <th className={`w-[17%] px-1.5 ${isA4 ? 'py-2' : 'py-1.5'}`}>GIÁ đơn vị</th>
              <th className={`w-[20%] px-1.5 ${isA4 ? 'py-2' : 'py-1.5'}`}>Thành Tiền</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((item, idx) => {
              const qty = item ? Number(item.quantity) : 0;
              const price = item ? Number(item.unitPrice) : 0;
              const lineTotal =
                item && item.lineTotal !== undefined
                  ? Number(item.lineTotal)
                  : Math.round((qty || 0) * (price || 0));

              return (
                <tr key={idx} className={isA4 ? 'h-[30px]' : 'h-[24px]'}>
                  <td className="px-1 text-center">{item ? idx + 1 : ''}</td>
                  <td className="px-2 text-left">{item?.productName || ''}</td>
                  <td className="px-1.5 text-center">
                    {item && qty > 0 ? formatQuantity(qty) : ''}
                  </td>
                  <td className="px-1.5 text-right">
                    {item && item.unitPrice !== '' && item.unitPrice !== null && item.unitPrice !== undefined && Number.isFinite(price) && price > 0
                      ? formatCurrency(price)
                      : ''}
                  </td>
                  <td className="px-1.5 text-right">
                    {item && lineTotal > 0 ? formatCurrency(lineTotal) : ''}
                  </td>
                </tr>
              );
            })}
            <tr className="font-bold">
              <td
                colSpan={4}
                className={`px-2 text-right uppercase ${isA4 ? 'py-2' : 'py-1.5'}`}
              >
                TỔNG CỘNG
              </td>
              <td className={`px-1.5 text-right ${isA4 ? 'py-2 text-[15px]' : 'py-1.5 text-[13.5px]'}`}>
                {totalAmount > 0 ? formatCurrency(totalAmount) : ''}
              </td>
            </tr>
          </tbody>
        </table>

        {/* Total in words */}
        <div className="mt-3 flex items-baseline gap-1.5">
          <span className="whitespace-nowrap">Cộng thành tiền (Viết bằng chữ):</span>
          <span className="flex-1 border-b border-dotted border-black px-1 italic font-semibold min-h-[1.25em]">
            {amountWords}
          </span>
        </div>

        {/* Date & Signature */}
        <div className={`mt-4 flex justify-end ${isA4 ? 'pb-16' : 'pb-12'}`}>
          <div className="w-[52%] text-center">
            <div className="italic">
              Ngày <span className="font-semibold not-italic">{displayDate.format('DD')}</span>{' '}
              tháng <span className="font-semibold not-italic">{displayDate.format('MM')}</span>{' '}
              năm <span className="font-semibold not-italic">{displayDate.format('YYYY')}</span>
            </div>
            <div className="mt-1 font-bold uppercase">NGƯỜI VIẾT HÓA ĐƠN</div>
          </div>
        </div>
      </div>
    </>
  );
}
