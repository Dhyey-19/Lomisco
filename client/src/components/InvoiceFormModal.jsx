import React, { useState, useEffect, useRef } from 'react';
import { 
  X, 
  Plus, 
  Trash2, 
  FileSpreadsheet, 
  CheckCircle2,
  Ship,
  Anchor,
  Box,
  Layers,
  Sparkles,
  ArrowRight,
  ShieldCheck,
  DollarSign,
  PackagePlus,
  Container,
  Tag,
  UploadCloud,
  FileText,
  RefreshCw,
  Edit,
  Printer
} from 'lucide-react';
import InvoicePrintModal from './InvoicePrintModal';
import { useToast } from '../context/ToastContext';
import { useAuth } from '../context/AuthContext';
import SearchableSelect from './SearchableSelect';

export default function InvoiceFormModal({ 
  isOpen, 
  onClose, 
  editingRecord = null,
  lookups = {}, 
  autoPromptPdf = false,
  onSaveSuccess 
}) {
  const { token } = useAuth();
  const { addToast } = useToast();

  const [localLookups, setLocalLookups] = useState(lookups || {});

  // Fetch Lookups locally if not provided or empty
  useEffect(() => {
    if (!isOpen) return;

    if (!lookups.brands || lookups.brands.length === 0 || !lookups.itemMasters) {
      fetch('/api/masters/lookups', {
        headers: { 'Authorization': `Bearer ${token}` }
      })
        .then(res => res.json())
        .then(data => {
          if (data.success && data.data) {
            setLocalLookups(data.data);
          }
        })
        .catch(err => console.error('Error fetching lookups in InvoiceFormModal:', err));
    } else {
      setLocalLookups(lookups);
    }
  }, [isOpen, lookups, token]);

  const activeBrands = (localLookups.brands?.length ? localLookups.brands : lookups.brands) || [];
  const activeItemMasters = (localLookups.itemMasters?.length ? localLookups.itemMasters : lookups.itemMasters) || [];
  const activeLedgers = (localLookups.ledgers?.length ? localLookups.ledgers : lookups.ledgers) || [];
  const activePortCountries = (localLookups.portCountries?.length ? localLookups.portCountries : lookups.portCountries) || [];
  const activeBillsOfLading = (localLookups.billsOfLading?.length ? localLookups.billsOfLading : lookups.billsOfLading) || [];
  const activeContainers = (localLookups.containers?.length ? localLookups.containers : lookups.containers) || [];

  const [blNo, setBlNo] = useState('');
  const [invoiceNo, setInvoiceNo] = useState('');
  const [invoiceDate, setInvoiceDate] = useState(new Date().toISOString().slice(0, 10));
  const [supplierName, setSupplierName] = useState('');
  const [importerName, setImporterName] = useState('');
  const [loadingPort, setLoadingPort] = useState('');
  const [loadingCountry, setLoadingCountry] = useState('');
  const [dischargePort, setDischargePort] = useState('');
  const [vesselNo, setVesselNo] = useState('');
  const [voyageNo, setVoyageNo] = useState('');
  const [currency, setCurrency] = useState('USD');
  const [incoterm, setIncoterm] = useState('CIF');
  const [paymentTerms, setPaymentTerms] = useState('30% Advance, 70% against BL Copy');
  const [status, setStatus] = useState('Confirmed');
  const [notes, setNotes] = useState('');

  // Container Freight & Insurance costing states
  const [noOfContainers, setNoOfContainers] = useState(5);
  const [containerType, setContainerType] = useState('40ft High Cube (40HC)');
  const [freightRatePerContainer, setFreightRatePerContainer] = useState(1500.0);
  const [totalInsurance, setTotalInsurance] = useState(10.0);

  // Normal, Flat Commodity Items List (Not Container-Wise)
  const [items, setItems] = useState([
    {
      id: 'item_1',
      item_name: '1121 Steam Basmati Rice',
      brand_name: 'Lomisco Prime',
      hs_code: '1006.30',
      qty: 1040,
      unit: 'BAGS',
      unit_price: 1450.00,
      total_price: 1508000.00
    }
  ]);

  const [submitting, setSubmitting] = useState(false);
  const [isDragOver, setIsDragOver] = useState(false);
  const [parsingPdf, setParsingPdf] = useState(false);
  const [pdfFileInfo, setPdfFileInfo] = useState(null);
  const [isPrintModalOpen, setIsPrintModalOpen] = useState(false);
  const pdfInputRef = useRef(null);

  // Initialize or reset form on open / record change
  useEffect(() => {
    if (!isOpen) return;

    if (editingRecord) {
      setInvoiceNo(editingRecord.invoice_no || '');
      setInvoiceDate(editingRecord.invoice_date || new Date().toISOString().slice(0, 10));
      setBlNo(editingRecord.bl_no || '');
      setSupplierName(editingRecord.supplier_name || '');
      setImporterName(editingRecord.importer_name || '');
      setLoadingPort(editingRecord.loading_port || '');
      setLoadingCountry(editingRecord.loading_country || '');
      setDischargePort(editingRecord.discharge_port || '');
      setVesselNo(editingRecord.vessel_no || '');
      setVoyageNo(editingRecord.voyage_no || '');
      setCurrency(editingRecord.currency || 'USD');
      setIncoterm(editingRecord.incoterm || 'CIF');
      setPaymentTerms(editingRecord.payment_terms || '30% Advance, 70% against BL Copy');
      setStatus(editingRecord.status || 'Confirmed');
      setNotes(editingRecord.notes || '');

      setNoOfContainers(editingRecord.no_of_containers !== undefined ? editingRecord.no_of_containers : 5);
      setContainerType(editingRecord.container_type || '40ft High Cube (40HC)');
      setFreightRatePerContainer(editingRecord.freight_rate_per_container !== undefined ? editingRecord.freight_rate_per_container : 1500.0);
      setTotalInsurance(editingRecord.total_insurance !== undefined ? editingRecord.total_insurance : 10.0);
      setPdfFileInfo(null);

      // Populate items directly (flat list)
      if (editingRecord.items && editingRecord.items.length > 0) {
        setItems(editingRecord.items.map((it, idx) => ({
          id: it.id || ('item_' + idx + '_' + Math.random()),
          item_name: it.item_name || '',
          brand_name: it.brand_name || '',
          hs_code: it.hs_code || '',
          qty: Number(it.qty) || 1,
          unit: it.unit || 'BAGS',
          unit_price: Number(it.unit_price) || 0,
          total_price: Number(it.total_price) || ((Number(it.qty) || 1) * (Number(it.unit_price) || 0))
        })));
      } else {
        const firstItem = activeItemMasters?.[0] || {};
        const firstBrand = firstItem.brand_name || activeBrands?.[0]?.brand_name || 'Lomisco Prime';
        setItems([
          {
            id: 'item_1',
            item_name: firstItem.item_name || '1121 Steam Basmati Rice',
            brand_name: firstBrand,
            hs_code: '1006.30',
            qty: 1040,
            unit: 'BAGS',
            unit_price: Number(firstItem.rate) || 1450.00,
            total_price: (Number(firstItem.rate) || 1450.00) * 1040
          }
        ]);
      }
    } else {
      // Default Initial States for Add New
      setInvoiceNo(`INV-${new Date().getFullYear()}-${Math.floor(1000 + Math.random() * 9000)}`);
      setInvoiceDate(new Date().toISOString().slice(0, 10));
      setBlNo('');
      setSupplierName(activeLedgers?.[0]?.name || '');
      setImporterName(activeLedgers?.find(l => l.group_name === 'Consignee / Buyer')?.name || activeLedgers?.[1]?.name || '');
      setLoadingPort(activePortCountries?.[0]?.port_name || '');
      setLoadingCountry(activePortCountries?.[0]?.country || '');
      setDischargePort(activePortCountries?.[2]?.port_name || '');
      setVesselNo('');
      setVoyageNo('');
      setCurrency('USD');
      setIncoterm('CIF');
      setPaymentTerms('30% Advance, 70% against BL Copy');
      setStatus('Confirmed');
      setNotes('');

      setNoOfContainers(5);
      setContainerType('40ft High Cube (40HC)');
      setFreightRatePerContainer(1500.0);
      setTotalInsurance(10.0);
      setPdfFileInfo(null);

      const firstItem = activeItemMasters?.[0] || {};
      const firstBrand = firstItem.brand_name || activeBrands?.[0]?.brand_name || 'Lomisco Prime';

      setItems([
        {
          id: 'item_1',
          item_name: firstItem.item_name || '1121 Steam Basmati Rice',
          brand_name: firstBrand,
          hs_code: '1006.30',
          qty: 1040,
          unit: 'BAGS',
          unit_price: Number(firstItem.rate) || 1450.00,
          total_price: (Number(firstItem.rate) || 1450.00) * 1040
        }
      ]);

      // If user opened via "Import PDF" button, prompt the file picker immediately
      if (autoPromptPdf) {
        setTimeout(() => {
          pdfInputRef.current?.click();
        }, 150);
      }
    }
  }, [isOpen, editingRecord, autoPromptPdf, localLookups, lookups]);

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

      const res = await fetch('/api/masters/invoice/parse-pdf', {
        method: 'POST',
        headers: { 'Authorization': `Bearer ${token}` },
        body: data
      });

      const json = await res.json();
      if (res.ok && json.success && json.data) {
        const d = json.data;
        if (d.invoice_no) setInvoiceNo(d.invoice_no);
        if (d.invoice_date) setInvoiceDate(d.invoice_date);
        if (d.bl_no) setBlNo(d.bl_no);
        if (d.supplier_name) setSupplierName(d.supplier_name);
        if (d.importer_name) setImporterName(d.importer_name);
        if (d.loading_port) setLoadingPort(d.loading_port);
        if (d.loading_country) setLoadingCountry(d.loading_country);
        if (d.discharge_port) setDischargePort(d.discharge_port);
        if (d.vessel_no) setVesselNo(d.vessel_no);
        if (d.voyage_no) setVoyageNo(d.voyage_no);
        if (d.currency) setCurrency(d.currency);
        if (d.incoterm) setIncoterm(d.incoterm);
        if (d.payment_terms) setPaymentTerms(d.payment_terms);
        if (d.no_of_containers !== undefined) setNoOfContainers(d.no_of_containers);
        if (d.container_type) setContainerType(d.container_type);
        if (d.freight_rate_per_container !== undefined) setFreightRatePerContainer(d.freight_rate_per_container);
        if (d.total_insurance !== undefined) setTotalInsurance(d.total_insurance);
        
        if (d.items && d.items.length > 0) {
          setItems(d.items);
        } else if (d.containerGroups && d.containerGroups.length > 0) {
          setItems(d.containerGroups.flatMap(g => g.items || []));
        }

        setPdfFileInfo({
          name: file.name,
          size: (file.size / 1024).toFixed(1) + ' KB',
          itemCount: d.items?.length || 1
        });

        addToast(`Commercial Invoice ${d.invoice_no || 'Document'} auto-filled from ${file.name}!`, 'success');
      } else {
        addToast(json.message || 'Failed to extract data from document.', 'error');
      }
    } catch (err) {
      addToast(err.message || 'Error processing document.', 'error');
    } finally {
      setParsingPdf(false);
    }
  };

  if (!isOpen) return null;

  // Selected Bill of Lading Object
  const matchedBL = (activeBillsOfLading || []).find(b => b.bl_no === blNo);

  // When a Bill of Lading is picked, auto-populate logistics & trade route
  const handleBLSelect = (selectedBLNo) => {
    setBlNo(selectedBLNo);
    const blObj = (activeBillsOfLading || []).find(b => 
      b.bl_no === selectedBLNo || 
      String(b.bl_no).trim().toLowerCase() === String(selectedBLNo).trim().toLowerCase()
    );
    if (blObj) {
      if (blObj.loading_port) setLoadingPort(blObj.loading_port);
      if (blObj.discharge_port) setDischargePort(blObj.discharge_port);

      // Auto-detect & set Country of Origin from BL or portCountries lookup
      let countryToSet = blObj.loading_country || '';
      if (!countryToSet && blObj.loading_port) {
        const matchedPort = (activePortCountries || []).find(p => 
          p.port_name?.toLowerCase() === blObj.loading_port?.toLowerCase()
        );
        if (matchedPort?.country) countryToSet = matchedPort.country;
      }
      if (countryToSet) setLoadingCountry(countryToSet);

      if (blObj.vessel_no) setVesselNo(blObj.vessel_no);
      if (blObj.voyage_no) setVoyageNo(blObj.voyage_no);
      if (blObj.shipper) setSupplierName(blObj.shipper);
      if (blObj.consignee) setImporterName(blObj.consignee);

      if (blObj.containers && blObj.containers.length > 0) {
        setNoOfContainers(blObj.containers.length);
        if (blObj.containers[0]?.container_type) {
          setContainerType(blObj.containers[0].container_type);
        }
      }
    }
  };

  // When Port of Loading is picked, auto-populate Country of Origin
  const handleLoadingPortSelect = (port) => {
    setLoadingPort(port);
    const matched = (activePortCountries || []).find(p => p.port_name === port);
    if (matched && matched.country) {
      setLoadingCountry(matched.country);
    }
  };

  // Add Item Row
  const handleAddItem = () => {
    const defaultItem = activeItemMasters?.[0] || {};
    const defaultBrand = defaultItem.brand_name || activeBrands?.[0]?.brand_name || '';
    const rate = Number(defaultItem.rate) || 1450.00;

    const newItem = {
      id: 'item_' + Date.now(),
      item_name: defaultItem.item_name || '',
      brand_name: defaultBrand,
      hs_code: '1006.30',
      qty: 1000,
      unit: 'BAGS',
      unit_price: rate,
      total_price: rate * 1000
    };

    setItems(prev => [...prev, newItem]);
  };

  // Remove Item Row
  const handleRemoveItem = (itemIdx) => {
    if (items.length === 1) {
      addToast('Invoice must contain at least 1 item row', 'warning');
      return;
    }
    setItems(prev => prev.filter((_, i) => i !== itemIdx));
  };

  // Update a Specific Item Row
  const handleItemChange = (itemIdx, field, value) => {
    setItems(prev => {
      const updated = [...prev];
      const row = { ...updated[itemIdx], [field]: value };

      // Auto update brand and price from Item Master when item selection changes
      if (field === 'item_name') {
        const found = (activeItemMasters || []).find(it => it.item_name === value);
        if (found) {
          if (found.brand_name) row.brand_name = found.brand_name;
          if (found.rate) {
            row.unit_price = Number(found.rate);
            row.total_price = (Number(row.qty) || 1) * Number(found.rate);
          }
        }
      }

      // Auto compute total price when qty or unit_price changes
      if (field === 'qty' || field === 'unit_price') {
        const q = field === 'qty' ? Number(value) || 0 : Number(row.qty) || 0;
        const p = field === 'unit_price' ? Number(value) || 0 : Number(row.unit_price) || 0;
        row.total_price = q * p;
      }

      updated[itemIdx] = row;
      return updated;
    });
  };

  // Compute FOB, Freight, Insurance, and Grand Totals
  const fobAmount = items.reduce((sum, it) => sum + (Number(it.total_price) || 0), 0);
  const numContainers = Number(noOfContainers) || 0;
  const perFreightRate = Number(freightRatePerContainer) || 0;
  const totalFreight = numContainers * perFreightRate;
  const insuranceAmount = Number(totalInsurance) || 0;
  const grandTotal = fobAmount + totalFreight + insuranceAmount;
  const totalQtySum = items.reduce((sum, it) => sum + (Number(it.qty) || 0), 0);

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!invoiceNo.trim()) {
      addToast('Invoice Number is required', 'error');
      return;
    }
    if (!supplierName) {
      addToast('Supplier (Shipper) Name is required', 'error');
      return;
    }
    if (!importerName) {
      addToast('Importer (Consignee) Name is required', 'error');
      return;
    }

    try {
      setSubmitting(true);
      const url = editingRecord ? `/api/masters/invoices/${editingRecord.id}` : '/api/masters/invoices';
      const method = editingRecord ? 'PUT' : 'POST';

      const res = await fetch(url, {
        method,
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({
          invoice_no: invoiceNo.trim(),
          invoice_date: invoiceDate,
          bl_no: blNo ? blNo.trim() : '',
          supplier_name: supplierName,
          importer_name: importerName,
          loading_port: loadingPort,
          loading_country: loadingCountry,
          discharge_port: dischargePort,
          vessel_no: vesselNo,
          voyage_no: voyageNo,
          currency,
          incoterm,
          payment_terms: paymentTerms,
          no_of_containers: numContainers,
          container_type: containerType,
          freight_rate_per_container: perFreightRate,
          total_freight: totalFreight,
          total_insurance: insuranceAmount,
          fob_amount: fobAmount,
          total_amount: grandTotal,
          status,
          notes,
          items: items.map(it => ({
            ...it,
            container_no: ''
          }))
        })
      });

      const data = await res.json();

      if (res.ok && data.success) {
        addToast(data.message || `Commercial Invoice ${invoiceNo} saved successfully!`, 'success');
        if (onSaveSuccess) onSaveSuccess(data.record);
        onClose();
      } else {
        addToast(data.message || 'Failed to save Invoice', 'error');
      }
    } catch (err) {
      console.error('Invoice save error:', err);
      addToast('Server error while saving invoice', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div style={{
      position: 'fixed',
      inset: 0,
      background: 'rgba(15, 23, 42, 0.65)',
      backdropFilter: 'blur(5px)',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      zIndex: 1100,
      padding: '16px',
      animation: 'fadeIn 0.2s ease-out'
    }}>
      <div 
        className="glass-panel"
        style={{
          width: '100%',
          maxWidth: '1200px',
          maxHeight: '94vh',
          display: 'flex',
          flexDirection: 'column',
          borderRadius: '0px',
          background: '#ffffff',
          boxShadow: 'var(--shadow-xl)',
          overflow: 'hidden'
        }}
      >
        {/* Modal Header */}
        <div style={{
          padding: '14px 20px',
          borderBottom: '1px solid var(--border-subtle)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          background: '#f8fafc'
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
            <div style={{
              width: '36px',
              height: '36px',
              borderRadius: '0px',
              background: '#eff6ff',
              color: '#2563eb',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center'
            }}>
              <FileSpreadsheet size={18} />
            </div>
            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <h3 style={{ fontSize: '1.15rem', fontWeight: 800, color: 'var(--text-primary)' }}>
                  {editingRecord ? `Edit Commercial Invoice #${invoiceNo}` : 'Create Commercial Invoice'}
                </h3>
                <span className="badge badge-blue">Commercial Invoice Entry</span>
              </div>
              <p style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                Fill logistics route, supplier &amp; buyer details, add commodity items, and review totals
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

            <button
              type="button"
              onClick={() => setIsPrintModalOpen(true)}
              className="btn-secondary"
              style={{
                fontSize: '0.8rem',
                padding: '0 12px',
                height: '32px',
                color: '#2563eb',
                borderColor: '#bfdbfe',
                background: '#eff6ff',
                display: 'flex',
                alignItems: 'center',
                gap: '6px'
              }}
              title="Preview & Print Commercial Invoice Document"
            >
              <Printer size={14} color="#2563eb" />
              <span>Print / PDF</span>
            </button>

            <button
              type="button"
              onClick={() => pdfInputRef.current?.click()}
              className="btn-secondary"
              style={{
                fontSize: '0.8rem',
                padding: '0 12px',
                height: '32px',
                color: '#059669',
                borderColor: '#a7f3d0',
                background: '#ecfdf5',
                display: 'flex',
                alignItems: 'center',
                gap: '6px'
              }}
              title="Import and auto-fill Commercial Invoice from PDF or JPG/PNG image scan"
            >
              <FileText size={14} color="#059669" />
              <span>Import PDF / JPG</span>
            </button>

            <button 
              type="button"
              onClick={onClose}
              className="btn-ghost"
              style={{ padding: '6px', borderRadius: '0px' }}
            >
              <X size={18} />
            </button>
          </div>
        </div>

        {/* Modal Scrollable Body */}
        <form onSubmit={handleSubmit} style={{ overflowY: 'auto', padding: '20px', display: 'flex', flexDirection: 'column', gap: '18px' }}>
          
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
              border: isDragOver ? '2px dashed #059669' : (pdfFileInfo ? '1px solid #a7f3d0' : '1.5px dashed #cbd5e1'),
              borderRadius: 'var(--radius-md)',
              padding: pdfFileInfo ? '10px 14px' : '14px 18px',
              background: isDragOver ? '#ecfdf5' : (pdfFileInfo ? '#f0fdf4' : '#f8fafc'),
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
                background: pdfFileInfo ? '#dcfce7' : '#ecfdf5',
                color: pdfFileInfo ? '#16a34a' : '#059669',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                flexShrink: 0
              }}>
                {parsingPdf ? (
                  <RefreshCw size={18} className="spin-animation" />
                ) : pdfFileInfo ? (
                  <CheckCircle2 size={18} />
                ) : (
                  <UploadCloud size={18} />
                )}
              </div>

              <div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                  <span style={{ fontSize: '0.85rem', fontWeight: 700, color: 'var(--text-primary)' }}>
                    {parsingPdf 
                      ? 'Extracting Invoice Data via Smart Parser & OCR...' 
                      : pdfFileInfo 
                        ? `Extracted: ${pdfFileInfo.name}` 
                        : 'Import Commercial Invoice from PDF or JPG/PNG Scan'}
                  </span>
                  {pdfFileInfo && (
                    <span style={{ fontSize: '0.7rem', padding: '2px 8px', borderRadius: '12px', background: '#dcfce7', color: '#15803d', fontWeight: 600 }}>
                      ✓ {pdfFileInfo.itemCount} Items &bull; {pdfFileInfo.size}
                    </span>
                  )}
                </div>
                <p style={{ fontSize: '0.75rem', color: 'var(--text-muted)', margin: 0 }}>
                  {parsingPdf
                    ? 'Scanning invoice number, supplier, importer, pricing, and line items...'
                    : pdfFileInfo
                      ? 'All header, logistic, and item rows auto-populated below. Click to scan another document.'
                      : 'Drop commercial invoice PDF or photo (JPG/PNG) here or click to auto-fill form'}
                </p>
              </div>
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexShrink: 0 }}>
              <button
                type="button"
                className="btn-secondary"
                disabled={parsingPdf}
                style={{ fontSize: '0.75rem', padding: '5px 12px', height: '28px', color: '#059669', borderColor: '#a7f3d0', background: '#fff' }}
                onClick={(e) => {
                  e.stopPropagation();
                  pdfInputRef.current?.click();
                }}
              >
                {parsingPdf ? 'Scanning...' : pdfFileInfo ? 'Rescan Document' : 'Browse File'}
              </button>
            </div>
          </div>

          {/* SECTION 1: BILL OF LADING LINKAGE & LOGISTICS ROUTE */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <span className="badge badge-slate">Section 1</span>
                <h4 style={{ fontSize: '0.9rem', fontWeight: 700, color: 'var(--text-primary)' }}>
                  Bill of Lading Linkage &amp; Logistics Header
                </h4>
              </div>
            </div>

            <div style={{
              background: '#f8fafc',
              border: '1px solid var(--border-subtle)',
              borderRadius: '0px',
              padding: '14px',
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
              gap: '12px'
            }}>
              {/* Invoice Number */}
              <div className="input-group" style={{ marginBottom: 0 }}>
                <label className="input-label" style={{ fontSize: '0.75rem', fontWeight: 700 }}>
                  Invoice Number *
                </label>
                <input 
                  type="text" 
                  className="input-field"
                  placeholder="e.g. INV-2026-001"
                  value={invoiceNo}
                  onChange={e => setInvoiceNo(e.target.value)}
                  style={{ padding: '6px 10px', fontSize: '0.82rem', fontWeight: 700 }}
                  required
                />
              </div>

              {/* Invoice Date */}
              <div className="input-group" style={{ marginBottom: 0 }}>
                <label className="input-label" style={{ fontSize: '0.75rem' }}>
                  Invoice Date *
                </label>
                <input 
                  type="date" 
                  className="input-field"
                  value={invoiceDate}
                  onChange={e => setInvoiceDate(e.target.value)}
                  style={{ padding: '6px 10px', fontSize: '0.82rem' }}
                  required
                />
              </div>

              {/* Bill of Lading (B/L) Link */}
              <div className="input-group" style={{ marginBottom: 0 }}>
                <label className="input-label" style={{ fontSize: '0.75rem', color: 'var(--accent-primary)', fontWeight: 700 }}>
                  Linked Bill of Lading (B/L No)
                </label>
                <SearchableSelect
                  value={blNo}
                  onChange={handleBLSelect}
                  options={(activeBillsOfLading || []).map(b => ({
                    value: b.bl_no,
                    label: b.bl_no,
                    sublabel: `${b.shipping_line_name || 'Carrier'} | ${b.shipper || ''}`,
                    rightText: `${b.containers?.length || 0} Cont.`
                  }))}
                  placeholder="Select B/L Number"
                  inputStyle={{ padding: '6px 10px', fontSize: '0.82rem', fontWeight: 700, fontFamily: 'var(--font-mono)' }}
                  allowCustom={true}
                />
              </div>

              {/* Supplier / Shipper Name */}
              <div className="input-group" style={{ marginBottom: 0 }}>
                <label className="input-label" style={{ fontSize: '0.75rem', fontWeight: 700 }}>
                  Supplier / Shipper *
                </label>
                <SearchableSelect
                  value={supplierName}
                  onChange={setSupplierName}
                  options={(activeLedgers || []).map(l => ({
                    value: l.name,
                    label: l.name,
                    sublabel: l.group_name || ''
                  }))}
                  placeholder="Select Supplier"
                  inputStyle={{ padding: '6px 10px', fontSize: '0.82rem' }}
                  allowCustom={true}
                  required
                />
              </div>

              {/* Importer / Consignee */}
              <div className="input-group" style={{ marginBottom: 0 }}>
                <label className="input-label" style={{ fontSize: '0.75rem', fontWeight: 700 }}>
                  Importer / Consignee *
                </label>
                <SearchableSelect
                  value={importerName}
                  onChange={setImporterName}
                  options={(activeLedgers || []).map(l => ({
                    value: l.name,
                    label: l.name,
                    sublabel: l.group_name || ''
                  }))}
                  placeholder="Select Importer"
                  inputStyle={{ padding: '6px 10px', fontSize: '0.82rem' }}
                  allowCustom={true}
                  required
                />
              </div>

              {/* Port of Loading */}
              <div className="input-group" style={{ marginBottom: 0 }}>
                <label className="input-label" style={{ fontSize: '0.75rem' }}>
                  Port of Loading (POL)
                </label>
                <SearchableSelect
                  value={loadingPort}
                  onChange={handleLoadingPortSelect}
                  options={(activePortCountries || []).map(p => ({
                    value: p.port_name,
                    label: p.port_name,
                    rightText: p.country
                  }))}
                  placeholder="Port of Loading"
                  inputStyle={{ padding: '6px 10px', fontSize: '0.82rem' }}
                  allowCustom={true}
                />
              </div>

              {/* Origin Country */}
              <div className="input-group" style={{ marginBottom: 0 }}>
                <label className="input-label" style={{ fontSize: '0.75rem' }}>
                  Country of Origin
                </label>
                <SearchableSelect
                  value={loadingCountry}
                  onChange={setLoadingCountry}
                  options={Array.from(new Set((activePortCountries || []).map(p => p.country))).filter(Boolean).map(c => ({
                    value: c,
                    label: c
                  }))}
                  placeholder="Country of Origin"
                  inputStyle={{ padding: '6px 10px', fontSize: '0.82rem' }}
                  allowCustom={true}
                />
              </div>

              {/* Port of Discharge */}
              <div className="input-group" style={{ marginBottom: 0 }}>
                <label className="input-label" style={{ fontSize: '0.75rem' }}>
                  Port of Discharge (POD)
                </label>
                <SearchableSelect
                  value={dischargePort}
                  onChange={setDischargePort}
                  options={(activePortCountries || []).map(p => ({
                    value: p.port_name,
                    label: p.port_name,
                    rightText: p.country
                  }))}
                  placeholder="Port of Discharge"
                  inputStyle={{ padding: '6px 10px', fontSize: '0.82rem' }}
                  allowCustom={true}
                />
              </div>

              {/* Vessel Name */}
              <div className="input-group" style={{ marginBottom: 0 }}>
                <label className="input-label" style={{ fontSize: '0.75rem' }}>
                  Vessel Name
                </label>
                <input 
                  type="text" 
                  className="input-field"
                  placeholder="e.g. MSC DIANA"
                  value={vesselNo}
                  onChange={e => setVesselNo(e.target.value)}
                  style={{ padding: '6px 10px', fontSize: '0.82rem' }}
                />
              </div>

              {/* Voyage Number */}
              <div className="input-group" style={{ marginBottom: 0 }}>
                <label className="input-label" style={{ fontSize: '0.75rem' }}>
                  Voyage Number
                </label>
                <input 
                  type="text" 
                  className="input-field"
                  placeholder="e.g. 2603W"
                  value={voyageNo}
                  onChange={e => setVoyageNo(e.target.value)}
                  style={{ padding: '6px 10px', fontSize: '0.82rem' }}
                />
              </div>

              {/* Currency */}
              <div className="input-group" style={{ marginBottom: 0 }}>
                <label className="input-label" style={{ fontSize: '0.75rem' }}>
                  Currency
                </label>
                <SearchableSelect
                  value={currency}
                  onChange={setCurrency}
                  options={[
                    { value: 'USD', label: 'USD - US Dollar ($)' },
                    { value: 'EUR', label: 'EUR - Euro (€)' },
                    { value: 'AED', label: 'AED - UAE Dirham' },
                    { value: 'INR', label: 'INR - Indian Rupee (₹)' },
                    { value: 'KES', label: 'KES - Kenyan Shilling' },
                    { value: 'UGX', label: 'UGX - Ugandan Shilling' }
                  ]}
                  placeholder="Currency"
                  inputStyle={{ padding: '6px 10px', fontSize: '0.82rem', fontWeight: 700 }}
                />
              </div>

              {/* Incoterm */}
              <div className="input-group" style={{ marginBottom: 0 }}>
                <label className="input-label" style={{ fontSize: '0.75rem' }}>
                  Incoterm
                </label>
                <SearchableSelect
                  value={incoterm}
                  onChange={setIncoterm}
                  options={[
                    { value: 'CIF', label: 'CIF - Cost, Insurance & Freight' },
                    { value: 'FOB', label: 'FOB - Free on Board' },
                    { value: 'CFR', label: 'CFR - Cost & Freight' },
                    { value: 'EXW', label: 'EXW - Ex Works' },
                    { value: 'DAP', label: 'DAP - Delivered at Place' },
                    { value: 'DDP', label: 'DDP - Delivered Duty Paid' }
                  ]}
                  placeholder="Incoterm"
                  inputStyle={{ padding: '6px 10px', fontSize: '0.82rem' }}
                />
              </div>
            </div>
          </div>

          {/* SECTION 2: CONTAINER COSTING & OCEAN FREIGHT / INSURANCE */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <span className="badge badge-emerald">Section 2</span>
              <h4 style={{ fontSize: '0.9rem', fontWeight: 700, color: 'var(--text-primary)' }}>
                Ocean Freight &amp; Marine Insurance Costing
              </h4>
            </div>

            <div style={{
              background: '#f0fdf4',
              border: '1px solid #86efac',
              borderRadius: '0px',
              padding: '14px',
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
              gap: '12px'
            }}>
              {/* No of Containers */}
              <div className="input-group" style={{ marginBottom: 0 }}>
                <label className="input-label" style={{ fontSize: '0.72rem', color: '#166534', fontWeight: 700 }}>
                  No. of Containers
                </label>
                <input 
                  type="number"
                  min="0"
                  className="input-field"
                  placeholder="e.g. 5"
                  value={noOfContainers}
                  onChange={e => setNoOfContainers(e.target.value)}
                  style={{ padding: '6px 10px', fontSize: '0.82rem', fontWeight: 800, textAlign: 'right', background: '#ffffff' }}
                />
              </div>

              {/* Container Type */}
              <div className="input-group" style={{ marginBottom: 0 }}>
                <label className="input-label" style={{ fontSize: '0.72rem', color: '#166534', fontWeight: 700 }}>
                  Container Type
                </label>
                <SearchableSelect
                  value={containerType}
                  onChange={setContainerType}
                  options={[
                    { value: '40ft High Cube (40HC)', label: '40ft High Cube (40HC)' },
                    { value: '20ft Standard (20GP)', label: '20ft Standard (20GP)' },
                    { value: '40ft Standard (40GP)', label: '40ft Standard (40GP)' },
                    { value: '45ft High Cube (45HC)', label: '45ft High Cube (45HC)' },
                    { value: '20ft Reefer', label: '20ft Reefer' },
                    { value: '40ft Reefer (40HR)', label: '40ft Reefer (40HR)' },
                    { value: '20ft Open Top', label: '20ft Open Top' },
                    { value: '40ft Open Top', label: '40ft Open Top' },
                    { value: '20ft Flat Rack', label: '20ft Flat Rack' },
                    { value: '40ft Flat Rack', label: '40ft Flat Rack' },
                    { value: 'ISO Tank Container', label: 'ISO Tank Container' },
                    ...(activeContainers || []).map(c => ({ value: c.container_type, label: c.container_type }))
                  ]}
                  placeholder="Container Type"
                  inputStyle={{ padding: '6px 10px', fontSize: '0.82rem', background: '#ffffff' }}
                  allowCustom={true}
                />
              </div>

              {/* Per Container Freight Rate */}
              <div className="input-group" style={{ marginBottom: 0 }}>
                <label className="input-label" style={{ fontSize: '0.72rem', color: '#166534', fontWeight: 700 }}>
                  Rate per Container ({currency})
                </label>
                <input 
                  type="number"
                  step="any"
                  min="0"
                  className="input-field"
                  placeholder="e.g. 1500"
                  value={freightRatePerContainer}
                  onChange={e => setFreightRatePerContainer(e.target.value)}
                  style={{ padding: '6px 10px', fontSize: '0.82rem', fontWeight: 800, textAlign: 'right', background: '#ffffff' }}
                />
              </div>

              {/* Total Ocean Freight Display */}
              <div className="input-group" style={{ marginBottom: 0 }}>
                <label className="input-label" style={{ fontSize: '0.72rem', color: '#166534', fontWeight: 700 }}>
                  Total Freight ({currency})
                </label>
                <div style={{
                  padding: '6px 10px',
                  background: '#ffffff',
                  border: '1px solid #86efac',
                  fontWeight: 900,
                  fontSize: '0.85rem',
                  color: '#15803d',
                  textAlign: 'right',
                  height: '34px',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'flex-end'
                }}>
                  {currency} {totalFreight.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                </div>
              </div>

              {/* Total Marine Insurance */}
              <div className="input-group" style={{ marginBottom: 0 }}>
                <label className="input-label" style={{ fontSize: '0.72rem', color: '#166534', fontWeight: 700 }}>
                  Total Insurance ({currency})
                </label>
                <input 
                  type="number"
                  step="any"
                  min="0"
                  className="input-field"
                  placeholder="e.g. 10"
                  value={totalInsurance}
                  onChange={e => setTotalInsurance(e.target.value)}
                  style={{ padding: '6px 10px', fontSize: '0.82rem', fontWeight: 800, textAlign: 'right', color: '#047857', background: '#ffffff' }}
                />
              </div>
            </div>
          </div>

          {/* SECTION 3: COMMODITY ITEMS ENTRY */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '10px' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <span className="badge badge-slate">Section 3</span>
                <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                  <Box size={16} color="#2563eb" />
                  <h4 style={{ fontSize: '0.9rem', fontWeight: 800, color: 'var(--text-primary)' }}>
                    Commodity Items ({items.length} Lines &bull; Total Qty: {totalQtySum.toLocaleString()})
                  </h4>
                </div>
              </div>

              <button 
                type="button" 
                onClick={handleAddItem} 
                className="btn-primary" 
                style={{ fontSize: '0.78rem', padding: '5px 12px', display: 'flex', alignItems: 'center', gap: '5px' }}
              >
                <Plus size={14} />
                <span>+ Add Item Row</span>
              </button>
            </div>

            {/* Items Spreadsheet Table */}
            <div style={{
              background: '#ffffff',
              border: '1.5px solid #cbd5e1',
              borderRadius: '0px',
              overflow: 'hidden',
              boxShadow: '0 1px 3px rgba(0,0,0,0.05)'
            }}>
              <div style={{ overflowX: 'auto' }}>
                <table className="excel-grid" style={{ width: '100%', fontSize: '0.78rem', marginBottom: 0 }}>
                  <thead>
                    <tr>
                      <th style={{ width: '35px', textAlign: 'center' }}>#</th>
                      <th style={{ width: '34%' }}>Commodity Item *</th>
                      <th style={{ width: '18%' }}>Brand (From Brand Master)</th>
                      <th style={{ width: '12%' }}>HS Code</th>
                      <th style={{ width: '10%' }}>Qty</th>
                      <th style={{ width: '8%' }}>Unit</th>
                      <th style={{ width: '10%' }}>Rate ({currency})</th>
                      <th style={{ width: '12%' }}>Total ({currency})</th>
                      <th style={{ width: '40px', textAlign: 'center' }}></th>
                    </tr>
                  </thead>
                  <tbody>
                    {items.map((it, itemIdx) => (
                      <tr key={it.id || itemIdx}>
                        <td style={{ textAlign: 'center', color: 'var(--text-muted)' }}>{itemIdx + 1}</td>

                        {/* Commodity Item Name */}
                        <td>
                          <SearchableSelect
                            value={it.item_name}
                            onChange={val => handleItemChange(itemIdx, 'item_name', val)}
                            options={(activeItemMasters || []).map(im => ({
                              value: im.item_name,
                              label: im.item_name,
                              sublabel: im.brand_name ? `Brand: ${im.brand_name}` : '',
                              rightText: `$${Number(im.rate).toFixed(2)}`
                            }))}
                            placeholder="-- Select Item --"
                            inputStyle={{ padding: '4px 6px', fontSize: '0.78rem', fontWeight: 600 }}
                            allowCustom={true}
                            required
                          />
                        </td>

                        {/* Brand Name (Loaded from Brand Master) */}
                        <td>
                          <SearchableSelect
                            value={it.brand_name}
                            onChange={val => handleItemChange(itemIdx, 'brand_name', val)}
                            options={(activeBrands || []).map(b => ({
                              value: b.brand_name || b,
                              label: b.brand_name || b
                            }))}
                            placeholder="-- Select Brand --"
                            inputStyle={{ padding: '4px 6px', fontSize: '0.78rem', fontWeight: 600 }}
                            allowCustom={true}
                          />
                        </td>

                        {/* HS Code */}
                        <td>
                          <input
                            type="text"
                            className="input-field"
                            placeholder="HS Code"
                            value={it.hs_code}
                            onChange={e => handleItemChange(itemIdx, 'hs_code', e.target.value)}
                            style={{ padding: '4px 6px', fontSize: '0.78rem' }}
                          />
                        </td>

                        {/* Qty */}
                        <td>
                          <input
                            type="number"
                            step="any"
                            className="input-field no-spinner"
                            value={it.qty}
                            onChange={e => handleItemChange(itemIdx, 'qty', e.target.value)}
                            style={{ padding: '4px 6px', fontSize: '0.78rem', textAlign: 'right' }}
                            required
                          />
                        </td>

                        {/* Unit */}
                        <td>
                          <SearchableSelect
                            value={it.unit}
                            onChange={val => handleItemChange(itemIdx, 'unit', val)}
                            options={[
                              { value: 'BAGS', label: 'BAGS' },
                              { value: 'MT', label: 'MT' },
                              { value: 'KGS', label: 'KGS' },
                              { value: 'PCS', label: 'PCS' },
                              { value: 'CTN', label: 'CTN' },
                              { value: 'BOX', label: 'BOX' },
                              { value: 'DRUMS', label: 'DRUMS' }
                            ]}
                            placeholder="Unit"
                            inputStyle={{ padding: '4px 6px', fontSize: '0.78rem' }}
                          />
                        </td>

                        {/* Unit Price */}
                        <td>
                          <input
                            type="number"
                            step="0.01"
                            className="input-field no-spinner"
                            value={it.unit_price}
                            onChange={e => handleItemChange(itemIdx, 'unit_price', e.target.value)}
                            style={{ padding: '4px 6px', fontSize: '0.78rem', textAlign: 'right', fontWeight: 600 }}
                            required
                          />
                        </td>

                        {/* Total Price */}
                        <td style={{ textAlign: 'right', fontWeight: 700, color: 'var(--accent-primary)', padding: '6px 8px' }}>
                          {Number(it.total_price || 0).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                        </td>

                        {/* Action Remove Item */}
                        <td style={{ textAlign: 'center' }}>
                          <button
                            type="button"
                            onClick={() => handleRemoveItem(itemIdx)}
                            className="btn-ghost"
                            style={{ color: '#ef4444', padding: '2px 4px' }}
                            title="Remove Line Item"
                          >
                            <Trash2 size={13} />
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                  <tfoot>
                    <tr style={{ background: '#f8fafc', fontWeight: 800 }}>
                      <td colSpan="4" style={{ textAlign: 'right', padding: '8px 12px' }}>
                        Total Quantity / FOB Value:
                      </td>
                      <td style={{ textAlign: 'right', padding: '8px 6px', color: '#1e293b' }}>
                        {totalQtySum.toLocaleString()}
                      </td>
                      <td></td>
                      <td></td>
                      <td style={{ textAlign: 'right', padding: '8px 8px', color: '#2563eb', fontSize: '0.85rem' }}>
                        {currency} {fobAmount.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                      </td>
                      <td></td>
                    </tr>
                  </tfoot>
                </table>
              </div>
            </div>
          </div>

          {/* SECTION 4: PAYMENT TERMS & NOTES */}
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
            <div className="input-group" style={{ marginBottom: 0 }}>
              <label className="input-label" style={{ fontSize: '0.75rem' }}>
                Payment Terms
              </label>
              <input 
                type="text" 
                className="input-field"
                placeholder="e.g. 30% Advance, 70% against BL Copy"
                value={paymentTerms}
                onChange={e => setPaymentTerms(e.target.value)}
                style={{ padding: '6px 10px', fontSize: '0.82rem' }}
              />
            </div>

            <div className="input-group" style={{ marginBottom: 0 }}>
              <label className="input-label" style={{ fontSize: '0.75rem' }}>
                Invoice Status
              </label>
              <SearchableSelect
                value={status}
                onChange={setStatus}
                options={[
                  { value: 'Confirmed', label: 'Confirmed' },
                  { value: 'Draft', label: 'Draft' },
                  { value: 'Paid', label: 'Paid' },
                  { value: 'In Transit', label: 'In Transit' },
                  { value: 'Delivered', label: 'Delivered' }
                ]}
                placeholder="Status"
                inputStyle={{ padding: '6px 10px', fontSize: '0.82rem' }}
              />
            </div>
          </div>

          {/* Notes */}
          <div className="input-group" style={{ marginBottom: 0 }}>
            <label className="input-label" style={{ fontSize: '0.75rem' }}>
              Notes / Special Instructions
            </label>
            <textarea 
              className="input-field"
              rows="2"
              placeholder="Enter any additional marks, batch numbers, or commercial remarks..."
              value={notes}
              onChange={e => setNotes(e.target.value)}
              style={{ padding: '6px 10px', fontSize: '0.82rem' }}
            />
          </div>

          {/* Grand Total Summary Bar */}
          <div style={{
            background: 'linear-gradient(135deg, #1e293b 0%, #0f172a 100%)',
            color: '#ffffff',
            padding: '12px 18px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            flexWrap: 'wrap',
            gap: '12px'
          }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '20px', fontSize: '0.8rem' }}>
              <div>
                <span style={{ color: '#94a3b8' }}>Total Quantity: </span>
                <strong>{totalQtySum.toLocaleString()}</strong>
              </div>
              <div>
                <span style={{ color: '#94a3b8' }}>FOB Amount: </span>
                <strong style={{ color: '#38bdf8' }}>{currency} {fobAmount.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</strong>
              </div>
              <div>
                <span style={{ color: '#94a3b8' }}>Freight ({noOfContainers} cont.): </span>
                <strong style={{ color: '#4ade80' }}>+ {currency} {totalFreight.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</strong>
              </div>
              <div>
                <span style={{ color: '#94a3b8' }}>Insurance: </span>
                <strong style={{ color: '#a7f3d0' }}>+ {currency} {insuranceAmount.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</strong>
              </div>
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
              <span style={{ fontSize: '0.85rem', color: '#e2e8f0', fontWeight: 600 }}>
                Total Invoiced Value ({incoterm}):
              </span>
              <span style={{ fontSize: '1.25rem', fontWeight: 900, color: '#fbbf24', letterSpacing: '0.5px' }}>
                {currency} {grandTotal.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
              </span>
            </div>
          </div>

          {/* Form Actions Footer */}
          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px', paddingTop: '10px', borderTop: '1px solid var(--border-subtle)' }}>
            <button
              type="button"
              onClick={onClose}
              className="btn-secondary"
              style={{ padding: '8px 18px', fontSize: '0.85rem' }}
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="btn-primary"
              style={{ padding: '8px 24px', fontSize: '0.85rem', fontWeight: 700 }}
            >
              {submitting ? 'Saving...' : editingRecord ? 'Update Commercial Invoice' : 'Save Commercial Invoice'}
            </button>
          </div>
        </form>
      </div>

      {/* Invoice Print & PDF Preview Modal */}
      <InvoicePrintModal
        isOpen={isPrintModalOpen}
        onClose={() => setIsPrintModalOpen(false)}
        invoiceRecord={{
          invoice_no: invoiceNo || 'INV-DRAFT',
          invoice_date: invoiceDate,
          bl_no: blNo,
          supplier_name: supplierName,
          importer_name: importerName,
          loading_port: loadingPort,
          loading_country: loadingCountry,
          discharge_port: dischargePort,
          vessel_no: vesselNo,
          voyage_no: voyageNo,
          currency,
          incoterm,
          payment_terms: paymentTerms,
          no_of_containers: numContainers,
          container_type: containerType,
          freight_rate_per_container: perFreightRate,
          total_freight: totalFreight,
          total_insurance: insuranceAmount,
          fob_amount: fobAmount,
          total_amount: grandTotal,
          status,
          notes,
          items
        }}
        lookups={lookups}
      />
    </div>
  );
}
