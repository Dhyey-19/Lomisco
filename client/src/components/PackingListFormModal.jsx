import React, { useState, useEffect, useRef } from 'react';
import { 
  X, 
  Plus, 
  Trash2, 
  Package, 
  Box, 
  Ship, 
  Calculator, 
  CheckCircle2,
  AlertTriangle,
  AlertCircle,
  Sparkles,
  Layers,
  Container,
  FileSpreadsheet,
  Weight,
  Scale,
  Check,
  RefreshCw,
  FolderOpen,
  Printer
} from 'lucide-react';
import { useToast } from '../context/ToastContext';
import { useAuth } from '../context/AuthContext';
import SearchableSelect from './SearchableSelect';
import PackingListPrintModal from './PackingListPrintModal';

export default function PackingListFormModal({ 
  isOpen, 
  onClose, 
  editingRecord = null,
  lookups = {}, 
  onSaveSuccess 
}) {
  const { token } = useAuth();
  const { addToast } = useToast();

  const [localLookups, setLocalLookups] = useState(lookups || {});

  // Fetch Lookups on modal open
  useEffect(() => {
    if (!isOpen) return;

    fetch('/api/masters/lookups', {
      headers: { 'Authorization': `Bearer ${token}` }
    })
      .then(res => res.json())
      .then(data => {
        if (data.success && data.data) {
          setLocalLookups(data.data);
        }
      })
      .catch(err => console.error('Error fetching lookups in PackingListFormModal:', err));
  }, [isOpen, token]);

  const activeInvoices = (localLookups.invoicesList?.length ? localLookups.invoicesList : lookups.invoicesList) || [];
  const activeBillsOfLading = (localLookups.billsOfLading?.length ? localLookups.billsOfLading : lookups.billsOfLading) || [];
  const activeLedgers = (localLookups.ledgers?.length ? localLookups.ledgers : lookups.ledgers) || [];
  const activeItemMasters = (localLookups.itemMasters?.length ? localLookups.itemMasters : lookups.itemMasters) || [];
  const activeBrands = (localLookups.brands?.length ? localLookups.brands : lookups.brands) || [];
  const activeContainers = (localLookups.containers?.length ? localLookups.containers : lookups.containers) || [];

  const [packingListNo, setPackingListNo] = useState('');
  const [packingDate, setPackingDate] = useState(new Date().toISOString().slice(0, 10));
  const [invoiceNo, setInvoiceNo] = useState('');
  const [blNo, setBlNo] = useState('');
  const [supplierName, setSupplierName] = useState('');
  const [importerName, setImporterName] = useState('');
  const [vesselFlight, setVesselFlight] = useState('');
  const [status, setStatus] = useState('Completed');
  const [notes, setNotes] = useState('');

  // Container-Centric Grouped Packing List Allocation (Containers pre-filled, items added via + Add Item)
  const [containerGroups, setContainerGroups] = useState([]);

  const [submitting, setSubmitting] = useState(false);
  const [isPrintModalOpen, setIsPrintModalOpen] = useState(false);

  // Initialize or reset form on open / record change
  useEffect(() => {
    if (!isOpen) return;

    if (editingRecord) {
      setPackingListNo(editingRecord.packing_list_no || '');
      setPackingDate(editingRecord.packing_date || new Date().toISOString().slice(0, 10));
      setInvoiceNo(editingRecord.invoice_no || '');
      setBlNo(editingRecord.bl_no || '');
      setSupplierName(editingRecord.supplier_name || '');
      setImporterName(editingRecord.importer_name || '');
      setVesselFlight(editingRecord.vessel_flight || '');
      setStatus(editingRecord.status || 'Completed');
      setNotes(editingRecord.notes || '');

      // Reconstruct container groups from editingRecord.items
      if (editingRecord.items && editingRecord.items.length > 0) {
        const groupedMap = new Map();
        editingRecord.items.forEach(it => {
          const cNo = it.container_no || 'Unassigned Container';
          if (!groupedMap.has(cNo)) {
            groupedMap.set(cNo, []);
          }
          groupedMap.get(cNo).push({
            id: it.id || ('item_' + Math.random().toString(36).substr(2, 9)),
            package_no: it.package_no || '',
            package_type: it.package_type || it.unit || 'BAGS',
            item_name: it.item_name || '',
            brand_name: it.brand_name || '',
            hs_code: it.hs_code || '',
            qty: Number(it.total_qty || it.qty) || '',
            unit: it.unit || 'BAGS',
            net_wt_kg: Number(it.net_wt_kg) || '',
            gross_wt_kg: Number(it.gross_wt_kg) || '',
            measurement_cbm: Number(it.measurement_cbm) || ''
          });
        });

        const reconstructed = Array.from(groupedMap.entries()).map(([cNo, cItems], idx) => ({
          id: 'cont_' + idx + '_' + Date.now(),
          container_no: cNo === 'Unassigned Container' ? '' : cNo,
          container_type: '40ft High Cube (40HC)',
          items: cItems
        }));

        setContainerGroups(reconstructed);
      } else {
        setContainerGroups([]);
      }
    } else {
      // Default Initial States for Add New
      const firstInv = activeInvoices?.[0];
      const initialInvNo = firstInv?.invoice_no || '';
      const initialBlNo = firstInv?.bl_no || activeBillsOfLading?.[0]?.bl_no || '';

      const defaultPlNo = initialInvNo 
        ? (initialInvNo.startsWith('PL-') ? initialInvNo : `PL-${initialInvNo}`)
        : `PL-${new Date().getFullYear()}-${Math.floor(1000 + Math.random() * 9000)}`;

      setPackingListNo(defaultPlNo);
      setPackingDate(firstInv?.invoice_date || new Date().toISOString().slice(0, 10));

      setInvoiceNo(initialInvNo);
      setBlNo(initialBlNo);
      setSupplierName(firstInv?.supplier_name || activeLedgers?.[0]?.name || '');
      setImporterName(firstInv?.importer_name || activeLedgers?.find(l => l.group_name === 'Consignee / Buyer')?.name || activeLedgers?.[1]?.name || '');
      setVesselFlight(firstInv?.vessel_no ? `${firstInv.vessel_no}${firstInv.voyage_no ? ` / ${firstInv.voyage_no}` : ''}` : '');
      setStatus('Completed');
      setNotes('');

      // Find B/L containers and pre-fill containers (clean without dummy rows)
      const targetBL = activeBillsOfLading.find(b => b.bl_no === initialBlNo) || activeBillsOfLading?.[0];
      const containers = targetBL?.containers || [];

      if (containers.length > 0) {
        const prefilled = containers.map((c, cIdx) => ({
          id: 'cont_' + cIdx + '_' + Date.now(),
          container_no: c.container_no,
          container_type: c.container_type || '40ft High Cube (40HC)',
          items: [] // Clean: User clicks "+ Add Item" to add rows
        }));
        setContainerGroups(prefilled);
      } else {
        setContainerGroups([
          {
            id: 'cont_0_' + Date.now(),
            container_no: '',
            container_type: '40ft High Cube (40HC)',
            items: []
          }
        ]);
      }
    }
  }, [isOpen, editingRecord]);

  if (!isOpen) return null;

  // Selected Invoice and linked Bill of Lading
  const matchedInvoice = activeInvoices.find(inv => inv.invoice_no === invoiceNo) || activeInvoices?.[0];
  const matchedBL = activeBillsOfLading.find(b => 
    (matchedInvoice && b.bl_no === matchedInvoice.bl_no) || 
    (blNo && b.bl_no === blNo)
  ) || activeBillsOfLading?.[0];
  const availableContainers = matchedBL?.containers || [];
  const invoiceItemsList = matchedInvoice?.items || [];

  // Consolidate total invoice quantity per item name
  const invoiceItemSummaryMap = new Map();
  (invoiceItemsList || []).forEach(it => {
    if (!it.item_name) return;
    const existing = invoiceItemSummaryMap.get(it.item_name) || {
      item_name: it.item_name,
      brand_name: it.brand_name || '',
      hs_code: it.hs_code || '',
      unit: it.unit || 'BAGS',
      totalInvoiceQty: 0
    };
    existing.totalInvoiceQty += (Number(it.qty) || 0);
    if (!existing.brand_name && it.brand_name) existing.brand_name = it.brand_name;
    if (!existing.hs_code && it.hs_code) existing.hs_code = it.hs_code;
    invoiceItemSummaryMap.set(it.item_name, existing);
  });

  // Expected Total Quantity from the linked Invoice
  const invoiceTotalQty = Array.from(invoiceItemSummaryMap.values()).reduce((sum, it) => sum + (Number(it.totalInvoiceQty) || 0), 0);

  // Flattened items across all containers
  const allFlattenedItems = containerGroups.flatMap(cg => 
    (cg.items || []).map(it => ({
      ...it,
      container_no: cg.container_no
    }))
  );

  // Dynamic Dropdown Options For A Specific Container Row:
  // - Deducts entered quantities in all other rows
  // - If item is fully loaded in other containers/rows (rem <= 0), it is NOT loaded in dropdown
  const getDropdownOptionsForItemRow = (contIdx, itemIdx, currentItemName) => {
    const otherRowsAllocatedMap = new Map();
    containerGroups.forEach((cg, cIdx) => {
      (cg.items || []).forEach((row, rIdx) => {
        if (cIdx === contIdx && rIdx === itemIdx) {
          return; // Skip current row being edited
        }
        if (row.item_name && row.qty) {
          const prevAlloc = otherRowsAllocatedMap.get(row.item_name) || 0;
          otherRowsAllocatedMap.set(row.item_name, prevAlloc + (Number(row.qty) || 0));
        }
      });
    });

    const options = [];
    invoiceItemSummaryMap.forEach((summary, itemName) => {
      const alreadyAllocated = otherRowsAllocatedMap.get(itemName) || 0;
      const remainingQty = summary.totalInvoiceQty - alreadyAllocated;
      const isCurrentSelection = (itemName === currentItemName);

      // If whole quantity loaded in other containers/rows (remainingQty <= 0) and not current selection -> DO NOT LOAD
      if (remainingQty <= 0 && !isCurrentSelection) {
        return;
      }

      options.push({
        value: itemName,
        label: itemName,
        sublabel: summary.brand_name ? `Brand: ${summary.brand_name} | HS: ${summary.hs_code || '—'}` : '',
        rightText: remainingQty > 0 
          ? `Rem: ${remainingQty.toLocaleString()} / ${summary.totalInvoiceQty.toLocaleString()} ${summary.unit}`
          : `Fully Loaded (${summary.totalInvoiceQty.toLocaleString()} ${summary.unit})`
      });
    });

    if (options.length === 0 && (!invoiceItemsList || invoiceItemsList.length === 0)) {
      return (activeItemMasters || []).map(im => ({
        value: im.item_name,
        label: im.item_name,
        sublabel: im.brand_name ? `Brand: ${im.brand_name}` : ''
      }));
    }

    return options;
  };

  // Live Calculations
  const packedTotalQty = allFlattenedItems.reduce((sum, it) => sum + (Number(it.qty) || 0), 0);
  const totalNetWtSum = allFlattenedItems.reduce((sum, it) => sum + (Number(it.net_wt_kg) || 0), 0);
  const totalGrossWtSum = allFlattenedItems.reduce((sum, it) => sum + (Number(it.gross_wt_kg) || 0), 0);
  const totalCbmSum = allFlattenedItems.reduce((sum, it) => sum + (Number(it.measurement_cbm) || 0), 0);

  // Invoice Qty Match Status
  const qtyDifference = invoiceTotalQty > 0 ? (invoiceTotalQty - packedTotalQty) : 0;
  const isInvoiceQtyMatched = invoiceTotalQty > 0 && packedTotalQty === invoiceTotalQty;
  const isInvoiceQtyOver = invoiceTotalQty > 0 && packedTotalQty > invoiceTotalQty;
  const isInvoiceQtyUnder = invoiceTotalQty > 0 && packedTotalQty < invoiceTotalQty;

  // Check Per-Container Qty and Gross Wt Match with Bill of Lading
  const containerValidationResults = containerGroups.map(cg => {
    const blCont = availableContainers.find(c => c.container_no === cg.container_no);
    const targetQty = blCont ? Number(blCont.container_qty) || 0 : null;
    const targetGrossWt = blCont ? Number(blCont.container_gross_wt) || 0 : null;
    const targetNetWt = blCont ? Number(blCont.container_net_wt) || 0 : null;

    const actualQty = (cg.items || []).reduce((sum, it) => sum + (Number(it.qty) || 0), 0);
    const actualGrossWt = (cg.items || []).reduce((sum, it) => sum + (Number(it.gross_wt_kg) || 0), 0);
    const actualNetWt = (cg.items || []).reduce((sum, it) => sum + (Number(it.net_wt_kg) || 0), 0);

    const isQtyMatch = (targetQty !== null && targetQty > 0) ? (actualQty === targetQty) : true;
    const isGrossMatch = (targetGrossWt !== null && targetGrossWt > 0) ? (Math.abs(actualGrossWt - targetGrossWt) < 0.01) : true;
    const isFullyMatch = isQtyMatch && isGrossMatch;

    return {
      container_no: cg.container_no,
      targetQty,
      actualQty,
      isQtyMatch,
      qtyDiff: targetQty !== null ? (actualQty - targetQty) : 0,
      targetGrossWt,
      actualGrossWt,
      isGrossMatch,
      grossDiff: targetGrossWt !== null ? (actualGrossWt - targetGrossWt) : 0,
      targetNetWt,
      actualNetWt,
      isFullyMatch,
      hasBLTarget: (targetQty !== null && targetQty > 0) || (targetGrossWt !== null && targetGrossWt > 0)
    };
  });

  const totalContainersWithTargets = containerValidationResults.filter(r => r.hasBLTarget).length;
  const allContainersMatched = totalContainersWithTargets > 0 && containerValidationResults.every(r => !r.hasBLTarget || r.isFullyMatch);
  const mismatchedContainers = containerValidationResults.filter(r => r.hasBLTarget && !r.isFullyMatch);

  // When User Selects an Invoice -> Pre-fill container blocks
  const handleInvoiceSelect = (selectedInvoiceNo) => {
    if (selectedInvoiceNo) {
      const formattedPlNo = selectedInvoiceNo.startsWith('PL-') ? selectedInvoiceNo : `PL-${selectedInvoiceNo}`;
      setPackingListNo(formattedPlNo);
    }
    if (selectedInvoiceNo === invoiceNo && containerGroups.length > 0) {
      return;
    }
    setInvoiceNo(selectedInvoiceNo);
    const inv = activeInvoices.find(i => i.invoice_no === selectedInvoiceNo);
    if (!inv) return;

    if (inv.invoice_date) setPackingDate(inv.invoice_date);
    if (inv.supplier_name) setSupplierName(inv.supplier_name);
    if (inv.importer_name) setImporterName(inv.importer_name);
    if (inv.bl_no) setBlNo(inv.bl_no);
    if (inv.vessel_no) {
      setVesselFlight(`${inv.vessel_no}${inv.voyage_no ? ` / ${inv.voyage_no}` : ''}`);
    }

    // Automatically load & pre-fill all containers from the linked Bill of Lading
    const blObj = activeBillsOfLading.find(b => b.bl_no === inv.bl_no);
    const containers = blObj?.containers || [];

    if (containers.length > 0) {
      const prefilled = containers.map((c, cIdx) => ({
        id: 'cont_' + cIdx + '_' + Date.now(),
        container_no: c.container_no,
        container_type: c.container_type || '40ft High Cube (40HC)',
        items: [] // Clean: User clicks "+ Add Item" to add rows
      }));
      setContainerGroups(prefilled);
    }
  };

  // When User Selects a Bill of Lading -> Pre-fill its containers
  const handleBLSelect = (selectedBLNo) => {
    if (selectedBLNo === blNo && containerGroups.length > 0) {
      return;
    }
    setBlNo(selectedBLNo);
    const blObj = activeBillsOfLading.find(b => b.bl_no === selectedBLNo);
    if (!blObj) return;

    if (blObj.shipper) setSupplierName(blObj.shipper);
    if (blObj.consignee) setImporterName(blObj.consignee);
    if (blObj.vessel_no) {
      setVesselFlight(`${blObj.vessel_no}${blObj.voyage_no ? ` / ${blObj.voyage_no}` : ''}`);
    }

    const containers = blObj.containers || [];
    if (containers.length > 0) {
      const prefilled = containers.map((c, cIdx) => ({
        id: 'cont_' + cIdx + '_' + Date.now(),
        container_no: c.container_no,
        container_type: c.container_type || '40ft High Cube (40HC)',
        items: [] // Clean: User clicks "+ Add Item" to add rows
      }));
      setContainerGroups(prefilled);
    }
  };

  // Update Container Details (No, Type)
  const handleContainerChange = (contIdx, field, value) => {
    setContainerGroups(prev => {
      const copy = [...prev];
      if (!copy[contIdx]) return prev;
      const updated = { ...copy[contIdx], [field]: value };
      if (field === 'container_no') {
        const found = availableContainers.find(c => c.container_no === value);
        if (found && found.container_type) {
          updated.container_type = found.container_type;
        }
      }
      copy[contIdx] = updated;
      return copy;
    });
  };

  // Add Item Row to a Container on Click "+ Add Item"
  const handleAddItemToContainer = (contIdx) => {
    setContainerGroups(prev => {
      const groups = [...prev];
      if (!groups[contIdx]) return prev;
      const targetGroup = groups[contIdx];
      const currentItems = targetGroup.items || [];
      const newItem = {
        id: 'item_' + Date.now() + '_' + Math.floor(Math.random() * 100000),
        package_no: `PKG ${contIdx + 1}-00${currentItems.length + 1}`,
        package_type: 'BAGS',
        item_name: '', // Blank so user chooses from the dropdown
        brand_name: '',
        hs_code: '',
        qty: '',
        unit: 'BAGS',
        net_wt_kg: '',
        gross_wt_kg: '',
        measurement_cbm: ''
      };
      
      groups[contIdx] = {
        ...targetGroup,
        items: [...currentItems, newItem]
      };
      return groups;
    });
  };

  // Remove Item from a Container
  const handleRemoveItemFromContainer = (contIdx, itemIdx) => {
    setContainerGroups(prev => {
      const groups = [...prev];
      if (!groups[contIdx]) return prev;
      const targetGroup = groups[contIdx];
      const currentItems = targetGroup.items || [];
      groups[contIdx] = {
        ...targetGroup,
        items: currentItems.filter((_, i) => i !== itemIdx)
      };
      return groups;
    });
  };

  // Update Item Fields inside a Container
  const handleItemChange = (contIdx, itemIdx, field, value) => {
    setContainerGroups(prev => {
      const groups = [...prev];
      if (!groups[contIdx]) return prev;
      const targetGroup = groups[contIdx];
      const itemsList = [...(targetGroup.items || [])];
      if (!itemsList[itemIdx]) return prev;
      
      const row = { ...itemsList[itemIdx], [field]: value };

      // Auto-fill details when item selected from invoice items or item master
      if (field === 'item_name') {
        const invMatch = (invoiceItemsList || []).find(invIt => invIt.item_name === value) || (activeInvoices.flatMap(i => i.items || [])).find(invIt => invIt.item_name === value);
        if (invMatch) {
          if (invMatch.brand_name) row.brand_name = invMatch.brand_name;
          if (invMatch.hs_code) row.hs_code = invMatch.hs_code;
          if (invMatch.unit) {
            row.unit = invMatch.unit;
            row.package_type = invMatch.unit;
          }
          // If qty is currently blank, auto-suggest the remaining quantity
          if (!row.qty) {
            const otherAlloc = prev.reduce((sum, cg, cIdx) => {
              return sum + (cg.items || []).reduce((rowSum, r, rIdx) => {
                if (cIdx === contIdx && rIdx === itemIdx) return rowSum;
                return r.item_name === value ? rowSum + (Number(r.qty) || 0) : rowSum;
              }, 0);
            }, 0);
            const totalInv = (invoiceItemSummaryMap.get(value)?.totalInvoiceQty) || (Number(invMatch.qty) || 0);
            const rem = Math.max(0, totalInv - otherAlloc);
            if (rem > 0) {
              row.qty = rem;
            }
          }
        } else {
          const masterMatch = (activeItemMasters || []).find(m => m.item_name === value);
          if (masterMatch) {
            if (masterMatch.brand_name) row.brand_name = masterMatch.brand_name;
          }
        }
      }

      itemsList[itemIdx] = row;
      groups[contIdx] = { ...targetGroup, items: itemsList };
      return groups;
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!packingListNo.trim()) {
      addToast('Packing List Number is required', 'error');
      return;
    }
    if (!supplierName) {
      addToast('Supplier Name is required', 'error');
      return;
    }
    if (!importerName) {
      addToast('Importer Name is required', 'error');
      return;
    }
    if (containerGroups.length === 0 || allFlattenedItems.length === 0) {
      addToast('Please add at least 1 container and item in the packing list', 'warning');
      return;
    }

    // 1. Verify Overall Invoice Quantity Match
    let warnings = [];
    if (invoiceTotalQty > 0 && packedTotalQty !== invoiceTotalQty) {
      warnings.push(`• Total Packed Quantity (${packedTotalQty.toLocaleString()}) does not match Invoice Total (${invoiceTotalQty.toLocaleString()}). Diff: ${qtyDifference > 0 ? '-' : '+'}${Math.abs(qtyDifference).toLocaleString()}`);
    }

    // 2. Verify Per-Container Quantity and Gross Weight Match with Bill of Lading
    if (mismatchedContainers.length > 0) {
      mismatchedContainers.forEach(mc => {
        const issues = [];
        if (!mc.isQtyMatch) issues.push(`Qty: ${mc.actualQty}/${mc.targetQty} (Diff: ${mc.qtyDiff > 0 ? '+' : ''}${mc.qtyDiff})`);
        if (!mc.isGrossMatch) issues.push(`Gross Wt: ${mc.actualGrossWt.toLocaleString()}/${mc.targetGrossWt.toLocaleString()} KG (Diff: ${mc.grossDiff > 0 ? '+' : ''}${mc.grossDiff.toFixed(2)} KG)`);
        warnings.push(`• Container ${mc.container_no || 'Unknown'}: ${issues.join(', ')}`);
      });
    }

    if (warnings.length > 0) {
      const confirmSave = window.confirm(
        `Discrepancy Warning:\n\n${warnings.join('\n')}\n\nDo you want to save anyway?`
      );
      if (!confirmSave) return;
    }

    try {
      setSubmitting(true);
      const isEditing = !!editingRecord;
      const url = isEditing ? `/api/masters/packing_lists/${editingRecord.id}` : '/api/masters/packing_lists';
      const method = isEditing ? 'PUT' : 'POST';

      const res = await fetch(url, {
        method,
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({
          packing_list_no: packingListNo.trim(),
          packing_date: packingDate,
          invoice_no: invoiceNo || '',
          bl_no: blNo || '',
          supplier_name: supplierName,
          importer_name: importerName,
          vessel_flight: vesselFlight,
          status,
          notes,
          total_packages: packedTotalQty,
          total_net_wt: totalNetWtSum,
          total_gross_wt: totalGrossWtSum,
          total_cbm: totalCbmSum,
          items: allFlattenedItems
        })
      });

      const data = await res.json();

      if (res.ok && data.success) {
        addToast(
          isEditing 
            ? `Packing List ${packingListNo} updated successfully!` 
            : `Packing List ${packingListNo} with ${containerGroups.length} Containers saved successfully!`, 
          'success'
        );
        if (onSaveSuccess) onSaveSuccess(data.record);
        onClose();
      } else {
        addToast(data.message || 'Failed to save Packing List', 'error');
      }
    } catch (err) {
      console.error('Packing List save error:', err);
      addToast('Server error while saving Packing List', 'error');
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
          maxWidth: '1240px',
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
              background: '#fef3c7',
              color: '#d97706',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center'
            }}>
              <Package size={20} />
            </div>
            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <h3 style={{ fontSize: '1.15rem', fontWeight: 800, color: 'var(--text-primary)' }}>
                  {editingRecord ? `Edit Packing List: ${editingRecord.packing_list_no}` : 'Create Packing List'}
                </h3>
                <span className="badge badge-amber">Container-Wise Allocation</span>
              </div>
              <p style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                Containers loaded from Bill of Lading &bull; Item dropdown dynamically deducts allocated quantities
              </p>
            </div>
          </div>

          <button 
            type="button"
            onClick={onClose}
            className="btn-ghost"
            style={{ padding: '6px', borderRadius: '0px' }}
          >
            <X size={18} />
          </button>
        </div>

        {/* Modal Scrollable Body */}
        <form onSubmit={handleSubmit} style={{ overflowY: 'auto', padding: '20px', display: 'flex', flexDirection: 'column', gap: '18px' }}>
          
          {/* SECTION 1: INVOICE & B/L LINKAGE */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <span className="badge badge-slate">Section 1</span>
              <h4 style={{ fontSize: '0.9rem', fontWeight: 700, color: 'var(--text-primary)' }}>
                Commercial Invoice &amp; Bill of Lading Selection
              </h4>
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
              {/* Packing List No */}
              <div className="input-group" style={{ marginBottom: 0 }}>
                <label className="input-label" style={{ fontSize: '0.75rem', fontWeight: 700 }}>
                  Packing List No *
                </label>
                <input 
                  type="text" 
                  className="input-field"
                  placeholder="e.g. PL-2026-001"
                  value={packingListNo}
                  onChange={e => setPackingListNo(e.target.value)}
                  style={{ padding: '6px 10px', fontSize: '0.82rem', fontWeight: 700 }}
                  required
                />
              </div>

              {/* Packing Date */}
              <div className="input-group" style={{ marginBottom: 0 }}>
                <label className="input-label" style={{ fontSize: '0.75rem' }}>
                  Packing Date *
                </label>
                <input 
                  type="date" 
                  className="input-field"
                  value={packingDate}
                  onChange={e => setPackingDate(e.target.value)}
                  style={{ padding: '6px 10px', fontSize: '0.82rem' }}
                  required
                />
              </div>

              {/* Linked Commercial Invoice */}
              <div className="input-group" style={{ marginBottom: 0 }}>
                <label className="input-label" style={{ fontSize: '0.75rem', color: '#059669', fontWeight: 800 }}>
                  Select Commercial Invoice *
                </label>
                <SearchableSelect
                  value={invoiceNo}
                  onChange={handleInvoiceSelect}
                  options={activeInvoices.map(inv => ({
                    value: inv.invoice_no,
                    label: inv.invoice_no,
                    sublabel: `BL: ${inv.bl_no || '—'} | ${inv.supplier_name || ''} | ${inv.items?.length || 0} Items`,
                    rightText: `$${Number(inv.total_amount || 0).toLocaleString()}`
                  }))}
                  placeholder="-- Select Commercial Invoice --"
                  inputStyle={{ padding: '6px 10px', fontSize: '0.82rem', fontWeight: 700 }}
                  allowCustom={true}
                  required
                />
              </div>

              {/* Master B/L No */}
              <div className="input-group" style={{ marginBottom: 0 }}>
                <label className="input-label" style={{ fontSize: '0.75rem', color: '#2563eb', fontWeight: 700 }}>
                  Master B/L No (Auto-Linked)
                </label>
                <SearchableSelect
                  value={blNo}
                  onChange={handleBLSelect}
                  options={activeBillsOfLading.map(b => ({
                    value: b.bl_no,
                    label: b.bl_no,
                    sublabel: `${b.containers?.length || 0} Containers | POL: ${b.loading_port || '—'}`,
                    rightText: b.shipping_line
                  }))}
                  placeholder="Select Bill of Lading"
                  inputStyle={{ padding: '6px 10px', fontSize: '0.82rem', fontWeight: 700, fontFamily: 'monospace', color: '#1d4ed8' }}
                  allowCustom={true}
                />
              </div>

              {/* Supplier / Shipper */}
              <div className="input-group" style={{ marginBottom: 0 }}>
                <label className="input-label" style={{ fontSize: '0.75rem', fontWeight: 700 }}>
                  Supplier / Shipper *
                </label>
                <SearchableSelect
                  value={supplierName}
                  onChange={setSupplierName}
                  options={activeLedgers.map(l => ({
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
                  options={activeLedgers.map(l => ({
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

              {/* Vessel & Voyage */}
              <div className="input-group" style={{ marginBottom: 0 }}>
                <label className="input-label" style={{ fontSize: '0.75rem' }}>
                  Vessel / Voyage
                </label>
                <input 
                  type="text" 
                  className="input-field"
                  placeholder="e.g. MSC ALTAIR / 2401E"
                  value={vesselFlight}
                  onChange={e => setVesselFlight(e.target.value)}
                  style={{ padding: '6px 10px', fontSize: '0.82rem' }}
                />
              </div>

              {/* Status */}
              <div className="input-group" style={{ marginBottom: 0 }}>
                <label className="input-label" style={{ fontSize: '0.75rem' }}>
                  Packing Status
                </label>
                <SearchableSelect
                  value={status}
                  onChange={setStatus}
                  options={[
                    { value: 'Completed', label: 'Completed' },
                    { value: 'Draft', label: 'Draft' },
                    { value: 'Loaded', label: 'Loaded' },
                    { value: 'In Progress', label: 'In Progress' }
                  ]}
                  placeholder="Status"
                  inputStyle={{ padding: '6px 10px', fontSize: '0.82rem' }}
                />
              </div>
            </div>
          </div>

          {/* DUAL RECONCILIATION SUMMARY BANNER */}
          {invoiceTotalQty > 0 && (
            <div style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(340px, 1fr))',
              gap: '12px'
            }}>
              {/* Card 1: Total Invoice Quantity Match */}
              <div style={{
                background: isInvoiceQtyMatched ? '#f0fdf4' : isInvoiceQtyOver ? '#fef2f2' : '#fffbeb',
                border: `1.5px solid ${isInvoiceQtyMatched ? '#86efac' : isInvoiceQtyOver ? '#fca5a5' : '#fde68a'}`,
                padding: '10px 14px',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: '10px'
              }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                  <div style={{
                    width: '30px',
                    height: '30px',
                    borderRadius: '6px',
                    background: isInvoiceQtyMatched ? '#dcfce7' : isInvoiceQtyOver ? '#fee2e2' : '#fef3c7',
                    color: isInvoiceQtyMatched ? '#16a34a' : isInvoiceQtyOver ? '#dc2626' : '#d97706',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    flexShrink: 0
                  }}>
                    {isInvoiceQtyMatched ? <CheckCircle2 size={16} /> : isInvoiceQtyOver ? <AlertCircle size={16} /> : <AlertTriangle size={16} />}
                  </div>

                  <div>
                    <div style={{ fontSize: '0.78rem', fontWeight: 800, color: isInvoiceQtyMatched ? '#15803d' : isInvoiceQtyOver ? '#b91c1c' : '#b45309' }}>
                      {isInvoiceQtyMatched 
                        ? '✓ Invoice Total Qty Matched'
                        : isInvoiceQtyUnder
                          ? `⚠ Under-Packed (${qtyDifference.toLocaleString()} Qty Left)`
                          : `⚠ Over-Packed (+${Math.abs(qtyDifference).toLocaleString()} Qty Exceeded)`}
                    </div>
                    <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)' }}>
                      Packed: <strong>{packedTotalQty.toLocaleString()}</strong> / Invoice Target: <strong>{invoiceTotalQty.toLocaleString()}</strong>
                    </div>
                  </div>
                </div>

                <span className={`badge ${isInvoiceQtyMatched ? 'badge-emerald' : isInvoiceQtyOver ? 'badge-amber' : 'badge-blue'}`} style={{ fontSize: '0.72rem', fontWeight: 800 }}>
                  {packedTotalQty.toLocaleString()} / {invoiceTotalQty.toLocaleString()}
                </span>
              </div>

              {/* Card 2: Per-Container B/L Qty & Gross Weight Match */}
              <div style={{
                background: allContainersMatched ? '#f0fdf4' : totalContainersWithTargets > 0 ? '#fffbeb' : '#f8fafc',
                border: `1.5px solid ${allContainersMatched ? '#86efac' : totalContainersWithTargets > 0 ? '#fde68a' : '#cbd5e1'}`,
                padding: '10px 14px',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: '10px'
              }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                  <div style={{
                    width: '30px',
                    height: '30px',
                    borderRadius: '6px',
                    background: allContainersMatched ? '#dcfce7' : totalContainersWithTargets > 0 ? '#fef3c7' : '#e2e8f0',
                    color: allContainersMatched ? '#16a34a' : totalContainersWithTargets > 0 ? '#d97706' : '#64748b',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    flexShrink: 0
                  }}>
                    {allContainersMatched ? <CheckCircle2 size={16} /> : <Scale size={16} />}
                  </div>

                  <div>
                    <div style={{ fontSize: '0.78rem', fontWeight: 800, color: allContainersMatched ? '#15803d' : totalContainersWithTargets > 0 ? '#b45309' : '#334155' }}>
                      {allContainersMatched 
                        ? `✓ All ${containerGroups.length} Containers Match B/L Targets`
                        : totalContainersWithTargets > 0
                          ? `⚠ ${mismatchedContainers.length} Container(s) Differ from B/L Target`
                          : 'B/L Container Target Status'}
                    </div>
                    <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)' }}>
                      Total Gross: <strong>{totalGrossWtSum.toLocaleString()} KG</strong> &bull; Net: <strong>{totalNetWtSum.toLocaleString()} KG</strong>
                    </div>
                  </div>
                </div>

                <span className={`badge ${allContainersMatched ? 'badge-emerald' : 'badge-amber'}`} style={{ fontSize: '0.72rem', fontWeight: 800 }}>
                  {allContainersMatched ? 'B/L MATCHED' : `${mismatchedContainers.length} PENDING`}
                </span>
              </div>
            </div>
          )}

          {/* ITEM REMAINING BALANCES TRACKER */}
          {invoiceItemSummaryMap.size > 0 && (
            <div style={{
              background: '#f8fafc',
              border: '1px solid #cbd5e1',
              padding: '10px 14px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              flexWrap: 'wrap',
              gap: '10px'
            }}>
              <span style={{ fontSize: '0.76rem', fontWeight: 800, color: '#334155', display: 'flex', alignItems: 'center', gap: '6px' }}>
                <Package size={14} color="#2563eb" />
                Invoice Items Remaining to Pack:
              </span>

              <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                {Array.from(invoiceItemSummaryMap.values()).map((summary, sIdx) => {
                  const totalPacked = allFlattenedItems
                    .filter(it => it.item_name === summary.item_name)
                    .reduce((sum, it) => sum + (Number(it.qty) || 0), 0);
                  const rem = summary.totalInvoiceQty - totalPacked;
                  const isComplete = rem === 0;
                  const isOver = rem < 0;

                  return (
                    <span 
                      key={sIdx}
                      style={{
                        fontSize: '0.73rem',
                        padding: '3px 9px',
                        background: isComplete ? '#dcfce7' : isOver ? '#fee2e2' : '#eff6ff',
                        color: isComplete ? '#15803d' : isOver ? '#b91c1c' : '#1d4ed8',
                        border: `1px solid ${isComplete ? '#86efac' : isOver ? '#fca5a5' : '#bfdbfe'}`,
                        fontWeight: 700,
                        display: 'flex',
                        alignItems: 'center',
                        gap: '5px'
                      }}
                    >
                      <span>{summary.item_name}:</span>
                      <span>
                        {isComplete ? '✓ Loaded (0 left)' : isOver ? `+${Math.abs(rem).toLocaleString()} Exceeded` : `${rem.toLocaleString()} ${summary.unit} left`}
                      </span>
                    </span>
                  );
                })}
              </div>
            </div>
          )}

          {/* SECTION 2: CONTAINER-WISE PACKING & ITEM ALLOCATION */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '10px' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <span className="badge badge-slate">Section 2</span>
                <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                  <Box size={16} color="#d97706" />
                  <h4 style={{ fontSize: '0.9rem', fontWeight: 800, color: 'var(--text-primary)' }}>
                    Container Cargo Allocation ({containerGroups.length} Containers Loaded from B/L)
                  </h4>
                </div>
              </div>
            </div>

            {/* Render Container Blocks */}
            {containerGroups.map((cg, contIdx) => {
              const contValidation = containerValidationResults[contIdx] || {};
              const contItems = cg.items || [];
              const contQtySum = contItems.reduce((sum, it) => sum + (Number(it.qty) || 0), 0);
              const contNetSum = contItems.reduce((sum, it) => sum + (Number(it.net_wt_kg) || 0), 0);
              const contGrossSum = contItems.reduce((sum, it) => sum + (Number(it.gross_wt_kg) || 0), 0);

              const hasTarget = contValidation.hasBLTarget;
              const isQtyOk = contValidation.isQtyMatch;
              const isGrossOk = contValidation.isGrossMatch;
              const isFullyOk = contValidation.isFullyMatch;

              return (
                <div 
                  key={cg.id || ('cont_' + contIdx)}
                  style={{
                    background: '#ffffff',
                    border: `1.5px solid ${hasTarget ? (isFullyOk ? '#86efac' : '#fde68a') : '#cbd5e1'}`,
                    borderRadius: '0px',
                    display: 'flex',
                    flexDirection: 'column',
                    overflow: 'hidden',
                    boxShadow: '0 1px 4px rgba(0,0,0,0.06)'
                  }}
                >
                  {/* Container Block Header */}
                  <div style={{
                    padding: '10px 12px',
                    background: hasTarget ? (isFullyOk ? '#f0fdf4' : '#fffbeb') : '#f8fafc',
                    borderBottom: '1px solid #cbd5e1',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    flexWrap: 'wrap',
                    gap: '10px'
                  }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flex: 1, minWidth: '340px' }}>
                      <span className={`badge ${isFullyOk && hasTarget ? 'badge-emerald' : 'badge-purple'}`} style={{ fontSize: '0.75rem', padding: '3px 8px', fontWeight: 800 }}>
                        📦 Container #{contIdx + 1}
                      </span>

                      {/* Container No (Pre-filled from B/L) */}
                      <div style={{ width: '230px' }}>
                        <SearchableSelect
                          value={cg.container_no}
                          onChange={val => handleContainerChange(contIdx, 'container_no', val)}
                          options={availableContainers.map(c => ({
                            value: c.container_no,
                            label: c.container_no,
                            sublabel: `Target Qty: ${c.container_qty || 0} | Gross: ${c.container_gross_wt || 0} KG`,
                            rightText: c.container_type
                          }))}
                          placeholder="Container No (from B/L)"
                          inputStyle={{ padding: '4px 8px', fontSize: '0.82rem', fontFamily: 'monospace', fontWeight: 800, background: '#ffffff', color: '#1e293b' }}
                          allowCustom={true}
                        />
                      </div>

                      {/* Container Type */}
                      <div style={{ width: '160px' }}>
                        <SearchableSelect
                          value={cg.container_type}
                          onChange={val => handleContainerChange(contIdx, 'container_type', val)}
                          options={[
                            { value: '40ft High Cube (40HC)', label: '40ft High Cube (40HC)' },
                            { value: '20ft Standard (20GP)', label: '20ft Standard (20GP)' },
                            { value: '40ft Standard (40GP)', label: '40ft Standard (40GP)' },
                            { value: '45ft High Cube (45HC)', label: '45ft High Cube (45HC)' },
                            { value: '20ft Reefer', label: '20ft Reefer' },
                            { value: '40ft Reefer (40HR)', label: '40ft Reefer (40HR)' },
                            ...(activeContainers || []).map(c => ({ value: c.container_type, label: c.container_type }))
                          ]}
                          placeholder="Container Type"
                          inputStyle={{ padding: '4px 8px', fontSize: '0.78rem', background: '#ffffff' }}
                          allowCustom={true}
                        />
                      </div>

                      {/* B/L Target Comparison Badges */}
                      {hasTarget && (
                        <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                          {/* Qty Comparison Badge */}
                          <span style={{
                            fontSize: '0.7rem',
                            fontWeight: 700,
                            padding: '2px 7px',
                            background: isQtyOk ? '#dcfce7' : '#fee2e2',
                            color: isQtyOk ? '#15803d' : '#b91c1c',
                            border: `1px solid ${isQtyOk ? '#86efac' : '#fca5a5'}`,
                            display: 'flex',
                            alignItems: 'center',
                            gap: '4px'
                          }}>
                            <span>Qty: {contQtySum} / {contValidation.targetQty}</span>
                            {isQtyOk ? <Check size={12} /> : <span>({contValidation.qtyDiff > 0 ? '+' : ''}{contValidation.qtyDiff})</span>}
                          </span>

                          {/* Gross Weight Comparison Badge */}
                          <span style={{
                            fontSize: '0.7rem',
                            fontWeight: 700,
                            padding: '2px 7px',
                            background: isGrossOk ? '#dcfce7' : '#fee2e2',
                            color: isGrossOk ? '#15803d' : '#b91c1c',
                            border: `1px solid ${isGrossOk ? '#86efac' : '#fca5a5'}`,
                            display: 'flex',
                            alignItems: 'center',
                            gap: '4px'
                          }}>
                            <span>Gross: {contGrossSum.toLocaleString()} / {Number(contValidation.targetGrossWt).toLocaleString()} KG</span>
                            {isGrossOk ? <Check size={12} /> : <span>({contValidation.grossDiff > 0 ? '+' : ''}{contValidation.grossDiff.toFixed(1)} KG)</span>}
                          </span>
                        </div>
                      )}
                    </div>

                    {/* Container Actions: Add Item Button */}
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                      <button
                        type="button"
                        onClick={() => handleAddItemToContainer(contIdx)}
                        className="btn-primary"
                        style={{ fontSize: '0.75rem', padding: '4px 12px', height: '26px', display: 'flex', alignItems: 'center', gap: '4px', fontWeight: 700, cursor: 'pointer' }}
                      >
                        <Plus size={13} />
                        <span>+ Add Item</span>
                      </button>
                    </div>
                  </div>

                  {/* Container Items Allocation Table */}
                  <div style={{ overflowX: 'auto' }}>
                    {contItems.length === 0 ? (
                      <div style={{ padding: '24px 16px', textAlign: 'center', background: '#f8fafc', borderBottom: '1px solid #e2e8f0' }}>
                        <p style={{ color: '#64748b', fontSize: '0.85rem', marginBottom: '10px', fontWeight: 600 }}>
                          No items in this container yet.
                        </p>
                        <button
                          type="button"
                          onClick={() => handleAddItemToContainer(contIdx)}
                          className="btn-primary"
                          style={{ fontSize: '0.8rem', padding: '6px 16px', display: 'inline-flex', alignItems: 'center', gap: '6px', cursor: 'pointer', fontWeight: 700 }}
                        >
                          <Plus size={15} />
                          <span>+ Add Item from Invoice</span>
                        </button>
                      </div>
                    ) : (
                      <>
                        <table className="excel-grid" style={{ width: '100%', fontSize: '0.78rem', marginBottom: 0 }}>
                          <thead>
                            <tr>
                              <th style={{ width: '35px', textAlign: 'center' }}>#</th>
                              <th style={{ width: '32%' }}>Item Description (Select from Invoice) *</th>
                              <th style={{ width: '13%' }}>Brand</th>
                              <th style={{ width: '10%' }}>HS Code</th>
                              <th style={{ width: '10%' }}>Pkg Marks / Range</th>
                              <th style={{ width: '8%' }}>Qty *</th>
                              <th style={{ width: '8%' }}>Unit</th>
                              <th style={{ width: '11%' }}>Net Wt (KG)</th>
                              <th style={{ width: '11%' }}>Gross Wt (KG) *</th>
                              <th style={{ width: '45px', textAlign: 'center' }}>Action</th>
                            </tr>
                          </thead>
                          <tbody>
                            {contItems.map((it, itemIdx) => {
                              const dynamicOptions = getDropdownOptionsForItemRow(contIdx, itemIdx, it.item_name);

                              return (
                                <tr key={it.id || ('item_' + contIdx + '_' + itemIdx)}>
                                  <td style={{ textAlign: 'center', color: '#64748b', fontWeight: 700 }}>{itemIdx + 1}</td>

                                  {/* Item Name (Select from Invoice Items Dropdown - Dynamically filtered by remaining qty) */}
                                  <td>
                                    <SearchableSelect
                                      value={it.item_name}
                                      onChange={val => handleItemChange(contIdx, itemIdx, 'item_name', val)}
                                      options={dynamicOptions}
                                      placeholder="-- Select Item from Invoice --"
                                      inputStyle={{ padding: '4px 6px', fontSize: '0.78rem', fontWeight: 600 }}
                                      allowCustom={true}
                                      required
                                    />
                                  </td>

                                  {/* Brand Name */}
                                  <td>
                                    <SearchableSelect
                                      value={it.brand_name}
                                      onChange={val => handleItemChange(contIdx, itemIdx, 'brand_name', val)}
                                      options={(activeBrands || []).map(b => ({
                                        value: b.brand_name || b,
                                        label: b.brand_name || b
                                      }))}
                                      placeholder="Brand"
                                      inputStyle={{ padding: '4px 6px', fontSize: '0.78rem' }}
                                      allowCustom={true}
                                    />
                                  </td>

                                  {/* HS Code */}
                                  <td>
                                    <input
                                      type="text"
                                      className="input-field"
                                      placeholder="HS Code"
                                      value={it.hs_code || ''}
                                      onChange={e => handleItemChange(contIdx, itemIdx, 'hs_code', e.target.value)}
                                      style={{ padding: '4px 6px', fontSize: '0.78rem' }}
                                    />
                                  </td>

                                  {/* Package Marks / Range */}
                                  <td>
                                    <input
                                      type="text"
                                      className="input-field"
                                      placeholder="e.g. PKG 001-500"
                                      value={it.package_no || ''}
                                      onChange={e => handleItemChange(contIdx, itemIdx, 'package_no', e.target.value)}
                                      style={{ padding: '4px 6px', fontSize: '0.78rem' }}
                                    />
                                  </td>

                                  {/* Quantity */}
                                  <td>
                                    <input
                                      type="number"
                                      step="any"
                                      min="1"
                                      className="input-field no-spinner"
                                      placeholder="Qty"
                                      value={it.qty || ''}
                                      onChange={e => handleItemChange(contIdx, itemIdx, 'qty', e.target.value)}
                                      style={{ padding: '4px 6px', fontSize: '0.78rem', textAlign: 'right', fontWeight: 700 }}
                                      required
                                    />
                                  </td>

                                  {/* Unit */}
                                  <td>
                                    <SearchableSelect
                                      value={it.unit || 'BAGS'}
                                      onChange={val => handleItemChange(contIdx, itemIdx, 'unit', val)}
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

                                  {/* Net Weight (KG) */}
                                  <td>
                                    <input
                                      type="number"
                                      step="any"
                                      min="0"
                                      placeholder="Net KG"
                                      className="input-field no-spinner"
                                      value={it.net_wt_kg || ''}
                                      onChange={e => handleItemChange(contIdx, itemIdx, 'net_wt_kg', e.target.value)}
                                      style={{ padding: '4px 6px', fontSize: '0.78rem', textAlign: 'right' }}
                                    />
                                  </td>

                                  {/* Gross Weight (KG) */}
                                  <td>
                                    <input
                                      type="number"
                                      step="any"
                                      min="0"
                                      placeholder="Gross KG"
                                      className="input-field no-spinner"
                                      value={it.gross_wt_kg || ''}
                                      onChange={e => handleItemChange(contIdx, itemIdx, 'gross_wt_kg', e.target.value)}
                                      style={{ padding: '4px 6px', fontSize: '0.78rem', textAlign: 'right', fontWeight: 700 }}
                                      required
                                    />
                                  </td>

                                  {/* Delete Item Action */}
                                  <td style={{ textAlign: 'center' }}>
                                    <button
                                      type="button"
                                      onClick={() => handleRemoveItemFromContainer(contIdx, itemIdx)}
                                      className="btn-ghost"
                                      style={{ color: '#ef4444', padding: '4px 6px', borderRadius: '4px', cursor: 'pointer' }}
                                      title="Delete this Item Row"
                                    >
                                      <Trash2 size={15} color="#ef4444" />
                                    </button>
                                  </td>
                                </tr>
                              );
                            })}
                          </tbody>
                        </table>

                        {/* Add Another Item Button */}
                        <div style={{ padding: '8px 12px', background: '#f8fafc', borderTop: '1px solid #e2e8f0', display: 'flex', justifyContent: 'flex-start' }}>
                          <button
                            type="button"
                            onClick={() => handleAddItemToContainer(contIdx)}
                            className="btn-secondary"
                            style={{ fontSize: '0.75rem', padding: '4px 12px', display: 'flex', alignItems: 'center', gap: '4px', color: '#2563eb', borderColor: '#bfdbfe', cursor: 'pointer', fontWeight: 700 }}
                          >
                            <Plus size={13} />
                            <span>+ Add Another Item</span>
                          </button>
                        </div>
                      </>
                    )}
                  </div>
                </div>
              );
            })}
          </div>

          {/* SECTION 3: NOTES & REMARKS */}
          <div className="input-group" style={{ marginBottom: 0 }}>
            <label className="input-label" style={{ fontSize: '0.75rem' }}>
              Notes / Packing Remarks
            </label>
            <textarea 
              className="input-field"
              rows="2"
              placeholder="Enter special handling marks, shipping stencils, container seal numbers, or warehouse instructions..."
              value={notes}
              onChange={e => setNotes(e.target.value)}
              style={{ padding: '6px 10px', fontSize: '0.82rem' }}
            />
          </div>

          {/* GRAND TOTAL SUMMARY BAR */}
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
                <span style={{ color: '#94a3b8' }}>Containers: </span>
                <strong>{containerGroups.length} FCL</strong>
              </div>
              <div>
                <span style={{ color: '#94a3b8' }}>Total Packed Qty: </span>
                <strong style={{ color: isInvoiceQtyMatched ? '#4ade80' : isInvoiceQtyOver ? '#f87171' : '#fbbf24' }}>
                  {packedTotalQty.toLocaleString()} Packages
                </strong>
              </div>
              <div>
                <span style={{ color: '#94a3b8' }}>Total Net Weight: </span>
                <strong style={{ color: '#38bdf8' }}>{totalNetWtSum.toLocaleString()} KG</strong> ({Number((totalNetWtSum / 1000).toFixed(2))} MT)
              </div>
              <div>
                <span style={{ color: '#94a3b8' }}>Total Gross Weight: </span>
                <strong style={{ color: '#a7f3d0' }}>{totalGrossWtSum.toLocaleString()} KG</strong> ({Number((totalGrossWtSum / 1000).toFixed(2))} MT)
              </div>
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <span className={`badge ${allContainersMatched ? 'badge-emerald' : 'badge-amber'}`} style={{ fontSize: '0.78rem', padding: '4px 10px', fontWeight: 800 }}>
                {allContainersMatched ? '✓ B/L & INVOICE VERIFIED' : isInvoiceQtyMatched ? 'QTY MATCHED' : `${packedTotalQty} PACKAGES`}
              </span>
            </div>
          </div>

          {/* Form Actions Footer */}
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '10px', paddingTop: '10px', borderTop: '1px solid var(--border-subtle)' }}>
            <div>
              <button
                type="button"
                onClick={() => setIsPrintModalOpen(true)}
                className="btn-secondary"
                style={{
                  padding: '8px 16px',
                  fontSize: '0.85rem',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '6px',
                  fontWeight: 600
                }}
              >
                <Printer size={16} color="#059669" />
                <span>Print / PDF Preview</span>
              </button>
            </div>

            <div style={{ display: 'flex', gap: '10px' }}>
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
                {submitting ? 'Saving...' : editingRecord ? 'Update Packing List' : 'Save Packing List'}
              </button>
            </div>
          </div>
        </form>
      </div>

      {/* Print / PDF Document Modal */}
      <PackingListPrintModal
        isOpen={isPrintModalOpen}
        onClose={() => setIsPrintModalOpen(false)}
        packingListRecord={{
          packing_list_no: packingListNo || 'PL-DRAFT',
          packing_date: packingDate,
          invoice_no: invoiceNo,
          bl_no: blNo,
          supplier_name: supplierName,
          importer_name: importerName,
          vessel_flight: vesselFlight,
          status,
          notes,
          total_packages: packedTotalQty,
          total_net_wt: totalNetWtSum,
          total_gross_wt: totalGrossWtSum,
          total_cbm: totalCbmSum,
          items: allFlattenedItems
        }}
        lookups={localLookups.invoicesList ? localLookups : lookups}
      />
    </div>
  );
}
