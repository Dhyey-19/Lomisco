import React, { useRef } from 'react';
import { 
  X, 
  Printer, 
  Download, 
  Package, 
  Box, 
  Ship, 
  Building, 
  Calendar, 
  Layers, 
  CheckCircle2,
  Weight,
  Scale
} from 'lucide-react';
import { useToast } from '../context/ToastContext';

// Number to English Words Converter for Package Quantities
function numberToWords(num, unit = 'PACKAGES') {
  if (!num || isNaN(num) || num <= 0) return 'ZERO ' + unit.toUpperCase() + ' ONLY';

  const units = ['', 'ONE', 'TWO', 'THREE', 'FOUR', 'FIVE', 'SIX', 'SEVEN', 'EIGHT', 'NINE', 'TEN', 'ELEVEN', 'TWELVE', 'THIRTEEN', 'FOURTEEN', 'FIFTEEN', 'SIXTEEN', 'SEVENTEEN', 'EIGHTEEN', 'NINETEEN'];
  const tens = ['', '', 'TWENTY', 'THIRTY', 'FORTY', 'FIFTY', 'SIXTY', 'SEVENTY', 'EIGHTY', 'NINETY'];

  function convertTriad(n) {
    let str = '';
    if (n >= 100) {
      str += units[Math.floor(n / 100)] + ' HUNDRED ';
      n %= 100;
      if (n > 0) str += 'AND ';
    }
    if (n >= 20) {
      str += tens[Math.floor(n / 10)] + ' ';
      n %= 10;
    }
    if (n > 0) {
      str += units[n] + ' ';
    }
    return str;
  }

  let result = '';
  const millions = Math.floor(num / 1000000);
  const thousands = Math.floor((num % 1000000) / 1000);
  const remainder = Math.floor(num % 1000);

  if (millions > 0) {
    result += convertTriad(millions) + 'MILLION ';
  }
  if (thousands > 0) {
    result += convertTriad(thousands) + 'THOUSAND ';
  }
  if (remainder > 0) {
    result += convertTriad(remainder);
  }
  return (result.trim() + ' ' + unit.toUpperCase() + ' ONLY').replace(/\s+/g, ' ');
}

