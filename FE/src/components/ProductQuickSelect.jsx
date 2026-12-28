import React, { useMemo, useState } from 'react';
import CreatableSelect from 'react-select/creatable';
import axiosClient, { getApiErrorMessage } from '../api/axiosClient';
import { normalizeVi } from '../utils/formatters';

const selectStyles = {
  control: (base, state) => ({
    ...base,
    minHeight: '38px',
    borderColor: state.isFocused ? '#059669' : '#cbd5e1',
    boxShadow: state.isFocused ? '0 0 0 1px #059669' : 'none',
    '&:hover': {
      borderColor: state.isFocused ? '#059669' : '#94a3b8',
    },
    fontSize: '0.925rem',
  }),
  menuPortal: (base) => ({
    ...base,
    zIndex: 9999,
  }),
  menu: (base) => ({
    ...base,
    fontSize: '0.925rem',
  }),
  option: (base, state) => ({
    ...base,
    backgroundColor: state.isSelected
      ? '#059669'
      : state.isFocused
      ? '#ecfdf5'
      : '#ffffff',
    color: state.isSelected ? '#ffffff' : '#0f172a',
    cursor: 'pointer',
  }),
};

export default function ProductQuickSelect({
  products,
  value,
  onChange,
  onProductCreated,
  onAfterSelect,
  selectRef,
  onError,
}) {
  const [creating, setCreating] = useState(false);

  const options = useMemo(
    () =>
      products.map((p) => ({
        value: p.id,
        label: p.name,
        product: p,
      })),
    [products]
  );

  const selectedOption = useMemo(() => {
    if (!value?.productName) return null;
    const found = options.find(
      (opt) =>
        (value.productId && opt.value === value.productId) ||
        opt.label.toLowerCase() === value.productName.toLowerCase()
    );
    if (found) return found;
    return {
      value: value.productId || value.productName,
      label: value.productName,
    };
  }, [options, value]);

  const filterOption = (option, rawInput) => {
    if (!rawInput) return true;
    if (option.data?.__isNew__) return true;
    return normalizeVi(option.label).includes(normalizeVi(rawInput));
  };

  const handleSelectChange = (option) => {
    if (!option) {
      onChange({ productId: null, productName: '' });
      return;
    }
    onChange({
      productId: typeof option.value === 'number' ? option.value : null,
      productName: option.label,
    });
    if (onAfterSelect) {
      setTimeout(() => onAfterSelect(), 0);
    }
  };

  const handleCreate = async (inputValue) => {
    const trimmed = inputValue.trim().replace(/\s+/g, ' ');
    if (!trimmed) return;

    setCreating(true);
    try {
      const { data: created } = await axiosClient.post('/products', {
        name: trimmed,
      });
      if (onProductCreated) {
        onProductCreated(created);
      }
      onChange({
        productId: created.id,
        productName: created.name,
      });
      if (onAfterSelect) {
        setTimeout(() => onAfterSelect(), 0);
      }
    } catch (err) {
      if (onError) {
        onError(getApiErrorMessage(err, 'Không thể thêm mặt hàng mới.'));
      }
    } finally {
      setCreating(false);
    }
  };

  return (
    <CreatableSelect
      ref={selectRef}
      isClearable
      isLoading={creating}
      isDisabled={creating}
      options={options}
      value={selectedOption}
      onChange={handleSelectChange}
      onCreateOption={handleCreate}
      filterOption={filterOption}
      formatCreateLabel={(input) => `+ Thêm mới "${input}"`}
      noOptionsMessage={() => 'Nhập tên hàng để thêm mới'}
      placeholder="Gõ chọn hoặc thêm tên hàng..."
      styles={selectStyles}
      menuPortalTarget={typeof document !== 'undefined' ? document.body : null}
      menuPosition="fixed"
    />
  );
}
