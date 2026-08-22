import React, { useState, useEffect, useRef } from 'react';
import { 
  X, 
  Plus, 
  Trash2, 
  FileText, 
  Box, 
  Ship, 
  Anchor, 
  Calculator,
  Layers,
  Sparkles,
  UploadCloud,
  CheckCircle2,
  RefreshCw,
  Edit,
  ArrowRight,
  FileCheck
} from 'lucide-react';
import { useToast } from '../context/ToastContext';
import { useAuth } from '../context/AuthContext';
import SearchableSelect from './SearchableSelect';
import LetterOfAuthorityModal from './LetterOfAuthorityModal';

export default function BillOfLadingFormModal({ 
  isOpen, 
  onClose, 
  editingRecord = null,
  autoPromptPdf = false,
  lookups = {}, 
  onSaveSuccess 
}) {
  const { token } = useAuth();
  const { addToast } = useToast();
  const pdfInputRef = useRef(null);

  const [blNo, setBlNo] = useState('');
  const [blDate, setBlDate] = useState(new Date().toISOString().slice(0, 10));
  const [shippingLine, setShippingLine] = useState('');
  const [shipper, setShipper] = useState('');
  const [consignee, setConsignee] = useState('');
  const [notifyParty, setNotifyParty] = useState('');
  const [loadingPort, setLoadingPort] = useState('');
  const [loadingCountry, setLoadingCountry] = useState('');
  const [dischargePort, setDischargePort] = useState('');
  const [vesselNo, setVesselNo] = useState('');
  const [voyageNo, setVoyageNo] = useState('');
  const [status, setStatus] = useState('Confirmed');
  // Dynamic Container Master & Item Group Lookup Lists
  const [containerMasterList, setContainerMasterList] = useState(lookups.containers || []);
  const [itemGroupList, setItemGroupList] = useState(lookups.itemGroups || []);

  // Fetch or sync containers master & item groups on open
  useEffect(() => {
    if (lookups.containers && lookups.containers.length > 0) {
      setContainerMasterList(lookups.containers);
    }
    if (lookups.itemGroups && lookups.itemGroups.length > 0) {
      setItemGroupList(lookups.itemGroups);
    }
    if (isOpen && token) {
      fetch('/api/masters/lookups', {
        headers: { 'Authorization': `Bearer ${token}` }
      })
        .then(r => r.json())
        .then(d => {
          if (d.success) {
            if (d.data?.containers?.length > 0) setContainerMasterList(d.data.containers);
            if (d.data?.itemGroups?.length > 0) setItemGroupList(d.data.itemGroups);
          }
        })
        .catch(err => console.error('Failed to load container master / item groups:', err));
    }
  }, [lookups, isOpen, token]);

  const defaultContainerType = containerMasterList?.[0]?.container_type || '20ft Standard Dry (20DV)';
  const defaultItemGroup = itemGroupList?.[0]?.group_name || 'Grains & Pulses';

  // Dynamic Child Containers Table
  const [containers, setContainers] = useState([
    {
      container_no: '',
      item_group: defaultItemGroup,
      container_type: defaultContainerType,
      container_qty: 1000,
      container_net_wt: 25000,
      container_gross_wt: 25250
    }
  ]);

  const [submitting, setSubmitting] = useState(false);
  const [parsingPdf, setParsingPdf] = useState(false);
  const [pdfFileInfo, setPdfFileInfo] = useState(null);
  const [isDragOver, setIsDragOver] = useState(false);
  const [isLOAModalOpen, setIsLOAModalOpen] = useState(false);

  // Initialize or reset form on open / record change
  useEffect(() => {
    if (!isOpen) return;

    if (editingRecord) {
      setBlNo(editingRecord.bl_no || '');
      setBlDate(editingRecord.bl_date || new Date().toISOString().slice(0, 10));
      setShippingLine(editingRecord.shipping_line_name || '');
      setShipper(editingRecord.shipper || '');
      setConsignee(editingRecord.consignee || '');
      setNotifyParty(editingRecord.notify_party || '');
      setLoadingPort(editingRecord.loading_port || '');
      setLoadingCountry(editingRecord.loading_country || '');
      setDischargePort(editingRecord.discharge_port || '');
      setVesselNo(editingRecord.vessel_no || '');
      setVoyageNo(editingRecord.voyage_no || '');
      setStatus(editingRecord.status || 'Confirmed');
      setPdfFileInfo(null);

      if (editingRecord.containers && editingRecord.containers.length > 0) {
        setContainers(editingRecord.containers.map(c => ({
          container_no: c.container_no || '',
          item_group: c.item_group || defaultItemGroup,
          container_type: c.container_type || defaultContainerType,
          container_qty: c.container_qty || 1000,
          container_net_wt: c.container_net_wt || 25000,
          container_gross_wt: c.container_gross_wt || 25250
        })));
      }
    } else {
      // Default Initial States for Add New
      setBlNo('');
      setBlDate(new Date().toISOString().slice(0, 10));
      setShippingLine(lookups.shippingLines?.[0]?.shipping_line_name || 'Mediterranean Shipping Company (MSC)');
      setShipper(lookups.ledgers?.[0]?.name || '');
      setConsignee(lookups.ledgers?.find(l => l.group_name === 'Consignee / Buyer')?.name || lookups.ledgers?.[1]?.name || '');
      setNotifyParty('');
      setLoadingPort(lookups.portCountries?.[0]?.port_name || 'Port of Mundra');
      setLoadingCountry(lookups.portCountries?.[0]?.country || 'India');
      setDischargePort(lookups.portCountries?.[2]?.port_name || 'Port of Mombasa');
      setVesselNo('');
      setVoyageNo('');
      setStatus('Confirmed');
      setPdfFileInfo(null);
      setContainers([
        {
          container_no: '',
          item_group: defaultItemGroup,
          container_type: defaultContainerType,
          container_qty: 1000,
          container_net_wt: 25000,
          container_gross_wt: 25250
        }
      ]);

      // If user opened via "Import PDF" button, prompt the file picker immediately
      if (autoPromptPdf) {
        setTimeout(() => {
          pdfInputRef.current?.click();
        }, 150);
      }
    }
  }, [isOpen, editingRecord, autoPromptPdf, defaultContainerType, defaultItemGroup]);

  if (!isOpen) return null;

  // Handle PDF / JPG / PNG Document Parsing
  const processPdfFile = async (file) => {
    if (!file) return;
    const isValidType = file.type === 'application/pdf' || 
                        file.type.startsWith('image/') || 
                        /\.(pdf|jpe?g|png|webp|bmp|tiff?)$/i.test(file.name);

    if (!isValidType) {
      addToast('Please select a valid PDF or JPG/PNG image file.', 'error');
      return;
    }

    try {
      setParsingPdf(true);
      const data = new FormData();
      data.append('file', file);

      const res = await fetch('/api/masters/bl/parse-pdf', {
        method: 'POST',
        headers: { 'Authorization': `Bearer ${token}` },
        body: data
      });

      const json = await res.json();
      if (res.ok && json.success && json.data) {
        const d = json.data;
        if (d.bl_no) setBlNo(d.bl_no);
        if (d.bl_date) setBlDate(d.bl_date);
        if (d.shipping_line_name) setShippingLine(d.shipping_line_name);
        if (d.shipper) setShipper(d.shipper);
        if (d.consignee) setConsignee(d.consignee);
        if (d.notify_party) setNotifyParty(d.notify_party);
        if (d.loading_port) setLoadingPort(d.loading_port);
        if (d.loading_country) setLoadingCountry(d.loading_country);
        if (d.discharge_port) setDischargePort(d.discharge_port);
        if (d.vessel_no) setVesselNo(d.vessel_no);
        if (d.voyage_no) setVoyageNo(d.voyage_no);
        if (d.containers && d.containers.length > 0) {
          setContainers(d.containers.map(c => ({
            container_no: c.container_no || '',
            container_type: c.container_type || '20ft Standard Dry (20DV)',
            container_qty: c.container_qty || 1000,
            container_net_wt: c.container_net_wt || 25000,
            container_gross_wt: c.container_gross_wt || 25250
          })));
        }
        setPdfFileInfo({
          name: file.name,
          size: (file.size / 1024).toFixed(1) + ' KB',
          containerCount: (d.containers || []).length
        });
        addToast(`B/L ${d.bl_no || 'Data'} auto-filled from ${file.name}!`, 'success');
      } else {
        addToast(json.message || 'Failed to extract data from document.', 'error');
      }
    } catch (err) {
      addToast(err.message || 'Error processing document.', 'error');
    } finally {
      setParsingPdf(false);
      if (pdfInputRef.current) pdfInputRef.current.value = '';
    }
  };

  const handleLoadingPortChange = (portName) => {
    setLoadingPort(portName);
    const matched = (lookups.portCountries || []).find(p => p.port_name === portName);
    if (matched) {
      setLoadingCountry(matched.country);
    }
  };

  const handleAddContainerRow = () => {
    setContainers(prev => [
      ...prev,
      {
        container_no: '',
        item_group: defaultItemGroup,
        container_type: defaultContainerType,
        container_qty: 1000,
        container_net_wt: 25000,
        container_gross_wt: 25250
      }
    ]);
  };

  const handleRemoveContainerRow = (index) => {
    if (containers.length === 1) {
      addToast('At least one container row is required.', 'warning');
      return;
    }
    setContainers(prev => prev.filter((_, i) => i !== index));
  };

  const handleContainerChange = (index, field, value) => {
    setContainers(prev => {
      const updated = [...prev];
      updated[index] = { ...updated[index], [field]: value };
      return updated;
    });
  };

  // Summary Totals
  const totalContainers = containers.length;
  const totalQty = containers.reduce((sum, c) => sum + (Number(c.container_qty) || 0), 0);
  const totalNetWt = containers.reduce((sum, c) => sum + (Number(c.container_net_wt) || 0), 0);
  const totalGrossWt = containers.reduce((sum, c) => sum + (Number(c.container_gross_wt) || 0), 0);

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!blNo.trim()) {
      addToast('Please enter a Bill of Lading Number (BL No).', 'error');
      return;
    }

    const emptyContainerNo = containers.find(c => !c.container_no.trim());
    if (emptyContainerNo) {
      addToast('Please enter a Container Number for all container rows.', 'error');
      return;
    }

    try {
      setSubmitting(true);
      const payload = {
        bl_no: blNo.trim(),
        bl_date: blDate,
        shipping_line_name: shippingLine,
        shipper,
        consignee,
        notify_party: notifyParty || consignee,
        loading_port: loadingPort,
        loading_country: loadingCountry,
        discharge_port: dischargePort,
        vessel_no: vesselNo,
        voyage_no: voyageNo,
        status,
        containers
      };

      const isEditing = !!editingRecord;
      const url = isEditing ? `/api/masters/bl/${editingRecord.id}` : '/api/masters/bl';
      const method = isEditing ? 'PUT' : 'POST';

      const res = await fetch(url, {
        method,
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify(payload)
      });

      const data = await res.json();
      if (res.ok && data.success) {
        addToast(
          isEditing 
            ? `Bill of Lading ${blNo} updated successfully!` 
            : `Bill of Lading ${blNo} with ${containers.length} containers saved successfully!`, 
          'success'
        );
        if (onSaveSuccess) onSaveSuccess();
        onClose();
      } else {
        addToast(data.message || (isEditing ? 'Failed to update Bill of Lading' : 'Failed to save Bill of Lading'), 'error');
      }
    } catch (err) {
      addToast(err.message || 'Error saving Bill of Lading', 'error');
    } finally {
      setSubmitting(false);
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
        {/* Modal Header */}
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', borderBottom: '1px solid var(--border-subtle)', paddingBottom: '14px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
            <div style={{
              width: '42px',
              height: '42px',
              borderRadius: '10px',
              background: 'var(--accent-primary)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              color: '#fff',
              boxShadow: '0 2px 6px rgba(37, 99, 235, 0.25)',
            }}>
              {editingRecord ? <Edit size={20} /> : <Ship size={20} />}
            </div>
            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <h3 style={{ fontSize: '1.25rem', fontWeight: 800, color: 'var(--text-primary)' }}>
                  {editingRecord ? `Edit Bill of Lading: ${editingRecord.bl_no}` : 'Bill of Lading Entry / Document Import'}
                </h3>
              </div>
              <p style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>
                Fill manually or drag &amp; drop a carrier PDF or JPG/PNG image scan (MSC, Maersk, CMA CGM) to auto-fill
              </p>
            </div>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <input
              type="file"
              ref={pdfInputRef}
              onChange={(e) => processPdfFile(e.target.files?.[0])}
              accept=".pdf,.jpg,.jpeg,.png,.webp,application/pdf,image/jpeg,image/png,image/webp"
              style={{ display: 'none' }}
            />

            <button onClick={onClose} className="btn-ghost" style={{ padding: '6px' }}>
              <X size={18} />
            </button>
          </div>
        </div>

        {/* UNIFIED PDF & IMAGE IMPORT / AUTO-FILL DROPZONE BANNER */}
        <div
          onDragOver={(e) => { e.preventDefault(); setIsDragOver(true); }}
          onDragLeave={() => setIsDragOver(false)}
          onDrop={(e) => {
            e.preventDefault();
            setIsDragOver(false);
            const file = e.dataTransfer.files?.[0];
            if (file) processPdfFile(file);
          }}
          onClick={() => pdfInputRef.current?.click()}
          style={{
            border: isDragOver ? '2px dashed #2563eb' : (pdfFileInfo ? '1px solid #bbf7d0' : '1.5px dashed #cbd5e1'),
            borderRadius: 'var(--radius-md)',
            padding: pdfFileInfo ? '10px 14px' : '14px 18px',
            background: isDragOver ? '#eff6ff' : (pdfFileInfo ? '#f0fdf4' : '#f8fafc'),
            cursor: 'pointer',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: '12px',
            transition: 'all 0.15s ease'
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
            <div style={{
              width: '36px',
              height: '36px',
              borderRadius: '8px',
              background: pdfFileInfo ? '#dcfce7' : '#eff6ff',
              color: pdfFileInfo ? '#16a34a' : '#2563eb',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              flexShrink: 0
            }}>
              {parsingPdf ? (
                <RefreshCw size={18} className="animate-spin" />
              ) : pdfFileInfo ? (
                <CheckCircle2 size={18} />
              ) : (
                <UploadCloud size={18} />
              )}
            </div>

            <div>
              {parsingPdf ? (
                <p style={{ fontSize: '0.82rem', fontWeight: 700, color: '#2563eb' }}>
                  Scanning and extracting Bill of Lading data from PDF / Image (OCR)...
                </p>
              ) : pdfFileInfo ? (
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <p style={{ fontSize: '0.82rem', fontWeight: 700, color: '#166534' }}>
                    Auto-Filled from: {pdfFileInfo.name} ({pdfFileInfo.size})
                  </p>
                  <span className="badge badge-green" style={{ fontSize: '0.7rem' }}>
                    {pdfFileInfo.containerCount} Containers Extracted
                  </span>
                </div>
              ) : (
                <>
                  <p style={{ fontSize: '0.82rem', fontWeight: 700, color: 'var(--text-primary)', marginBottom: '2px' }}>
                    ⚡ Auto-Fill from PDF / JPG: <span style={{ fontWeight: 400, color: 'var(--text-secondary)' }}>Click to browse or Drag &amp; Drop B/L PDF or JPG image scan</span>
                  </p>
                  <p style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>
                    Supports carrier PDF documents (.pdf) and scanned images (.jpg, .jpeg, .png, .webp)
                  </p>
                </>
              )}
            </div>
          </div>

          <button
            type="button"
            className="btn-secondary"
            style={{
              padding: '4px 10px',
              fontSize: '0.75rem',
              color: '#2563eb',
              borderColor: '#bfdbfe',
              background: '#ffffff',
              flexShrink: 0
            }}
            onClick={(e) => {
              e.stopPropagation();
              pdfInputRef.current?.click();
            }}
          >
            {pdfFileInfo ? 'Upload Different File' : 'Browse PDF / JPG'}
          </button>
        </div>

        {/* MAIN EDITABLE FORM */}
        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
          {/* SECTION 1: HEADER DETAILS */}
          <div style={{
            background: '#f8fafc',
            border: '1px solid var(--border-subtle)',
            borderRadius: 'var(--radius-md)',
            padding: '16px',
            display: 'flex',
            flexDirection: 'column',
            gap: '12px',
          }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '6px', borderBottom: '1px solid var(--border-subtle)', paddingBottom: '6px' }}>
              <Ship size={15} color="#2563eb" />
              <span style={{ fontWeight: 700, fontSize: '0.85rem', color: 'var(--text-primary)' }}>
                B/L Document Header Information
              </span>
            </div>

            {/* Row 1: BL No, BL Date, Shipping Line */}
            <div style={{ display: 'grid', gridTemplateColumns: '1.2fr 1fr 1.5fr', gap: '10px' }}>
              <div className="input-group" style={{ marginBottom: 0 }}>
                <label className="input-label" style={{ fontSize: '0.75rem' }}>B/L Number *</label>
                <input
                  type="text"
                  className="input-field"
                  placeholder="e.g. MSCU94820194"
                  value={blNo}
                  onChange={(e) => setBlNo(e.target.value)}
                  style={{ padding: '6px 10px', fontSize: '0.82rem', fontFamily: 'var(--font-mono)', fontWeight: 700 }}
                  required
                />
              </div>

              <div className="input-group" style={{ marginBottom: 0 }}>
                <label className="input-label" style={{ fontSize: '0.75rem' }}>B/L Date *</label>
                <input
                  type="date"
                  className="input-field"
                  value={blDate}
                  onChange={(e) => setBlDate(e.target.value)}
                  style={{ padding: '6px 10px', fontSize: '0.82rem' }}
                  required
                />
              </div>

              <div className="input-group" style={{ marginBottom: 0 }}>
                <label className="input-label" style={{ fontSize: '0.75rem' }}>Shipping Line Carrier *</label>
                <SearchableSelect
                  value={shippingLine}
                  onChange={setShippingLine}
                  options={(lookups.shippingLines || []).map(s => ({
                    value: s.shipping_line_name,
                    label: s.shipping_line_name
                  }))}
                  placeholder="-- Type or Select Shipping Line --"
                  inputStyle={{ padding: '6px 10px', fontSize: '0.82rem' }}
                  required
                />
              </div>
            </div>

            {/* Row 2: Shipper, Consignee, Notify Party */}
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '10px' }}>
              <div className="input-group" style={{ marginBottom: 0 }}>
                <label className="input-label" style={{ fontSize: '0.75rem' }}>Shipper / Exporter *</label>
                <SearchableSelect
                  value={shipper}
                  onChange={setShipper}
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
                  value={consignee}
                  onChange={setConsignee}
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

              <div className="input-group" style={{ marginBottom: 0 }}>
                <label className="input-label" style={{ fontSize: '0.75rem' }}>Notify Party</label>
                <SearchableSelect
                  value={notifyParty}
                  onChange={setNotifyParty}
                  options={[
                    { value: 'SAME AS CONSIGNEE', label: 'SAME AS CONSIGNEE', sublabel: 'Default' },
                    ...(lookups.ledgers || []).map(l => ({
                      value: l.name,
                      label: l.name,
                      sublabel: l.country || ''
                    }))
                  ]}
                  placeholder="-- Type or Select Notify Party --"
                  inputStyle={{ padding: '6px 10px', fontSize: '0.82rem' }}
                />
              </div>
            </div>

            {/* Row 3: Loading Port, Loading Country, Discharge Port */}
            <div style={{ display: 'grid', gridTemplateColumns: '1.2fr 1fr 1.2fr', gap: '10px' }}>
              <div className="input-group" style={{ marginBottom: 0 }}>
                <label className="input-label" style={{ fontSize: '0.75rem' }}>Port of Loading *</label>
                <SearchableSelect
                  value={loadingPort}
                  onChange={handleLoadingPortChange}
                  options={(lookups.portCountries || []).map(p => ({
                    value: p.port_name,
                    label: p.port_name,
                    country: p.country,
                    rightText: p.country
                  }))}
                  placeholder="-- Type or Select Port of Loading --"
                  inputStyle={{ padding: '6px 10px', fontSize: '0.82rem' }}
                  required
                />
              </div>

              <div className="input-group" style={{ marginBottom: 0 }}>
                <label className="input-label" style={{ fontSize: '0.75rem' }}>Loading Country</label>
                <input
                  type="text"
                  className="input-field"
                  value={loadingCountry}
                  onChange={(e) => setLoadingCountry(e.target.value)}
                  placeholder="Auto-filled from port"
                  style={{ padding: '6px 10px', fontSize: '0.82rem' }}
                />
              </div>

              <div className="input-group" style={{ marginBottom: 0 }}>
                <label className="input-label" style={{ fontSize: '0.75rem' }}>Port of Discharge *</label>
                <SearchableSelect
                  value={dischargePort}
                  onChange={setDischargePort}
                  options={(lookups.portCountries || []).map(p => ({
                    value: p.port_name,
                    label: p.port_name,
                    country: p.country,
                    rightText: p.country
                  }))}
                  placeholder="-- Type or Select Discharge Port --"
                  inputStyle={{ padding: '6px 10px', fontSize: '0.82rem' }}
                  required
                />
              </div>
            </div>

            {/* Row 4: Vessel No, Voyage No, Status */}
            <div style={{ display: 'grid', gridTemplateColumns: '1.2fr 1fr 1fr', gap: '10px' }}>
              <div className="input-group" style={{ marginBottom: 0 }}>
                <label className="input-label" style={{ fontSize: '0.75rem' }}>Vessel Name / No</label>
                <input
                  type="text"
                  className="input-field"
                  placeholder="e.g. MSC ALTAIR"
                  value={vesselNo}
                  onChange={(e) => setVesselNo(e.target.value)}
                  style={{ padding: '6px 10px', fontSize: '0.82rem' }}
                />
              </div>

              <div className="input-group" style={{ marginBottom: 0 }}>
                <label className="input-label" style={{ fontSize: '0.75rem' }}>Voyage No</label>
                <input
                  type="text"
                  className="input-field"
                  placeholder="e.g. 2401E"
                  value={voyageNo}
                  onChange={(e) => setVoyageNo(e.target.value)}
                  style={{ padding: '6px 10px', fontSize: '0.82rem' }}
                />
              </div>

              <div className="input-group" style={{ marginBottom: 0 }}>
                <label className="input-label" style={{ fontSize: '0.75rem' }}>Status</label>
                <SearchableSelect
                  value={status}
                  onChange={setStatus}
                  options={[
                    { value: 'Confirmed', label: 'Confirmed' },
                    { value: 'Shipped', label: 'Shipped' },
                    { value: 'In Transit', label: 'In Transit' },
                    { value: 'Customs Clearance', label: 'Customs Clearance' },
                    { value: 'Delivered', label: 'Delivered' },
                    { value: 'Draft', label: 'Draft' }
                  ]}
                  placeholder="-- Select Status --"
                  inputStyle={{ padding: '6px 10px', fontSize: '0.82rem' }}
                />
              </div>
            </div>
          </div>

          {/* SECTION 2: SUB-TABLE 8.1 CONTAINER DETAILS */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                <Box size={15} color="#d97706" />
                <span style={{ fontWeight: 700, fontSize: '0.85rem', color: 'var(--text-primary)' }}>
                  Container Breakdown ({containers.length} Units)
                </span>
              </div>

              <button
                type="button"
                onClick={handleAddContainerRow}
                className="btn-secondary"
                style={{ padding: '4px 10px', fontSize: '0.75rem' }}
              >
                <Plus size={13} /> Add Container Row
              </button>
            </div>

            {/* Containers Dynamic Spreadsheet Grid */}
            <div style={{ overflowX: 'auto', border: '1px solid #cbd5e1', borderRadius: 'var(--radius-sm)' }}>
              <table className="excel-grid" style={{ width: '100%', fontSize: '0.78rem' }}>
                <thead>
                  <tr>
                    <th style={{ width: '30px', textAlign: 'center' }}>#</th>
                    <th style={{ width: '20%' }}>Container Number *</th>
                    <th style={{ width: '20%' }}>Item Group</th>
                    <th style={{ width: '20%' }}>ISO Container Type</th>
                    <th style={{ width: '12%' }}>Qty (Pkgs)</th>
                    <th style={{ width: '13%' }}>Net Wt (KGS)</th>
                    <th style={{ width: '13%' }}>Gross Wt (KGS)</th>
                    <th style={{ width: '35px', textAlign: 'center' }}></th>
                  </tr>
                </thead>
                <tbody>
                  {containers.map((cont, index) => (
                    <tr key={index}>
                      <td style={{ textAlign: 'center', color: 'var(--text-muted)' }}>{index + 1}</td>
                      <td>
                        <input
                          type="text"
                          className="input-field"
                          placeholder="e.g. MSCU7821430"
                          value={cont.container_no}
                          onChange={(e) => handleContainerChange(index, 'container_no', e.target.value)}
                          style={{ padding: '4px 8px', fontSize: '0.78rem', fontFamily: 'var(--font-mono)', fontWeight: 700 }}
                          required
                        />
                      </td>

                      <td>
                        <SearchableSelect
                          value={cont.item_group || ''}
                          onChange={(val) => handleContainerChange(index, 'item_group', val)}
                          options={(itemGroupList && itemGroupList.length > 0 ? itemGroupList : (lookups.itemGroups || [])).map(g => ({
                            value: g.group_name || g,
                            label: g.group_name || g
                          }))}
                          placeholder="-- Select Item Group --"
                          inputStyle={{ padding: '4px 8px', fontSize: '0.78rem' }}
                        />
                      </td>

                      <td>
                        <SearchableSelect
                          value={cont.container_type}
                          onChange={(val) => handleContainerChange(index, 'container_type', val)}
                          options={(containerMasterList && containerMasterList.length > 0 ? containerMasterList : (lookups.containers || [])).map(c => ({
                            value: c.container_type || c,
                            label: c.container_type || c
                          }))}
                          placeholder="-- Type or Select Type --"
                          inputStyle={{ padding: '4px 8px', fontSize: '0.78rem' }}
                        />
                      </td>

                      <td>
                        <input
                          type="number"
                          className="input-field no-spinner"
                          value={cont.container_qty}
                          onChange={(e) => handleContainerChange(index, 'container_qty', parseInt(e.target.value) || 0)}
                          style={{ padding: '4px 8px', fontSize: '0.78rem', textAlign: 'right', MozAppearance: 'textfield', WebkitAppearance: 'none' }}
                        />
                      </td>

                      <td>
                        <input
                          type="number"
                          step="0.01"
                          className="input-field no-spinner"
                          value={cont.container_net_wt}
                          onChange={(e) => handleContainerChange(index, 'container_net_wt', parseFloat(e.target.value) || 0)}
                          style={{ padding: '4px 8px', fontSize: '0.78rem', textAlign: 'right', MozAppearance: 'textfield', WebkitAppearance: 'none' }}
                        />
                      </td>

                      <td>
                        <input
                          type="number"
                          step="0.01"
                          className="input-field no-spinner"
                          value={cont.container_gross_wt}
                          onChange={(e) => handleContainerChange(index, 'container_gross_wt', parseFloat(e.target.value) || 0)}
                          style={{ padding: '4px 8px', fontSize: '0.78rem', textAlign: 'right', MozAppearance: 'textfield', WebkitAppearance: 'none' }}
                        />
                      </td>

                      <td style={{ textAlign: 'center' }}>
                        <button
                          type="button"
                          onClick={() => handleRemoveContainerRow(index)}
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

            {/* Totals Summary Footer */}
            <div style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'flex-end',
              gap: '16px',
              padding: '6px 12px',
              background: '#f8fafc',
              border: '1px solid var(--border-subtle)',
              borderRadius: 'var(--radius-sm)',
              fontSize: '0.78rem',
              color: 'var(--text-secondary)'
            }}>
              <span>Containers: <strong style={{ color: 'var(--text-primary)' }}>{totalContainers}</strong></span>
              <span>Total Pkgs: <strong style={{ color: 'var(--text-primary)' }}>{totalQty.toLocaleString()}</strong></span>
              <span>Total Net Wt: <strong style={{ color: 'var(--text-primary)' }}>{totalNetWt.toLocaleString()} KGS</strong></span>
              <span>Total Gross Wt: <strong style={{ color: 'var(--text-primary)' }}>{totalGrossWt.toLocaleString()} KGS</strong></span>
            </div>
          </div>

          {/* Modal Actions */}
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginTop: '6px', borderTop: '1px solid var(--border-subtle)', paddingTop: '12px' }}>
            <div>
              {blNo && (
                <button
                  type="button"
                  onClick={() => setIsLOAModalOpen(true)}
                  className="btn-secondary"
                  style={{
                    padding: '7px 12px',
                    fontSize: '0.82rem',
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '6px',
                    background: '#eff6ff',
                    color: '#1d4ed8',
                    border: '1px solid #bfdbfe',
                    fontWeight: 700
                  }}
                  title="Generate Letter of Authority on Consignee Letterhead"
                >
                  <FileCheck size={14} /> Letter of Authority (LOA)
                </button>
              )}
            </div>

            <div style={{ display: 'flex', gap: '10px' }}>
              <button type="button" onClick={onClose} className="btn-secondary" style={{ padding: '7px 14px', fontSize: '0.82rem' }}>
                Cancel
              </button>
              <button type="submit" disabled={submitting} className="btn-primary" style={{ padding: '7px 16px', fontSize: '0.82rem' }}>
                {submitting ? 'Saving...' : (editingRecord ? 'Update Bill of Lading' : 'Save Bill of Lading')}
              </button>
            </div>
          </div>
        </form>

        <LetterOfAuthorityModal
          isOpen={isLOAModalOpen}
          onClose={() => setIsLOAModalOpen(false)}
          blRecord={{
            bl_no: blNo,
            bl_date: blDate,
            shipping_line_name: shippingLine,
            shipper,
            consignee,
            notify_party: notifyParty,
            loading_port: loadingPort,
            loading_country: loadingCountry,
            discharge_port: dischargePort,
            vessel_no: vesselNo,
            voyage_no: voyageNo,
            containers
          }}
          lookups={lookups}
        />
      </div>
    </div>
  );
}
