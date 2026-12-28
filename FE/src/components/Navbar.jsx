import React from 'react';
import { FilePlus2, FileText, BarChart3, Store } from 'lucide-react';

const NAV_ITEMS = [
  { id: 'create', label: 'Lập Hóa Đơn', icon: FilePlus2 },
  { id: 'list', label: 'Danh Sách Hóa Đơn', icon: FileText },
  { id: 'dashboard', label: 'Thống Kê & Sao Lưu', icon: BarChart3 },
];

export default function Navbar({ activeTab, onChangeTab, editingInvoice }) {
  return (
    <header className="no-print sticky top-0 z-30 bg-emerald-800 text-white shadow-md">
      <div className="mx-auto flex max-w-[1440px] flex-wrap items-center justify-between gap-3 px-4 py-2.5">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-emerald-700 ring-1 ring-emerald-500/50">
            <Store className="h-6 w-6 text-amber-300" />
          </div>
          <div>
            <h1 className="text-lg font-bold tracking-wide leading-tight">
              CỬA HÀNG MỘNG THẮM
            </h1>
            <p className="text-xs text-emerald-100/90">
              Hệ thống Quản lý &amp; In Hóa Đơn Bán Lẻ • DĐ: 0919 745 506
            </p>
          </div>
        </div>

        <nav className="flex flex-wrap items-center gap-1.5">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onChangeTab(item.id)}
                className={`flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-semibold transition-colors cursor-pointer ${
                  isActive
                    ? 'bg-white text-emerald-900 shadow-sm'
                    : 'text-emerald-50 hover:bg-emerald-700/80'
                }`}
              >
                <Icon className="h-4 w-4" />
                <span>{item.label}</span>
                {item.id === 'create' && editingInvoice && (
                  <span className="ml-1 rounded bg-amber-500 px-1.5 py-0.5 text-[11px] font-bold text-white">
                    Đang sửa
                  </span>
                )}
              </button>
            );
          })}
        </nav>
      </div>
    </header>
  );
}
