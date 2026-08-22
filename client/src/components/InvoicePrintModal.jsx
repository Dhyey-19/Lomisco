import React, { useRef } from 'react';
import { 
  X, 
  Printer, 
  Download, 
  FileSpreadsheet, 
  CheckCircle2, 
  Ship, 
  Building, 
  Globe, 
  Calendar, 
  DollarSign,
  Package,
  Box,
  ShieldCheck,
  CreditCard
} from 'lucide-react';
import { useToast } from '../context/ToastContext';

// Number to English Words Converter for Currency Values
function numberToWords(num, currency = 'USD') {
  if (!num || isNaN(num) || num <= 0) return 'ZERO ' + (currency === 'USD' ? 'US DOLLARS' : currency) + ' ONLY';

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

  const parts = Number(num).toFixed(2).split('.');
  const whole = parseInt(parts[0], 10);
  const cents = parseInt(parts[1], 10);

  let result = '';
  const millions = Math.floor(whole / 1000000);
  const thousands = Math.floor((whole % 1000000) / 1000);
  const remainder = Math.floor(whole % 1000);

  if (millions > 0) {
    result += convertTriad(millions) + 'MILLION ';
  }
  if (thousands > 0) {
    result += convertTriad(thousands) + 'THOUSAND ';
  }
  if (remainder > 0) {
    result += convertTriad(remainder);
  }

  let words = result.trim();
  const currName = currency === 'USD' ? 'US DOLLARS' : currency === 'EUR' ? 'EUROS' : currency;

  if (cents > 0) {
    words += ` ${currName} AND ${cents}/100 CENTS ONLY`;
  } else {
    words += ` ${currName} ONLY`;
  }

  return words.replace(/\s+/g, ' ').toUpperCase();
}

