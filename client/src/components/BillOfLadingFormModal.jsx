import React, { useState, useEffect } from 'react';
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
  Sparkles
} from 'lucide-react';
import { useToast } from '../context/ToastContext';
import { useAuth } from '../context/AuthContext';

export default function BillOfLadingFormModal({ 
  isOpen, 
  onClose, 
  lookups = {}, 
  onSaveSuccess 
}) {
  const { token } = useAuth();
  const { addToast } = useToast();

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

  // Dynamic Child Containers Table (Table 8.1)
  const [containers, setContainers] = useState([
    {
      container_no: '',
      container_type: lookups.containers?.[0]?.container_type || '20ft Standard Dry (20DV)',
      container_qty: 1000,
      container_net_wt: 25000,
      container_gross_wt: 25250
    }
  ]);

  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (isOpen) {
      // Auto select first options if empty
      if (lookups.shippingLines?.length && !shippingLine) {
        setShippingLine(lookups.shippingLines[0].shipping_line_name);
      }
      if (lookups.ledgers?.length && !shipper) {
        setShipper(lookups.ledgers[0].name);
      }
      if (lookups.ledgers?.length > 1 && !consignee) {
        setConsignee(lookups.ledgers[1].name);
      }
      if (lookups.portCountries?.length && !loadingPort) {
        setLoadingPort(lookups.portCountries[0].port_name);
        setLoadingCountry(lookups.portCountries[0].country);
      }
      if (lookups.portCountries?.length > 2 && !dischargePort) {
        setDischargePort(lookups.portCountries[2].port_name);
      }
    }
  }, [isOpen, lookups]);

  if (!isOpen) return null;

  // Handle Port Selection & Auto-fill country
  const handleLoadingPortChange = (portName) => {
    setLoadingPort(portName);
    const matched = (lookups.portCountries || []).find(p => p.port_name === portName);
    if (matched) {
      setLoadingCountry(matched.country);
    }
  };

  // Container Row Handlers
  const handleAddContainerRow = () => {
    setContainers(prev => [
      ...prev,
      {
        container_no: '',
        container_type: lookups.containers?.[0]?.container_type || '20ft Standard Dry (20DV)',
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

  // Summary Totals Calculation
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

      const res = await fetch('/api/masters/bl', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify(payload)
      });

      const data = await res.json();
      if (res.ok && data.success) {
        addToast(`Bill of Lading ${blNo} with ${containers.length} containers created!`, 'success');
        if (onSaveSuccess) onSaveSuccess();
        onClose();
      } else {
        addToast(data.message || 'Failed to create Bill of Lading', 'error');
      }
    } catch (err) {
      addToast(err.message || 'Error creating BL', 'error');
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
        maxWidth: '920px',
        maxHeight: '92vh',
        borderRadius: 'var(--radius-lg)',
        padding: '30px',
        display: 'flex',
        flexDirection: 'column',
        gap: '20px',
        overflowY: 'auto',
      }}>
        {/* Modal Header */}
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
            <div style={{
              width: '44px',
              height: '44px',
              borderRadius: '12px',
              background: 'var(--accent-cyan-gradient)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              color: '#fff'
            }}>
              <Ship size={22} />
            </div>
            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <h3 style={{ fontSize: '1.3rem', fontWeight: 800 }}>New Bill of Lading (B/L)</h3>
                <span className="badge badge-purple">Table 8 &amp; 8.1</span>
              </div>
              <p style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                Create export/import freight consignment with container breakdown
              </p>
            </div>
          </div>

          <button onClick={onClose} className="btn-ghost" style={{ padding: '6px' }}>
            <X size={20} />
          </button>
        </div>

        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
          {/* SECTION 1: HEADER DETAILS */}
          <div style={{
            background: 'var(--bg-elevated)',
            border: '1px solid var(--border-subtle)',
            borderRadius: 'var(--radius-md)',
            padding: '18px',
            display: 'flex',
            flexDirection: 'column',
            gap: '14px',
          }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', borderBottom: '1px solid var(--border-subtle)', paddingBottom: '8px' }}>
              <FileText size={16} color="#60a5fa" />
              <span style={{ fontWeight: 700, fontSize: '0.9rem', color: 'var(--text-primary)' }}>
                B/L Document Header Information
              </span>
            </div>

            {/* Row 1: BL No, BL Date, Shipping Line */}
            <div style={{ display: 'grid', gridTemplateColumns: '1.2fr 1fr 1.5fr', gap: '14px' }}>
              <div className="input-group" style={{ marginBottom: 0 }}>
                <label className="input-label">BL Number *</label>
                <input
                  type="text"
                  className="input-field"
                  placeholder="e.g. MSCU94820194"
                  value={blNo}
                  onChange={(e) => setBlNo(e.target.value)}
                  required
                />
              </div>

              <div className="input-group" style={{ marginBottom: 0 }}>
                <label className="input-label">BL Date *</label>
                <input
                  type="date"
                  className="input-field"
                  value={blDate}
                  onChange={(e) => setBlDate(e.target.value)}
                  required
                />
              </div>

              <div className="input-group" style={{ marginBottom: 0 }}>
                <label className="input-label">Shipping Line *</label>
                <select
                  className="input-field"
                  value={shippingLine}
                  onChange={(e) => setShippingLine(e.target.value)}
                  required
                >
                  <option value="">-- Select Shipping Line --</option>
                  {(lookups.shippingLines || []).map(s => (
                    <option key={s.id} value={s.shipping_line_name}>{s.shipping_line_name}</option>
                  ))}
                </select>
              </div>
            </div>

            {/* Row 2: Shipper, Consignee, Notify Party */}
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '14px' }}>
              <div className="input-group" style={{ marginBottom: 0 }}>
                <label className="input-label">Shipper *</label>
                <select
                  className="input-field"
                  value={shipper}
                  onChange={(e) => setShipper(e.target.value)}
                  required
                >
                  <option value="">-- Select Shipper --</option>
                  {(lookups.ledgers || []).map(l => (
                    <option key={l.id} value={l.name}>{l.name} ({l.country})</option>
                  ))}
                </select>
              </div>

              <div className="input-group" style={{ marginBottom: 0 }}>
                <label className="input-label">Consignee *</label>
                <select
                  className="input-field"
                  value={consignee}
                  onChange={(e) => setConsignee(e.target.value)}
                  required
                >
                  <option value="">-- Select Consignee --</option>
                  {(lookups.ledgers || []).map(l => (
                    <option key={l.id} value={l.name}>{l.name} ({l.country})</option>
                  ))}
                </select>
              </div>

              <div className="input-group" style={{ marginBottom: 0 }}>
                <label className="input-label">Notify Party</label>
                <select
                  className="input-field"
                  value={notifyParty}
                  onChange={(e) => setNotifyParty(e.target.value)}
                >
                  <option value="">-- Same as Consignee or Select --</option>
                  {(lookups.ledgers || []).map(l => (
                    <option key={l.id} value={l.name}>{l.name}</option>
                  ))}
                </select>
              </div>
            </div>

            {/* Row 3: Loading Port, Loading Country, Discharge Port */}
            <div style={{ display: 'grid', gridTemplateColumns: '1.2fr 1fr 1.2fr', gap: '14px' }}>
              <div className="input-group" style={{ marginBottom: 0 }}>
                <label className="input-label">Loading Port *</label>
                <select
                  className="input-field"
                  value={loadingPort}
                  onChange={(e) => handleLoadingPortChange(e.target.value)}
                  required
                >
                  <option value="">-- Select Loading Port --</option>
                  {(lookups.portCountries || []).map(p => (
                    <option key={p.id} value={p.port_name}>{p.port_name} ({p.country})</option>
                  ))}
                </select>
              </div>

              <div className="input-group" style={{ marginBottom: 0 }}>
                <label className="input-label">Loading Country</label>
                <input
                  type="text"
                  className="input-field"
                  value={loadingCountry}
                  onChange={(e) => setLoadingCountry(e.target.value)}
                  placeholder="Auto-filled"
                />
              </div>

              <div className="input-group" style={{ marginBottom: 0 }}>
                <label className="input-label">Discharge Port *</label>
                <select
                  className="input-field"
                  value={dischargePort}
                  onChange={(e) => setDischargePort(e.target.value)}
                  required
                >
                  <option value="">-- Select Discharge Port --</option>
                  {(lookups.portCountries || []).map(p => (
                    <option key={p.id} value={p.port_name}>{p.port_name} ({p.country})</option>
                  ))}
                </select>
              </div>
            </div>

            {/* Row 4: Vessel No, Voyage No, Status */}
            <div style={{ display: 'grid', gridTemplateColumns: '1.2fr 1fr 1fr', gap: '14px' }}>
              <div className="input-group" style={{ marginBottom: 0 }}>
                <label className="input-label">Vessel Name / No</label>
                <input
                  type="text"
                  className="input-field"
                  placeholder="e.g. MSC ALTAIR"
                  value={vesselNo}
                  onChange={(e) => setVesselNo(e.target.value)}
                />
              </div>

              <div className="input-group" style={{ marginBottom: 0 }}>
                <label className="input-label">Voyage No</label>
                <input
                  type="text"
                  className="input-field"
                  placeholder="e.g. 2401E"
                  value={voyageNo}
                  onChange={(e) => setVoyageNo(e.target.value)}
                />
              </div>

              <div className="input-group" style={{ marginBottom: 0 }}>
                <label className="input-label">Status</label>
                <select
                  className="input-field"
                  value={status}
                  onChange={(e) => setStatus(e.target.value)}
                >
                  <option value="Draft">Draft</option>
                  <option value="Confirmed">Confirmed</option>
                  <option value="Shipped">Shipped</option>
                  <option value="Delivered">Delivered</option>
                </select>
              </div>
            </div>
          </div>

          {/* SECTION 2: SUB-TABLE 8.1 CONTAINER DETAILS */}
          <div style={{
            background: 'var(--bg-elevated)',
            border: '1px solid var(--border-subtle)',
            borderRadius: 'var(--radius-md)',
            padding: '18px',
            display: 'flex',
            flexDirection: 'column',
            gap: '14px',
          }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', borderBottom: '1px solid var(--border-subtle)', paddingBottom: '8px' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <Box size={16} color="#c084fc" />
                <span style={{ fontWeight: 700, fontSize: '0.9rem', color: 'var(--text-primary)' }}>
                  Table 8.1: Container Breakdown ({containers.length})
                </span>
              </div>

              <button
                type="button"
                onClick={handleAddContainerRow}
                className="btn-primary"
                style={{ padding: '4px 10px', fontSize: '0.75rem' }}
              >
                <Plus size={13} /> Add Container Row
              </button>
            </div>

            {/* Containers Dynamic Grid */}
            <div style={{ overflowX: 'auto' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.82rem' }}>
                <thead>
                  <tr style={{ color: 'var(--text-muted)', borderBottom: '1px solid var(--border-subtle)', textAlign: 'left' }}>
                    <th style={{ padding: '8px 10px', width: '22%' }}>Container No *</th>
                    <th style={{ padding: '8px 10px', width: '26%' }}>Container Type</th>
                    <th style={{ padding: '8px 10px', width: '16%' }}>Qty (Pkgs)</th>
                    <th style={{ padding: '8px 10px', width: '16%' }}>Net Wt (KGS)</th>
                    <th style={{ padding: '8px 10px', width: '16%' }}>Gross Wt (KGS)</th>
                    <th style={{ padding: '8px 10px', width: '4%' }}></th>
                  </tr>
                </thead>
                <tbody>
                  {containers.map((cont, index) => (
                    <tr key={index} style={{ borderBottom: '1px solid var(--border-subtle)' }}>
                      <td style={{ padding: '6px 8px' }}>
                        <input
                          type="text"
                          className="input-field"
                          placeholder="e.g. MSCU7821430"
                          value={cont.container_no}
                          onChange={(e) => handleContainerChange(index, 'container_no', e.target.value)}
                          style={{ padding: '6px 10px', fontSize: '0.8rem' }}
                          required
                        />
                      </td>

                      <td style={{ padding: '6px 8px' }}>
                        <select
                          className="input-field"
                          value={cont.container_type}
                          onChange={(e) => handleContainerChange(index, 'container_type', e.target.value)}
                          style={{ padding: '6px 10px', fontSize: '0.8rem' }}
                        >
                          {(lookups.containers || []).map(c => (
                            <option key={c.id} value={c.container_type}>{c.container_type}</option>
                          ))}
                        </select>
                      </td>

                      <td style={{ padding: '6px 8px' }}>
                        <input
                          type="number"
                          className="input-field"
                          value={cont.container_qty}
                          onChange={(e) => handleContainerChange(index, 'container_qty', parseInt(e.target.value) || 0)}
                          style={{ padding: '6px 10px', fontSize: '0.8rem' }}
                        />
                      </td>

                      <td style={{ padding: '6px 8px' }}>
                        <input
                          type="number"
                          step="0.01"
                          className="input-field"
                          value={cont.container_net_wt}
                          onChange={(e) => handleContainerChange(index, 'container_net_wt', parseFloat(e.target.value) || 0)}
                          style={{ padding: '6px 10px', fontSize: '0.8rem' }}
                        />
                      </td>

                      <td style={{ padding: '6px 8px' }}>
                        <input
                          type="number"
                          step="0.01"
                          className="input-field"
                          value={cont.container_gross_wt}
                          onChange={(e) => handleContainerChange(index, 'container_gross_wt', parseFloat(e.target.value) || 0)}
                          style={{ padding: '6px 10px', fontSize: '0.8rem' }}
                        />
                      </td>

                      <td style={{ padding: '6px 8px', textAlign: 'center' }}>
                        <button
                          type="button"
                          onClick={() => handleRemoveContainerRow(index)}
                          style={{
                            background: 'transparent',
                            border: 'none',
                            color: 'var(--badge-rose-text)',
                            cursor: 'pointer',
                            padding: '4px'
                          }}
                          title="Remove row"
                        >
                          <Trash2 size={15} />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Calculated Totals Summary Pill */}
            <div style={{
              display: 'flex',
              flexWrap: 'wrap',
              alignItems: 'center',
              justifyContent: 'space-between',
              padding: '10px 14px',
              background: 'rgba(99, 102, 241, 0.08)',
              border: '1px solid rgba(99, 102, 241, 0.2)',
              borderRadius: 'var(--radius-sm)',
              fontSize: '0.8rem',
              gap: '12px'
            }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '6px', fontWeight: 600 }}>
                <Calculator size={15} color="#818cf8" />
                <span>Auto-Calculated Totals:</span>
              </div>

              <div style={{ display: 'flex', gap: '16px', flexWrap: 'wrap' }}>
                <span>Containers: <strong style={{ color: 'var(--text-primary)' }}>{totalContainers}</strong></span>
                <span>Total Pkgs: <strong style={{ color: 'var(--text-primary)' }}>{totalQty.toLocaleString()}</strong></span>
                <span>Total Net Wt: <strong style={{ color: '#34d399' }}>{totalNetWt.toLocaleString()} KGS</strong></span>
                <span>Total Gross Wt: <strong style={{ color: '#60a5fa' }}>{totalGrossWt.toLocaleString()} KGS</strong></span>
              </div>
            </div>
          </div>

          {/* Form Actions */}
          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '12px', marginTop: '6px' }}>
            <button type="button" onClick={onClose} className="btn-secondary">
              Cancel
            </button>
            <button type="submit" disabled={submitting} className="btn-primary">
              {submitting ? 'Creating B/L Record...' : 'Issue Bill of Lading & Containers'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
