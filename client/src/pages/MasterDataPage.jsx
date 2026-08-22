import React, { useState, useEffect, useCallback } from 'react';
import { 
  Database, 
  Users, 
  Layers, 
  Ship, 
  Anchor, 
  Tag, 
  Package, 
  Box, 
  FileText, 
  FileSpreadsheet,
  Plus, 
  UploadCloud, 
  Download, 
  Search, 
  Edit, 
  Trash2, 
  ChevronDown, 
  ChevronRight, 
  ChevronLeft,
  RefreshCw, 
  ExternalLink,
  CheckCircle2,
  AlertCircle,
  FileCheck,
  Printer
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { exportRecords, downloadTemplate } from '../utils/fileImportExport';
import MasterTableFormModal from '../components/MasterTableFormModal';
import BillOfLadingFormModal from '../components/BillOfLadingFormModal';
import InvoiceFormModal from '../components/InvoiceFormModal';
import InvoicePrintModal from '../components/InvoicePrintModal';
import PackingListFormModal from '../components/PackingListFormModal';
import PackingListPrintModal from '../components/PackingListPrintModal';
import ImportModal from '../components/ImportModal';
import LetterOfAuthorityModal from '../components/LetterOfAuthorityModal';

export default function MasterDataPage({ initialTab = 'account_ledgers' }) {
  const { token } = useAuth();
  const { addToast } = useToast();

  const [activeTable, setActiveTable] = useState(initialTab);
  const [records, setRecords] = useState([]);
  const [loading, setLoading] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [lookups, setLookups] = useState({});

  useEffect(() => {
    if (initialTab) {
      setActiveTable(initialTab);
    }
  }, [initialTab]);

  // Modals state
  const [isFormModalOpen, setIsFormModalOpen] = useState(false);
  const [isBLModalOpen, setIsBLModalOpen] = useState(false);
  const [autoPromptPdfBL, setAutoPromptPdfBL] = useState(false);
  const [isInvoiceModalOpen, setIsInvoiceModalOpen] = useState(false);
  const [autoPromptPdfInvoice, setAutoPromptPdfInvoice] = useState(false);
  const [isInvoicePrintModalOpen, setIsInvoicePrintModalOpen] = useState(false);
  const [selectedPrintInvoice, setSelectedPrintInvoice] = useState(null);
  const [isPackingListModalOpen, setIsPackingListModalOpen] = useState(false);
  const [isPackingListPrintModalOpen, setIsPackingListPrintModalOpen] = useState(false);
  const [selectedPrintPackingList, setSelectedPrintPackingList] = useState(null);
  const [isImportModalOpen, setIsImportModalOpen] = useState(false);
  const [isLOAModalOpen, setIsLOAModalOpen] = useState(false);
  const [selectedLOABL, setSelectedLOABL] = useState(null);
  const [editingRecord, setEditingRecord] = useState(null);

  // Expandable rows for Bill of Lading, Invoices, Packing Lists
  const [expandedBLs, setExpandedBLs] = useState({});
  const [expandedInvoices, setExpandedInvoices] = useState({});
  const [expandedPLs, setExpandedPLs] = useState({});

  const masterTabs = [
    { key: 'account_groups', label: 'Account Groups', icon: Layers, desc: 'Group categorizations' },
    { key: 'account_ledgers', label: 'Account Ledgers', icon: Users, desc: 'Parties, Debtors, Creditors & Agents' },
    { key: 'item_groups', label: 'Item Groups', icon: Layers, desc: 'Commodity & product categories' },
    { key: 'item_masters', label: 'Item Masters', icon: Package, desc: 'Products, packings & rates' },
    { key: 'brands', label: 'Brands', icon: Tag, desc: 'Product brand classifications' },
    { key: 'shipping_lines', label: 'Shipping Lines', icon: Ship, desc: 'Ocean carrier master' },
    { key: 'port_countries', label: 'Port Countries', icon: Anchor, desc: 'Global sea ports & loading hubs' },
    { key: 'containers', label: 'Container Types', icon: Box, desc: 'ISO container specifications' },
    { key: 'invoices', label: 'Invoices', icon: FileSpreadsheet, desc: 'Commercial import invoices & line items' },
    { key: 'packing_lists', label: 'Packing Lists', icon: Package, desc: 'Cargo package breakdown & weights' },
    { key: 'bill_of_ladings', label: 'Bill of Lading', icon: FileText, desc: 'B/L Header & Container breakdown' },
  ];

  // Fetch Lookups for dropdowns
  const fetchLookups = useCallback(async () => {
    try {
      const res = await fetch('/api/masters/lookups', {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      const data = await res.json();
      if (res.ok && data.success) {
        setLookups(data.data);
      }
    } catch (err) {
      console.error('Error loading lookups:', err);
    }
  }, [token]);

  // Fetch records for active table
  const fetchRecords = useCallback(async () => {
    if (!token) return;
    try {
      setLoading(true);
      const url = activeTable === 'bill_of_ladings' 
        ? '/api/masters/bl' 
        : activeTable === 'invoices'
        ? '/api/masters/invoices'
        : activeTable === 'packing_lists'
        ? '/api/masters/packing_lists'
        : `/api/masters/${activeTable}`;

      const res = await fetch(url, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      const data = await res.json();
      if (res.ok && data.success) {
        setRecords(data.records || []);
      }
    } catch (err) {
      addToast(`Failed to load ${activeTable} data`, 'error');
    } finally {
      setLoading(false);
    }
  }, [activeTable, token, addToast]);

  useEffect(() => {
    fetchLookups();
  }, [fetchLookups]);

  useEffect(() => {
    fetchRecords();
    setSearchQuery('');
  }, [fetchRecords]);

  const handleDelete = async (id, nameLabel) => {
    if (!window.confirm(`Are you sure you want to delete "${nameLabel || 'this record'}"?`)) return;

    try {
      const url = activeTable === 'bill_of_ladings'
        ? `/api/masters/bl/${id}`
        : activeTable === 'invoices'
        ? `/api/masters/invoices/${id}`
        : activeTable === 'packing_lists'
        ? `/api/masters/packing_lists/${id}`
        : `/api/masters/${activeTable}/${id}`;

      const res = await fetch(url, {
        method: 'DELETE',
        headers: { 'Authorization': `Bearer ${token}` }
      });

      const data = await res.json();
      if (res.ok && data.success) {
        addToast(data.message || 'Record deleted', 'success');
        fetchRecords();
        fetchLookups();
      } else {
        addToast(data.message || 'Delete failed', 'error');
      }
    } catch (err) {
      addToast(err.message || 'Delete error', 'error');
    }
  };

  const handleOpenAddModal = () => {
    setEditingRecord(null);
    setAutoPromptPdfBL(false);
    if (activeTable === 'bill_of_ladings') {
      setIsBLModalOpen(true);
    } else if (activeTable === 'invoices') {
      setIsInvoiceModalOpen(true);
    } else if (activeTable === 'packing_lists') {
      setIsPackingListModalOpen(true);
    } else {
      setIsFormModalOpen(true);
    }
  };

  const handleEditRecord = (rec) => {
    setEditingRecord(rec);
    setAutoPromptPdfBL(false);
    if (activeTable === 'bill_of_ladings') {
      setIsBLModalOpen(true);
    } else if (activeTable === 'invoices') {
      setIsInvoiceModalOpen(true);
    } else if (activeTable === 'packing_lists') {
      setIsPackingListModalOpen(true);
    } else {
      setIsFormModalOpen(true);
    }
  };

  const toggleExpandBL = (blId) => {
    setExpandedBLs(prev => ({ ...prev, [blId]: !prev[blId] }));
  };

  const toggleExpandInvoice = (invId) => {
    setExpandedInvoices(prev => ({ ...prev, [invId]: !prev[invId] }));
  };

  const toggleExpandPL = (plId) => {
    setExpandedPLs(prev => ({ ...prev, [plId]: !prev[plId] }));
  };

  const handleGenerateLOA = (blRec) => {
    setSelectedLOABL(blRec);
    setIsLOAModalOpen(true);
  };

  // Sorting state
  const [sortConfig, setSortConfig] = useState({ key: '', direction: 'asc' });

  // Pagination state
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  const handleSort = (columnKey) => {
    setSortConfig(prev => {
      if (prev.key === columnKey) {
        return { key: columnKey, direction: prev.direction === 'asc' ? 'desc' : 'asc' };
      }
      return { key: columnKey, direction: 'asc' };
    });
  };

  // Reset pagination on table or search change
  useEffect(() => {
    setCurrentPage(1);
  }, [activeTable, searchQuery]);

  // Filter records by search query
  const filteredRecords = records.filter(r => {
    if (!searchQuery.trim()) return true;
    const q = searchQuery.toLowerCase();
    return Object.values(r).some(val => 
      val && String(val).toLowerCase().includes(q)
    );
  });

  // Sort records
  const sortedRecords = [...filteredRecords].sort((a, b) => {
    if (!sortConfig.key) return 0;
    let valA = a[sortConfig.key];
    let valB = b[sortConfig.key];

    if (valA === undefined || valA === null) valA = '';
    if (valB === undefined || valB === null) valB = '';

    const numA = Number(valA);
    const numB = Number(valB);
    if (!isNaN(numA) && !isNaN(numB) && valA !== '' && valB !== '') {
      return sortConfig.direction === 'asc' ? numA - numB : numB - numA;
    }

    const strA = String(valA).toLowerCase();
    const strB = String(valB).toLowerCase();
    if (strA < strB) return sortConfig.direction === 'asc' ? -1 : 1;
    if (strA > strB) return sortConfig.direction === 'asc' ? 1 : -1;
    return 0;
  });

  // Paginated records
  const totalRecords = sortedRecords.length;
  const totalPages = Math.max(1, Math.ceil(totalRecords / pageSize));
  const startIndex = (currentPage - 1) * pageSize;
  const paginatedRecords = sortedRecords.slice(startIndex, startIndex + pageSize);

  const activeTabMeta = masterTabs.find(t => t.key === activeTable) || masterTabs[0];

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '14px', animation: 'fadeIn 0.2s ease-out' }}>
      {/* Control Bar & Actions */}
      <div style={{
        display: 'flex',
        flexWrap: 'wrap',
        alignItems: 'center',
        justifyContent: 'space-between',
        gap: '12px',
        background: '#ffffff',
        padding: '12px 18px',
        borderRadius: 'var(--radius-lg)',
        border: '1px solid var(--border-subtle)'
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
          <span style={{ fontSize: '1.15rem', fontWeight: 800, color: 'var(--text-primary)' }}>
            {activeTabMeta.label}
          </span>
          <span className="badge badge-blue" style={{ fontSize: '0.72rem', padding: '2px 8px' }}>
            {totalRecords} records
          </span>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
          <div style={{ position: 'relative', width: '230px' }}>
            <Search size={14} style={{ position: 'absolute', left: '10px', top: '9px', color: 'var(--text-muted)' }} />
            <input
              type="text"
              placeholder={`Search ${activeTabMeta.label}...`}
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="input-field"
              style={{ paddingLeft: '32px', paddingRight: '10px', fontSize: '0.8rem', height: '32px' }}
            />
          </div>

          {activeTable === 'bill_of_ladings' && (
            <button
              onClick={() => {
                setEditingRecord(null);
                setAutoPromptPdfBL(true);
                setIsBLModalOpen(true);
              }}
              className="btn-secondary"
              style={{ fontSize: '0.8rem', padding: '0 12px', height: '32px', color: '#2563eb', borderColor: '#bfdbfe', background: '#eff6ff' }}
              title="Import and auto-fill Bill of Lading from carrier PDF or JPG/PNG image scan"
            >
              <FileText size={14} color="#2563eb" />
              <span>Import PDF / JPG</span>
            </button>
          )}

          {activeTable === 'invoices' && (
            <button
              onClick={() => {
                setEditingRecord(null);
                setAutoPromptPdfInvoice(true);
                setIsInvoiceModalOpen(true);
              }}
              className="btn-secondary"
              style={{ fontSize: '0.8rem', padding: '0 12px', height: '32px', color: '#059669', borderColor: '#a7f3d0', background: '#ecfdf5' }}
              title="Import and auto-fill Commercial Invoice from PDF or JPG/PNG image scan"
            >
              <FileText size={14} color="#059669" />
              <span>Import PDF / JPG</span>
            </button>
          )}

          <button
            onClick={handleOpenAddModal}
            className="btn-primary"
            style={{ fontSize: '0.8rem', padding: '0 12px', height: '32px' }}
          >
            <Plus size={14} />
            <span>Add {activeTabMeta.label}</span>
          </button>

          <button
            onClick={fetchRecords}
            className="btn-ghost"
            style={{
              width: '32px',
              height: '32px',
              border: '1px solid var(--border-subtle)',
              borderRadius: 'var(--radius-md)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
            }}
            title="Refresh Table"
          >
            <RefreshCw size={14} className={loading ? 'pulse-glow' : ''} />
          </button>
        </div>
      </div>

      {/* Main Table Content */}
      <div className="glass-panel" style={{ borderRadius: 'var(--radius-lg)', padding: '12px', overflowX: 'auto', background: '#ffffff', border: '1px solid var(--border-subtle)' }}>
        {renderTableContent(
          activeTable, 
          paginatedRecords, 
          loading, 
          handleEditRecord, 
          handleDelete, 
          expandedBLs, 
          toggleExpandBL,
          expandedInvoices,
          toggleExpandInvoice,
          expandedPLs,
          toggleExpandPL,
          sortConfig,
          handleSort,
          handleGenerateLOA
        )}
      </div>

      {/* Pagination Bar */}
      {totalRecords > 0 && (
        <div style={{
          display: 'flex',
          flexWrap: 'wrap',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: '10px',
          padding: '8px 16px',
          background: '#ffffff',
          borderRadius: 'var(--radius-md)',
          border: '1px solid var(--border-subtle)',
          fontSize: '0.8rem',
          color: 'var(--text-secondary)'
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
            <span>
              Showing <strong style={{ color: 'var(--text-primary)' }}>{Math.min(startIndex + 1, totalRecords)}</strong> to <strong style={{ color: 'var(--text-primary)' }}>{Math.min(startIndex + pageSize, totalRecords)}</strong> of <strong style={{ color: 'var(--text-primary)' }}>{totalRecords}</strong> entries
            </span>

            <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
              <span style={{ fontSize: '0.75rem' }}>Rows:</span>
              <select
                value={pageSize}
                onChange={(e) => {
                  setPageSize(Number(e.target.value));
                  setCurrentPage(1);
                }}
                className="input-field"
                style={{ width: '60px', padding: '2px 4px', height: '26px', fontSize: '0.75rem' }}
              >
                <option value={5}>5</option>
                <option value={10}>10</option>
                <option value={25}>25</option>
                <option value={50}>50</option>
                <option value={100}>100</option>
              </select>
            </div>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
            <button
              onClick={() => setCurrentPage(1)}
              disabled={currentPage === 1}
              className="btn-ghost"
              style={{
                padding: '3px 7px',
                height: '26px',
                fontSize: '0.75rem',
                opacity: currentPage === 1 ? 0.35 : 1,
                cursor: currentPage === 1 ? 'not-allowed' : 'pointer'
              }}
              title="First Page"
            >
              &laquo;
            </button>

            <button
              onClick={() => setCurrentPage(prev => Math.max(prev - 1, 1))}
              disabled={currentPage === 1}
              className="btn-ghost"
              style={{
                padding: '3px 8px',
                height: '26px',
                fontSize: '0.75rem',
                opacity: currentPage === 1 ? 0.35 : 1,
                cursor: currentPage === 1 ? 'not-allowed' : 'pointer',
                display: 'flex',
                alignItems: 'center',
                gap: '2px'
              }}
            >
              <ChevronLeft size={13} /> Prev
            </button>

            <div style={{ display: 'flex', alignItems: 'center', gap: '2px', margin: '0 4px' }}>
              {Array.from({ length: totalPages }, (_, i) => i + 1)
                .filter(p => p === 1 || p === totalPages || (p >= currentPage - 1 && p <= currentPage + 1))
                .map((pageNum, idx, arr) => {
                  const prevNum = arr[idx - 1];
                  const showEllipsis = prevNum && pageNum - prevNum > 1;
                  const isCurrent = pageNum === currentPage;
                  return (
                    <React.Fragment key={pageNum}>
                      {showEllipsis && <span style={{ padding: '0 3px', color: 'var(--text-muted)', fontSize: '0.75rem' }}>...</span>}
                      <button
                        onClick={() => setCurrentPage(pageNum)}
                        style={{
                          minWidth: '26px',
                          height: '26px',
                          padding: '0 5px',
                          borderRadius: 'var(--radius-sm)',
                          border: isCurrent ? 'none' : '1px solid var(--border-subtle)',
                          background: isCurrent ? 'var(--accent-primary)' : 'transparent',
                          color: isCurrent ? '#ffffff' : 'var(--text-primary)',
                          fontWeight: isCurrent ? 700 : 500,
                          fontSize: '0.75rem',
                          cursor: 'pointer',
                          transition: 'all var(--transition-fast)'
                        }}
                      >
                        {pageNum}
                      </button>
                    </React.Fragment>
                  );
                })}
            </div>

            <button
              onClick={() => setCurrentPage(prev => Math.min(prev + 1, totalPages))}
              disabled={currentPage === totalPages}
              className="btn-ghost"
              style={{
                padding: '3px 8px',
                height: '26px',
                fontSize: '0.75rem',
                opacity: currentPage === totalPages ? 0.35 : 1,
                cursor: currentPage === totalPages ? 'not-allowed' : 'pointer',
                display: 'flex',
                alignItems: 'center',
                gap: '2px'
              }}
            >
              Next <ChevronRight size={13} />
            </button>

            <button
              onClick={() => setCurrentPage(totalPages)}
              disabled={currentPage === totalPages}
              className="btn-ghost"
              style={{
                padding: '3px 7px',
                height: '26px',
                fontSize: '0.75rem',
                opacity: currentPage === totalPages ? 0.35 : 1,
                cursor: currentPage === totalPages ? 'not-allowed' : 'pointer'
              }}
              title="Last Page"
            >
              &raquo;
            </button>
          </div>
        </div>
      )}

      {/* Modals */}
      <MasterTableFormModal
        isOpen={isFormModalOpen}
        onClose={() => setIsFormModalOpen(false)}
        tableKey={activeTable}
        editingRecord={editingRecord}
        lookups={lookups}
        onSaveSuccess={() => {
          fetchRecords();
          fetchLookups();
        }}
      />

      <BillOfLadingFormModal
        isOpen={isBLModalOpen}
        onClose={() => {
          setIsBLModalOpen(false);
          setAutoPromptPdfBL(false);
        }}
        editingRecord={editingRecord}
        autoPromptPdf={autoPromptPdfBL}
        lookups={lookups}
        onSaveSuccess={() => {
          fetchRecords();
          fetchLookups();
        }}
      />

      <InvoiceFormModal
        isOpen={isInvoiceModalOpen}
        onClose={() => {
          setIsInvoiceModalOpen(false);
          setAutoPromptPdfInvoice(false);
          setEditingRecord(null);
        }}
        editingRecord={editingRecord}
        autoPromptPdf={autoPromptPdfInvoice}
        lookups={lookups}
        onSaveSuccess={() => {
          fetchRecords();
          fetchLookups();
        }}
      />

      <PackingListFormModal
        isOpen={isPackingListModalOpen}
        onClose={() => {
          setIsPackingListModalOpen(false);
          setEditingRecord(null);
        }}
        editingRecord={editingRecord}
        lookups={lookups}
        onSaveSuccess={() => {
          fetchRecords();
          fetchLookups();
        }}
      />

      <ImportModal
        isOpen={isImportModalOpen}
        onClose={() => setIsImportModalOpen(false)}
        tableKey={activeTable}
        onImportSuccess={() => {
          fetchRecords();
          fetchLookups();
        }}
      />

      <LetterOfAuthorityModal
        isOpen={isLOAModalOpen}
        onClose={() => {
          setIsLOAModalOpen(false);
          setSelectedLOABL(null);
        }}
        blRecord={selectedLOABL}
        lookups={lookups}
        onSaveTemplateSuccess={fetchLookups}
      />

      <InvoicePrintModal
        isOpen={isInvoicePrintModalOpen}
        onClose={() => {
          setIsInvoicePrintModalOpen(false);
          setSelectedPrintInvoice(null);
        }}
        invoiceRecord={selectedPrintInvoice}
        lookups={lookups}
      />

      <PackingListPrintModal
        isOpen={isPackingListPrintModalOpen}
        onClose={() => {
          setIsPackingListPrintModalOpen(false);
          setSelectedPrintPackingList(null);
        }}
        packingListRecord={selectedPrintPackingList}
        lookups={lookups}
      />
    </div>
  );
}

// Sortable Table Header Component
function SortTh({ label, sortKey, sortConfig, onSort, align = 'left', width }) {
  const isSorted = sortConfig?.key === sortKey;
  return (
    <th
      onClick={() => sortKey && onSort && onSort(sortKey)}
      style={{
        padding: '6px 10px',
        color: isSorted ? 'var(--accent-primary)' : 'var(--text-secondary)',
        fontSize: '0.72rem',
        textTransform: 'uppercase',
        letterSpacing: '0.04em',
        fontWeight: isSorted ? 800 : 700,
        cursor: sortKey ? 'pointer' : 'default',
        userSelect: 'none',
        textAlign: align,
        width: width || 'auto',
        borderRight: '1px solid #cbd5e1',
        borderBottom: '1.5px solid #94a3b8',
        background: isSorted ? '#eff6ff' : '#f1f5f9',
        transition: 'all var(--transition-fast)'
      }}
      title={sortKey ? `Click to sort by ${label}` : undefined}
    >
      <div style={{
        display: 'inline-flex',
        alignItems: 'center',
        gap: '4px',
        justifyContent: align === 'right' ? 'flex-end' : 'flex-start'
      }}>
        <span>{label}</span>
        {sortKey && (
          <span style={{
            fontSize: '0.65rem',
            color: isSorted ? 'var(--accent-primary)' : 'var(--text-muted)',
            opacity: isSorted ? 1 : 0.35,
            fontWeight: 800
          }}>
            {isSorted ? (sortConfig?.direction === 'asc' ? '▲' : '▼') : '↕'}
          </span>
        )}
      </div>
    </th>
  );
}

// Table Content Renderers for all Master & Transaction tables
function renderTableContent(
  tableKey, 
  records, 
  loading, 
  onEdit, 
  onDelete, 
  expandedBLs = {}, 
  onToggleExpandBL = () => {},
  expandedInvoices = {},
  onToggleExpandInvoice = () => {},
  expandedPLs = {},
  onToggleExpandPL = () => {},
  sortConfig = {},
  onSort = () => {},
  onGenerateLOA = () => {}
) {
  if (loading) {
    return (
      <div style={{ textAlign: 'center', padding: '40px 0', color: 'var(--text-muted)', fontSize: '0.9rem' }}>
        Loading records from local SQLite...
      </div>
    );
  }

  if (records.length === 0) {
    return (
      <div style={{ textAlign: 'center', padding: '40px 0', color: 'var(--text-muted)' }}>
        <p style={{ fontSize: '1rem', fontWeight: 600, color: 'var(--text-primary)', marginBottom: '4px' }}>No records found</p>
        <p style={{ fontSize: '0.8rem' }}>Click "Add Record" to populate this table.</p>
      </div>
    );
  }

  // 1. Account Ledgers
  if (tableKey === 'account_ledgers') {
    return (
      <table className="excel-grid" style={{ minWidth: '700px' }}>
        <thead>
          <tr>
            <SortTh label="Party / Ledger Name" sortKey="name" sortConfig={sortConfig} onSort={onSort} />
            <SortTh label="Group" sortKey="group_name" sortConfig={sortConfig} onSort={onSort} />
            <SortTh label="Country" sortKey="country" sortConfig={sortConfig} onSort={onSort} />
            <SortTh label="Tax / IEC Code" sortKey="importer_tax_code" sortConfig={sortConfig} onSort={onSort} />
            <SortTh label="Contact Person" sortKey="contact_person" sortConfig={sortConfig} onSort={onSort} />
            <SortTh label="Opening Bal" sortKey="opening_balance" sortConfig={sortConfig} onSort={onSort} />
            <SortTh label="Closing Bal" sortKey="closing_balance" sortConfig={sortConfig} onSort={onSort} />
            <th style={{ padding: '6px 10px', textAlign: 'right', color: 'var(--text-secondary)', fontSize: '0.72rem', textTransform: 'uppercase', borderBottom: '1.5px solid #94a3b8', background: '#f1f5f9' }}>Actions</th>
          </tr>
        </thead>
        <tbody>
          {records.map(r => (
            <tr key={r.id}>
              <td style={{ fontWeight: 600, color: 'var(--text-primary)' }}>
                {r.name}
              </td>
              <td>
                <span className="badge badge-purple" style={{ fontSize: '0.7rem', padding: '1px 6px' }}>{r.group_name}</span>
              </td>
              <td style={{ color: 'var(--text-secondary)' }}>{r.country || '-'}</td>
              <td style={{ fontFamily: 'var(--font-mono)', fontSize: '0.75rem' }}>{r.importer_tax_code || '-'}</td>
              <td style={{ color: 'var(--text-secondary)' }}>{r.contact_person || '-'}</td>
              <td style={{ color: '#34d399', fontWeight: 600 }}>{Number(r.opening_balance).toLocaleString()}</td>
              <td style={{ color: '#60a5fa', fontWeight: 600 }}>{Number(r.closing_balance).toLocaleString()}</td>
              <td style={{ textAlign: 'right' }}>
                <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '4px' }}>
                  <button onClick={() => onEdit(r)} className="btn-ghost" style={{ padding: '2px 4px' }} title="Edit"><Edit size={13} /></button>
                  <button onClick={() => onDelete(r.id, r.name)} className="btn-ghost" style={{ padding: '2px 4px', color: '#fb7185' }} title="Delete"><Trash2 size={13} /></button>
                </div>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    );
  }

  // 2. Account Groups
  if (tableKey === 'account_groups') {
    return (
      <table className="excel-grid" style={{ minWidth: '700px' }}>
        <thead>
          <tr>
            <SortTh label="ID" sortKey="id" sortConfig={sortConfig} onSort={onSort} width="80px" />
            <SortTh label="Group Name" sortKey="group_name" sortConfig={sortConfig} onSort={onSort} />
            <th style={{ padding: '6px 10px', textAlign: 'right', color: 'var(--text-secondary)', fontSize: '0.72rem', textTransform: 'uppercase', borderBottom: '1.5px solid #94a3b8', background: '#f1f5f9' }}>Actions</th>
          </tr>
        </thead>
        <tbody>
          {records.map(r => (
            <tr key={r.id}>
              <td style={{ color: 'var(--text-muted)' }}>#{r.id}</td>
              <td style={{ fontWeight: 700, color: 'var(--text-primary)' }}>{r.group_name}</td>
              <td style={{ textAlign: 'right' }}>
                <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '4px' }}>
                  <button onClick={() => onEdit(r)} className="btn-ghost" style={{ padding: '2px 4px' }}><Edit size={13} /></button>
                  <button onClick={() => onDelete(r.id, r.group_name)} className="btn-ghost" style={{ padding: '2px 4px', color: '#fb7185' }}><Trash2 size={13} /></button>
                </div>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    );
  }

  // 3. Shipping Lines
  if (tableKey === 'shipping_lines') {
    return (
      <table className="excel-grid" style={{ minWidth: '700px' }}>
        <thead>
          <tr>
            <SortTh label="ID" sortKey="id" sortConfig={sortConfig} onSort={onSort} width="80px" />
            <SortTh label="Shipping Line Name" sortKey="shipping_line_name" sortConfig={sortConfig} onSort={onSort} />
            <th style={{ padding: '6px 10px', color: 'var(--text-secondary)', fontSize: '0.72rem', textTransform: 'uppercase', borderRight: '1px solid #cbd5e1', borderBottom: '1.5px solid #94a3b8', background: '#f1f5f9' }}>Status</th>
            <th style={{ padding: '6px 10px', textAlign: 'right', color: 'var(--text-secondary)', fontSize: '0.72rem', textTransform: 'uppercase', borderBottom: '1.5px solid #94a3b8', background: '#f1f5f9' }}>Actions</th>
          </tr>
        </thead>
        <tbody>
          {records.map(r => (
            <tr key={r.id}>
              <td style={{ color: 'var(--text-muted)' }}>#{r.id}</td>
              <td style={{ fontWeight: 700, color: 'var(--text-primary)' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                  <Ship size={14} color="#60a5fa" />
                  <span>{r.shipping_line_name}</span>
                </div>
              </td>
              <td><span className="badge badge-emerald" style={{ fontSize: '0.7rem', padding: '1px 6px' }}>Active Carrier</span></td>
              <td style={{ textAlign: 'right' }}>
                <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '4px' }}>
                  <button onClick={() => onEdit(r)} className="btn-ghost" style={{ padding: '2px 4px' }}><Edit size={13} /></button>
                  <button onClick={() => onDelete(r.id, r.shipping_line_name)} className="btn-ghost" style={{ padding: '2px 4px', color: '#fb7185' }}><Trash2 size={13} /></button>
                </div>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    );
  }

  // 4. Port Countries
  if (tableKey === 'port_countries') {
    return (
      <table className="excel-grid" style={{ minWidth: '700px' }}>
        <thead>
          <tr>
            <SortTh label="Port Name" sortKey="port_name" sortConfig={sortConfig} onSort={onSort} />
            <SortTh label="Country" sortKey="country" sortConfig={sortConfig} onSort={onSort} />
            <th style={{ padding: '6px 10px', color: 'var(--text-secondary)', fontSize: '0.72rem', textTransform: 'uppercase', borderRight: '1px solid #cbd5e1', borderBottom: '1.5px solid #94a3b8', background: '#f1f5f9' }}>Region Status</th>
            <th style={{ padding: '6px 10px', textAlign: 'right', color: 'var(--text-secondary)', fontSize: '0.72rem', textTransform: 'uppercase', borderBottom: '1.5px solid #94a3b8', background: '#f1f5f9' }}>Actions</th>
          </tr>
        </thead>
        <tbody>
          {records.map(r => (
            <tr key={r.id}>
              <td style={{ fontWeight: 700, color: 'var(--text-primary)' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                  <Anchor size={14} color="#38bdf8" />
                  <span>{r.port_name}</span>
                </div>
              </td>
              <td style={{ color: 'var(--text-secondary)' }}>{r.country}</td>
              <td><span className="badge badge-blue" style={{ fontSize: '0.7rem', padding: '1px 6px' }}>Operational Port</span></td>
              <td style={{ textAlign: 'right' }}>
                <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '4px' }}>
                  <button onClick={() => onEdit(r)} className="btn-ghost" style={{ padding: '2px 4px' }}><Edit size={13} /></button>
                  <button onClick={() => onDelete(r.id, r.port_name)} className="btn-ghost" style={{ padding: '2px 4px', color: '#fb7185' }}><Trash2 size={13} /></button>
                </div>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    );
  }

  // 5. Brands
  if (tableKey === 'brands') {
    return (
      <table className="excel-grid" style={{ minWidth: '700px' }}>
        <thead>
          <tr>
            <SortTh label="ID" sortKey="id" sortConfig={sortConfig} onSort={onSort} width="80px" />
            <SortTh label="Brand Name" sortKey="brand_name" sortConfig={sortConfig} onSort={onSort} />
            <th style={{ padding: '6px 10px', color: 'var(--text-secondary)', fontSize: '0.72rem', textTransform: 'uppercase', borderRight: '1px solid #cbd5e1', borderBottom: '1.5px solid #94a3b8', background: '#f1f5f9' }}>Status</th>
            <th style={{ padding: '6px 10px', textAlign: 'right', color: 'var(--text-secondary)', fontSize: '0.72rem', textTransform: 'uppercase', borderBottom: '1.5px solid #94a3b8', background: '#f1f5f9' }}>Actions</th>
          </tr>
        </thead>
        <tbody>
          {records.map(r => (
            <tr key={r.id}>
              <td style={{ color: 'var(--text-muted)' }}>#{r.id}</td>
              <td style={{ fontWeight: 700, color: 'var(--text-primary)' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                  <Tag size={14} color="#c084fc" />
                  <span>{r.brand_name}</span>
                </div>
              </td>
              <td><span className="badge badge-purple" style={{ fontSize: '0.7rem', padding: '1px 6px' }}>Registered Brand</span></td>
              <td style={{ textAlign: 'right' }}>
                <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '4px' }}>
                  <button onClick={() => onEdit(r)} className="btn-ghost" style={{ padding: '2px 4px' }}><Edit size={13} /></button>
                  <button onClick={() => onDelete(r.id, r.brand_name)} className="btn-ghost" style={{ padding: '2px 4px', color: '#fb7185' }}><Trash2 size={13} /></button>
                </div>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    );
  }

  // Item Groups
  if (tableKey === 'item_groups') {
    return (
      <table className="excel-grid" style={{ minWidth: '700px' }}>
        <thead>
          <tr>
            <SortTh label="ID" sortKey="id" sortConfig={sortConfig} onSort={onSort} width="80px" />
            <SortTh label="Item Group Name" sortKey="group_name" sortConfig={sortConfig} onSort={onSort} />
            <SortTh label="Description / Category Notes" sortKey="description" sortConfig={sortConfig} onSort={onSort} />
            <th style={{ padding: '6px 10px', textAlign: 'right', color: 'var(--text-secondary)', fontSize: '0.72rem', textTransform: 'uppercase', borderBottom: '1.5px solid #94a3b8', background: '#f1f5f9' }}>Actions</th>
          </tr>
        </thead>
        <tbody>
          {records.map(r => (
            <tr key={r.id}>
              <td style={{ color: 'var(--text-muted)' }}>#{r.id}</td>
              <td style={{ fontWeight: 700, color: 'var(--text-primary)' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                  <Layers size={14} color="#6366f1" />
                  <span>{r.group_name}</span>
                </div>
              </td>
              <td style={{ color: 'var(--text-secondary)' }}>{r.description || '—'}</td>
              <td style={{ textAlign: 'right' }}>
                <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '4px' }}>
                  <button onClick={() => onEdit(r)} className="btn-ghost" style={{ padding: '2px 4px' }} title="Edit"><Edit size={13} /></button>
                  <button onClick={() => onDelete(r.id, r.group_name)} className="btn-ghost" style={{ padding: '2px 4px', color: '#fb7185' }} title="Delete"><Trash2 size={13} /></button>
                </div>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    );
  }

  // 6. Item Masters
  if (tableKey === 'item_masters') {
    return (
      <table className="excel-grid" style={{ minWidth: '750px' }}>
        <thead>
          <tr>
            <SortTh label="Item / Product Name" sortKey="item_name" sortConfig={sortConfig} onSort={onSort} />
            <SortTh label="Item Group" sortKey="item_group" sortConfig={sortConfig} onSort={onSort} />
            <SortTh label="Brand" sortKey="brand_name" sortConfig={sortConfig} onSort={onSort} />
            <SortTh label="Packing Spec" sortKey="packing" sortConfig={sortConfig} onSort={onSort} />
            <SortTh label="Rate / Unit Price" sortKey="rate" sortConfig={sortConfig} onSort={onSort} />
            <th style={{ padding: '6px 10px', textAlign: 'right', color: 'var(--text-secondary)', fontSize: '0.72rem', textTransform: 'uppercase', borderBottom: '1.5px solid #94a3b8', background: '#f1f5f9' }}>Actions</th>
          </tr>
        </thead>
        <tbody>
          {records.map(r => (
            <tr key={r.id}>
              <td style={{ fontWeight: 700, color: 'var(--text-primary)' }}>{r.item_name}</td>
              <td><span className="badge badge-blue" style={{ fontSize: '0.7rem', padding: '1px 6px' }}>{r.item_group || 'General Cargo'}</span></td>
              <td><span className="badge badge-purple" style={{ fontSize: '0.7rem', padding: '1px 6px' }}>{r.brand_name || 'Standard'}</span></td>
              <td style={{ color: 'var(--text-secondary)' }}>{r.packing || '-'}</td>
              <td style={{ color: '#34d399', fontWeight: 700 }}>${Number(r.rate).toFixed(2)}</td>
              <td style={{ textAlign: 'right' }}>
                <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '4px' }}>
                  <button onClick={() => onEdit(r)} className="btn-ghost" style={{ padding: '2px 4px' }} title="Edit"><Edit size={13} /></button>
                  <button onClick={() => onDelete(r.id, r.item_name)} className="btn-ghost" style={{ padding: '2px 4px', color: '#fb7185' }} title="Delete"><Trash2 size={13} /></button>
                </div>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    );
  }

  // 7. Containers
  if (tableKey === 'containers') {
    return (
      <table className="excel-grid" style={{ minWidth: '700px' }}>
        <thead>
          <tr>
            <SortTh label="ID" sortKey="id" sortConfig={sortConfig} onSort={onSort} width="80px" />
            <SortTh label="Container ISO Type" sortKey="container_type" sortConfig={sortConfig} onSort={onSort} />
            <th style={{ padding: '6px 10px', color: 'var(--text-secondary)', fontSize: '0.72rem', textTransform: 'uppercase', borderRight: '1px solid #cbd5e1', borderBottom: '1.5px solid #94a3b8', background: '#f1f5f9' }}>Standard</th>
            <th style={{ padding: '6px 10px', textAlign: 'right', color: 'var(--text-secondary)', fontSize: '0.72rem', textTransform: 'uppercase', borderBottom: '1.5px solid #94a3b8', background: '#f1f5f9' }}>Actions</th>
          </tr>
        </thead>
        <tbody>
          {records.map(r => (
            <tr key={r.id}>
              <td style={{ color: 'var(--text-muted)' }}>#{r.id}</td>
              <td style={{ fontWeight: 700, color: 'var(--text-primary)' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                  <Box size={14} color="#fbbf24" />
                  <span>{r.container_type}</span>
                </div>
              </td>
              <td><span className="badge badge-amber" style={{ fontSize: '0.7rem', padding: '1px 6px' }}>ISO Freight Standard</span></td>
              <td style={{ textAlign: 'right' }}>
                <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '4px' }}>
                  <button onClick={() => onEdit(r)} className="btn-ghost" style={{ padding: '2px 4px' }}><Edit size={13} /></button>
                  <button onClick={() => onDelete(r.id, r.container_type)} className="btn-ghost" style={{ padding: '2px 4px', color: '#fb7185' }}><Trash2 size={13} /></button>
                </div>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    );
  }

  // 8. Commercial Invoices (Header & Container-wise Items Breakdown)
  if (tableKey === 'invoices') {
    return (
      <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
        <table className="excel-grid" style={{ minWidth: '1050px' }}>
          <thead>
            <tr>
              <th style={{ padding: '6px 8px', width: '30px', borderRight: '1px solid #cbd5e1', borderBottom: '1.5px solid #94a3b8', background: '#f1f5f9' }}></th>
              <SortTh label="Invoice No" sortKey="invoice_no" sortConfig={sortConfig} onSort={onSort} />
              <SortTh label="Linked B/L" sortKey="bl_no" sortConfig={sortConfig} onSort={onSort} />
              <SortTh label="Date" sortKey="invoice_date" sortConfig={sortConfig} onSort={onSort} />
              <SortTh label="Trade Parties (Supplier → Importer)" sortKey="supplier_name" sortConfig={sortConfig} onSort={onSort} />
              <SortTh label="Route (POL ➔ POD)" sortKey="loading_port" sortConfig={sortConfig} onSort={onSort} />
              <SortTh label="Containers & Freight" sortKey="total_freight" sortConfig={sortConfig} onSort={onSort} />
              <SortTh label="Items & Qty" sortKey="totalItemsCount" sortConfig={sortConfig} onSort={onSort} />
              <SortTh label="Total Invoiced" sortKey="total_amount" sortConfig={sortConfig} onSort={onSort} />
              <SortTh label="Status" sortKey="status" sortConfig={sortConfig} onSort={onSort} />
              <th style={{ padding: '6px 10px', textAlign: 'right', color: 'var(--text-secondary)', fontSize: '0.72rem', textTransform: 'uppercase', borderBottom: '1.5px solid #94a3b8', background: '#f1f5f9' }}>Actions</th>
            </tr>
          </thead>
          <tbody>
            {records.map(inv => {
              const isExpanded = !!expandedInvoices[inv.id];
              return (
                <React.Fragment key={inv.id}>
                  <tr style={{ background: isExpanded ? '#eff6ff' : undefined }}>
                    <td style={{ textAlign: 'center', padding: '6px 4px' }}>
                      <button
                        onClick={() => onToggleExpandInvoice(inv.id)}
                        style={{ background: 'transparent', border: 'none', color: 'var(--text-muted)', cursor: 'pointer', display: 'inline-flex', alignItems: 'center' }}
                        title="Toggle invoice container line items"
                      >
                        {isExpanded ? <ChevronDown size={14} /> : <ChevronRight size={14} />}
                      </button>
                    </td>
                    <td style={{ fontWeight: 800, color: 'var(--text-primary)', fontFamily: 'var(--font-mono)' }}>
                      {inv.invoice_no}
                    </td>
                    <td>
                      {inv.bl_no ? (
                        <div style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                          <FileText size={12} color="#2563eb" />
                          <span className="badge badge-blue" style={{ fontFamily: 'var(--font-mono)', fontSize: '0.72rem', padding: '1px 6px' }}>
                            {inv.bl_no}
                          </span>
                        </div>
                      ) : (
                        <span style={{ color: 'var(--text-muted)', fontSize: '0.75rem' }}>— Direct</span>
                      )}
                    </td>
                    <td style={{ color: 'var(--text-secondary)' }}>{inv.invoice_date}</td>
                    <td>
                      <div style={{ fontSize: '0.78rem' }}>
                        <span style={{ fontWeight: 600, color: 'var(--text-primary)' }}>{inv.supplier_name}</span>
                        <span style={{ color: 'var(--text-muted)' }}> &rarr; </span>
                        <span style={{ color: 'var(--text-secondary)' }}>{inv.importer_name}</span>
                      </div>
                    </td>
                    <td>
                      {inv.loading_port || inv.discharge_port ? (
                        <div style={{ fontSize: '0.75rem', display: 'flex', alignItems: 'center', gap: '4px' }}>
                          <span style={{ color: 'var(--text-secondary)', fontWeight: 600 }}>{inv.loading_port || '—'}</span>
                          <span style={{ color: '#2563eb' }}>➔</span>
                          <span style={{ color: 'var(--text-primary)', fontWeight: 600 }}>{inv.discharge_port || '—'}</span>
                          {inv.vessel_no && (
                            <span style={{ color: 'var(--text-muted)', fontSize: '0.7rem' }}>({inv.vessel_no})</span>
                          )}
                        </div>
                      ) : (
                        <span style={{ color: 'var(--text-muted)', fontSize: '0.75rem' }}>—</span>
                      )}
                    </td>
                    <td>
                      <div style={{ display: 'flex', flexDirection: 'column', gap: '2px' }}>
                        <span className="badge badge-purple" style={{ fontSize: '0.68rem', padding: '1px 6px', display: 'inline-flex', alignItems: 'center', gap: '3px' }}>
                          <Box size={10} /> {inv.no_of_containers || inv.totalContainersCount || 1} × {inv.container_type ? inv.container_type.split(' ')[0] : '40FT'}
                        </span>
                        {inv.total_freight > 0 && (
                          <span style={{ fontSize: '0.68rem', color: '#16a34a', fontWeight: 700 }}>
                            Freight: {inv.currency || 'USD'} {Number(inv.total_freight).toLocaleString()}
                          </span>
                        )}
                      </div>
                    </td>
                    <td>
                      <span className="badge badge-blue" style={{ fontSize: '0.7rem', padding: '1px 6px', display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
                        <Package size={10} /> {inv.totalItemsCount || (inv.items?.length || 0)} Lines ({Number(inv.totalQty || 0).toLocaleString()} qty)
                      </span>
                    </td>
                    <td>
                      <div style={{ display: 'flex', flexDirection: 'column' }}>
                        <span style={{ fontWeight: 900, color: 'var(--accent-primary)', fontSize: '0.85rem' }}>
                          {inv.currency || 'USD'} {Number(inv.total_amount || 0).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                        </span>
                        <span style={{ fontSize: '0.68rem', color: 'var(--text-muted)' }}>
                          {inv.incoterm || 'CIF'}
                        </span>
                      </div>
                    </td>
                    <td>
                      <span className={`badge ${inv.status === 'Paid' ? 'badge-emerald' : inv.status === 'Confirmed' ? 'badge-blue' : 'badge-amber'}`} style={{ fontSize: '0.7rem', padding: '1px 6px' }}>
                        {inv.status}
                      </span>
                    </td>
                    <td style={{ textAlign: 'right' }}>
                      <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '4px' }}>
                        <button 
                          onClick={() => {
                            setSelectedPrintInvoice(inv);
                            setIsInvoicePrintModalOpen(true);
                          }} 
                          className="btn-ghost" 
                          style={{ padding: '2px 4px', color: '#059669' }} 
                          title="Print / Save PDF Commercial Invoice"
                        >
                          <Printer size={13} />
                        </button>
                        <button onClick={() => onEdit(inv)} className="btn-ghost" style={{ padding: '2px 4px' }} title="Edit Commercial Invoice">
                          <Edit size={13} />
                        </button>
                        <button onClick={() => onDelete(inv.id, inv.invoice_no)} className="btn-ghost" style={{ padding: '2px 4px', color: '#fb7185' }} title="Delete Invoice">
                          <Trash2 size={13} />
                        </button>
                      </div>
                    </td>
                  </tr>

                  {/* Accordion view for Container-wise Items Breakdown & Costing */}
                  {isExpanded && (
                    <tr style={{ background: '#f8fafc' }}>
                      <td colSpan="11" style={{ padding: '12px 16px', borderBottom: '1px solid #cbd5e1' }}>
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                          {/* Logistics Info Bar */}
                          <div style={{
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'space-between',
                            background: '#eff6ff',
                            padding: '8px 12px',
                            border: '1px solid #bfdbfe',
                            borderRadius: '0px',
                            flexWrap: 'wrap',
                            gap: '10px'
                          }}>
                            <div style={{ display: 'flex', alignItems: 'center', gap: '12px', fontSize: '0.78rem' }}>
                              {inv.bl_no && (
                                <div>
                                  <span style={{ color: 'var(--text-muted)' }}>Master B/L: </span>
                                  <strong style={{ color: '#1d4ed8', fontFamily: 'var(--font-mono)' }}>{inv.bl_no}</strong>
                                </div>
                              )}
                              <div>
                                <span style={{ color: 'var(--text-muted)' }}>Route: </span>
                                <strong>{inv.loading_port || 'POL'} ({inv.loading_country || 'Origin'}) ➔ {inv.discharge_port || 'POD'}</strong>
                              </div>
                              {inv.vessel_no && (
                                <div>
                                  <span style={{ color: 'var(--text-muted)' }}>Vessel/Voy: </span>
                                  <strong>{inv.vessel_no} {inv.voyage_no ? `/ ${inv.voyage_no}` : ''}</strong>
                                </div>
                              )}
                              <div>
                                <span style={{ color: 'var(--text-muted)' }}>Incoterm: </span>
                                <strong className="badge badge-slate" style={{ padding: '1px 5px' }}>{inv.incoterm || 'CIF'}</strong>
                              </div>
                            </div>

                            <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                              <div style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>
                                Payment: <strong>{inv.payment_terms || 'Standard TT'}</strong>
                              </div>
                              <button
                                onClick={() => {
                                  setSelectedPrintInvoice(inv);
                                  setIsInvoicePrintModalOpen(true);
                                }}
                                className="btn-secondary"
                                style={{
                                  fontSize: '0.72rem',
                                  padding: '2px 8px',
                                  height: '24px',
                                  color: '#059669',
                                  borderColor: '#a7f3d0',
                                  background: '#ffffff',
                                  display: 'flex',
                                  alignItems: 'center',
                                  gap: '4px'
                                }}
                                title="Print / PDF Preview"
                              >
                                <Printer size={12} color="#059669" />
                                <span>Print / PDF</span>
                              </button>
                            </div>
                          </div>

                          {/* Freight & Insurance Costing Banner */}
                          <div style={{
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'space-between',
                            background: '#f0fdf4',
                            padding: '8px 12px',
                            border: '1px solid #86efac',
                            borderRadius: '0px',
                            flexWrap: 'wrap',
                            gap: '10px'
                          }}>
                            <div style={{ display: 'flex', alignItems: 'center', gap: '16px', fontSize: '0.78rem' }}>
                              <div>
                                <span style={{ color: '#166534' }}>FOB Commodity Value: </span>
                                <strong style={{ color: 'var(--text-primary)' }}>
                                  {inv.currency || 'USD'} {Number(inv.fob_amount || (inv.total_amount - (inv.total_freight || 0) - (inv.total_insurance || 0))).toLocaleString(undefined, { minimumFractionDigits: 2 })}
                                </strong>
                              </div>
                              <div>
                                <span style={{ color: '#166534' }}>Ocean Freight ({inv.no_of_containers || 0} × {inv.container_type || '40FT'} @ {inv.currency || 'USD'} {Number(inv.freight_rate_per_container || 0).toFixed(2)}): </span>
                                <strong style={{ color: '#15803d' }}>
                                  + {inv.currency || 'USD'} {Number(inv.total_freight || 0).toLocaleString(undefined, { minimumFractionDigits: 2 })}
                                </strong>
                              </div>
                              <div>
                                <span style={{ color: '#166534' }}>Marine Insurance: </span>
                                <strong style={{ color: '#047857' }}>
                                  + {inv.currency || 'USD'} {Number(inv.total_insurance || 0).toLocaleString(undefined, { minimumFractionDigits: 2 })}
                                </strong>
                              </div>
                            </div>

                            <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                              <span style={{ fontSize: '0.82rem', fontWeight: 700, color: 'var(--text-primary)' }}>
                                Total Invoiced Value:
                              </span>
                              <span style={{ fontSize: '1rem', fontWeight: 900, color: 'var(--accent-primary)' }}>
                                {inv.currency || 'USD'} {Number(inv.total_amount || 0).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                              </span>
                            </div>
                          </div>

                          {/* Commodity Items Table */}
                          <table className="excel-grid" style={{ fontSize: '0.75rem' }}>
                            <thead>
                              <tr>
                                <th style={{ width: '35px', textAlign: 'center' }}>#</th>
                                <th>Commodity Item</th>
                                <th>Brand</th>
                                <th>HS Code</th>
                                <th style={{ textAlign: 'right' }}>Quantity</th>
                                <th style={{ textAlign: 'center' }}>Unit</th>
                                <th style={{ textAlign: 'right' }}>Unit Price ({inv.currency || 'USD'})</th>
                                <th style={{ textAlign: 'right' }}>Total Price ({inv.currency || 'USD'})</th>
                              </tr>
                            </thead>
                            <tbody>
                              {(inv.items || []).map((it, itIdx) => (
                                <tr key={itIdx}>
                                  <td style={{ color: 'var(--text-muted)', textAlign: 'center' }}>{itIdx + 1}</td>
                                  <td style={{ fontWeight: 700, color: 'var(--text-primary)' }}>{it.item_name}</td>
                                  <td style={{ color: 'var(--text-secondary)' }}>{it.brand_name || '—'}</td>
                                  <td style={{ fontFamily: 'var(--font-mono)', color: 'var(--text-secondary)' }}>{it.hs_code || '—'}</td>
                                  <td style={{ fontWeight: 600, textAlign: 'right' }}>{Number(it.qty).toLocaleString()}</td>
                                  <td style={{ textAlign: 'center' }}>
                                    <span className="badge badge-slate" style={{ fontSize: '0.68rem', padding: '1px 5px' }}>{it.unit || 'PCS'}</span>
                                  </td>
                                  <td style={{ textAlign: 'right' }}>{Number(it.unit_price).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</td>
                                  <td style={{ fontWeight: 700, color: 'var(--accent-primary)', textAlign: 'right' }}>
                                    {Number(it.total_price || (it.qty * it.unit_price)).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                                  </td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>
                      </td>
                    </tr>
                  )}
                </React.Fragment>
              );
            })}
          </tbody>
        </table>
      </div>
    );
  }

  // 9. Packing Lists (Header & Package Breakdown)
  if (tableKey === 'packing_lists') {
    return (
      <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
        <table className="excel-grid" style={{ minWidth: '750px' }}>
          <thead>
            <tr>
              <th style={{ padding: '6px 8px', width: '30px', borderRight: '1px solid #cbd5e1', borderBottom: '1.5px solid #94a3b8', background: '#f1f5f9' }}></th>
              <SortTh label="Packing List No" sortKey="packing_list_no" sortConfig={sortConfig} onSort={onSort} />
              <SortTh label="Date" sortKey="packing_date" sortConfig={sortConfig} onSort={onSort} />
              <SortTh label="Linked Invoice" sortKey="invoice_no" sortConfig={sortConfig} onSort={onSort} />
              <SortTh label="Supplier → Importer" sortKey="supplier_name" sortConfig={sortConfig} onSort={onSort} />
              <SortTh label="Total Pkgs" sortKey="total_packages" sortConfig={sortConfig} onSort={onSort} />
              <SortTh label="Net Wt (Kg)" sortKey="total_net_wt" sortConfig={sortConfig} onSort={onSort} />
              <SortTh label="Gross Wt (Kg)" sortKey="total_gross_wt" sortConfig={sortConfig} onSort={onSort} />
              <SortTh label="CBM" sortKey="total_cbm" sortConfig={sortConfig} onSort={onSort} />
              <SortTh label="Status" sortKey="status" sortConfig={sortConfig} onSort={onSort} />
              <th style={{ padding: '6px 10px', textAlign: 'right', color: 'var(--text-secondary)', fontSize: '0.72rem', textTransform: 'uppercase', borderBottom: '1.5px solid #94a3b8', background: '#f1f5f9' }}>Actions</th>
            </tr>
          </thead>
          <tbody>
            {records.map(pl => {
              const isExpanded = !!expandedPLs[pl.id];
              return (
                <React.Fragment key={pl.id}>
                  <tr style={{ background: isExpanded ? '#eff6ff' : undefined }}>
                    <td style={{ textAlign: 'center', padding: '6px 4px' }}>
                      <button
                        onClick={() => onToggleExpandPL(pl.id)}
                        style={{ background: 'transparent', border: 'none', color: 'var(--text-muted)', cursor: 'pointer', display: 'inline-flex', alignItems: 'center' }}
                        title="Toggle packing list breakdown"
                      >
                        {isExpanded ? <ChevronDown size={14} /> : <ChevronRight size={14} />}
                      </button>
                    </td>
                    <td style={{ fontWeight: 800, color: 'var(--text-primary)', fontFamily: 'var(--font-mono)' }}>
                      {pl.packing_list_no}
                    </td>
                    <td style={{ color: 'var(--text-secondary)' }}>{pl.packing_date}</td>
                    <td style={{ color: '#2563eb', fontWeight: 600 }}>{pl.invoice_no || '—'}</td>
                    <td>
                      <div style={{ fontSize: '0.78rem' }}>
                        <span style={{ fontWeight: 600, color: 'var(--text-primary)' }}>{pl.supplier_name}</span>
                        <span style={{ color: 'var(--text-muted)' }}> &rarr; </span>
                        <span style={{ color: 'var(--text-secondary)' }}>{pl.importer_name}</span>
                      </div>
                    </td>
                    <td>
                      <span className="badge badge-purple" style={{ fontSize: '0.7rem', padding: '1px 6px' }}>
                        <Box size={10} /> {Number(pl.total_packages || 0).toLocaleString()} Pkgs
                      </span>
                    </td>
                    <td style={{ color: '#2563eb', fontWeight: 600 }}>
                      {Number(pl.total_net_wt || 0).toLocaleString()} Kg
                    </td>
                    <td style={{ color: '#059669', fontWeight: 700 }}>
                      {Number(pl.total_gross_wt || 0).toLocaleString()} Kg
                    </td>
                    <td style={{ color: '#d97706', fontWeight: 600 }}>
                      {Number(pl.total_cbm || 0).toFixed(2)} CBM
                    </td>
                    <td>
                      <span className={`badge ${pl.status === 'Completed' ? 'badge-emerald' : 'badge-blue'}`} style={{ fontSize: '0.7rem', padding: '1px 6px' }}>
                        {pl.status}
                      </span>
                    </td>
                    <td style={{ textAlign: 'right' }}>
                      <div style={{ display: 'flex', justifyContent: 'flex-end', alignItems: 'center', gap: '4px' }}>
                        <button
                          onClick={() => {
                            setSelectedPrintPackingList(pl);
                            setIsPackingListPrintModalOpen(true);
                          }}
                          className="btn-secondary"
                          style={{
                            fontSize: '0.72rem',
                            padding: '2px 8px',
                            height: '22px',
                            display: 'flex',
                            alignItems: 'center',
                            gap: '4px'
                          }}
                          title="Print / PDF Preview"
                        >
                          <Printer size={12} color="#059669" />
                          <span>Print / PDF</span>
                        </button>
                        <button onClick={() => onEdit(pl)} className="btn-ghost" style={{ padding: '2px 4px' }} title="Edit Packing List">
                          <Edit size={13} />
                        </button>
                        <button onClick={() => onDelete(pl.id, pl.packing_list_no)} className="btn-ghost" style={{ padding: '2px 4px', color: '#fb7185' }} title="Delete Packing List">
                          <Trash2 size={13} />
                        </button>
                      </div>
                    </td>
                  </tr>

                  {/* Accordion view for Packing List Package Breakdown */}
                  {isExpanded && (
                    <tr style={{ background: '#f8fafc' }}>
                      <td colSpan="11" style={{ padding: '10px 14px', borderBottom: '1px solid #cbd5e1' }}>
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '8px' }}>
                            <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                              <Package size={13} color="#2563eb" />
                              <span style={{ fontWeight: 700, fontSize: '0.8rem', color: 'var(--text-primary)' }}>
                                Package &amp; Weight Breakdown for Packing List {pl.packing_list_no}
                              </span>
                            </div>
                            <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                              <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>
                                Carrier / Vessel: <strong>{pl.vessel_flight || 'N/A'}</strong>
                              </div>
                              <button
                                onClick={() => {
                                  setSelectedPrintPackingList(pl);
                                  setIsPackingListPrintModalOpen(true);
                                }}
                                className="btn-secondary"
                                style={{
                                  fontSize: '0.72rem',
                                  padding: '2px 8px',
                                  height: '22px',
                                  display: 'flex',
                                  alignItems: 'center',
                                  gap: '4px'
                                }}
                                title="Print / PDF Preview"
                              >
                                <Printer size={12} color="#059669" />
                                <span>Print / PDF</span>
                              </button>
                            </div>
                          </div>

                          <table className="excel-grid" style={{ fontSize: '0.75rem' }}>
                            <thead>
                              <tr>
                                <th>Container No</th>
                                <th>Marks / Pkg No</th>
                                <th>Commodity Description</th>
                                <th>Brand</th>
                                <th>HS Code</th>
                                <th style={{ textAlign: 'right' }}>Total Qty</th>
                                <th style={{ textAlign: 'center' }}>Unit</th>
                                <th style={{ textAlign: 'right' }}>Net Wt (Kg)</th>
                                <th style={{ textAlign: 'right' }}>Gross Wt (Kg)</th>
                                <th style={{ textAlign: 'right' }}>Volume (CBM)</th>
                              </tr>
                            </thead>
                            <tbody>
                              {(pl.items || []).map((p, pIdx) => {
                                const itemMasterMatch = (lookups.itemMasters || []).find(m => m.item_name === p.item_name);
                                const packingDesc = itemMasterMatch?.packing || p.packing;

                                return (
                                  <tr key={pIdx}>
                                    <td style={{ fontFamily: 'var(--font-mono)', fontWeight: 700, color: '#2563eb' }}>{p.container_no || '—'}</td>
                                    <td style={{ fontFamily: 'var(--font-mono)', fontWeight: 600 }}>{p.package_no || `PKG ${pIdx + 1}`}</td>
                                    <td style={{ fontWeight: 700, color: 'var(--text-primary)' }}>
                                      <div>{p.item_name}</div>
                                      {packingDesc && (
                                        <div style={{ fontSize: '0.68rem', color: '#475569', fontWeight: 600, marginTop: '1px' }}>
                                          Packing: {packingDesc}
                                        </div>
                                      )}
                                    </td>
                                    <td style={{ color: 'var(--text-secondary)' }}>{p.brand_name || '—'}</td>
                                    <td style={{ fontFamily: 'var(--font-mono)', color: 'var(--text-secondary)' }}>{p.hs_code || '—'}</td>
                                    <td style={{ fontWeight: 700, textAlign: 'right' }}>{Number(p.total_qty || p.qty).toLocaleString()}</td>
                                    <td style={{ textAlign: 'center' }}><span className="badge badge-slate" style={{ fontSize: '0.68rem', padding: '1px 5px' }}>{p.unit || p.package_type || 'BAGS'}</span></td>
                                    <td style={{ color: '#2563eb', textAlign: 'right' }}>{Number(p.net_wt_kg).toLocaleString()}</td>
                                    <td style={{ color: '#059669', fontWeight: 600, textAlign: 'right' }}>{Number(p.gross_wt_kg).toLocaleString()}</td>
                                    <td style={{ color: '#d97706', textAlign: 'right' }}>{Number(p.measurement_cbm).toFixed(2)}</td>
                                  </tr>
                                );
                              })}
                            </tbody>
                          </table>
                        </div>
                      </td>
                    </tr>
                  )}
                </React.Fragment>
              );
            })}
          </tbody>
        </table>
      </div>
    );
  }

  // 10. Bill of Lading (Master Header & Child Containers)
  if (tableKey === 'bill_of_ladings') {
    return (
      <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
        <table className="excel-grid" style={{ minWidth: '700px' }}>
          <thead>
            <tr>
              <th style={{ padding: '6px 8px', width: '30px', borderRight: '1px solid #cbd5e1', borderBottom: '1.5px solid #94a3b8', background: '#f1f5f9' }}></th>
              <SortTh label="BL Number" sortKey="bl_no" sortConfig={sortConfig} onSort={onSort} />
              <SortTh label="BL Date" sortKey="bl_date" sortConfig={sortConfig} onSort={onSort} />
              <SortTh label="Shipping Line" sortKey="shipping_line_name" sortConfig={sortConfig} onSort={onSort} />
              <SortTh label="Shipper → Consignee" sortKey="shipper" sortConfig={sortConfig} onSort={onSort} />
              <SortTh label="Ports (Load → Discharge)" sortKey="loading_port" sortConfig={sortConfig} onSort={onSort} />
              <SortTh label="Containers" sortKey="totalContainers" sortConfig={sortConfig} onSort={onSort} />
              <SortTh label="Gross Wt" sortKey="totalGrossWt" sortConfig={sortConfig} onSort={onSort} />
              <SortTh label="Status" sortKey="status" sortConfig={sortConfig} onSort={onSort} />
              <th style={{ padding: '6px 10px', textAlign: 'right', color: 'var(--text-secondary)', fontSize: '0.72rem', textTransform: 'uppercase', borderBottom: '1.5px solid #94a3b8', background: '#f1f5f9' }}>Actions</th>
            </tr>
          </thead>
          <tbody>
            {records.map(bl => {
              const isExpanded = !!expandedBLs[bl.id];
              return (
                <React.Fragment key={bl.id}>
                  <tr style={{ background: isExpanded ? '#eff6ff' : undefined }}>
                    <td style={{ textAlign: 'center', padding: '6px 4px' }}>
                      <button
                        onClick={() => onToggleExpandBL(bl.id)}
                        style={{ background: 'transparent', border: 'none', color: 'var(--text-muted)', cursor: 'pointer', display: 'inline-flex', alignItems: 'center' }}
                        title="Toggle container details"
                      >
                        {isExpanded ? <ChevronDown size={14} /> : <ChevronRight size={14} />}
                      </button>
                    </td>
                    <td style={{ fontWeight: 800, color: 'var(--text-primary)', fontFamily: 'var(--font-mono)' }}>
                      {bl.bl_no}
                    </td>
                    <td style={{ color: 'var(--text-secondary)' }}>{bl.bl_date}</td>
                    <td style={{ color: '#60a5fa', fontWeight: 600 }}>{bl.shipping_line_name}</td>
                    <td>
                      <div style={{ fontSize: '0.78rem' }}>
                        <span style={{ fontWeight: 600 }}>{bl.shipper}</span>
                        <span style={{ color: 'var(--text-muted)' }}> &rarr; </span>
                        <span style={{ color: 'var(--text-secondary)' }}>{bl.consignee}</span>
                      </div>
                    </td>
                    <td>
                      <div style={{ fontSize: '0.78rem', color: 'var(--text-secondary)' }}>
                        <span>{bl.loading_port}</span> &rarr; <span>{bl.discharge_port}</span>
                      </div>
                    </td>
                    <td>
                      <span className="badge badge-purple" style={{ fontSize: '0.7rem', padding: '1px 6px' }}>
                        <Box size={10} /> {bl.totalContainers || (bl.containers?.length || 0)} Units ({bl.totalQty || 0} pkgs)
                      </span>
                    </td>
                    <td style={{ fontWeight: 700, color: '#34d399' }}>
                      {Number(bl.totalGrossWt || 0).toLocaleString()} KGS
                    </td>
                    <td>
                      <span className={`badge ${bl.status === 'Delivered' ? 'badge-emerald' : bl.status === 'Shipped' ? 'badge-blue' : 'badge-amber'}`} style={{ fontSize: '0.7rem', padding: '1px 6px' }}>
                        {bl.status}
                      </span>
                    </td>
                    <td style={{ textAlign: 'right' }}>
                      <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '4px', alignItems: 'center' }}>
                        <button 
                          onClick={() => onGenerateLOA(bl)} 
                          className="btn-ghost" 
                          style={{ padding: '2px 5px', color: '#2563eb', fontWeight: 700, display: 'inline-flex', alignItems: 'center', gap: '3px' }} 
                          title="Generate Letter of Authority (LOA) on Consignee Letterhead"
                        >
                          <FileCheck size={13} />
                          <span style={{ fontSize: '0.72rem' }}>LOA</span>
                        </button>
                        <button onClick={() => onEdit(bl)} className="btn-ghost" style={{ padding: '2px 4px' }} title="Edit B/L"><Edit size={13} /></button>
                        <button onClick={() => onDelete(bl.id, bl.bl_no)} className="btn-ghost" style={{ padding: '2px 4px', color: '#fb7185' }} title="Delete B/L"><Trash2 size={13} /></button>
                      </div>
                    </td>
                  </tr>

                  {/* Accordion view for Table 8.1 Containers */}
                  {isExpanded && (
                    <tr style={{ background: '#f8fafc' }}>
                      <td colSpan="10" style={{ padding: '10px 14px', borderBottom: '1px solid #cbd5e1' }}>
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                            <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                              <Box size={13} color="#c084fc" />
                              <span style={{ fontWeight: 700, fontSize: '0.8rem', color: 'var(--text-primary)' }}>
                                Linked Container Breakdown for B/L {bl.bl_no}
                              </span>
                            </div>
                            <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                              <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>
                                Vessel: <strong>{bl.vessel_no || 'N/A'}</strong> | Voyage: <strong>{bl.voyage_no || 'N/A'}</strong>
                              </div>
                              <button
                                onClick={() => onGenerateLOA(bl)}
                                className="btn-secondary"
                                style={{
                                  padding: '3px 8px',
                                  fontSize: '0.72rem',
                                  display: 'inline-flex',
                                  alignItems: 'center',
                                  gap: '4px',
                                  background: '#eff6ff',
                                  color: '#1d4ed8',
                                  border: '1px solid #bfdbfe',
                                  fontWeight: 700
                                }}
                                title="Generate Letter of Authority on Consignee Letterhead"
                              >
                                <FileCheck size={12} /> Generate Authority Letter (LOA)
                              </button>
                            </div>
                          </div>

                          <table className="excel-grid" style={{ fontSize: '0.75rem' }}>
                            <thead>
                              <tr>
                                <th>Container No</th>
                                <th>Item Group</th>
                                <th>ISO Type</th>
                                <th>Package Qty</th>
                                <th>Net Weight (KGS)</th>
                                <th>Gross Weight (KGS)</th>
                              </tr>
                            </thead>
                            <tbody>
                              {(bl.containers || []).map((c, cIdx) => (
                                <tr key={cIdx}>
                                  <td style={{ fontFamily: 'var(--font-mono)', fontWeight: 700, color: 'var(--text-primary)' }}>{c.container_no}</td>
                                  <td><span className="badge badge-blue" style={{ fontSize: '0.68rem', padding: '1px 5px' }}>{c.item_group || 'Grains & Pulses'}</span></td>
                                  <td><span className="badge badge-amber" style={{ fontSize: '0.68rem', padding: '1px 5px' }}>{c.container_type}</span></td>
                                  <td>{Number(c.container_qty).toLocaleString()}</td>
                                  <td style={{ color: '#34d399' }}>{Number(c.container_net_wt).toLocaleString()}</td>
                                  <td style={{ color: '#60a5fa', fontWeight: 600 }}>{Number(c.container_gross_wt).toLocaleString()}</td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>
                      </td>
                    </tr>
                  )}
                </React.Fragment>
              );
            })}
          </tbody>
        </table>
      </div>
    );
  }

  return null;
}
