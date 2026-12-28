import React, { useState } from 'react';
import Navbar from './components/Navbar';
import CreateInvoicePage from './pages/CreateInvoicePage';
import InvoiceListPage from './pages/InvoiceListPage';
import DashboardPage from './pages/DashboardPage';

export default function App() {
  const [activeTab, setActiveTab] = useState('create');
  const [editingInvoice, setEditingInvoice] = useState(null);
  const [listInitialFilter, setListInitialFilter] = useState(null);
  const [paperSize, setPaperSize] = useState('A5');

  const handleEditInvoice = (invoice) => {
    setEditingInvoice(invoice);
    setActiveTab('create');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleInspectCustomerDebt = (customerName) => {
    setListInitialFilter({
      customerName,
      status: 'unpaid',
    });
    setActiveTab('list');
  };

  const handleChangeTab = (tab) => {
    setActiveTab(tab);
  };

  return (
    <div className="min-h-screen bg-slate-100 print:min-h-0 print:bg-white">
      <Navbar
        activeTab={activeTab}
        onChangeTab={handleChangeTab}
        editingInvoice={editingInvoice}
      />

      <main className="pb-8 print:pb-0">
        {activeTab === 'create' && (
          <CreateInvoicePage
            editingInvoice={editingInvoice}
            onCancelEdit={() => setEditingInvoice(null)}
            onSavedSuccess={(saved) => {
              if (editingInvoice && saved.id === editingInvoice.id) {
                setEditingInvoice(saved);
              }
            }}
            paperSize={paperSize}
            onChangePaperSize={setPaperSize}
          />
        )}

        {activeTab === 'list' && (
          <InvoiceListPage
            onEditInvoice={handleEditInvoice}
            initialFilter={listInitialFilter}
            onClearInitialFilter={() => setListInitialFilter(null)}
            paperSize={paperSize}
            onChangePaperSize={setPaperSize}
          />
        )}

        {activeTab === 'dashboard' && (
          <DashboardPage onInspectCustomerDebt={handleInspectCustomerDebt} />
        )}
      </main>
    </div>
  );
}
