import * as XLSX from 'xlsx';

// Predefined template headers and sample rows for each table
export const TABLE_TEMPLATES = {
  account_groups: {
    title: 'Account Group',
    headers: ['group_name'],
    sample: [
      { group_name: 'Sundry Debtors' },
      { group_name: 'Sundry Creditors' },
      { group_name: 'Shipping Agents' }
    ]
  },
  account_ledgers: {
    title: 'Account Ledger',
    headers: ['group_name', 'name', 'address', 'country', 'importer_tax_code', 'contact_person', 'contact_no', 'email', 'opening_balance', 'closing_balance'],
    sample: [
      {
        group_name: 'Sundry Debtors',
        name: 'Apex International FZE',
        address: 'JAFZA 14, Jebel Ali Freezone',
        country: 'United Arab Emirates',
        importer_tax_code: 'AE8841290384',
        contact_person: 'Tariq Mansoor',
        contact_no: '+971 50 123 4567',
        email: 'tariq@apexintl.ae',
        opening_balance: 25000,
        closing_balance: 38000
      }
    ]
  },
  shipping_lines: {
    title: 'Shipping Line',
    headers: ['shipping_line_name'],
    sample: [
      { shipping_line_name: 'Mediterranean Shipping Company (MSC)' },
      { shipping_line_name: 'Maersk Line' },
      { shipping_line_name: 'CMA CGM Group' }
    ]
  },
  port_countries: {
    title: 'Port Country',
    headers: ['port_name', 'country'],
    sample: [
      { port_name: 'Port of Nhava Sheva (JNPT)', country: 'India' },
      { port_name: 'Port of Jebel Ali', country: 'United Arab Emirates' },
      { port_name: 'Port of Singapore', country: 'Singapore' }
    ]
  },
  brands: {
    title: 'Brand',
    headers: ['brand_name'],
    sample: [
      { brand_name: 'Lomisco Prime' },
      { brand_name: 'Apex Global' },
      { brand_name: 'Royal Crown' }
    ]
  },
  item_groups: {
    title: 'Item Group',
    headers: ['group_name', 'description'],
    sample: [
      { group_name: 'Grains & Pulses', description: 'Agricultural grains, basmati rice, wheat, pulses' },
      { group_name: 'Spices & Condiments', description: 'Whole and ground spices, seeds, seasonings' },
      { group_name: 'Oils & Oilseeds', description: 'Edible seed oils, castor oil, sesame seeds' }
    ]
  },
  item_masters: {
    title: 'Item Master',
    headers: ['item_name', 'item_group', 'packing', 'brand_name', 'rate'],
    sample: [
      {
        item_name: '1121 Steam Basmati Rice',
        item_group: 'Grains & Pulses',
        packing: '25 Kg Non-Woven Bags',
        brand_name: 'Lomisco Prime',
        rate: 1450
      },
      {
        item_name: 'Organic Sesame Seeds',
        item_group: 'Oils & Oilseeds',
        packing: '50 Kg Bags',
        brand_name: 'Apex Global',
        rate: 2200
      }
    ]
  },
  containers: {
    title: 'Container Type',
    headers: ['container_type'],
    sample: [
      { container_type: '20ft Standard Dry (20DV)' },
      { container_type: '40ft High Cube (40HC)' },
      { container_type: '20ft Reefer (20RF)' }
    ]
  },
  bill_of_ladings: {
    title: 'Bill of Lading Header',
    headers: ['bl_no', 'bl_date', 'shipping_line_name', 'shipper', 'consignee', 'notify_party', 'loading_port', 'loading_country', 'discharge_port', 'vessel_no', 'voyage_no', 'status'],
    sample: [
      {
        bl_no: 'MSCU99238411',
        bl_date: '2026-08-20',
        shipping_line_name: 'Mediterranean Shipping Company (MSC)',
        shipper: 'Horizon Agri Export Ltd',
        consignee: 'Global Traders LLC',
        notify_party: 'Apex Ocean Logistics',
        loading_port: 'Port of Mundra',
        loading_country: 'India',
        discharge_port: 'Port of Jebel Ali',
        vessel_no: 'MSC VEGA',
        voyage_no: '2408W',
        status: 'Confirmed'
      }
    ]
  },
  bl_containers: {
    title: 'BL Container Items',
    headers: ['bl_no', 'container_no', 'container_type', 'container_qty', 'container_net_wt', 'container_gross_wt'],
    sample: [
      {
        bl_no: 'MSCU99238411',
        container_no: 'MSCU1234567',
        container_type: '20ft Standard Dry (20DV)',
        container_qty: 1000,
        container_net_wt: 25000,
        container_gross_wt: 25300
      }
    ]
  }
};

// Parse uploaded file (.xlsx, .xls, .csv) into JSON rows
export const parseUploadedFile = (file) => {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();

    reader.onload = (e) => {
      try {
        const data = new Uint8Array(e.target.result);
        const workbook = XLSX.read(data, { type: 'array' });
        const firstSheetName = workbook.SheetNames[0];
        const worksheet = workbook.Sheets[firstSheetName];
        const json = XLSX.utils.sheet_to_json(worksheet, { defval: '' });
        resolve(json);
      } catch (err) {
        reject(new Error('Failed to parse file. Please make sure it is a valid CSV or Excel (.xlsx) file.'));
      }
    };

    reader.onerror = () => {
      reject(new Error('Error reading file.'));
    };

    reader.readAsArrayBuffer(file);
  });
};

// Download Sample Template (CSV or XLSX)
export const downloadTemplate = (tableKey, format = 'xlsx') => {
  const config = TABLE_TEMPLATES[tableKey];
  if (!config) return;

  const ws = XLSX.utils.json_to_sheet(config.sample, { header: config.headers });
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, 'Template');

  const filename = `${tableKey}_template.${format}`;
  if (format === 'csv') {
    XLSX.writeFile(wb, filename, { bookType: 'csv' });
  } else {
    XLSX.writeFile(wb, filename, { bookType: 'xlsx' });
  }
};

// Export records to Excel or CSV
export const exportRecords = (records, filename = 'export', format = 'xlsx') => {
  if (!records || records.length === 0) return;

  const ws = XLSX.utils.json_to_sheet(records);
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, 'Data');

  const fullFilename = `${filename}_${new Date().toISOString().slice(0, 10)}.${format}`;
  if (format === 'csv') {
    XLSX.writeFile(wb, fullFilename, { bookType: 'csv' });
  } else {
    XLSX.writeFile(wb, fullFilename, { bookType: 'xlsx' });
  }
};