export default function InvoicePrintModal({
  isOpen,
  onClose,
  invoiceRecord,
  lookups = {}
}) {
  const { addToast } = useToast();
  const printContentRef = useRef(null);

  if (!isOpen || !invoiceRecord) return null;

  const inv = invoiceRecord;
  const items = Array.isArray(inv.items) ? inv.items : [];
  const activeLedgers = lookups.ledgers || [];
  const itemMasters = lookups.itemMasters || [];
  const billsOfLading = lookups.billsOfLading || [];

  // Match Supplier & Consignee details from Ledgers
  const supplierLedger = activeLedgers.find(l => l.name === inv.supplier_name) || {};
  const importerLedger = activeLedgers.find(l => l.name === inv.importer_name) || {};
  const matchedBL = billsOfLading.find(b => b.bl_no === inv.bl_no) || {};

  // Financial Calculations
  const fobAmount = Number(inv.fob_amount) || items.reduce((sum, it) => sum + (Number(it.total_price) || (Number(it.qty) * Number(it.unit_price)) || 0), 0);
  const totalFreight = Number(inv.total_freight) || 0;
  const totalInsurance = Number(inv.total_insurance) || 0;
  const grandTotal = Number(inv.total_amount) || (fobAmount + totalFreight + totalInsurance);
  const totalQty = items.reduce((sum, it) => sum + (Number(it.qty) || 0), 0);
  const currency = inv.currency || 'USD';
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
          <title>Commercial Invoice - ${inv.invoice_no}</title>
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
        {/* Modal Toolbar Header */}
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
              background: '#dcfce7',
              color: '#15803d',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center'
            }}>
              <FileSpreadsheet size={18} />
            </div>
            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <h3 style={{ fontSize: '1.05rem', fontWeight: 800, color: '#0f172a', margin: 0 }}>
                  Commercial Invoice: {inv.invoice_no}
                </h3>
                <span className="badge badge-emerald" style={{ fontSize: '0.72rem', fontWeight: 800 }}>
                  {inv.incoterm || 'CIF'} &bull; {currency} {grandTotal.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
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
                background: '#059669',
                borderColor: '#059669',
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
                COMMERCIAL INVOICE
              </h1>
              <div style={{ fontSize: '11px', fontWeight: 700, color: '#000000', textTransform: 'uppercase' }}>
                EXPORT SHIPMENT BILL OF SUPPLY &amp; VALUE DECLARATION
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
                        1. Exporter / Seller:
                      </div>
                      <div style={{ fontSize: '13px', fontWeight: 900, color: '#000000' }}>
                        {inv.supplier_name || 'LOMISCO EXPORTS PVT. LTD.'}
                      </div>
                      <div style={{ fontSize: '11px', color: '#000000', marginTop: '2px', fontWeight: 500 }}>
                        {supplierLedger.address || 'Plot No. 42, Export Processing Zone, Industrial Area'}
                      </div>
                      <div style={{ fontSize: '11px', color: '#000000', fontWeight: 500 }}>
                        {supplierLedger.city ? `${supplierLedger.city}, ${supplierLedger.country || inv.loading_country || 'India'}` : (inv.loading_country || 'India')}
                      </div>
                      {supplierLedger.tax_id && (
                        <div style={{ fontSize: '10.5px', color: '#000000', marginTop: '3px', fontWeight: 700 }}>
                          GSTIN / TAX ID: {supplierLedger.tax_id}
                        </div>
                      )}
                    </div>

                    {/* Consignee */}
                    <div>
                      <div style={{ fontSize: '10px', fontWeight: 900, textTransform: 'uppercase', color: '#000000', borderBottom: '1px solid #000000', paddingBottom: '3px', marginBottom: '5px' }}>
                        2. Consignee / Buyer (Sold To):
                      </div>
                      <div style={{ fontSize: '13px', fontWeight: 900, color: '#000000' }}>
                        {inv.importer_name || 'OVERSEAS IMPORTERS LTD.'}
                      </div>
                      <div style={{ fontSize: '11px', color: '#000000', marginTop: '2px', fontWeight: 500 }}>
                        {importerLedger.address || 'Portside Commercial Center, Free Trade Zone'}
                      </div>
                      <div style={{ fontSize: '11px', color: '#000000', fontWeight: 500 }}>
                        {importerLedger.city ? `${importerLedger.city}, ${importerLedger.country || 'Import Country'}` : (importerLedger.country || 'Dubai, United Arab Emirates')}
                      </div>
                      {importerLedger.importer_tax_code && (
                        <div style={{ fontSize: '10.5px', color: '#000000', marginTop: '3px', fontWeight: 700 }}>
                          TIN / Tax Code: {importerLedger.importer_tax_code}
                        </div>
                      )}
                    </div>
                  </td>

                  {/* RIGHT: INVOICE & SHIPMENT DETAILS */}
                  <td style={{ width: '45%', verticalAlign: 'top', padding: '6px 8px' }}>
                    <table style={{ width: '100%', borderCollapse: 'collapse', margin: 0 }}>
                      <tbody>
                        <tr>
                          <td style={{ padding: '4px 6px', fontWeight: 800, borderBottom: '1px solid #000000', width: '42%', color: '#000000' }}>Invoice No:</td>
                          <td style={{ padding: '4px 6px', fontWeight: 900, fontFamily: 'Arial, sans-serif', fontSize: '12px', color: '#000000', borderBottom: '1px solid #000000' }}>
                            {inv.invoice_no}
                          </td>
                        </tr>
                        <tr>
                          <td style={{ padding: '4px 6px', fontWeight: 800, borderBottom: '1px solid #000000', color: '#000000' }}>Invoice Date:</td>
                          <td style={{ padding: '4px 6px', fontWeight: 800, borderBottom: '1px solid #000000', color: '#000000' }}>
                            {inv.invoice_date || new Date().toISOString().slice(0, 10)}
                          </td>
                        </tr>
                        <tr>
                          <td style={{ padding: '4px 6px', fontWeight: 800, borderBottom: '1px solid #000000', color: '#000000' }}>Master B/L No:</td>
                          <td style={{ padding: '4px 6px', fontWeight: 900, fontFamily: 'Arial, sans-serif', color: '#000000', borderBottom: '1px solid #000000' }}>
                            {inv.bl_no || '—'}
                          </td>
                        </tr>
                        <tr>
                          <td style={{ padding: '4px 6px', fontWeight: 800, borderBottom: '1px solid #000000', color: '#000000' }}>Terms of Delivery:</td>
                          <td style={{ padding: '4px 6px', fontWeight: 900, color: '#000000', borderBottom: '1px solid #000000' }}>
                            {inv.incoterm || 'CIF'} {inv.discharge_port ? `(${inv.discharge_port})` : ''}
                          </td>
                        </tr>
                        <tr>
                          <td style={{ padding: '4px 6px', fontWeight: 800, borderBottom: '1px solid #000000', color: '#000000' }}>Vessel / Voyage:</td>
                          <td style={{ padding: '4px 6px', fontWeight: 800, borderBottom: '1px solid #000000', color: '#000000' }}>
                            {inv.vessel_no ? `${inv.vessel_no}${inv.voyage_no ? ` / ${inv.voyage_no}` : ''}` : '—'}
                          </td>
                        </tr>
                        <tr>
                          <td style={{ padding: '4px 6px', fontWeight: 800, borderBottom: '1px solid #000000', color: '#000000' }}>Port of Loading:</td>
                          <td style={{ padding: '4px 6px', fontWeight: 800, borderBottom: '1px solid #000000', color: '#000000' }}>
                            {inv.loading_port || matchedBL.loading_port || 'Mundra Port, India'}
                          </td>
                        </tr>
                        <tr>
                          <td style={{ padding: '4px 6px', fontWeight: 800, color: '#000000' }}>Port of Discharge:</td>
                          <td style={{ padding: '4px 6px', fontWeight: 800, color: '#000000' }}>
                            {inv.discharge_port || matchedBL.discharge_port || 'Jebel Ali, UAE'}
                          </td>
                        </tr>
                      </tbody>
                    </table>
                  </td>
                </tr>
              </tbody>
            </table>

            {/* COMMODITY LINE ITEMS TABLE */}
            <div style={{ marginBottom: '12px' }}>
              <div style={{ fontSize: '10.5px', fontWeight: 900, textTransform: 'uppercase', letterSpacing: '0.5px', background: '#e2e8f0', padding: '5px 8px', border: '1.5px solid #000000', borderBottom: 'none', color: '#000000' }}>
                COMMODITY ITEM PARTICULARS &amp; VALUE CALCULATION
              </div>

              <table style={{ width: '100%', borderCollapse: 'collapse', border: '1.5px solid #000000', margin: 0 }}>
                <thead>
                  <tr style={{ background: '#f1f5f9' }}>
                    <th style={{ width: '28px', textAlign: 'center', border: '1px solid #000000', padding: '6px 4px', color: '#000000', fontWeight: 900 }}>#</th>
                    <th style={{ width: '38%', border: '1px solid #000000', padding: '6px 7px', color: '#000000', fontWeight: 900 }}>Description of Goods</th>
                    <th style={{ width: '13%', border: '1px solid #000000', padding: '6px 7px', color: '#000000', fontWeight: 900 }}>Brand</th>
                    <th style={{ width: '11%', border: '1px solid #000000', padding: '6px 7px', textAlign: 'center', color: '#000000', fontWeight: 900 }}>HS Code</th>
                    <th style={{ width: '10%', border: '1px solid #000000', padding: '6px 7px', textAlign: 'right', color: '#000000', fontWeight: 900 }}>Quantity</th>
                    <th style={{ width: '8%', border: '1px solid #000000', padding: '6px 7px', textAlign: 'center', color: '#000000', fontWeight: 900 }}>Unit</th>
                    <th style={{ width: '10%', border: '1px solid #000000', padding: '6px 7px', textAlign: 'right', color: '#000000', fontWeight: 900 }}>Rate ({currency})</th>
                    <th style={{ width: '12%', border: '1px solid #000000', padding: '6px 7px', textAlign: 'right', color: '#000000', fontWeight: 900 }}>Amount ({currency})</th>
                  </tr>
                </thead>
                <tbody>
                  {items.map((it, idx) => {
                    const rowQty = Number(it.qty) || 1;
                    const rowPrice = Number(it.unit_price) || 0;
                    const rowTotal = Number(it.total_price) || (rowQty * rowPrice);
                    const itemMasterMatch = itemMasters.find(m => m.item_name === it.item_name);
                    const packingDesc = itemMasterMatch?.packing || it.packing || '';

                    return (
                      <tr key={idx}>
                        <td style={{ textAlign: 'center', border: '1px solid #000000', padding: '5px 4px', fontWeight: 700, color: '#000000' }}>{idx + 1}</td>
                        <td style={{ border: '1px solid #000000', padding: '5px 7px', color: '#000000' }}>
                          <div style={{ fontSize: '11.5px', fontWeight: 900, color: '#000000' }}>
                            {it.item_name}
                          </div>
                          {packingDesc && (
                            <div style={{ fontSize: '10.5px', color: '#000000', fontWeight: 700, marginTop: '2px' }}>
                              Packing: {packingDesc}
                            </div>
                          )}
                        </td>
                        <td style={{ border: '1px solid #000000', padding: '5px 7px', color: '#000000', fontWeight: 600 }}>
                          {it.brand_name || '—'}
                        </td>
                        <td style={{ border: '1px solid #000000', padding: '5px 7px', textAlign: 'center', fontFamily: 'Arial, sans-serif', color: '#000000', fontWeight: 600 }}>
                          {it.hs_code || '—'}
                        </td>
                        <td style={{ border: '1px solid #000000', padding: '5px 7px', textAlign: 'right', fontWeight: 900, color: '#000000' }}>
                          {rowQty.toLocaleString()}
                        </td>
                        <td style={{ border: '1px solid #000000', padding: '5px 7px', textAlign: 'center', fontSize: '10.5px', fontWeight: 700, color: '#000000' }}>
                          {it.unit || 'BAGS'}
                        </td>
                        <td style={{ border: '1px solid #000000', padding: '5px 7px', textAlign: 'right', color: '#000000', fontWeight: 700 }}>
                          {rowPrice.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                        </td>
                        <td style={{ border: '1px solid #000000', padding: '5px 7px', textAlign: 'right', fontWeight: 900, color: '#000000' }}>
                          {rowTotal.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                        </td>
                      </tr>
                    );
                  })}

                  {/* FOB Value Sub-Total Row */}
                  <tr style={{ background: '#f8fafc', fontWeight: 900 }}>
                    <td colSpan="4" style={{ border: '1px solid #000000', padding: '5px 8px', textAlign: 'right', color: '#000000' }}>
                      TOTAL QUANTITY / FOB VALUE:
                    </td>
                    <td style={{ border: '1px solid #000000', padding: '5px 7px', textAlign: 'right', fontWeight: 900, color: '#000000' }}>
                      {totalQty.toLocaleString()}
                    </td>
                    <td style={{ border: '1px solid #000000', padding: '5px 7px', textAlign: 'center', fontSize: '10.5px', fontWeight: 900, color: '#000000' }}>
                      {primaryUnit}
                    </td>
                    <td style={{ border: '1px solid #000000', padding: '5px 7px' }}></td>
                    <td style={{ border: '1px solid #000000', padding: '5px 7px', textAlign: 'right', fontWeight: 900, color: '#000000' }}>
                      {fobAmount.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                    </td>
                  </tr>

                  {/* Ocean Freight Row (if CIF / CFR) */}
                  {totalFreight > 0 && (
                    <tr style={{ background: '#ffffff' }}>
                      <td colSpan="6" style={{ border: '1px solid #000000', padding: '5px 8px', textAlign: 'right', color: '#000000', fontWeight: 700 }}>
                        (+) Ocean Freight ({inv.no_of_containers || 0} × {inv.container_type || '40HC'} @ {currency} {Number(inv.freight_rate_per_container || 0).toFixed(2)}):
                      </td>
                      <td style={{ border: '1px solid #000000', padding: '5px 7px' }}></td>
                      <td style={{ border: '1px solid #000000', padding: '5px 7px', textAlign: 'right', fontWeight: 900, color: '#000000' }}>
                        {totalFreight.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                      </td>
                    </tr>
                  )}

                  {/* Marine Insurance Row (if CIF) */}
                  {totalInsurance > 0 && (
                    <tr style={{ background: '#ffffff' }}>
                      <td colSpan="6" style={{ border: '1px solid #000000', padding: '5px 8px', textAlign: 'right', color: '#000000', fontWeight: 700 }}>
                        (+) Marine Insurance Premium:
                      </td>
                      <td style={{ border: '1px solid #000000', padding: '5px 7px' }}></td>
                      <td style={{ border: '1px solid #000000', padding: '5px 7px', textAlign: 'right', fontWeight: 900, color: '#000000' }}>
                        {totalInsurance.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                      </td>
                    </tr>
                  )}

                  {/* GRAND TOTAL INVOICE ROW */}
                  <tr style={{ background: '#e2e8f0', fontWeight: 900, fontSize: '12px', borderTop: '2px solid #000000' }}>
                    <td colSpan="6" style={{ border: '1.5px solid #000000', padding: '7px 8px', textAlign: 'right', color: '#000000' }}>
                      GRAND TOTAL INVOICE VALUE ({inv.incoterm || 'CIF'}):
                    </td>
                    <td style={{ border: '1.5px solid #000000', padding: '7px 7px', textAlign: 'center', fontWeight: 900, color: '#000000' }}>
                      {currency}
                    </td>
                    <td style={{ border: '1.5px solid #000000', padding: '7px 7px', textAlign: 'right', color: '#000000', fontWeight: 900, fontSize: '12.5px' }}>
                      {grandTotal.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>

            {/* TOTAL AMOUNT IN WORDS */}
            <div style={{
              border: '1.5px solid #000000',
              padding: '10px 12px',
              background: '#f8fafc',
              marginBottom: '12px'
            }}>
              <div style={{ fontSize: '10.5px', fontWeight: 900, textTransform: 'uppercase', color: '#000000', marginBottom: '3px' }}>
                Total Invoice Amount in Words ({currency}):
              </div>
              <div style={{ fontSize: '12px', fontWeight: 900, color: '#000000' }}>
                {numberToWords(grandTotal, currency)}
              </div>
            </div>

            {/* BANK DETAILS & PAYMENT TERMS */}
            <table style={{ width: '100%', borderCollapse: 'collapse', border: '1px solid #000000', marginBottom: '12px' }}>
              <tbody>
                <tr>
                  <td style={{ width: '50%', padding: '7px 10px', borderRight: '1px solid #000000', verticalAlign: 'top' }}>
                    <span style={{ fontWeight: 900, fontSize: '10px', textTransform: 'uppercase', color: '#000000' }}>
                      Payment Terms:
                    </span>
                    <div style={{ fontSize: '11px', fontWeight: 800, color: '#000000', marginTop: '2px' }}>
                      {inv.payment_terms || '30% Advance, 70% against BL Copy'}
                    </div>
                  </td>
                  <td style={{ width: '50%', padding: '7px 10px', verticalAlign: 'top' }}>
                    <span style={{ fontWeight: 900, fontSize: '10px', textTransform: 'uppercase', color: '#000000' }}>
                      Containers Specified:
                    </span>
                    <div style={{ fontSize: '11px', fontWeight: 800, color: '#000000', marginTop: '2px' }}>
                      {inv.no_of_containers ? `${inv.no_of_containers} × ${inv.container_type || '40ft High Cube (40HC)'}` : 'As per B/L'}
                    </div>
                  </td>
                </tr>
              </tbody>
            </table>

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
                  We declare that this Commercial Invoice shows the actual price of the goods described and that all particulars and calculations stated herein are true and correct.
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
                    For {inv.supplier_name || 'LOMISCO EXPORTS PVT. LTD.'}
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
