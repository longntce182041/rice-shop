import React, { useMemo, useState } from 'react';
import { X, Search, Pencil, Trash2, Check, Plus } from 'lucide-react';
import axiosClient, { getApiErrorMessage } from '../api/axiosClient';
import { normalizeVi } from '../utils/formatters';

export default function ProductManagerModal({
  isOpen,
  onClose,
  products,
  onProductsChanged,
}) {
  const [search, setSearch] = useState('');
  const [newName, setNewName] = useState('');
  const [editingId, setEditingId] = useState(null);
  const [editingName, setEditingName] = useState('');
  const [busyId, setBusyId] = useState(null);
  const [error, setError] = useState('');
  const [info, setInfo] = useState('');

  const filtered = useMemo(() => {
    if (!search.trim()) return products;
    return products.filter((p) => normalizeVi(p.name).includes(normalizeVi(search)));
  }, [products, search]);

  if (!isOpen) return null;

  const handleAdd = async (e) => {
    e.preventDefault();
    const trimmed = newName.trim().replace(/\s+/g, ' ');
    if (!trimmed) return;
    setError('');
    setInfo('');
    setBusyId('new');
    try {
      await axiosClient.post('/products', { name: trimmed });
      setNewName('');
      setInfo(`Đã thêm "${trimmed}" vào danh mục.`);
      await onProductsChanged();
    } catch (err) {
      setError(getApiErrorMessage(err));
    } finally {
      setBusyId(null);
    }
  };

  const startEdit = (product) => {
    setEditingId(product.id);
    setEditingName(product.name);
    setError('');
    setInfo('');
  };

  const handleSaveEdit = async (id) => {
    const trimmed = editingName.trim().replace(/\s+/g, ' ');
    if (!trimmed) {
      setError('Tên hàng không được để trống.');
      return;
    }
    setError('');
    setInfo('');
    setBusyId(id);
    try {
      await axiosClient.put(`/products/${id}`, { name: trimmed });
      setEditingId(null);
      setInfo('Đã cập nhật tên hàng.');
      await onProductsChanged();
    } catch (err) {
      setError(getApiErrorMessage(err));
    } finally {
      setBusyId(null);
    }
  };

  const handleDelete = async (product) => {
    const confirmed = window.confirm(
      `Xóa "${product.name}" khỏi danh mục gợi ý?\n\nLưu ý: Các hóa đơn đã lập trước đây vẫn được giữ nguyên không bị ảnh hưởng.`
    );
    if (!confirmed) return;

    setError('');
    setInfo('');
    setBusyId(product.id);
    try {
      await axiosClient.delete(`/products/${product.id}`);
      setInfo(`Đã xóa "${product.name}" khỏi danh mục.`);
      await onProductsChanged();
    } catch (err) {
      setError(getApiErrorMessage(err));
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="no-print fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
      <div className="flex max-h-[85vh] w-full max-w-xl flex-col rounded-xl bg-white shadow-2xl">
        <div className="flex items-center justify-between border-b border-slate-200 px-5 py-3.5">
          <div>
            <h2 className="text-lg font-bold text-slate-900">
              Quản lý danh mục tên hàng
            </h2>
            <p className="text-xs text-slate-500">
              Sửa tên hàng gõ nhầm hoặc xóa tên thừa. Giá bán vẫn tự nhập khi lập hóa đơn.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-800 cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="space-y-3 border-b border-slate-200 px-5 py-3.5">
          <form onSubmit={handleAdd} className="flex gap-2">
            <input
              type="text"
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              placeholder="Thêm nhanh tên hàng mới (VD: Gạo Thơm Thái)..."
              className="flex-1 rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-emerald-600 focus:outline-none focus:ring-1 focus:ring-emerald-600"
            />
            <button
              type="submit"
              disabled={busyId === 'new' || !newName.trim()}
              className="flex items-center gap-1.5 rounded-lg bg-emerald-700 px-3.5 py-2 text-sm font-semibold text-white hover:bg-emerald-800 disabled:opacity-50 cursor-pointer"
            >
              <Plus className="h-4 w-4" />
              Thêm
            </button>
          </form>

          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Tìm tên hàng trong danh mục..."
              className="w-full rounded-lg border border-slate-300 py-2 pl-9 pr-3 text-sm focus:border-emerald-600 focus:outline-none focus:ring-1 focus:ring-emerald-600"
            />
          </div>

          {error && (
            <div className="rounded-lg bg-red-50 px-3 py-2 text-xs font-medium text-red-700">
              {error}
            </div>
          )}
          {info && (
            <div className="rounded-lg bg-emerald-50 px-3 py-2 text-xs font-medium text-emerald-800">
              {info}
            </div>
          )}
        </div>

        <div className="flex-1 overflow-y-auto px-5 py-2">
          {filtered.length === 0 ? (
            <p className="py-8 text-center text-sm text-slate-500">
              Không tìm thấy mặt hàng phù hợp.
            </p>
          ) : (
            <ul className="divide-y divide-slate-100">
              {filtered.map((product) => {
                const isEditing = editingId === product.id;
                const isBusy = busyId === product.id;
                return (
                  <li
                    key={product.id}
                    className="flex items-center justify-between gap-2 py-2.5"
                  >
                    {isEditing ? (
                      <input
                        type="text"
                        value={editingName}
                        onChange={(e) => setEditingName(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') handleSaveEdit(product.id);
                          if (e.key === 'Escape') setEditingId(null);
                        }}
                        autoFocus
                        className="flex-1 rounded-md border border-emerald-500 px-2.5 py-1.5 text-sm focus:outline-none focus:ring-1 focus:ring-emerald-600"
                      />
                    ) : (
                      <span className="text-sm font-medium text-slate-800">
                        {product.name}
                      </span>
                    )}

                    <div className="flex items-center gap-1">
                      {isEditing ? (
                        <>
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => handleSaveEdit(product.id)}
                            className="rounded-md bg-emerald-600 p-1.5 text-white hover:bg-emerald-700 disabled:opacity-50 cursor-pointer"
                            title="Lưu"
                          >
                            <Check className="h-4 w-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setEditingId(null)}
                            className="rounded-md bg-slate-200 p-1.5 text-slate-700 hover:bg-slate-300 cursor-pointer"
                            title="Hủy"
                          >
                            <X className="h-4 w-4" />
                          </button>
                        </>
                      ) : (
                        <>
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => startEdit(product)}
                            className="rounded-md p-1.5 text-slate-500 hover:bg-slate-100 hover:text-emerald-700 cursor-pointer"
                            title="Sửa tên"
                          >
                            <Pencil className="h-4 w-4" />
                          </button>
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => handleDelete(product)}
                            className="rounded-md p-1.5 text-slate-500 hover:bg-red-50 hover:text-red-600 cursor-pointer"
                            title="Xóa khỏi danh mục"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </>
                      )}
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </div>

        <div className="flex items-center justify-between border-t border-slate-200 bg-slate-50 px-5 py-3 rounded-b-xl">
          <span className="text-xs text-slate-500">
            Tổng cộng: <strong>{products.length}</strong> mặt hàng
          </span>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg bg-slate-800 px-4 py-1.5 text-sm font-semibold text-white hover:bg-slate-900 cursor-pointer"
          >
            Đóng
          </button>
        </div>
      </div>
    </div>
  );
}
