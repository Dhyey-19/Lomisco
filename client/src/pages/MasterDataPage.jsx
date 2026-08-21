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
  Plus, 
  UploadCloud, 
  Download, 
  Search, 
  Edit, 
  Trash2, 
  ChevronDown, 
  ChevronRight, 
  RefreshCw, 
  ExternalLink,
  CheckCircle2,
  AlertCircle
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { exportRecords, downloadTemplate } from '../utils/fileImportExport';
import MasterTableFormModal from '../components/MasterTableFormModal';
import BillOfLadingFormModal from '../components/BillOfLadingFormModal';
import ImportModal from '../components/ImportModal';

export default function MasterDataPage({ initialTab = 'account_ledgers' }) {
  const { token } = useAuth();
  const { addToast } = useToast();

  const [activeTable, setActiveTable] = useState(initialTab);
  const [records, setRecords] = useState([]);
  const [loading, setLoading] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [lookups, setLookups] = useState({});

  // Modals state
  const [isFormModalOpen, setIsFormModalOpen] = useState(false);
  const [isBLModalOpen, setIsBLModalOpen] = useState(false);
  const [isImportModalOpen, setIsImportModalOpen] = useState(false);
  const [editingRecord, setEditingRecord] = useState(null);

  // Expandable rows for Bill of Lading
  const [expandedBLs, setExpandedBLs] = useState({});

  const masterTabs = [
    { key: 'account_ledgers', label: 'Account Ledgers', icon: Users, desc: 'Parties, Debtors, Creditors & Agents' },
    { key: 'account_groups', label: 'Account Groups', icon: Layers, desc: 'Group categorizations' },
    { key: 'shipping_lines', label: 'Shipping Lines', icon: Ship, desc: 'Ocean carrier master' },
    { key: 'port_countries', label: 'Port Countries', icon: Anchor, desc: 'Global sea ports & loading hubs' },
    { key: 'brands', label: 'Brands', icon: Tag, desc: 'Product brand classifications' },
    { key: 'item_masters', label: 'Item Masters', icon: Package, desc: 'Products, packings & rates' },
    { key: 'containers', label: 'Container Types', icon: Box, desc: 'ISO container specifications' },
    { key: 'bill_of_ladings', label: 'Bill of Lading', icon: FileText, desc: 'B/L Header & Container items (8 & 8.1)' },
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
    if (activeTable === 'bill_of_ladings') {
      setIsBLModalOpen(true);
    } else {
      setIsFormModalOpen(true);
    }
  };

  const handleEditRecord = (rec) => {
    setEditingRecord(rec);
    if (activeTable === 'bill_of_ladings') {
      setIsBLModalOpen(true);
    } else {
      setIsFormModalOpen(true);
    }
  };

  const toggleExpandBL = (blId) => {
    setExpandedBLs(prev => ({ ...prev, [blId]: !prev[blId] }));
  };

  // Filter records by search query
  const filteredRecords = records.filter(r => {
    if (!searchQuery.trim()) return true;
    const q = searchQuery.toLowerCase();
    return Object.values(r).some(val => 
      val && String(val).toLowerCase().includes(q)
    );
  });

  const activeTabMeta = masterTabs.find(t => t.key === activeTable) || masterTabs[0];

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '24px', animation: 'fadeIn 0.3s ease-out' }}>
      {/* Page Header */}
      <div className="glass-panel" style={{
        borderRadius: 'var(--radius-lg)',
        padding: '24px',
        display: 'flex',
        flexWrap: 'wrap',
        alignItems: 'center',
        justifyContent: 'space-between',
        gap: '16px',
      }}>
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '6px' }}>
            <span className="badge badge-purple"><Database size={14} /> Master Data Management</span>
            <span className="badge badge-emerald">SQLite Relational Engine</span>
          </div>
          <h2 style={{ fontSize: '1.65rem', fontWeight: 800 }}>Master Tables &amp; Export/Import Hub</h2>
          <p style={{ color: 'var(--text-secondary)', fontSize: '0.875rem' }}>
            Manage core party ledgers, shipping lines, ports, brands, items, container types, and Bills of Lading.
          </p>
        </div>

        <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
          <button
            onClick={() => setIsImportModalOpen(true)}
            className="btn-secondary"
            style={{ fontSize: '0.85rem' }}
          >
            <UploadCloud size={16} /> Import CSV / XLSX
          </button>

          <button
            onClick={() => exportRecords(records, activeTable, 'xlsx')}
            className="btn-secondary"
            style={{ fontSize: '0.85rem' }}
          >
            <Download size={16} /> Export to Excel
          </button>

          <button
            onClick={handleOpenAddModal}
            className="btn-primary"
            style={{ fontSize: '0.85rem' }}
          >
            <Plus size={16} /> Add {activeTabMeta.label}
          </button>
        </div>
      </div>

      {/* Tabs Row for all 8 Tables */}
      <div style={{
        display: 'flex',
        overflowX: 'auto',
        background: 'var(--bg-elevated)',
        padding: '6px',
        borderRadius: 'var(--radius-lg)',
        border: '1px solid var(--border-subtle)',
        gap: '4px',
      }}>
        {masterTabs.map(tab => {
          const Icon = tab.icon;
          const isActive = activeTable === tab.key;
          return (
            <button
              key={tab.key}
              onClick={() => setActiveTable(tab.key)}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '8px',
                padding: '8px 14px',
                borderRadius: 'var(--radius-md)',
                border: 'none',
                background: isActive ? 'var(--accent-gradient)' : 'transparent',
                color: isActive ? '#ffffff' : 'var(--text-secondary)',
                fontWeight: isActive ? 700 : 500,
                fontSize: '0.825rem',
                cursor: 'pointer',
                whiteSpace: 'nowrap',
                transition: 'all var(--transition-fast)',
                boxShadow: isActive ? '0 4px 12px var(--accent-glow)' : 'none'
              }}
            >
              <Icon size={16} />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* Filter and Control Bar */}
      <div style={{
        display: 'flex',
        flexWrap: 'wrap',
        alignItems: 'center',
        justifyContent: 'space-between',
        gap: '16px',
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <span style={{ fontSize: '1.1rem', fontWeight: 700, color: 'var(--text-primary)' }}>
            {activeTabMeta.label}
          </span>
          <span className="badge badge-blue">
            {filteredRecords.length} records
          </span>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
          <div style={{ position: 'relative', width: '280px' }}>
            <Search size={16} style={{ position: 'absolute', left: '12px', top: '11px', color: 'var(--text-muted)' }} />
            <input
              type="text"
              placeholder={`Search in ${activeTabMeta.label}...`}
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="input-field"
              style={{ paddingLeft: '36px', paddingRight: '12px', fontSize: '0.85rem' }}
            />
          </div>

          <button
            onClick={fetchRecords}
            className="btn-ghost"
            style={{
              width: '38px',
              height: '38px',
              border: '1px solid var(--border-subtle)',
              borderRadius: 'var(--radius-md)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
            }}
            title="Refresh Table"
          >
            <RefreshCw size={16} className={loading ? 'pulse-glow' : ''} />
          </button>
        </div>
      </div>

      {/* Main Table Content */}
      <div className="glass-panel" style={{ borderRadius: 'var(--radius-lg)', padding: '20px', overflowX: 'auto' }}>
        {renderTableContent(activeTable, filteredRecords, loading, handleEditRecord, handleDelete, expandedBLs, toggleExpandBL)}
      </div>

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
        onClose={() => setIsBLModalOpen(false)}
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
    </div>
  );
}

// Table Content Renderers for each of the 8 tables
function renderTableContent(tableKey, records, loading, onEdit, onDelete, expandedBLs, onToggleExpandBL) {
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
        <p style={{ fontSize: '0.8rem' }}>Click "Add Record" or "Import CSV / XLSX" to populate this master table.</p>
      </div>
    );
  }

  // 1. Account Ledgers
  if (tableKey === 'account_ledgers') {
    return (
      <table style={{ width: '100%', minWidth: '700px', borderCollapse: 'collapse', fontSize: '0.85rem', textAlign: 'left' }}>
        <thead>
          <tr style={{ borderBottom: '1px solid var(--border-subtle)', color: 'var(--text-muted)', fontSize: '0.75rem', textTransform: 'uppercase' }}>
            <th style={{ padding: '10px 12px' }}>Party / Ledger Name</th>
            <th style={{ padding: '10px 12px' }}>Group</th>
            <th style={{ padding: '10px 12px' }}>Country</th>
            <th style={{ padding: '10px 12px' }}>Tax / IEC Code</th>
            <th style={{ padding: '10px 12px' }}>Contact Person</th>
            <th style={{ padding: '10px 12px' }}>Opening Bal</th>
            <th style={{ padding: '10px 12px' }}>Closing Bal</th>
            <th style={{ padding: '10px 12px', textAlign: 'right' }}>Actions</th>
          </tr>
        </thead>
        <tbody>
          {records.map(r => (
            <tr key={r.id} style={{ borderBottom: '1px solid var(--border-subtle)' }}>
              <td style={{ padding: '12px', fontWeight: 600, color: 'var(--text-primary)' }}>
                {r.name}
              </td>
              <td style={{ padding: '12px' }}>
                <span className="badge badge-purple">{r.group_name}</span>
              </td>
              <td style={{ padding: '12px', color: 'var(--text-secondary)' }}>{r.country || '-'}</td>
              <td style={{ padding: '12px', fontFamily: 'var(--font-mono)', fontSize: '0.8rem' }}>{r.importer_tax_code || '-'}</td>
              <td style={{ padding: '12px', color: 'var(--text-secondary)' }}>{r.contact_person || '-'}</td>
              <td style={{ padding: '12px', color: '#34d399', fontWeight: 600 }}>{Number(r.opening_balance).toLocaleString()}</td>
              <td style={{ padding: '12px', color: '#60a5fa', fontWeight: 600 }}>{Number(r.closing_balance).toLocaleString()}</td>
              <td style={{ padding: '12px', textAlign: 'right' }}>
                <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '6px' }}>
                  <button onClick={() => onEdit(r)} className="btn-ghost" style={{ padding: '5px' }} title="Edit"><Edit size={14} /></button>
                  <button onClick={() => onDelete(r.id, r.name)} className="btn-ghost" style={{ padding: '5px', color: '#fb7185' }} title="Delete"><Trash2 size={14} /></button>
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
      <table style={{ width: '100%', minWidth: '700px', borderCollapse: 'collapse', fontSize: '0.85rem', textAlign: 'left' }}>
        <thead>
          <tr style={{ borderBottom: '1px solid var(--border-subtle)', color: 'var(--text-muted)', fontSize: '0.75rem', textTransform: 'uppercase' }}>
            <th style={{ padding: '10px 12px' }}>ID</th>
            <th style={{ padding: '10px 12px' }}>Group Name</th>
            <th style={{ padding: '10px 12px' }}>Created Date</th>
            <th style={{ padding: '10px 12px', textAlign: 'right' }}>Actions</th>
          </tr>
        </thead>
        <tbody>
          {records.map(r => (
            <tr key={r.id} style={{ borderBottom: '1px solid var(--border-subtle)' }}>
              <td style={{ padding: '12px', color: 'var(--text-muted)' }}>#{r.id}</td>
              <td style={{ padding: '12px', fontWeight: 700, color: 'var(--text-primary)' }}>{r.group_name}</td>
              <td style={{ padding: '12px', color: 'var(--text-muted)' }}>{r.created_at?.slice(0, 10) || 'Recent'}</td>
              <td style={{ padding: '12px', textAlign: 'right' }}>
                <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '6px' }}>
                  <button onClick={() => onEdit(r)} className="btn-ghost" style={{ padding: '5px' }}><Edit size={14} /></button>
                  <button onClick={() => onDelete(r.id, r.group_name)} className="btn-ghost" style={{ padding: '5px', color: '#fb7185' }}><Trash2 size={14} /></button>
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
      <table style={{ width: '100%', minWidth: '700px', borderCollapse: 'collapse', fontSize: '0.85rem', textAlign: 'left' }}>
        <thead>
          <tr style={{ borderBottom: '1px solid var(--border-subtle)', color: 'var(--text-muted)', fontSize: '0.75rem', textTransform: 'uppercase' }}>
            <th style={{ padding: '10px 12px' }}>ID</th>
            <th style={{ padding: '10px 12px' }}>Shipping Line Name</th>
            <th style={{ padding: '10px 12px' }}>Status</th>
            <th style={{ padding: '10px 12px', textAlign: 'right' }}>Actions</th>
          </tr>
        </thead>
        <tbody>
          {records.map(r => (
            <tr key={r.id} style={{ borderBottom: '1px solid var(--border-subtle)' }}>
              <td style={{ padding: '12px', color: 'var(--text-muted)' }}>#{r.id}</td>
              <td style={{ padding: '12px', fontWeight: 700, color: 'var(--text-primary)' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <Ship size={16} color="#60a5fa" />
                  <span>{r.shipping_line_name}</span>
                </div>
              </td>
              <td style={{ padding: '12px' }}><span className="badge badge-emerald">Active Carrier</span></td>
              <td style={{ padding: '12px', textAlign: 'right' }}>
                <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '6px' }}>
                  <button onClick={() => onEdit(r)} className="btn-ghost" style={{ padding: '5px' }}><Edit size={14} /></button>
                  <button onClick={() => onDelete(r.id, r.shipping_line_name)} className="btn-ghost" style={{ padding: '5px', color: '#fb7185' }}><Trash2 size={14} /></button>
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
      <table style={{ width: '100%', minWidth: '700px', borderCollapse: 'collapse', fontSize: '0.85rem', textAlign: 'left' }}>
        <thead>
          <tr style={{ borderBottom: '1px solid var(--border-subtle)', color: 'var(--text-muted)', fontSize: '0.75rem', textTransform: 'uppercase' }}>
            <th style={{ padding: '10px 12px' }}>Port Name</th>
            <th style={{ padding: '10px 12px' }}>Country</th>
            <th style={{ padding: '10px 12px' }}>Region Status</th>
            <th style={{ padding: '10px 12px', textAlign: 'right' }}>Actions</th>
          </tr>
        </thead>
        <tbody>
          {records.map(r => (
            <tr key={r.id} style={{ borderBottom: '1px solid var(--border-subtle)' }}>
              <td style={{ padding: '12px', fontWeight: 700, color: 'var(--text-primary)' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <Anchor size={15} color="#38bdf8" />
                  <span>{r.port_name}</span>
                </div>
              </td>
              <td style={{ padding: '12px', color: 'var(--text-secondary)' }}>{r.country}</td>
              <td style={{ padding: '12px' }}><span className="badge badge-blue">Operational Port</span></td>
              <td style={{ padding: '12px', textAlign: 'right' }}>
                <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '6px' }}>
                  <button onClick={() => onEdit(r)} className="btn-ghost" style={{ padding: '5px' }}><Edit size={14} /></button>
                  <button onClick={() => onDelete(r.id, r.port_name)} className="btn-ghost" style={{ padding: '5px', color: '#fb7185' }}><Trash2 size={14} /></button>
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
      <table style={{ width: '100%', minWidth: '700px', borderCollapse: 'collapse', fontSize: '0.85rem', textAlign: 'left' }}>
        <thead>
          <tr style={{ borderBottom: '1px solid var(--border-subtle)', color: 'var(--text-muted)', fontSize: '0.75rem', textTransform: 'uppercase' }}>
            <th style={{ padding: '10px 12px' }}>ID</th>
            <th style={{ padding: '10px 12px' }}>Brand Name</th>
            <th style={{ padding: '10px 12px' }}>Status</th>
            <th style={{ padding: '10px 12px', textAlign: 'right' }}>Actions</th>
          </tr>
        </thead>
        <tbody>
          {records.map(r => (
            <tr key={r.id} style={{ borderBottom: '1px solid var(--border-subtle)' }}>
              <td style={{ padding: '12px', color: 'var(--text-muted)' }}>#{r.id}</td>
              <td style={{ padding: '12px', fontWeight: 700, color: 'var(--text-primary)' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <Tag size={15} color="#c084fc" />
                  <span>{r.brand_name}</span>
                </div>
              </td>
              <td style={{ padding: '12px' }}><span className="badge badge-purple">Registered Brand</span></td>
              <td style={{ padding: '12px', textAlign: 'right' }}>
                <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '6px' }}>
                  <button onClick={() => onEdit(r)} className="btn-ghost" style={{ padding: '5px' }}><Edit size={14} /></button>
                  <button onClick={() => onDelete(r.id, r.brand_name)} className="btn-ghost" style={{ padding: '5px', color: '#fb7185' }}><Trash2 size={14} /></button>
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
      <table style={{ width: '100%', minWidth: '700px', borderCollapse: 'collapse', fontSize: '0.85rem', textAlign: 'left' }}>
        <thead>
          <tr style={{ borderBottom: '1px solid var(--border-subtle)', color: 'var(--text-muted)', fontSize: '0.75rem', textTransform: 'uppercase' }}>
            <th style={{ padding: '10px 12px' }}>Item / Product Name</th>
            <th style={{ padding: '10px 12px' }}>Brand</th>
            <th style={{ padding: '10px 12px' }}>Packing Spec</th>
            <th style={{ padding: '10px 12px' }}>Rate / Unit Price</th>
            <th style={{ padding: '10px 12px', textAlign: 'right' }}>Actions</th>
          </tr>
        </thead>
        <tbody>
          {records.map(r => (
            <tr key={r.id} style={{ borderBottom: '1px solid var(--border-subtle)' }}>
              <td style={{ padding: '12px', fontWeight: 700, color: 'var(--text-primary)' }}>{r.item_name}</td>
              <td style={{ padding: '12px' }}><span className="badge badge-purple">{r.brand_name || 'Standard'}</span></td>
              <td style={{ padding: '12px', color: 'var(--text-secondary)' }}>{r.packing || '-'}</td>
              <td style={{ padding: '12px', color: '#34d399', fontWeight: 700 }}>${Number(r.rate).toFixed(2)}</td>
              <td style={{ padding: '12px', textAlign: 'right' }}>
                <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '6px' }}>
                  <button onClick={() => onEdit(r)} className="btn-ghost" style={{ padding: '5px' }}><Edit size={14} /></button>
                  <button onClick={() => onDelete(r.id, r.item_name)} className="btn-ghost" style={{ padding: '5px', color: '#fb7185' }}><Trash2 size={14} /></button>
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
      <table style={{ width: '100%', minWidth: '700px', borderCollapse: 'collapse', fontSize: '0.85rem', textAlign: 'left' }}>
        <thead>
          <tr style={{ borderBottom: '1px solid var(--border-subtle)', color: 'var(--text-muted)', fontSize: '0.75rem', textTransform: 'uppercase' }}>
            <th style={{ padding: '10px 12px' }}>ID</th>
            <th style={{ padding: '10px 12px' }}>Container ISO Type</th>
            <th style={{ padding: '10px 12px' }}>Standard</th>
            <th style={{ padding: '10px 12px', textAlign: 'right' }}>Actions</th>
          </tr>
        </thead>
        <tbody>
          {records.map(r => (
            <tr key={r.id} style={{ borderBottom: '1px solid var(--border-subtle)' }}>
              <td style={{ padding: '12px', color: 'var(--text-muted)' }}>#{r.id}</td>
              <td style={{ padding: '12px', fontWeight: 700, color: 'var(--text-primary)' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <Box size={16} color="#fbbf24" />
                  <span>{r.container_type}</span>
                </div>
              </td>
              <td style={{ padding: '12px' }}><span className="badge badge-amber">ISO Freight Standard</span></td>
              <td style={{ padding: '12px', textAlign: 'right' }}>
                <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '6px' }}>
                  <button onClick={() => onEdit(r)} className="btn-ghost" style={{ padding: '5px' }}><Edit size={14} /></button>
                  <button onClick={() => onDelete(r.id, r.container_type)} className="btn-ghost" style={{ padding: '5px', color: '#fb7185' }}><Trash2 size={14} /></button>
                </div>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    );
  }

  // 8. Bill of Lading (Master Header & 8.1 Child Containers)
  if (tableKey === 'bill_of_ladings') {
    return (
      <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
        <table style={{ width: '100%', minWidth: '700px', borderCollapse: 'collapse', fontSize: '0.85rem', textAlign: 'left' }}>
          <thead>
            <tr style={{ borderBottom: '1px solid var(--border-subtle)', color: 'var(--text-muted)', fontSize: '0.75rem', textTransform: 'uppercase' }}>
              <th style={{ padding: '10px 12px', width: '3%' }}></th>
              <th style={{ padding: '10px 12px' }}>BL Number</th>
              <th style={{ padding: '10px 12px' }}>BL Date</th>
              <th style={{ padding: '10px 12px' }}>Shipping Line</th>
              <th style={{ padding: '10px 12px' }}>Shipper &rarr; Consignee</th>
              <th style={{ padding: '10px 12px' }}>Ports (Load &rarr; Discharge)</th>
              <th style={{ padding: '10px 12px' }}>Containers</th>
              <th style={{ padding: '10px 12px' }}>Gross Wt</th>
              <th style={{ padding: '10px 12px' }}>Status</th>
              <th style={{ padding: '10px 12px', textAlign: 'right' }}>Actions</th>
            </tr>
          </thead>
          <tbody>
            {records.map(bl => {
              const isExpanded = !!expandedBLs[bl.id];
              return (
                <React.Fragment key={bl.id}>
                  <tr style={{ borderBottom: '1px solid var(--border-subtle)', background: isExpanded ? 'rgba(255,255,255,0.02)' : 'transparent' }}>
                    <td style={{ padding: '12px 6px' }}>
                      <button
                        onClick={() => onToggleExpandBL(bl.id)}
                        style={{ background: 'transparent', border: 'none', color: 'var(--text-muted)', cursor: 'pointer' }}
                        title="Toggle container details"
                      >
                        {isExpanded ? <ChevronDown size={16} /> : <ChevronRight size={16} />}
                      </button>
                    </td>
                    <td style={{ padding: '12px', fontWeight: 800, color: 'var(--text-primary)', fontFamily: 'var(--font-mono)' }}>
                      {bl.bl_no}
                    </td>
                    <td style={{ padding: '12px', color: 'var(--text-secondary)' }}>{bl.bl_date}</td>
                    <td style={{ padding: '12px', color: '#60a5fa', fontWeight: 600 }}>{bl.shipping_line_name}</td>
                    <td style={{ padding: '12px' }}>
                      <div style={{ fontSize: '0.8rem' }}>
                        <span style={{ fontWeight: 600 }}>{bl.shipper}</span>
                        <span style={{ color: 'var(--text-muted)' }}> &rarr; </span>
                        <span style={{ color: 'var(--text-secondary)' }}>{bl.consignee}</span>
                      </div>
                    </td>
                    <td style={{ padding: '12px' }}>
                      <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>
                        <span>{bl.loading_port}</span> &rarr; <span>{bl.discharge_port}</span>
                      </div>
                    </td>
                    <td style={{ padding: '12px' }}>
                      <span className="badge badge-purple">
                        <Box size={11} /> {bl.totalContainers || (bl.containers?.length || 0)} Units ({bl.totalQty || 0} pkgs)
                      </span>
                    </td>
                    <td style={{ padding: '12px', fontWeight: 700, color: '#34d399' }}>
                      {Number(bl.totalGrossWt || 0).toLocaleString()} KGS
                    </td>
                    <td style={{ padding: '12px' }}>
                      <span className={`badge ${bl.status === 'Delivered' ? 'badge-emerald' : bl.status === 'Shipped' ? 'badge-blue' : 'badge-amber'}`}>
                        {bl.status}
                      </span>
                    </td>
                    <td style={{ padding: '12px', textAlign: 'right' }}>
                      <button onClick={() => onDelete(bl.id, bl.bl_no)} className="btn-ghost" style={{ padding: '5px', color: '#fb7185' }} title="Delete B/L"><Trash2 size={14} /></button>
                    </td>
                  </tr>

                  {/* Accordion view for Table 8.1 Containers */}
                  {isExpanded && (
                    <tr style={{ background: 'var(--bg-elevated)', borderBottom: '1px solid var(--border-subtle)' }}>
                      <td colSpan="10" style={{ padding: '16px 20px' }}>
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                              <Box size={15} color="#c084fc" />
                              <span style={{ fontWeight: 700, fontSize: '0.85rem', color: 'var(--text-primary)' }}>
                                Linked Container Breakdown for B/L {bl.bl_no} (Table 8.1)
                              </span>
                            </div>
                            <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                              Vessel: <strong>{bl.vessel_no || 'N/A'}</strong> | Voyage: <strong>{bl.voyage_no || 'N/A'}</strong>
                            </div>
                          </div>

                          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.8rem', background: 'var(--bg-card)', borderRadius: 'var(--radius-sm)', overflow: 'hidden' }}>
                            <thead>
                              <tr style={{ borderBottom: '1px solid var(--border-subtle)', color: 'var(--text-muted)' }}>
                                <th style={{ padding: '8px 12px' }}>Container No</th>
                                <th style={{ padding: '8px 12px' }}>ISO Type</th>
                                <th style={{ padding: '8px 12px' }}>Package Qty</th>
                                <th style={{ padding: '8px 12px' }}>Net Weight (KGS)</th>
                                <th style={{ padding: '8px 12px' }}>Gross Weight (KGS)</th>
                              </tr>
                            </thead>
                            <tbody>
                              {(bl.containers || []).map((c, cIdx) => (
                                <tr key={cIdx} style={{ borderBottom: '1px solid var(--border-subtle)' }}>
                                  <td style={{ padding: '8px 12px', fontFamily: 'var(--font-mono)', fontWeight: 700, color: 'var(--text-primary)' }}>{c.container_no}</td>
                                  <td style={{ padding: '8px 12px' }}><span className="badge badge-amber">{c.container_type}</span></td>
                                  <td style={{ padding: '8px 12px' }}>{Number(c.container_qty).toLocaleString()}</td>
                                  <td style={{ padding: '8px 12px', color: '#34d399' }}>{Number(c.container_net_wt).toLocaleString()}</td>
                                  <td style={{ padding: '8px 12px', color: '#60a5fa', fontWeight: 600 }}>{Number(c.container_gross_wt).toLocaleString()}</td>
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