export default function PackingListPrintModal({
  isOpen,
  onClose,
  packingListRecord = null,
  lookups = {}
}) {
  const { addToast } = useToast();
  const printContentRef = useRef(null);

  if (!isOpen || !packingListRecord) return null;

  const pl = packingListRecord;

  // Find linked Invoice and B/L for additional port details
  const invoicesList = lookups.invoicesList || [];
  const billsOfLading = lookups.billsOfLading || [];
  const ledgers = lookups.ledgers || [];
  const itemMasters = lookups.itemMasters || [];

  const matchedInvoice = invoicesList.find(inv => inv.invoice_no === pl.invoice_no);
  const matchedBL = billsOfLading.find(b => 
    (matchedInvoice && b.bl_no === matchedInvoice.bl_no) || 
    (pl.bl_no && b.bl_no === pl.bl_no)
  );

  const supplierLedger = ledgers.find(l => l.name === pl.supplier_name);
  const importerLedger = ledgers.find(l => l.name === pl.importer_name);

  // Group items by container number
  const items = pl.items || [];
  const containerMap = new Map();

  items.forEach(it => {
    const cNo = it.container_no || 'Container Allocation';
    if (!containerMap.has(cNo)) {
      containerMap.set(cNo, []);
    }
    containerMap.get(cNo).push(it);
  });

  const containerGroups = Array.from(containerMap.entries()).map(([cNo, cItems]) => {
    const blCont = (matchedBL?.containers || []).find(c => c.container_no === cNo);
    return {
      container_no: cNo,
      container_type: blCont?.container_type || '40ft High Cube (40HC)',
      items: cItems,
      totalQty: cItems.reduce((s, r) => s + (Number(r.total_qty || r.qty) || 0), 0),
      totalNetWt: cItems.reduce((s, r) => s + (Number(r.net_wt_kg) || 0), 0),
      totalGrossWt: cItems.reduce((s, r) => s + (Number(r.gross_wt_kg) || 0), 0),
      totalCbm: cItems.reduce((s, r) => s + (Number(r.measurement_cbm) || 0), 0)
    };
  });

  const grandTotalPackages = Number(pl.total_packages) || items.reduce((s, r) => s + (Number(r.total_qty || r.qty) || 0), 0);
  const grandTotalNetWt = Number(pl.total_net_wt) || items.reduce((s, r) => s + (Number(r.net_wt_kg) || 0), 0);
  const grandTotalGrossWt = Number(pl.total_gross_wt) || items.reduce((s, r) => s + (Number(r.gross_wt_kg) || 0), 0);
  const grandTotalCbm = Number(pl.total_cbm) || items.reduce((s, r) => s + (Number(r.measurement_cbm) || 0), 0);
  const primaryUnit = items[0]?.unit || 'BAGS';

  const handlePrint = () => {
    const content = printContentRef.current;
    if (!content) return;

    const printWindow = window.open('', '_blank', 'width=940,height=800');
    if (!printWindow) {
      addToast('Popup blocker prevented opening print window. Please allow popups.', 'error');
      return;
    }

    const html = `
      <!DOCTYPE html>
      <html>
        <head>
          <title>Packing List - ${pl.packing_list_no}</title>
          <meta charset="utf-8" />
          <style>
            @page {
              size: A4 portrait;
              margin: 10mm 12mm 10mm 12mm;
            }
            *, *:before, *:after {
              box-sizing: border-box;
              -webkit-print-color-adjust: exact !important;
              print-color-adjust: exact !important;
              color-adjust: exact !important;
            }
            body {
              font-family: Arial, 'Helvetica Neue', Helvetica, sans-serif;
              color: #000000;
              margin: 0;
              padding: 0;
              font-size: 11.5px;
              line-height: 1.4;
              background: #ffffff;
              -webkit-font-smoothing: antialiased;
              -moz-osx-font-smoothing: grayscale;
              text-rendering: geometricPrecision;
            }
            .print-container {
              width: 100%;
              max-width: 100%;
              margin: 0 auto;
            }
            table {
              width: 100%;
              border-collapse: collapse;
              margin-bottom: 8px;
            }
            th, td {
              border: 1px solid #000000;
              padding: 5px 7px;
              font-size: 11px;
              color: #000000;
              vertical-align: top;
            }
            th {
              background-color: #f1f5f9 !important;
              font-weight: bold;
              text-align: left;
              color: #000000;
            }
            .text-center { text-align: center; }
            .text-right { text-align: right; }
            .bold { font-weight: bold; }
          </style>
        </head>
        <body>
          <div class="print-container">
            ${content.innerHTML}
          </div>
          <script>
            window.onload = function() {
              window.print();
              setTimeout(() => { window.close(); }, 500);
            };
          </script>
        </body>
      </html>
    `;

    printWindow.document.open();
    printWindow.document.write(html);
    printWindow.document.close();
  };

  return (
    <div style={{
      position: 'fixed',
      inset: 0,
      background: 'rgba(15, 23, 42, 0.8)',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      zIndex: 1300,
      padding: '16px'
    }}>
      <div 
        style={{
          width: '100%',
          maxWidth: '960px',
          maxHeight: '94vh',
          display: 'flex',
          flexDirection: 'column',
          borderRadius: '0px',
          background: '#ffffff',
          boxShadow: '0 20px 40px rgba(0, 0, 0, 0.35)',
          overflow: 'hidden'
        }}
      >
        {/* Modal Action Bar Header */}
        <div style={{
          padding: '12px 20px',
          borderBottom: '1.5px solid #cbd5e1',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          background: '#f8fafc'
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <div style={{
              width: '34px',
              height: '34px',
              borderRadius: '0px',
              background: '#fef3c7',
              color: '#d97706',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center'
            }}>
              <Package size={18} />
            </div>
            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <h3 style={{ fontSize: '1.05rem', fontWeight: 800, color: '#0f172a', margin: 0 }}>
                  Commercial Packing List: {pl.packing_list_no}
                </h3>
                <span className="badge badge-amber" style={{ fontSize: '0.72rem', fontWeight: 800 }}>
                  {containerGroups.length} Container(s)
                </span>
              </div>
              <p style={{ fontSize: '0.74rem', color: '#334155', margin: 0, fontWeight: 500 }}>
                High-resolution vector document ready for PDF export and printing
              </p>
            </div>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <button
              type="button"
              onClick={handlePrint}
              className="btn-primary"
              style={{
                fontSize: '0.82rem',
                padding: '6px 18px',
                display: 'flex',
                alignItems: 'center',
                gap: '6px',
                fontWeight: 800,
                background: '#2563eb',
                borderColor: '#2563eb',
                cursor: 'pointer'
              }}
            >
              <Printer size={15} />
              <span>Print / Save PDF</span>
            </button>

            <button 
              type="button"
              onClick={onClose}
              className="btn-ghost"
              style={{ padding: '6px', borderRadius: '0px', cursor: 'pointer' }}
            >
              <X size={18} />
            </button>
          </div>
        </div>

        {/* Scrollable Document Container */}
        <div style={{
          overflowY: 'auto',
          padding: '24px',
          background: '#cbd5e1',
          display: 'flex',
          justifyContent: 'center'
        }}>
          <div 
            ref={printContentRef}
            style={{
              width: '100%',
              maxWidth: '820px',
              background: '#ffffff',
              padding: '30px 34px',
              boxShadow: '0 4px 16px rgba(0, 0, 0, 0.15)',
              fontFamily: "Arial, 'Helvetica Neue', Helvetica, sans-serif",
              color: '#000000',
              fontSize: '11.5px',
              lineHeight: 1.4,
              WebkitFontSmoothing: 'antialiased',
              MozOsxFontSmoothing: 'grayscale',
              textRendering: 'geometricPrecision'
            }}
          >
            {/* DOCUMENT TITLE HEADER */}
            <div style={{
              border: '2px solid #000000',
              textAlign: 'center',
              padding: '10px 14px',
              background: '#f8fafc',
              marginBottom: '12px'
            }}>
              <h1 style={{
                fontSize: '19px',
                fontWeight: 900,
                letterSpacing: '1.5px',
                textTransform: 'uppercase',
                margin: '0 0 2px 0',
                color: '#000000'
              }}>
                COMMERCIAL PACKING LIST
              </h1>
              <div style={{ fontSize: '11px', fontWeight: 700, color: '#000000', textTransform: 'uppercase' }}>
                EXPORT SHIPMENT CARGO BREAKDOWN &amp; SPECIFICATIONS
              </div>
            </div>

            {/* PARTIES & DOCUMENT METADATA GRID */}
            <table style={{ width: '100%', borderCollapse: 'collapse', marginBottom: '12px', border: '1.5px solid #000000' }}>
              <tbody>
                <tr>
                  {/* LEFT: EXPORTER & CONSIGNEE */}
                  <td style={{ width: '55%', verticalAlign: 'top', padding: '10px 12px', borderRight: '1.5px solid #000000' }}>
                    {/* Exporter */}
                    <div style={{ marginBottom: '12px' }}>
                      <div style={{ fontSize: '10px', fontWeight: 900, textTransform: 'uppercase', color: '#000000', borderBottom: '1px solid #000000', paddingBottom: '3px', marginBottom: '5px' }}>
                        1. Exporter / Shipper:
                      </div>
                      <div style={{ fontSize: '13px', fontWeight: 900, color: '#000000' }}>
                        {pl.supplier_name || 'LOMISCO EXPORTS PVT. LTD.'}
                      </div>
                      <div style={{ fontSize: '11px', color: '#000000', marginTop: '2px', fontWeight: 500 }}>
                        {supplierLedger?.address || 'Plot No. 42, Export Processing Zone, Industrial Area'}
                      </div>
                      <div style={{ fontSize: '11px', color: '#000000', fontWeight: 500 }}>
                        {supplierLedger?.city ? `${supplierLedger.city}, ${supplierLedger.country || 'India'}` : 'Mumbai, India'}
                      </div>
                      {supplierLedger?.tax_id && (
                        <div style={{ fontSize: '10.5px', color: '#000000', marginTop: '3px', fontWeight: 700 }}>
                          GSTIN / TAX ID: {supplierLedger.tax_id}
                        </div>
                      )}
                    </div>

                    {/* Consignee */}
                    <div>
                      <div style={{ fontSize: '10px', fontWeight: 900, textTransform: 'uppercase', color: '#000000', borderBottom: '1px solid #000000', paddingBottom: '3px', marginBottom: '5px' }}>
                        2. Consignee / Importer:
                      </div>
                      <div style={{ fontSize: '13px', fontWeight: 900, color: '#000000' }}>
                        {pl.importer_name || 'OVERSEAS IMPORTERS LTD.'}
                      </div>
                      <div style={{ fontSize: '11px', color: '#000000', marginTop: '2px', fontWeight: 500 }}>
                        {importerLedger?.address || 'Portside Commercial Center, Free Trade Zone'}
                      </div>
                      <div style={{ fontSize: '11px', color: '#000000', fontWeight: 500 }}>
                        {importerLedger?.city ? `${importerLedger.city}, ${importerLedger.country || 'Import Country'}` : 'Dubai, United Arab Emirates'}
                      </div>
                    </div>
                  </td>

                  {/* RIGHT: PACKING LIST & SHIPMENT DETAILS */}
                  <td style={{ width: '45%', verticalAlign: 'top', padding: '6px 8px' }}>
                    <table style={{ width: '100%', borderCollapse: 'collapse', margin: 0 }}>
                      <tbody>
                        <tr>
                          <td style={{ padding: '4px 6px', fontWeight: 800, borderBottom: '1px solid #000000', width: '42%', color: '#000000' }}>Packing List No:</td>
                          <td style={{ padding: '4px 6px', fontWeight: 900, fontFamily: 'Arial, sans-serif', fontSize: '12px', color: '#000000', borderBottom: '1px solid #000000' }}>
                            {pl.packing_list_no}
                          </td>
                        </tr>
                        <tr>
                          <td style={{ padding: '4px 6px', fontWeight: 800, borderBottom: '1px solid #000000', color: '#000000' }}>Date:</td>
                          <td style={{ padding: '4px 6px', fontWeight: 800, borderBottom: '1px solid #000000', color: '#000000' }}>
                            {pl.packing_date || new Date().toISOString().slice(0, 10)}
                          </td>
                        </tr>
                        <tr>
                          <td style={{ padding: '4px 6px', fontWeight: 800, borderBottom: '1px solid #000000', color: '#000000' }}>Invoice No:</td>
                          <td style={{ padding: '4px 6px', fontWeight: 900, fontFamily: 'Arial, sans-serif', color: '#000000', borderBottom: '1px solid #000000' }}>
                            {pl.invoice_no || '—'}
                          </td>
                        </tr>
                        <tr>
                          <td style={{ padding: '4px 6px', fontWeight: 800, borderBottom: '1px solid #000000', color: '#000000' }}>Master B/L No:</td>
                          <td style={{ padding: '4px 6px', fontWeight: 900, fontFamily: 'Arial, sans-serif', color: '#000000', borderBottom: '1px solid #000000' }}>
                            {pl.bl_no || matchedInvoice?.bl_no || '—'}
                          </td>
                        </tr>
                        <tr>
                          <td style={{ padding: '4px 6px', fontWeight: 800, borderBottom: '1px solid #000000', color: '#000000' }}>Vessel / Voyage:</td>
                          <td style={{ padding: '4px 6px', fontWeight: 800, borderBottom: '1px solid #000000', color: '#000000' }}>
                            {pl.vessel_flight || matchedInvoice?.vessel_no || '—'}
                          </td>
                        </tr>
                        <tr>
                          <td style={{ padding: '4px 6px', fontWeight: 800, borderBottom: '1px solid #000000', color: '#000000' }}>Port of Loading:</td>
                          <td style={{ padding: '4px 6px', fontWeight: 800, borderBottom: '1px solid #000000', color: '#000000' }}>
                            {matchedInvoice?.loading_port || matchedBL?.loading_port || 'Mundra Port, India'}
                          </td>
                        </tr>
                        <tr>
                          <td style={{ padding: '4px 6px', fontWeight: 800, color: '#000000' }}>Port of Discharge:</td>
                          <td style={{ padding: '4px 6px', fontWeight: 800, color: '#000000' }}>
                            {matchedInvoice?.discharge_port || matchedBL?.discharge_port || 'Jebel Ali, UAE'}
                          </td>
                        </tr>
                      </tbody>
                    </table>
                  </td>
                </tr>
              </tbody>
            </table>

            {/* CONTAINER ALLOCATION BREAKDOWN TABLES */}
            <div style={{ marginBottom: '12px' }}>
              <div style={{ fontSize: '10.5px', fontWeight: 900, textTransform: 'uppercase', letterSpacing: '0.5px', background: '#e2e8f0', padding: '5px 8px', border: '1.5px solid #000000', borderBottom: 'none', color: '#000000' }}>
                CONTAINER CARGO SPECIFICATIONS &amp; WEIGHT BREAKDOWN ({containerGroups.length} FCL CONTAINERS)
              </div>

              <table style={{ width: '100%', borderCollapse: 'collapse', border: '1.5px solid #000000', margin: 0 }}>
                <thead>
                  <tr style={{ background: '#f1f5f9' }}>
                    <th style={{ width: '28px', textAlign: 'center', border: '1px solid #000000', padding: '6px 4px', color: '#000000', fontWeight: 900 }}>#</th>
                    <th style={{ width: '18%', border: '1px solid #000000', padding: '6px 7px', color: '#000000', fontWeight: 900 }}>Container &amp; Type</th>
                    <th style={{ width: '13%', border: '1px solid #000000', padding: '6px 7px', color: '#000000', fontWeight: 900 }}>Marks / Pkg Range</th>
                    <th style={{ width: '27%', border: '1px solid #000000', padding: '6px 7px', color: '#000000', fontWeight: 900 }}>Commodity Description</th>
                    <th style={{ width: '10%', border: '1px solid #000000', padding: '6px 7px', textAlign: 'center', color: '#000000', fontWeight: 900 }}>HS Code</th>
                    <th style={{ width: '10%', border: '1px solid #000000', padding: '6px 7px', textAlign: 'right', color: '#000000', fontWeight: 900 }}>Quantity</th>
                    <th style={{ width: '11%', border: '1px solid #000000', padding: '6px 7px', textAlign: 'right', color: '#000000', fontWeight: 900 }}>Net Wt (KG)</th>
                    <th style={{ width: '11%', border: '1px solid #000000', padding: '6px 7px', textAlign: 'right', color: '#000000', fontWeight: 900 }}>Gross Wt (KG)</th>
                  </tr>
                </thead>
                <tbody>
                  {containerGroups.map((cg, cIdx) => (
                    <React.Fragment key={cIdx}>
                      {/* Container Header Banner Row */}
                      <tr style={{ background: '#f8fafc', fontWeight: 900 }}>
                        <td colSpan="8" style={{ border: '1px solid #000000', padding: '5px 8px', fontSize: '11px', color: '#000000' }}>
                          <span style={{ textTransform: 'uppercase' }}>
                            📦 CONTAINER #{cIdx + 1}: <strong>{cg.container_no}</strong> ({cg.container_type})
                          </span>
                        </td>
                      </tr>

                      {/* Items in this Container */}
                      {cg.items.map((it, itIdx) => {
                        const itemMasterMatch = itemMasters.find(m => m.item_name === it.item_name) || 
                          (matchedInvoice?.items || []).find(invIt => invIt.item_name === it.item_name);
                        const packingDesc = itemMasterMatch?.packing || it.packing || '';

                        return (
                          <tr key={itIdx}>
                            <td style={{ textAlign: 'center', border: '1px solid #000000', padding: '5px 4px', fontWeight: 700, color: '#000000' }}>{itIdx + 1}</td>
                            <td style={{ border: '1px solid #000000', padding: '5px 7px', fontFamily: 'Arial, sans-serif', fontWeight: 800, color: '#000000' }}>
                              {cg.container_no}
                            </td>
                            <td style={{ border: '1px solid #000000', padding: '5px 7px', color: '#000000', fontWeight: 700 }}>
                              {it.package_no || `PKG ${cIdx + 1}-${itIdx + 1}`}
                            </td>
                            <td style={{ border: '1px solid #000000', padding: '5px 7px', color: '#000000' }}>
                              <div style={{ fontSize: '11.5px', fontWeight: 900, color: '#000000' }}>
                                {it.item_name}
                              </div>
                              {packingDesc && (
                                <div style={{ fontSize: '10.5px', color: '#000000', fontWeight: 700, marginTop: '2px' }}>
                                  Packing: {packingDesc}
                                </div>
                              )}
                              {it.brand_name && (
                                <div style={{ fontSize: '10px', color: '#000000', marginTop: '1px', fontWeight: 600 }}>
                                  Brand: {it.brand_name}
                                </div>
                              )}
                            </td>
                            <td style={{ border: '1px solid #000000', padding: '5px 7px', textAlign: 'center', fontFamily: 'Arial, sans-serif', color: '#000000', fontWeight: 600 }}>
                              {it.hs_code || '—'}
                            </td>
                            <td style={{ border: '1px solid #000000', padding: '5px 7px', textAlign: 'right', fontWeight: 900, color: '#000000' }}>
                              {Number(it.total_qty || it.qty || 0).toLocaleString()} {it.unit || 'BAGS'}
                            </td>
                            <td style={{ border: '1px solid #000000', padding: '5px 7px', textAlign: 'right', fontWeight: 700, color: '#000000' }}>
                              {Number(it.net_wt_kg || 0).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                            </td>
                            <td style={{ border: '1px solid #000000', padding: '5px 7px', textAlign: 'right', fontWeight: 900, color: '#000000' }}>
                              {Number(it.gross_wt_kg || 0).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                            </td>
                          </tr>
                        );
                      })}

                      {/* Sub-Total for Container */}
                      <tr style={{ background: '#f1f5f9', fontWeight: 900 }}>
                        <td colSpan="5" style={{ border: '1px solid #000000', padding: '5px 8px', textAlign: 'right', color: '#000000' }}>
                          SUB-TOTAL (CONTAINER #{cIdx + 1}):
                        </td>
                        <td style={{ border: '1px solid #000000', padding: '5px 7px', textAlign: 'right', fontWeight: 900, color: '#000000' }}>
                          {cg.totalQty.toLocaleString()} {primaryUnit}
                        </td>
                        <td style={{ border: '1px solid #000000', padding: '5px 7px', textAlign: 'right', fontWeight: 900, color: '#000000' }}>
                          {cg.totalNetWt.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                        </td>
                        <td style={{ border: '1px solid #000000', padding: '5px 7px', textAlign: 'right', fontWeight: 900, color: '#000000' }}>
                          {cg.totalGrossWt.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                        </td>
                      </tr>
                    </React.Fragment>
                  ))}

                  {/* GRAND TOTAL SUMMARY ROW */}
                  <tr style={{ background: '#e2e8f0', fontWeight: 900, fontSize: '12px', borderTop: '2px solid #000000' }}>
                    <td colSpan="5" style={{ border: '1.5px solid #000000', padding: '7px 8px', textAlign: 'right', color: '#000000' }}>
                      GRAND TOTALS:
                    </td>
                    <td style={{ border: '1.5px solid #000000', padding: '7px 7px', textAlign: 'right', color: '#000000', fontWeight: 900 }}>
                      {grandTotalPackages.toLocaleString()} {primaryUnit}
                    </td>
                    <td style={{ border: '1.5px solid #000000', padding: '7px 7px', textAlign: 'right', color: '#000000', fontWeight: 900 }}>
                      {grandTotalNetWt.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })} KG
                    </td>
                    <td style={{ border: '1.5px solid #000000', padding: '7px 7px', textAlign: 'right', color: '#000000', fontWeight: 900 }}>
                      {grandTotalGrossWt.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })} KG
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>

            {/* TOTAL QUANTITY IN WORDS & METRIC SUMMARY */}
            <div style={{
              border: '1.5px solid #000000',
              padding: '10px 12px',
              background: '#f8fafc',
              marginBottom: '12px'
            }}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '4px' }}>
                <span style={{ fontSize: '10.5px', fontWeight: 900, textTransform: 'uppercase', color: '#000000' }}>
                  Total Packages in Words:
                </span>
                <span style={{ fontSize: '10.5px', fontWeight: 800, color: '#000000' }}>
                  Net: <strong>{(grandTotalNetWt / 1000).toFixed(3)} MT</strong> &bull; Gross: <strong>{(grandTotalGrossWt / 1000).toFixed(3)} MT</strong>
                </span>
              </div>
              <div style={{ fontSize: '12px', fontWeight: 900, color: '#000000' }}>
                {numberToWords(grandTotalPackages, primaryUnit)}
              </div>
            </div>

            {/* REMARKS & NOTES */}
            {pl.notes && (
              <div style={{ border: '1px solid #000000', padding: '8px 10px', marginBottom: '12px', background: '#ffffff' }}>
                <span style={{ fontWeight: 900, fontSize: '10px', textTransform: 'uppercase', color: '#000000' }}>
                  Special Handling / Shipping Marks:
                </span>
                <div style={{ fontSize: '11px', marginTop: '2px', color: '#000000', fontWeight: 600 }}>
                  {pl.notes}
                </div>
              </div>
            )}

            {/* STATUTORY DECLARATION & SIGNATURE BLOCK */}
            <div style={{
              display: 'table',
              width: '100%',
              border: '1.5px solid #000000',
              borderCollapse: 'collapse',
              marginTop: '10px'
            }}>
              <div style={{ display: 'table-row' }}>
                {/* Declaration Text */}
                <div style={{
                  display: 'table-cell',
                  width: '58%',
                  padding: '10px 12px',
                  borderRight: '1.5px solid #000000',
                  verticalAlign: 'top',
                  fontSize: '10.5px',
                  color: '#000000',
                  lineHeight: 1.4
                }}>
                  <div style={{ fontWeight: 900, textTransform: 'uppercase', marginBottom: '4px', color: '#000000' }}>
                    Declaration:
                  </div>
                  We declare that this Commercial Packing List shows the actual quantity, weights, container allocations, and particulars of the goods described, and that all details stated herein are true and correct.
                </div>

                {/* Signatory Box */}
                <div style={{
                  display: 'table-cell',
                  width: '42%',
                  padding: '10px 12px',
                  verticalAlign: 'bottom',
                  textAlign: 'center'
                }}>
                  <div style={{ fontSize: '11px', fontWeight: 900, color: '#000000', marginBottom: '40px' }}>
                    For {pl.supplier_name || 'LOMISCO EXPORTS PVT. LTD.'}
                  </div>
                  <div style={{ borderTop: '1px dashed #000000', paddingTop: '5px', fontSize: '10px', fontWeight: 900, color: '#000000' }}>
                    Authorized Signatory / Official Stamp
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
