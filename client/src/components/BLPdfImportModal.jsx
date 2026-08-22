import React, { useState, useRef } from 'react';
import { 
  X, 
  UploadCloud, 
  FileText, 
  CheckCircle2, 
  AlertCircle, 
  Ship, 
  Box, 
  Anchor, 
  Plus, 
  Trash2, 
  ChevronDown, 
  ChevronUp, 
  Sparkles,
  ArrowRight,
  RefreshCw
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import SearchableSelect from './SearchableSelect';

export default function BLPdfImportModal({ isOpen, onClose, onImportSuccess, lookups = {} }) {
  const { token } = useAuth();
  const { addToast } = useToast();
  const fileInputRef = useRef(null);

  const [selectedFile, setSelectedFile] = useState(null);
  const [parsing, setParsing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [parsedData, setParsedData] = useState(null);
  const [showRawText, setShowRawText] = useState(false);

  // Editable Form Data after PDF Extraction
  const [formData, setFormData] = useState({
    bl_no: '',
    bl_date: '',
    shipping_line_name: '',
    shipper: '',
    consignee: '',
    notify_party: '',
    loading_port: '',
    loading_country: '',
    discharge_port: '',
    vessel_no: '',
    voyage_no: '',
    status: 'Confirmed',
    containers: []
  });

  if (!isOpen) return null;

  const handleFileSelect = (e) => {
    const file = e.target.files?.[0];
    if (file) {
      if (file.type !== 'application/pdf' && !file.name.toLowerCase().endsWith('.pdf')) {
        addToast('Please select a valid PDF file.', 'error');
        return;
      }
      setSelectedFile(file);
      parsePdfFile(file);
    }
  };

  const handleDrop = (e) => {
    e.preventDefault();
    const file = e.dataTransfer.files?.[0];
    if (file) {
      if (file.type !== 'application/pdf' && !file.name.toLowerCase().endsWith('.pdf')) {
        addToast('Please select a valid PDF file.', 'error');
        return;
      }
      setSelectedFile(file);
      parsePdfFile(file);
    }
  };

  const parsePdfFile = async (file) => {
    try {
      setParsing(true);
      const data = new FormData();
      data.append('file', file);

      const res = await fetch('/api/masters/bl/parse-pdf', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`
        },
        body: data
      });

      const json = await res.json();
      if (res.ok && json.success) {
        setParsedData(json.data);
        setFormData({
          bl_no: json.data.bl_no || '',
          bl_date: json.data.bl_date || new Date().toISOString().slice(0, 10),
          shipping_line_name: json.data.shipping_line_name || 'Mediterranean Shipping Company (MSC)',
          shipper: json.data.shipper || '',
          consignee: json.data.consignee || '',
          notify_party: json.data.notify_party || '',
          loading_port: json.data.loading_port || 'Port of Mundra',
          loading_country: json.data.loading_country || 'India',
          discharge_port: json.data.discharge_port || 'Port of Mombasa',
          vessel_no: json.data.vessel_no || '',
          voyage_no: json.data.voyage_no || '',
          status: json.data.status || 'Confirmed',
          containers: (json.data.containers || []).map(c => ({
            container_no: c.container_no || '',
            container_type: c.container_type || '20ft Standard Dry (20DV)',
            container_qty: c.container_qty || 1000,
            container_net_wt: c.container_net_wt || 25000,
            container_gross_wt: c.container_gross_wt || 25250
          }))
        });
        addToast(`PDF Extracted: B/L ${json.data.bl_no || 'Document'} successfully parsed!`, 'success');
      } else {
        addToast(json.message || 'Failed to parse PDF.', 'error');
      }
    } catch (err) {
      addToast(err.message || 'Error uploading and parsing PDF.', 'error');
    } finally {
      setParsing(false);
    }
  };

  const handleFieldChange = (field, value) => {
    setFormData(prev => ({ ...prev, [field]: value }));
  };

  const handleContainerChange = (index, field, value) => {
    setFormData(prev => {
      const updated = [...prev.containers];
      updated[index] = { ...updated[index], [field]: value };
      return { ...prev, containers: updated };
    });
  };

  const handleAddContainer = () => {
    setFormData(prev => ({
      ...prev,
      containers: [
        ...prev.containers,
        {
          container_no: '',
          container_type: '20ft Standard Dry (20DV)',
          container_qty: 1000,
          container_net_wt: 25000,
          container_gross_wt: 25250
        }
      ]
    }));
  };

  const handleRemoveContainer = (index) => {
    if (formData.containers.length === 1) {
      addToast('At least one container row is required.', 'warning');
      return;
    }
    setFormData(prev => ({
      ...prev,
      containers: prev.containers.filter((_, i) => i !== index)
    }));
  };

  const handleSaveToDatabase = async () => {
    if (!formData.bl_no.trim()) {
      addToast('B/L Number is required.', 'error');
      return;
    }
    if (!formData.shipper.trim() || !formData.consignee.trim()) {
      addToast('Shipper and Consignee are required.', 'error');
      return;
    }

    try {
      setSaving(true);
      const res = await fetch('/api/masters/bl', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify(formData)
      });

      const json = await res.json();
      if (res.ok && json.success) {
        addToast(`B/L ${formData.bl_no} successfully saved into database!`, 'success');
        if (onImportSuccess) onImportSuccess();
        onClose();
      } else {
        addToast(json.message || 'Failed to save Bill of Lading.', 'error');
      }
    } catch (err) {
      addToast(err.message || 'Network error saving Bill of Lading.', 'error');
    } finally {
      setSaving(false);
    }
  };

  const resetUpload = () => {
    setSelectedFile(null);
    setParsedData(null);
    setFormData({
      bl_no: '',
      bl_date: '',
      shipping_line_name: '',
      shipper: '',
      consignee: '',
      notify_party: '',
      loading_port: '',
      loading_country: '',
      discharge_port: '',
      vessel_no: '',
      voyage_no: '',
      status: 'Confirmed',
      containers: []
    });
  };

  return (
    <div style={{
      position: 'fixed',
      inset: 0,
      background: 'rgba(15, 23, 42, 0.45)',
      backdropFilter: 'blur(6px)',
      WebkitBackdropFilter: 'blur(6px)',
      zIndex: 2100,
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      padding: '16px',
    }}>
      <div className="glass-panel animate-fade-in" style={{
        width: '100%',
        maxWidth: '960px',
        maxHeight: '94vh',
        borderRadius: 'var(--radius-lg)',
        padding: '24px',
        display: 'flex',
        flexDirection: 'column',
        gap: '16px',
        overflowY: 'auto',
        background: '#ffffff',
        boxShadow: 'var(--shadow-lg)'
      }}>
        {/* Header */}
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', borderBottom: '1px solid var(--border-subtle)', paddingBottom: '14px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <div style={{
              width: '42px',
              height: '42px',
              borderRadius: '10px',
              background: '#2563eb',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              color: '#fff',
              boxShadow: '0 2px 8px rgba(37, 99, 235, 0.25)'
            }}>
              <FileText size={20} />
            </div>
            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <h3 style={{ fontSize: '1.2rem', fontWeight: 800, color: 'var(--text-primary)' }}>
                  Import Bill of Lading from PDF
                </h3>
                <span className="badge badge-blue">
                  <Sparkles size={11} /> AI / Heuristic Extraction
                </span>
              </div>
              <p style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>
                Upload any carrier B/L PDF (MSC, Maersk, CMA CGM, etc.) to automatically extract header and container breakdown
              </p>
            </div>
          </div>

          <button onClick={onClose} className="btn-ghost" style={{ padding: '6px' }}>
            <X size={18} />
          </button>
        </div>

        {/* Step 1: Upload Dropzone (if not parsed yet) */}
        {!parsedData && (
          <div
            onDragOver={(e) => e.preventDefault()}
            onDrop={handleDrop}
            onClick={() => fileInputRef.current?.click()}
            style={{
              border: '2px dashed #94a3b8',
              borderRadius: 'var(--radius-md)',
              padding: '40px 20px',
              textAlign: 'center',
              background: '#f8fafc',
              cursor: 'pointer',
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              gap: '12px',
              transition: 'all var(--transition-fast)'
            }}
          >
            <input
              type="file"
              ref={fileInputRef}
              onChange={handleFileSelect}
              accept=".pdf,application/pdf"
              style={{ display: 'none' }}
            />

            <div style={{
              width: '56px',
              height: '56px',
              borderRadius: '50%',
              background: '#eff6ff',
              color: '#2563eb',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              boxShadow: '0 2px 8px rgba(37, 99, 235, 0.15)'
            }}>
              {parsing ? <RefreshCw size={26} className="animate-spin" /> : <UploadCloud size={26} />}
            </div>

            <div>
              <p style={{ fontWeight: 700, fontSize: '0.95rem', color: 'var(--text-primary)', marginBottom: '4px' }}>
                {parsing ? 'Scanning and parsing Bill of Lading PDF...' : 'Click to Browse or Drag & Drop B/L PDF file here'}
              </p>
              <p style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                Supports standard Ocean Carrier Bills of Lading, Sea Waybills, and Consignment Notes (.pdf up to 25MB)
              </p>
            </div>

            {parsing && (
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px', color: '#2563eb', fontSize: '0.82rem', fontWeight: 600 }}>
                <span className="badge badge-blue">Analyzing B/L layout, carrier, seals, and containers...</span>
              </div>
            )}
          </div>
        )}

        {/* Step 2: Verification and Review of Parsed Data */}
        {parsedData && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
            {/* Extraction Banner */}
            <div style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              background: '#f0fdf4',
              border: '1px solid #bbf7d0',
              borderRadius: 'var(--radius-sm)',
              padding: '10px 14px'
            }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <CheckCircle2 size={16} color="#16a34a" />
                <span style={{ fontSize: '0.85rem', fontWeight: 700, color: '#166534' }}>
                  Extracted from "{selectedFile?.name}" ({formData.containers.length} container{formData.containers.length > 1 ? 's' : ''} detected)
                </span>
              </div>
              <button
                type="button"
                onClick={resetUpload}
                className="btn-ghost"
                style={{ fontSize: '0.75rem', padding: '2px 8px', color: '#2563eb' }}
              >
                Upload Different PDF
              </button>
            </div>

            {/* B/L Header Inputs (Excel/Form Columnar Layout) */}
            <div style={{
              background: '#f8fafc',
              border: '1px solid var(--border-subtle)',
              borderRadius: 'var(--radius-md)',
              padding: '16px',
              display: 'flex',
              flexDirection: 'column',
              gap: '12px'
            }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '6px', borderBottom: '1px solid var(--border-subtle)', paddingBottom: '6px' }}>
                <Ship size={15} color="#2563eb" />
                <span style={{ fontWeight: 700, fontSize: '0.85rem', color: 'var(--text-primary)' }}>
                  B/L Document Header Information
                </span>
              </div>

              {/* Row 1 */}
              <div style={{ display: 'grid', gridTemplateColumns: '1.2fr 1fr 1.5fr', gap: '10px' }}>
                <div className="input-group" style={{ marginBottom: 0 }}>
                  <label className="input-label" style={{ fontSize: '0.75rem' }}>B/L Number *</label>
                  <input
                    type="text"
                    className="input-field"
                    style={{ padding: '6px 10px', fontSize: '0.82rem', fontFamily: 'var(--font-mono)', fontWeight: 700 }}
                    value={formData.bl_no}
                    onChange={(e) => handleFieldChange('bl_no', e.target.value)}
                    required
                  />
                </div>

                <div className="input-group" style={{ marginBottom: 0 }}>
                  <label className="input-label" style={{ fontSize: '0.75rem' }}>B/L Date *</label>
                  <input
                    type="date"
                    className="input-field"
                    style={{ padding: '6px 10px', fontSize: '0.82rem' }}
                    value={formData.bl_date}
                    onChange={(e) => handleFieldChange('bl_date', e.target.value)}
                    required
                  />
                </div>

                <div className="input-group" style={{ marginBottom: 0 }}>
                  <label className="input-label" style={{ fontSize: '0.75rem' }}>Shipping Line Carrier *</label>
                  <SearchableSelect
                    value={formData.shipping_line_name}
                    onChange={(val) => handleFieldChange('shipping_line_name', val)}
                    options={(lookups.shippingLines || []).map(s => ({
                      value: s.shipping_line_name,
                      label: s.shipping_line_name
                    }))}
                    placeholder="-- Type or Select Carrier --"
                    inputStyle={{ padding: '6px 10px', fontSize: '0.82rem' }}
                    required
                  />
                </div>
              </div>

              {/* Row 2: Shipper & Consignee */}
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
                <div className="input-group" style={{ marginBottom: 0 }}>
                  <label className="input-label" style={{ fontSize: '0.75rem' }}>Shipper / Exporter *</label>
                  <SearchableSelect
                    value={formData.shipper}
                    onChange={(val) => handleFieldChange('shipper', val)}
                    options={(lookups.ledgers || []).map(l => ({
                      value: l.name,
                      label: l.name,
                      sublabel: l.country ? `${l.country} • ${l.group_name || ''}` : l.group_name
                    }))}
                    placeholder="-- Type or Select Shipper --"
                    inputStyle={{ padding: '6px 10px', fontSize: '0.82rem' }}
                    required
                  />
                </div>

                <div className="input-group" style={{ marginBottom: 0 }}>
                  <label className="input-label" style={{ fontSize: '0.75rem' }}>Consignee / Buyer *</label>
                  <SearchableSelect
                    value={formData.consignee}
                    onChange={(val) => handleFieldChange('consignee', val)}
                    options={(lookups.ledgers || []).map(l => ({
                      value: l.name,
                      label: l.name,
                      sublabel: l.country ? `${l.country} • ${l.group_name || ''}` : l.group_name
                    }))}
                    placeholder="-- Type or Select Consignee --"
                    inputStyle={{ padding: '6px 10px', fontSize: '0.82rem' }}
                    required
                  />
                </div>
              </div>

              {/* Row 3: Ports & Vessel */}
              <div style={{ display: 'grid', gridTemplateColumns: '1.2fr 1fr 1.2fr 1fr 0.8fr', gap: '10px' }}>
                <div className="input-group" style={{ marginBottom: 0 }}>
                  <label className="input-label" style={{ fontSize: '0.75rem' }}>Port of Loading</label>
                  <SearchableSelect
                    value={formData.loading_port}
                    onChange={(val) => {
                      handleFieldChange('loading_port', val);
                      const matched = (lookups.portCountries || []).find(p => p.port_name === val);
                      if (matched) handleFieldChange('loading_country', matched.country);
                    }}
                    options={(lookups.portCountries || []).map(p => ({
                      value: p.port_name,
                      label: p.port_name,
                      country: p.country,
                      rightText: p.country
                    }))}
                    placeholder="-- Type or Select POL --"
                    inputStyle={{ padding: '6px 10px', fontSize: '0.82rem' }}
                  />
                </div>

                <div className="input-group" style={{ marginBottom: 0 }}>
                  <label className="input-label" style={{ fontSize: '0.75rem' }}>Loading Country</label>
                  <input
                    type="text"
                    className="input-field"
                    style={{ padding: '6px 10px', fontSize: '0.82rem' }}
                    value={formData.loading_country}
                    onChange={(e) => handleFieldChange('loading_country', e.target.value)}
                  />
                </div>

                <div className="input-group" style={{ marginBottom: 0 }}>
                  <label className="input-label" style={{ fontSize: '0.75rem' }}>Port of Discharge</label>
                  <SearchableSelect
                    value={formData.discharge_port}
                    onChange={(val) => handleFieldChange('discharge_port', val)}
                    options={(lookups.portCountries || []).map(p => ({
                      value: p.port_name,
                      label: p.port_name,
                      country: p.country,
                      rightText: p.country
                    }))}
                    placeholder="-- Type or Select POD --"
                    inputStyle={{ padding: '6px 10px', fontSize: '0.82rem' }}
                  />
                </div>

                <div className="input-group" style={{ marginBottom: 0 }}>
                  <label className="input-label" style={{ fontSize: '0.75rem' }}>Vessel</label>
                  <input
                    type="text"
                    className="input-field"
                    style={{ padding: '6px 10px', fontSize: '0.82rem' }}
                    value={formData.vessel_no}
                    onChange={(e) => handleFieldChange('vessel_no', e.target.value)}
                  />
                </div>

                <div className="input-group" style={{ marginBottom: 0 }}>
                  <label className="input-label" style={{ fontSize: '0.75rem' }}>Voyage</label>
                  <input
                    type="text"
                    className="input-field"
                    style={{ padding: '6px 10px', fontSize: '0.82rem' }}
                    value={formData.voyage_no}
                    onChange={(e) => handleFieldChange('voyage_no', e.target.value)}
                  />
                </div>
              </div>
            </div>

            {/* Containers Columnar Spreadsheet Grid */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                  <Box size={15} color="#d97706" />
                  <span style={{ fontWeight: 700, fontSize: '0.85rem', color: 'var(--text-primary)' }}>
                    Extracted Container List ({formData.containers.length} Units)
                  </span>
                </div>
                <button
                  type="button"
                  onClick={handleAddContainer}
                  className="btn-secondary"
                  style={{ padding: '4px 10px', fontSize: '0.75rem' }}
                >
                  <Plus size={13} /> Add Container
                </button>
              </div>

              <table className="excel-grid" style={{ fontSize: '0.75rem' }}>
                <thead>
                  <tr>
                    <th style={{ width: '30px' }}>#</th>
                    <th style={{ width: '20%' }}>Container Number *</th>
                    <th style={{ width: '20%' }}>Item Group</th>
                    <th style={{ width: '20%' }}>ISO Container Type</th>
                    <th style={{ width: '12%' }}>Package Qty</th>
                    <th style={{ width: '13%' }}>Net Weight (KGS)</th>
                    <th style={{ width: '13%' }}>Gross Weight (KGS)</th>
                    <th style={{ width: '40px', textAlign: 'center' }}></th>
                  </tr>
                </thead>
                <tbody>
                  {formData.containers.map((cont, idx) => (
                    <tr key={idx}>
                      <td style={{ textAlign: 'center', color: 'var(--text-muted)' }}>{idx + 1}</td>
                      <td>
                        <input
                          type="text"
                          className="input-field"
                          placeholder="e.g. MSCU7123984"
                          style={{ padding: '4px 8px', fontSize: '0.78rem', fontFamily: 'var(--font-mono)', fontWeight: 700 }}
                          value={cont.container_no}
                          onChange={(e) => handleContainerChange(idx, 'container_no', e.target.value)}
                          required
                        />
                      </td>
                      <td>
                        <SearchableSelect
                          value={cont.item_group || ''}
                          onChange={(val) => handleContainerChange(idx, 'item_group', val)}
                          options={(lookups.itemGroups || []).map(g => ({
                            value: g.group_name,
                            label: g.group_name
                          }))}
                          placeholder="-- Select Group --"
                          inputStyle={{ padding: '4px 8px', fontSize: '0.78rem' }}
                        />
                      </td>
                      <td>
                        <SearchableSelect
                          value={cont.container_type}
                          onChange={(val) => handleContainerChange(idx, 'container_type', val)}
                          options={(lookups.containers || []).map(c => ({
                            value: c.container_type,
                            label: c.container_type
                          }))}
                          placeholder="-- Type or Select Type --"
                          inputStyle={{ padding: '4px 8px', fontSize: '0.78rem' }}
                        />
                      </td>
                      <td>
                        <input
                          type="number"
                          className="input-field"
                          style={{ padding: '4px 8px', fontSize: '0.78rem' }}
                          value={cont.container_qty}
                          onChange={(e) => handleContainerChange(idx, 'container_qty', e.target.value)}
                        />
                      </td>
                      <td>
                        <input
                          type="number"
                          className="input-field"
                          style={{ padding: '4px 8px', fontSize: '0.78rem' }}
                          value={cont.container_net_wt}
                          onChange={(e) => handleContainerChange(idx, 'container_net_wt', e.target.value)}
                        />
                      </td>
                      <td>
                        <input
                          type="number"
                          className="input-field"
                          style={{ padding: '4px 8px', fontSize: '0.78rem' }}
                          value={cont.container_gross_wt}
                          onChange={(e) => handleContainerChange(idx, 'container_gross_wt', e.target.value)}
                        />
                      </td>
                      <td style={{ textAlign: 'center' }}>
                        <button
                          type="button"
                          onClick={() => handleRemoveContainer(idx)}
                          className="btn-ghost"
                          style={{ padding: '2px 4px', color: '#fb7185' }}
                          title="Remove row"
                        >
                          <Trash2 size={13} />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Raw Extracted Text Accordion */}
            {parsedData.rawText && (
              <div style={{ border: '1px solid var(--border-subtle)', borderRadius: 'var(--radius-sm)', overflow: 'hidden' }}>
                <button
                  type="button"
                  onClick={() => setShowRawText(!showRawText)}
                  style={{
                    width: '100%',
                    padding: '8px 12px',
                    background: '#f8fafc',
                    border: 'none',
                    textAlign: 'left',
                    cursor: 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    fontSize: '0.75rem',
                    color: 'var(--text-secondary)',
                    fontWeight: 600
                  }}
                >
                  <span>View Raw PDF Scanned Text Extract</span>
                  {showRawText ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
                </button>
                {showRawText && (
                  <div style={{
                    padding: '10px',
                    background: '#ffffff',
                    maxHeight: '140px',
                    overflowY: 'auto',
                    fontFamily: 'var(--font-mono)',
                    fontSize: '0.72rem',
                    color: 'var(--text-muted)',
                    whiteSpace: 'pre-wrap',
                    borderTop: '1px solid var(--border-subtle)'
                  }}>
                    {parsedData.rawText}
                  </div>
                )}
              </div>
            )}

            {/* Modal Actions */}
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px', marginTop: '6px', borderTop: '1px solid var(--border-subtle)', paddingTop: '12px' }}>
              <button type="button" onClick={onClose} className="btn-secondary" style={{ padding: '7px 14px', fontSize: '0.82rem' }}>
                Cancel
              </button>
              <button
                type="button"
                onClick={handleSaveToDatabase}
                disabled={saving}
                className="btn-primary"
                style={{ padding: '7px 16px', fontSize: '0.82rem' }}
              >
                {saving ? 'Saving...' : 'Confirm & Save into Database'}
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
