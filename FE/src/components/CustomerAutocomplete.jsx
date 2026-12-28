import React, { useMemo, useRef, useState } from 'react';
import { User, X } from 'lucide-react';
import { normalizeVi } from '../utils/formatters';

export default function CustomerAutocomplete({
  value,
  onChange,
  customers = [],
  placeholder = 'Nhập họ và tên người mua (để trống = Khách lẻ)',
  onEnterNext,
}) {
  const [open, setOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(-1);
  const blurTimeoutRef = useRef(null);

  const suggestions = useMemo(() => {
    const query = value ? value.trim() : '';
    const filtered = query
      ? customers.filter((name) => normalizeVi(name).includes(normalizeVi(query)))
      : customers;
    return filtered.slice(0, 8);
  }, [customers, value]);

  const handleSelect = (name) => {
    onChange(name);
    setOpen(false);
    setActiveIndex(-1);
    if (onEnterNext) {
      setTimeout(() => onEnterNext(), 0);
    }
  };

  const handleKeyDown = (e) => {
    if (open && suggestions.length > 0) {
      if (e.key === 'ArrowDown') {
        e.preventDefault();
        setActiveIndex((prev) => (prev + 1) % suggestions.length);
        return;
      }
      if (e.key === 'ArrowUp') {
        e.preventDefault();
        setActiveIndex((prev) => (prev <= 0 ? suggestions.length - 1 : prev - 1));
        return;
      }
      if (e.key === 'Enter' && activeIndex >= 0 && suggestions[activeIndex]) {
        e.preventDefault();
        handleSelect(suggestions[activeIndex]);
        return;
      }
      if (e.key === 'Escape') {
        setOpen(false);
        setActiveIndex(-1);
        return;
      }
    }

    if (e.key === 'Enter' && onEnterNext) {
      e.preventDefault();
      setOpen(false);
      onEnterNext();
    }
  };

  return (
    <div className="relative">
      <User className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
      <input
        type="text"
        value={value}
        onChange={(e) => {
          onChange(e.target.value);
          setOpen(true);
          setActiveIndex(-1);
        }}
        onFocus={() => {
          if (blurTimeoutRef.current) clearTimeout(blurTimeoutRef.current);
          setOpen(true);
        }}
        onBlur={() => {
          blurTimeoutRef.current = setTimeout(() => {
            setOpen(false);
            setActiveIndex(-1);
          }, 150);
        }}
        onKeyDown={handleKeyDown}
        placeholder={placeholder}
        className="w-full rounded-lg border border-slate-300 bg-white py-2 pl-9 pr-8 text-sm text-slate-900 focus:border-emerald-600 focus:outline-none focus:ring-1 focus:ring-emerald-600"
      />
      {value && (
        <button
          type="button"
          onClick={() => onChange('')}
          tabIndex={-1}
          className="absolute right-2.5 top-2.5 text-slate-400 hover:text-slate-600 cursor-pointer"
          title="Xóa tên"
        >
          <X className="h-4 w-4" />
        </button>
      )}

      {open && suggestions.length > 0 && (
        <ul className="absolute left-0 right-0 z-40 mt-1 max-h-52 overflow-y-auto rounded-lg border border-slate-200 bg-white py-1 shadow-lg">
          {suggestions.map((name, idx) => (
            <li key={name}>
              <button
                type="button"
                onMouseDown={(e) => {
                  e.preventDefault();
                  handleSelect(name);
                }}
                className={`flex w-full items-center gap-2 px-3 py-2 text-left text-sm cursor-pointer ${
                  idx === activeIndex
                    ? 'bg-emerald-50 font-semibold text-emerald-900'
                    : 'text-slate-700 hover:bg-slate-50'
                }`}
              >
                <User className="h-3.5 w-3.5 text-slate-400" />
                <span>{name}</span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
