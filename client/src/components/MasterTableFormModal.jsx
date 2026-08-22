import React, { useState, useEffect } from 'react';
import { X, Plus, Edit, Sparkles, Check, Database } from 'lucide-react';
import { useToast } from '../context/ToastContext';
import { useAuth } from '../context/AuthContext';
import SearchableSelect from './SearchableSelect';

export default function MasterTableFormModal({ 
  isOpen, 
  onClose, 
  tableKey, 
  editingRecord = null, 
  lookups = {}, 
  onSaveSuccess 
}) {
  const { token } = useAuth();
  const { addToast } = useToast();

  const [formData, setFormData] = useState({});
  const [submitting, setSubmitting] = useState(false);
  const [localLookups, setLocalLookups] = useState(lookups);

  // Keep localLookups synced or fetch if empty
  useEffect(() => {
    if (lookups && Object.keys(lookups).length > 0) {
      setLocalLookups(lookups);
    } else if (isOpen && token) {
      fetch('/api/masters/lookups', {
        headers: { 'Authorization': `Bearer ${token}` }
      })
        .then(r => r.json())
        .then(d => { if (d.success) setLocalLookups(d.data); })
        .catch(err => console.error('Failed to fetch modal lookups', err));
    }
  }, [lookups, isOpen, token]);

  useEffect(() => {
    if (!isOpen) return;

    if (editingRecord) {
      setFormData({ ...editingRecord });
    } else {
      // Default initial states based on table
      if (tableKey === 'account_ledgers') {
        setFormData({
          group_name: localLookups.accountGroups?.[0]?.group_name || 'Consignee / Buyer',
          name: '',
          address: '',
          country: '',
          importer_tax_code: '',
          contact_person: '',
          contact_no: '',
          email: '',
          opening_balance: 0,
          closing_balance: 0
        });
      } else if (tableKey === 'item_groups') {
        setFormData({
          group_name: '',
          description: ''
        });
      } else if (tableKey === 'item_masters') {
        setFormData({
          item_name: '',
          item_group: localLookups.itemGroups?.[0]?.group_name || 'Grains & Pulses',
          packing: '',
          brand_name: localLookups.brands?.[0]?.brand_name || '',
          rate: 0
        });
      } else if (tableKey === 'port_countries') {
        setFormData({ port_name: '', country: '' });
      } else if (tableKey === 'account_groups') {
        setFormData({ group_name: '' });
      } else if (tableKey === 'shipping_lines') {
        setFormData({ shipping_line_name: '' });
      } else if (tableKey === 'brands') {
        setFormData({ brand_name: '' });
      } else if (tableKey === 'containers') {
        setFormData({ container_type: '' });
      } else {
        setFormData({});
      }
    }
  }, [editingRecord, tableKey, isOpen]);

  if (!isOpen) return null;

  const handleChange = (field, value) => {
    setFormData(prev => ({ ...prev, [field]: value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      setSubmitting(true);
      const isEdit = Boolean(editingRecord && editingRecord.id);
      const url = isEdit 
        ? `/api/masters/${tableKey}/${editingRecord.id}` 
        : `/api/masters/${tableKey}`;
      const method = isEdit ? 'PUT' : 'POST';

      const res = await fetch(url, {
        method,
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify(formData)
      });

      const data = await res.json();
      if (res.ok && data.success) {
        addToast(data.message || (isEdit ? 'Record updated!' : 'Record created!'), 'success');
        if (onSaveSuccess) onSaveSuccess();
        onClose();
      } else {
        addToast(data.message || 'Action failed', 'error');
      }
    } catch (err) {
      addToast(err.message || 'Network error', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const renderFormFields = () => {
    switch (tableKey) {
      case 'account_groups':
        return (
          <div className="input-group">
            <label className="input-label">Group Name *</label>
            <input
              type="text"
              className="input-field"
              placeholder="e.g. Consignee / Buyer, Sundry Debtors, Freight Forwarders"
              value={formData.group_name || ''}
              onChange={(e) => handleChange('group_name', e.target.value)}
              required
            />
          </div>
        );

      case 'account_ledgers':
        return (
          <>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '14px' }}>
              <div className="input-group">
                <label className="input-label">Account Group *</label>
                <SearchableSelect
                  value={formData.group_name || ''}
                  onChange={(val) => handleChange('group_name', val)}
                  options={(localLookups.accountGroups || []).map(g => ({
                    value: g.group_name || g,
                    label: g.group_name || g
                  }))}
                  placeholder="-- Type or Select Group --"
                  required
                />
              </div>

              <div className="input-group">
                <label className="input-label">Ledger / Party Name *</label>
                <input
                  type="text"
                  className="input-field"
                  placeholder="e.g. Global Traders LLC"
                  value={formData.name || ''}
                  onChange={(e) => handleChange('name', e.target.value)}
                  required
                />
              </div>
            </div>

            <div className="input-group">
              <label className="input-label">Address</label>
              <input
                type="text"
                className="input-field"
                placeholder="Street, Suite, City"
                value={formData.address || ''}
                onChange={(e) => handleChange('address', e.target.value)}
              />
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '14px' }}>
              <div className="input-group">
                <label className="input-label">Country</label>
                <input
                  type="text"
                  className="input-field"
                  placeholder="e.g. United Arab Emirates, India"
                  value={formData.country || ''}
                  onChange={(e) => handleChange('country', e.target.value)}
                />
              </div>

              <div className="input-group">
                <label className="input-label">Importer Tax Code (GST / IEC / VAT / Tax ID)</label>
                <input
                  type="text"
                  className="input-field"
                  placeholder="e.g. AE1009841284"
                  value={formData.importer_tax_code || ''}
                  onChange={(e) => handleChange('importer_tax_code', e.target.value)}
                />
              </div>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '14px' }}>
              <div className="input-group">
                <label className="input-label">Contact Person</label>
                <input
                  type="text"
                  className="input-field"
                  placeholder="e.g. Ahmed Al-Maktoum"
                  value={formData.contact_person || ''}
                  onChange={(e) => handleChange('contact_person', e.target.value)}
                />
              </div>

              <div className="input-group">
                <label className="input-label">Contact No</label>
                <input
                  type="text"
                  className="input-field"
                  placeholder="+971 50 123 4567"
                  value={formData.contact_no || ''}
                  onChange={(e) => handleChange('contact_no', e.target.value)}
                />
              </div>

              <div className="input-group">
                <label className="input-label">Email</label>
                <input
                  type="email"
                  className="input-field"
                  placeholder="contact@party.com"
                  value={formData.email || ''}
                  onChange={(e) => handleChange('email', e.target.value)}
                />
              </div>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '14px' }}>
              <div className="input-group">
                <label className="input-label">Opening Balance</label>
                <input
                  type="number"
                  step="0.01"
                  className="input-field"
                  value={formData.opening_balance ?? 0}
                  onChange={(e) => handleChange('opening_balance', parseFloat(e.target.value) || 0)}
                />
              </div>

              <div className="input-group">
                <label className="input-label">Closing Balance</label>
                <input
                  type="number"
                  step="0.01"
                  className="input-field"
                  value={formData.closing_balance ?? 0}
                  onChange={(e) => handleChange('closing_balance', parseFloat(e.target.value) || 0)}
                />
              </div>
            </div>
          </>
        );

      case 'shipping_lines':
        return (
          <div className="input-group">
            <label className="input-label">Shipping Line Name *</label>
            <input
              type="text"
              className="input-field"
              placeholder="e.g. Mediterranean Shipping Company (MSC), Maersk Line"
              value={formData.shipping_line_name || ''}
              onChange={(e) => handleChange('shipping_line_name', e.target.value)}
              required
            />
          </div>
        );

      case 'port_countries':
        return (
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '14px' }}>
            <div className="input-group">
              <label className="input-label">Port Name *</label>
              <input
                type="text"
                className="input-field"
                placeholder="e.g. Port of Nhava Sheva (JNPT)"
                value={formData.port_name || ''}
                onChange={(e) => handleChange('port_name', e.target.value)}
                required
              />
            </div>

            <div className="input-group">
              <label className="input-label">Country *</label>
              <input
                type="text"
                className="input-field"
                placeholder="e.g. India, United Arab Emirates"
                value={formData.country || ''}
                onChange={(e) => handleChange('country', e.target.value)}
                required
              />
            </div>
          </div>
        );

      case 'brands':
        return (
          <div className="input-group">
            <label className="input-label">Brand Name *</label>
            <input
              type="text"
              className="input-field"
              placeholder="e.g. Lomisco Prime, Apex Global"
              value={formData.brand_name || ''}
              onChange={(e) => handleChange('brand_name', e.target.value)}
              required
            />
          </div>
        );

      case 'item_groups':
        return (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
            <div className="input-group" style={{ marginBottom: 0 }}>
              <label className="input-label">Item Group Name *</label>
              <input
                type="text"
                className="input-field"
                placeholder="e.g. Grains & Pulses, Spices, Oils & Oilseeds"
                value={formData.group_name || ''}
                onChange={(e) => handleChange('group_name', e.target.value)}
                required
              />
            </div>

            <div className="input-group" style={{ marginBottom: 0 }}>
              <label className="input-label">Description / Category Notes</label>
              <input
                type="text"
                className="input-field"
                placeholder="e.g. Agricultural commodities, food grains, and pulses"
                value={formData.description || ''}
                onChange={(e) => handleChange('description', e.target.value)}
              />
            </div>
          </div>
        );

      case 'item_masters':
        return (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
            {/* 1. Item Name */}
            <div className="input-group" style={{ marginBottom: 0 }}>
              <label className="input-label">Item / Product Name *</label>
              <input
                type="text"
                className="input-field"
                placeholder="e.g. 1121 Steam Basmati Rice"
                value={formData.item_name || ''}
                onChange={(e) => handleChange('item_name', e.target.value)}
                required
              />
            </div>

            {/* 2. Below Item Name: Item Group & Brand Name */}
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '14px' }}>
              <div className="input-group" style={{ marginBottom: 0 }}>
                <label className="input-label">Item Group *</label>
                <SearchableSelect
                  value={formData.item_group || ''}
                  onChange={(val) => handleChange('item_group', val)}
                  options={(localLookups.itemGroups || []).map(g => ({
                    value: g.group_name || g,
                    label: g.group_name || g
                  }))}
                  placeholder="-- Type or Select Group --"
                  required
                />
              </div>

              <div className="input-group" style={{ marginBottom: 0 }}>
                <label className="input-label">Brand Name</label>
                <SearchableSelect
                  value={formData.brand_name || ''}
                  onChange={(val) => handleChange('brand_name', val)}
                  options={(localLookups.brands || []).map(b => ({
                    value: b.brand_name || b,
                    label: b.brand_name || b
                  }))}
                  placeholder="-- Type or Select Brand --"
                />
              </div>
            </div>

            {/* 3. Packing Specification & Rate */}
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '14px' }}>
              <div className="input-group" style={{ marginBottom: 0 }}>
                <label className="input-label">Packing Specification</label>
                <input
                  type="text"
                  className="input-field"
                  placeholder="e.g. 25 Kg Non-Woven Bags, 200 Ltr Drums"
                  value={formData.packing || ''}
                  onChange={(e) => handleChange('packing', e.target.value)}
                />
              </div>

              <div className="input-group" style={{ marginBottom: 0 }}>
                <label className="input-label">Rate / Unit Price</label>
                <input
                  type="number"
                  step="0.01"
                  className="input-field"
                  placeholder="0.00"
                  value={formData.rate ?? 0}
                  onChange={(e) => handleChange('rate', parseFloat(e.target.value) || 0)}
                />
              </div>
            </div>
          </div>
        );

      case 'containers':
        return (
          <div className="input-group">
            <label className="input-label">Container Type *</label>
            <input
              type="text"
              className="input-field"
              placeholder="e.g. 20ft Standard Dry (20DV), 40ft High Cube (40HC)"
              value={formData.container_type || ''}
              onChange={(e) => handleChange('container_type', e.target.value)}
              required
            />
          </div>
        );

      default:
        return null;
    }
  };

  const getTitle = () => {
    const isEdit = Boolean(editingRecord && editingRecord.id);
    const prefix = isEdit ? 'Edit' : 'Add New';
    switch (tableKey) {
      case 'account_ledgers': return `${prefix} Account Ledger Party`;
      case 'account_groups': return `${prefix} Account Group`;
      case 'item_groups': return `${prefix} Item Group`;
      case 'shipping_lines': return `${prefix} Shipping Line`;
      case 'port_countries': return `${prefix} Port & Country`;
      case 'brands': return `${prefix} Brand`;
      case 'item_masters': return `${prefix} Item Master`;
      case 'containers': return `${prefix} Container Type`;
      default: return `${prefix} Record`;
    }
  };

  return (
    <div style={{
      position: 'fixed',
      inset: 0,
      background: 'rgba(15, 23, 42, 0.45)',
      backdropFilter: 'blur(6px)',
      WebkitBackdropFilter: 'blur(6px)',
      zIndex: 2000,
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      padding: '16px',
    }}>
      <div className="glass-panel animate-fade-in" style={{
        width: '100%',
        maxWidth: tableKey === 'account_ledgers' ? '700px' : '520px',
        borderRadius: 'var(--radius-lg)',
        padding: '28px',
        maxHeight: '90vh',
        overflowY: 'auto',
      }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '20px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <div style={{
              width: '38px',
              height: '38px',
              borderRadius: '10px',
              background: 'var(--accent-primary)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              color: '#fff',
              boxShadow: '0 2px 6px rgba(37, 99, 235, 0.25)',
            }}>
              {editingRecord ? <Edit size={18} /> : <Plus size={18} />}
            </div>
            <div>
              <h3 style={{ fontSize: '1.2rem', fontWeight: 800 }}>{getTitle()}</h3>
              <p style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>Local SQLite relational database entry</p>
            </div>
          </div>

          <button onClick={onClose} className="btn-ghost" style={{ padding: '6px' }}>
            <X size={18} />
          </button>
        </div>

        <form onSubmit={handleSubmit}>
          {renderFormFields()}

          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px', marginTop: '24px' }}>
            <button type="button" onClick={onClose} className="btn-secondary">
              Cancel
            </button>
            <button type="submit" disabled={submitting} className="btn-primary">
              {submitting ? 'Saving...' : (editingRecord ? 'Update Record' : 'Save Record')}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
