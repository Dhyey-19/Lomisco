const db = require('../db');

// Allowed master tables mapping
const TABLE_CONFIGS = {
  account_groups: {
    table: 'account_groups',
    requiredFields: ['group_name'],
    fields: ['group_name'],
    searchFields: ['group_name']
  },
  account_ledgers: {
    table: 'account_ledgers',
    requiredFields: ['name', 'group_name'],
    fields: ['group_name', 'name', 'address', 'country', 'importer_tax_code', 'contact_person', 'contact_no', 'email', 'opening_balance', 'closing_balance'],
    searchFields: ['name', 'group_name', 'country', 'email', 'contact_person']
  },
  shipping_lines: {
    table: 'shipping_lines',
    requiredFields: ['shipping_line_name'],
    fields: ['shipping_line_name'],
    searchFields: ['shipping_line_name']
  },
  port_countries: {
    table: 'port_countries',
    requiredFields: ['port_name', 'country'],
    fields: ['port_name', 'country'],
    searchFields: ['port_name', 'country']
  },
  brands: {
    table: 'brands',
    requiredFields: ['brand_name'],
    fields: ['brand_name'],
    searchFields: ['brand_name']
  },
  item_groups: {
    table: 'item_groups',
    requiredFields: ['group_name'],
    fields: ['group_name', 'description'],
    searchFields: ['group_name', 'description']
  },
  item_masters: {
    table: 'item_masters',
    requiredFields: ['item_name'],
    fields: ['item_name', 'item_group', 'packing', 'brand_name', 'rate'],
    searchFields: ['item_name', 'item_group', 'brand_name', 'packing']
  },
  containers: {
    table: 'containers',
    requiredFields: ['container_type'],
    fields: ['container_type'],
    searchFields: ['container_type']
  }
};

// 1. Get Dropdown Lookups for all relational forms
exports.getLookups = async (req, res) => {
  try {
    const accountGroups = db.prepare('SELECT id, group_name FROM account_groups ORDER BY group_name ASC').all();
    const shippingLines = db.prepare('SELECT id, shipping_line_name FROM shipping_lines ORDER BY shipping_line_name ASC').all();
    const portCountries = db.prepare('SELECT id, port_name, country FROM port_countries ORDER BY port_name ASC').all();
    const brands = db.prepare('SELECT id, brand_name FROM brands ORDER BY brand_name ASC').all();
    const itemGroups = db.prepare('SELECT id, group_name, description FROM item_groups ORDER BY group_name ASC').all();
    const containers = db.prepare('SELECT id, container_type FROM containers ORDER BY container_type ASC').all();
    const ledgers = db.prepare('SELECT id, name, group_name, address, country, importer_tax_code, contact_person, contact_no, email FROM account_ledgers ORDER BY name ASC').all();
    const itemMasters = db.prepare('SELECT id, item_name, item_group, packing, brand_name, rate FROM item_masters ORDER BY item_name ASC').all();
    const invList = db.prepare('SELECT id, invoice_no, invoice_date, bl_no, supplier_name, importer_name, vessel_no, voyage_no, loading_port, discharge_port, total_amount, currency, incoterm, payment_terms FROM invoices ORDER BY id DESC').all();
    const invItems = db.prepare('SELECT * FROM invoice_items ORDER BY id ASC').all();
    const invoicesList = invList.map(inv => ({
      ...inv,
      items: invItems.filter(it => it.invoice_id === inv.id)
    }));
    const authorityLetterTemplates = db.prepare('SELECT * FROM authority_letter_templates ORDER BY id ASC').all();

    // Fetch Bills of Lading with child containers for Invoice Linking
    const blList = db.prepare('SELECT * FROM bill_of_ladings ORDER BY bl_date DESC').all();
    const blContainers = db.prepare('SELECT * FROM bl_containers ORDER BY id ASC').all();
    const billsOfLading = blList.map(b => ({
      ...b,
      containers: blContainers.filter(c => c.bl_id === b.id || c.bl_no === b.bl_no)
    }));

    return res.status(200).json({
      success: true,
      data: {
        accountGroups,
        shippingLines,
        portCountries,
        brands,
        itemGroups,
        containers,
        ledgers,
        itemMasters,
        invoicesList,
        billsOfLading,
        authorityLetterTemplates
      }
    });
  } catch (error) {
    console.error('Error fetching lookups:', error);
    return res.status(500).json({ success: false, message: 'Failed to retrieve master lookups.' });
  }
};

// 2. Generic Table Records (List)
exports.getRecords = async (req, res) => {
  const { tableKey } = req.params;
  const config = TABLE_CONFIGS[tableKey];

  if (!config) {
    return res.status(400).json({ success: false, message: `Invalid master table key: ${tableKey}` });
  }

  try {
    const stmt = db.prepare(`SELECT * FROM ${config.table} ORDER BY id DESC`);
    const records = stmt.all();
    return res.status(200).json({ success: true, count: records.length, records });
  } catch (error) {
    return res.status(500).json({ success: false, message: `Error fetching ${tableKey}: ` + error.message });
  }
};

// 3. Create Record
exports.createRecord = async (req, res) => {
  const { tableKey } = req.params;
  const config = TABLE_CONFIGS[tableKey];

  if (!config) {
    return res.status(400).json({ success: false, message: `Invalid master table key: ${tableKey}` });
  }

  try {
    const data = req.body;
    for (const reqField of config.requiredFields) {
      if (!data[reqField]) {
        return res.status(400).json({ success: false, message: `Field "${reqField}" is required.` });
      }
    }

    const fieldNames = config.fields.filter(f => data[f] !== undefined);
    const placeholders = fieldNames.map(() => '?').join(', ');
    const values = fieldNames.map(f => data[f]);

    const stmt = db.prepare(`
      INSERT INTO ${config.table} (${fieldNames.join(', ')})
      VALUES (${placeholders})
    `);

    stmt.run(...values);

    const created = db.prepare(`SELECT * FROM ${config.table} ORDER BY id DESC LIMIT 1`).get();

    // Log Activity
    const actStmt = db.prepare('INSERT INTO activities (user_id, title, description, type, status) VALUES (?, ?, ?, ?, ?)');
    actStmt.run(req.user ? req.user.id : null, `Added ${tableKey}`, `New record created in ${config.table}`, 'project', 'completed');

    return res.status(201).json({ success: true, message: 'Record added successfully!', record: created });
  } catch (error) {
    if (error.message.includes('UNIQUE constraint failed')) {
      return res.status(409).json({ success: false, message: 'A record with this unique value already exists.' });
    }
    return res.status(500).json({ success: false, message: error.message });
  }
};

// 4. Update Record
exports.updateRecord = async (req, res) => {
  const { tableKey, id } = req.params;
  const config = TABLE_CONFIGS[tableKey];

  if (!config) {
    return res.status(400).json({ success: false, message: `Invalid master table key: ${tableKey}` });
  }

  try {
    const data = req.body;
    const fieldNames = config.fields.filter(f => data[f] !== undefined);
    
    if (fieldNames.length === 0) {
      return res.status(400).json({ success: false, message: 'No valid fields provided for update.' });
    }

    const setClauses = fieldNames.map(f => `${f} = ?`).join(', ');
    const values = fieldNames.map(f => data[f]);
    values.push(id);

    const stmt = db.prepare(`UPDATE ${config.table} SET ${setClauses} WHERE id = ?`);
    stmt.run(...values);

    const updated = db.prepare(`SELECT * FROM ${config.table} WHERE id = ?`).get(id);
    return res.status(200).json({ success: true, message: 'Record updated successfully!', record: updated });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

// 5. Delete Record
exports.deleteRecord = async (req, res) => {
  const { tableKey, id } = req.params;
  const config = TABLE_CONFIGS[tableKey];

  if (!config) {
    return res.status(400).json({ success: false, message: `Invalid master table key: ${tableKey}` });
  }

  try {
    const stmt = db.prepare(`DELETE FROM ${config.table} WHERE id = ?`);
    stmt.run(id);
    return res.status(200).json({ success: true, message: 'Record deleted successfully.' });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

// ==================================================================
// BILL OF LADING SPECIALIZED HANDLERS (Header + Containers 1:N)
// ==================================================================

exports.getBillsOfLading = async (req, res) => {
  try {
    const bls = db.prepare('SELECT * FROM bill_of_ladings ORDER BY id DESC').all();
    const containers = db.prepare('SELECT * FROM bl_containers ORDER BY id ASC').all();

    // Map containers to their corresponding BL
    const blMap = bls.map(bl => {
      const blConts = containers.filter(c => c.bl_id === bl.id || c.bl_no === bl.bl_no);
      const totalQty = blConts.reduce((sum, c) => sum + (Number(c.container_qty) || 0), 0);
      const totalNetWt = blConts.reduce((sum, c) => sum + (Number(c.container_net_wt) || 0), 0);
      const totalGrossWt = blConts.reduce((sum, c) => sum + (Number(c.container_gross_wt) || 0), 0);

      return {
        ...bl,
        containers: blConts,
        totalContainers: blConts.length,
        totalQty,
        totalNetWt,
        totalGrossWt
      };
    });

    return res.status(200).json({ success: true, count: blMap.length, records: blMap });
  } catch (error) {
    return res.status(500).json({ success: false, message: 'Failed to fetch Bills of Lading: ' + error.message });
  }
};

exports.createBillOfLading = async (req, res) => {
  try {
    const {
      bl_no,
      bl_date,
      shipping_line_name,
      shipper,
      consignee,
      notify_party,
      loading_port,
      loading_country,
      discharge_port,
      vessel_no,
      voyage_no,
      status,
      containers = []
    } = req.body;

    if (!bl_no || !bl_date || !shipping_line_name || !shipper || !consignee || !loading_port || !discharge_port) {
      return res.status(400).json({
        success: false,
        message: 'BL No, BL Date, Shipping Line, Shipper, Consignee, Loading Port, and Discharge Port are required.'
      });
    }

    // Insert Header
    const insertBL = db.prepare(`
      INSERT INTO bill_of_ladings 
      (bl_no, bl_date, shipping_line_name, shipper, consignee, notify_party, loading_port, loading_country, discharge_port, vessel_no, voyage_no, status)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);

    insertBL.run(
      bl_no.trim(),
      bl_date,
      shipping_line_name,
      shipper,
      consignee,
      notify_party || '',
      loading_port,
      loading_country || '',
      discharge_port,
      vessel_no || '',
      voyage_no || '',
      status || 'Confirmed'
    );

    const createdBL = db.prepare('SELECT * FROM bill_of_ladings WHERE bl_no = ?').get(bl_no.trim());

    // Insert child containers
    if (containers && Array.isArray(containers) && containers.length > 0) {
      const insContainer = db.prepare(`
        INSERT INTO bl_containers 
        (bl_id, bl_no, container_no, item_group, container_type, container_qty, container_net_wt, container_gross_wt)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?)
      `);

      for (const c of containers) {
        if (c.container_no && c.container_type) {
          insContainer.run(
            createdBL.id,
            createdBL.bl_no,
            c.container_no.trim(),
            c.item_group || '',
            c.container_type,
            parseInt(c.container_qty) || 1,
            parseFloat(c.container_net_wt) || 0,
            parseFloat(c.container_gross_wt) || 0
          );
        }
      }
    }

    const allContainers = db.prepare('SELECT * FROM bl_containers WHERE bl_id = ?').all(createdBL.id);

    // Record Activity
    const actStmt = db.prepare('INSERT INTO activities (user_id, title, description, type, status) VALUES (?, ?, ?, ?, ?)');
    actStmt.run(req.user ? req.user.id : null, 'Created Bill of Lading', `BL ${bl_no} issued with ${allContainers.length} containers`, 'project', 'completed');

    return res.status(201).json({
      success: true,
      message: 'Bill of Lading created successfully!',
      record: {
        ...createdBL,
        containers: allContainers
      }
    });
  } catch (error) {
    if (error.message.includes('UNIQUE constraint failed')) {
      return res.status(409).json({ success: false, message: `A Bill of Lading with number "${req.body.bl_no}" already exists.` });
    }
    return res.status(500).json({ success: false, message: error.message });
  }
};

exports.updateBillOfLading = async (req, res) => {
  try {
    const { id } = req.params;
    const {
      bl_no,
      bl_date,
      shipping_line_name,
      shipper,
      consignee,
      notify_party,
      loading_port,
      loading_country,
      discharge_port,
      vessel_no,
      voyage_no,
      status,
      containers = []
    } = req.body;

    if (!bl_no || !bl_date || !shipping_line_name || !shipper || !consignee || !loading_port || !discharge_port) {
      return res.status(400).json({
        success: false,
        message: 'BL No, BL Date, Shipping Line, Shipper, Consignee, Loading Port, and Discharge Port are required.'
      });
    }

    const existing = db.prepare('SELECT * FROM bill_of_ladings WHERE id = ?').get(id);
    if (!existing) {
      return res.status(404).json({ success: false, message: 'Bill of Lading not found.' });
    }

    // Check if new bl_no conflicts with another record
    if (bl_no.trim() !== existing.bl_no) {
      const conflict = db.prepare('SELECT id FROM bill_of_ladings WHERE bl_no = ? AND id != ?').get(bl_no.trim(), id);
      if (conflict) {
        return res.status(409).json({ success: false, message: `A Bill of Lading with number "${bl_no}" already exists.` });
      }
    }

    // Update Header
    const updateBL = db.prepare(`
      UPDATE bill_of_ladings 
      SET bl_no = ?, bl_date = ?, shipping_line_name = ?, shipper = ?, consignee = ?, 
          notify_party = ?, loading_port = ?, loading_country = ?, discharge_port = ?, 
          vessel_no = ?, voyage_no = ?, status = ?
      WHERE id = ?
    `);

    updateBL.run(
      bl_no.trim(),
      bl_date,
      shipping_line_name,
      shipper,
      consignee,
      notify_party || '',
      loading_port,
      loading_country || '',
      discharge_port,
      vessel_no || '',
      voyage_no || '',
      status || 'Confirmed',
      id
    );

    // Delete old containers linked to this bl_id or previous bl_no
    db.prepare('DELETE FROM bl_containers WHERE bl_id = ? OR bl_no = ?').run(id, existing.bl_no);

    // Insert updated child containers
    if (containers && Array.isArray(containers) && containers.length > 0) {
      const insContainer = db.prepare(`
        INSERT INTO bl_containers 
        (bl_id, bl_no, container_no, item_group, container_type, container_qty, container_net_wt, container_gross_wt)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?)
      `);

      for (const c of containers) {
        if (c.container_no && c.container_type) {
          insContainer.run(
            id,
            bl_no.trim(),
            c.container_no.trim(),
            c.item_group || '',
            c.container_type,
            parseInt(c.container_qty) || 1,
            parseFloat(c.container_net_wt) || 0,
            parseFloat(c.container_gross_wt) || 0
          );
        }
      }
    }

    const updatedBL = db.prepare('SELECT * FROM bill_of_ladings WHERE id = ?').get(id);
    const allContainers = db.prepare('SELECT * FROM bl_containers WHERE bl_id = ?').all(id);

    // Record Activity
    const actStmt = db.prepare('INSERT INTO activities (user_id, title, description, type, status) VALUES (?, ?, ?, ?, ?)');
    actStmt.run(req.user ? req.user.id : null, 'Updated Bill of Lading', `BL ${bl_no} updated with ${allContainers.length} containers`, 'project', 'completed');

    return res.status(200).json({
      success: true,
      message: 'Bill of Lading updated successfully!',
      record: {
        ...updatedBL,
        containers: allContainers
      }
    });
  } catch (error) {
    if (error.message.includes('UNIQUE constraint failed')) {
      return res.status(409).json({ success: false, message: `A Bill of Lading with number "${req.body.bl_no}" already exists.` });
    }
    return res.status(500).json({ success: false, message: error.message });
  }
};

exports.deleteBillOfLading = async (req, res) => {
  try {
    const { id } = req.params;
    db.prepare('DELETE FROM bl_containers WHERE bl_id = ?').run(id);
    db.prepare('DELETE FROM bill_of_ladings WHERE id = ?').run(id);
    return res.status(200).json({ success: true, message: 'Bill of Lading and linked containers deleted.' });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

// ==================================================================
// COMMERCIAL INVOICE HANDLERS (Header + Items 1:N)
// ==================================================================

exports.getInvoices = async (req, res) => {
  try {
    const invoices = db.prepare('SELECT * FROM invoices ORDER BY id DESC').all();
    const items = db.prepare('SELECT * FROM invoice_items ORDER BY id ASC').all();

    const result = invoices.map(inv => {
      const lineItems = items.filter(it => it.invoice_id === inv.id);
      const totalQty = lineItems.reduce((sum, it) => sum + (Number(it.qty) || 0), 0);
      const computedTotal = lineItems.reduce((sum, it) => sum + (Number(it.total_price) || 0), 0);
      const uniqueContainers = [...new Set(lineItems.map(it => it.container_no).filter(Boolean))];
      const totalNetWt = lineItems.reduce((sum, it) => sum + (Number(it.net_weight) || 0), 0);
      const totalGrossWt = lineItems.reduce((sum, it) => sum + (Number(it.gross_weight) || 0), 0);

      return {
        ...inv,
        items: lineItems,
        totalItemsCount: lineItems.length,
        totalContainersCount: uniqueContainers.length,
        uniqueContainers,
        totalQty,
        totalNetWt,
        totalGrossWt,
        total_amount: inv.total_amount || computedTotal
      };
    });

    return res.status(200).json({ success: true, count: result.length, records: result });
  } catch (error) {
    return res.status(500).json({ success: false, message: 'Failed to fetch Invoices: ' + error.message });
  }
};

exports.createInvoice = async (req, res) => {
  try {
    const {
      invoice_no,
      invoice_date,
      bl_no,
      supplier_name,
      importer_name,
      loading_port,
      loading_country,
      discharge_port,
      vessel_no,
      voyage_no,
      currency,
      incoterm,
      payment_terms,
      no_of_containers,
      container_type,
      freight_rate_per_container,
      total_freight,
      total_insurance,
      fob_amount,
      total_amount,
      status,
      notes,
      items = []
    } = req.body;

    if (!invoice_no || !invoice_date || !supplier_name || !importer_name) {
      return res.status(400).json({
        success: false,
        message: 'Invoice No, Invoice Date, Supplier Name, and Importer Name are required.'
      });
    }

    const calculatedFob = items.reduce((sum, it) => sum + ((Number(it.qty) || 0) * (Number(it.unit_price) || 0)), 0);
    const finalFob = fob_amount !== undefined && fob_amount !== null ? parseFloat(fob_amount) : calculatedFob;
    const numContainers = parseInt(no_of_containers) || 0;
    const perFreight = parseFloat(freight_rate_per_container) || 0;
    const calcFreight = total_freight !== undefined && total_freight !== null && total_freight !== '' 
      ? parseFloat(total_freight) 
      : (numContainers * perFreight);
    const finalInsurance = parseFloat(total_insurance) || 0;
    const finalAmount = total_amount ? parseFloat(total_amount) : (finalFob + calcFreight + finalInsurance);

    const insertInv = db.prepare(`
      INSERT INTO invoices 
      (invoice_no, invoice_date, bl_no, supplier_name, importer_name, loading_port, loading_country, discharge_port, vessel_no, voyage_no, currency, incoterm, payment_terms, no_of_containers, container_type, freight_rate_per_container, total_freight, total_insurance, fob_amount, total_amount, status, notes)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);

    insertInv.run(
      invoice_no.trim(),
      invoice_date,
      bl_no ? bl_no.trim() : '',
      supplier_name,
      importer_name,
      loading_port || '',
      loading_country || '',
      discharge_port || '',
      vessel_no || '',
      voyage_no || '',
      currency || 'USD',
      incoterm || 'CIF',
      payment_terms || '30 Days TT',
      numContainers,
      container_type || '',
      perFreight,
      calcFreight,
      finalInsurance,
      finalFob,
      finalAmount,
      status || 'Confirmed',
      notes || ''
    );

    const createdInv = db.prepare('SELECT * FROM invoices WHERE invoice_no = ?').get(invoice_no.trim());

    if (items && Array.isArray(items) && items.length > 0) {
      const insItem = db.prepare(`
        INSERT INTO invoice_items 
        (invoice_id, container_no, item_name, item_group, brand_name, hs_code, qty, unit, unit_price, total_price, net_weight, gross_weight)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `);

      for (const it of items) {
        if (it.item_name) {
          const qty = parseFloat(it.qty) || 1;
          const unitPrice = parseFloat(it.unit_price) || 0;
          const lineTotal = it.total_price ? parseFloat(it.total_price) : (qty * unitPrice);
          insItem.run(
            createdInv.id,
            it.container_no ? it.container_no.trim() : '',
            it.item_name,
            it.item_group || '',
            it.brand_name || '',
            it.hs_code || '',
            qty,
            it.unit || 'PCS',
            unitPrice,
            lineTotal,
            parseFloat(it.net_weight) || 0,
            parseFloat(it.gross_weight) || 0
          );
        }
      }
    }

    const allItems = db.prepare('SELECT * FROM invoice_items WHERE invoice_id = ?').all(createdInv.id);

    return res.status(201).json({
      success: true,
      message: 'Commercial Invoice created successfully!',
      record: {
        ...createdInv,
        items: allItems
      }
    });
  } catch (error) {
    if (error.message.includes('UNIQUE constraint failed')) {
      return res.status(409).json({ success: false, message: `An invoice with number "${req.body.invoice_no}" already exists.` });
    }
    return res.status(500).json({ success: false, message: error.message });
  }
};

exports.updateInvoice = async (req, res) => {
  try {
    const { id } = req.params;
    const {
      invoice_no,
      invoice_date,
      bl_no,
      supplier_name,
      importer_name,
      loading_port,
      loading_country,
      discharge_port,
      vessel_no,
      voyage_no,
      currency,
      incoterm,
      payment_terms,
      no_of_containers,
      container_type,
      freight_rate_per_container,
      total_freight,
      total_insurance,
      fob_amount,
      total_amount,
      status,
      notes,
      items = []
    } = req.body;

    if (!invoice_no || !invoice_date || !supplier_name || !importer_name) {
      return res.status(400).json({
        success: false,
        message: 'Invoice No, Invoice Date, Supplier Name, and Importer Name are required.'
      });
    }

    const existing = db.prepare('SELECT * FROM invoices WHERE id = ?').get(id);
    if (!existing) {
      return res.status(404).json({ success: false, message: 'Commercial Invoice not found.' });
    }

    if (invoice_no.trim() !== existing.invoice_no) {
      const conflict = db.prepare('SELECT id FROM invoices WHERE invoice_no = ? AND id != ?').get(invoice_no.trim(), id);
      if (conflict) {
        return res.status(409).json({ success: false, message: `An invoice with number "${invoice_no}" already exists.` });
      }
    }

    const calculatedFob = items.reduce((sum, it) => sum + ((Number(it.qty) || 0) * (Number(it.unit_price) || 0)), 0);
    const finalFob = fob_amount !== undefined && fob_amount !== null ? parseFloat(fob_amount) : calculatedFob;
    const numContainers = parseInt(no_of_containers) || 0;
    const perFreight = parseFloat(freight_rate_per_container) || 0;
    const calcFreight = total_freight !== undefined && total_freight !== null && total_freight !== '' 
      ? parseFloat(total_freight) 
      : (numContainers * perFreight);
    const finalInsurance = parseFloat(total_insurance) || 0;
    const finalAmount = total_amount ? parseFloat(total_amount) : (finalFob + calcFreight + finalInsurance);

    const updateInv = db.prepare(`
      UPDATE invoices 
      SET invoice_no = ?, invoice_date = ?, bl_no = ?, supplier_name = ?, importer_name = ?, 
          loading_port = ?, loading_country = ?, discharge_port = ?, vessel_no = ?, voyage_no = ?,
          currency = ?, incoterm = ?, payment_terms = ?, 
          no_of_containers = ?, container_type = ?, freight_rate_per_container = ?, total_freight = ?, total_insurance = ?, fob_amount = ?, total_amount = ?,
          status = ?, notes = ?
      WHERE id = ?
    `);

    updateInv.run(
      invoice_no.trim(),
      invoice_date,
      bl_no ? bl_no.trim() : '',
      supplier_name,
      importer_name,
      loading_port || '',
      loading_country || '',
      discharge_port || '',
      vessel_no || '',
      voyage_no || '',
      currency || 'USD',
      incoterm || 'CIF',
      payment_terms || '30 Days TT',
      numContainers,
      container_type || '',
      perFreight,
      calcFreight,
      finalInsurance,
      finalFob,
      finalAmount,
      status || 'Confirmed',
      notes || '',
      id
    );

    // Replace child line items
    db.prepare('DELETE FROM invoice_items WHERE invoice_id = ?').run(id);

    if (items && Array.isArray(items) && items.length > 0) {
      const insItem = db.prepare(`
        INSERT INTO invoice_items 
        (invoice_id, container_no, item_name, item_group, brand_name, hs_code, qty, unit, unit_price, total_price, net_weight, gross_weight)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `);

      for (const it of items) {
        if (it.item_name) {
          const qty = parseFloat(it.qty) || 1;
          const unitPrice = parseFloat(it.unit_price) || 0;
          const lineTotal = it.total_price ? parseFloat(it.total_price) : (qty * unitPrice);
          insItem.run(
            id,
            it.container_no ? it.container_no.trim() : '',
            it.item_name,
            it.item_group || '',
            it.brand_name || '',
            it.hs_code || '',
            qty,
            it.unit || 'PCS',
            unitPrice,
            lineTotal,
            parseFloat(it.net_weight) || 0,
            parseFloat(it.gross_weight) || 0
          );
        }
      }
    }

    const updatedRecord = db.prepare('SELECT * FROM invoices WHERE id = ?').get(id);
    const allItems = db.prepare('SELECT * FROM invoice_items WHERE invoice_id = ?').all(id);

    return res.status(200).json({
      success: true,
      message: 'Commercial Invoice updated successfully!',
      record: {
        ...updatedRecord,
        items: allItems
      }
    });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

exports.deleteInvoice = async (req, res) => {
  try {
    const { id } = req.params;
    db.prepare('DELETE FROM invoice_items WHERE invoice_id = ?').run(id);
    db.prepare('DELETE FROM invoices WHERE id = ?').run(id);
    return res.status(200).json({ success: true, message: 'Invoice and linked line items deleted.' });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

// ==================================================================
// PACKING LIST HANDLERS (Header + Package Items 1:N)
// ==================================================================

exports.getPackingLists = async (req, res) => {
  try {
    const plList = db.prepare('SELECT * FROM packing_lists ORDER BY id DESC').all();
    const items = db.prepare('SELECT * FROM packing_list_items ORDER BY id ASC').all();

    const result = plList.map(pl => {
      const lineItems = items.filter(it => it.packing_list_id === pl.id);
      const totalPackages = lineItems.reduce((sum, it) => sum + (Number(it.total_qty) || 0), 0);
      const totalNetWt = lineItems.reduce((sum, it) => sum + (Number(it.net_wt_kg) || 0), 0);
      const totalGrossWt = lineItems.reduce((sum, it) => sum + (Number(it.gross_wt_kg) || 0), 0);
      const totalCbm = lineItems.reduce((sum, it) => sum + (Number(it.measurement_cbm) || 0), 0);

      return {
        ...pl,
        items: lineItems,
        totalItemsCount: lineItems.length,
        total_packages: pl.total_packages || totalPackages,
        total_net_wt: pl.total_net_wt || totalNetWt,
        total_gross_wt: pl.total_gross_wt || totalGrossWt,
        total_cbm: pl.total_cbm || totalCbm
      };
    });

    return res.status(200).json({ success: true, count: result.length, records: result });
  } catch (error) {
    return res.status(500).json({ success: false, message: 'Failed to fetch Packing Lists: ' + error.message });
  }
};

exports.createPackingList = async (req, res) => {
  try {
    const {
      packing_list_no,
      packing_date,
      invoice_no,
      bl_no,
      supplier_name,
      importer_name,
      total_packages,
      total_net_wt,
      total_gross_wt,
      total_cbm,
      vessel_flight,
      status,
      notes,
      items = []
    } = req.body;

    if (!packing_list_no || !packing_date || !supplier_name || !importer_name) {
      return res.status(400).json({
        success: false,
        message: 'Packing List No, Date, Supplier Name, and Importer Name are required.'
      });
    }

    const calcNet = items.reduce((sum, it) => sum + (Number(it.net_wt_kg) || 0), 0);
    const calcGross = items.reduce((sum, it) => sum + (Number(it.gross_wt_kg) || 0), 0);
    const calcCbm = items.reduce((sum, it) => sum + (Number(it.measurement_cbm) || 0), 0);
    const calcPkgs = items.reduce((sum, it) => sum + (Number(it.total_qty || it.qty) || 0), 0);

    const insertPL = db.prepare(`
      INSERT INTO packing_lists 
      (packing_list_no, packing_date, invoice_no, bl_no, supplier_name, importer_name, total_packages, total_net_wt, total_gross_wt, total_cbm, vessel_flight, status, notes)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);

    insertPL.run(
      packing_list_no.trim(),
      packing_date,
      invoice_no || '',
      bl_no || '',
      supplier_name,
      importer_name,
      total_packages ? parseInt(total_packages) : calcPkgs,
      total_net_wt ? parseFloat(total_net_wt) : calcNet,
      total_gross_wt ? parseFloat(total_gross_wt) : calcGross,
      total_cbm ? parseFloat(total_cbm) : calcCbm,
      vessel_flight || '',
      status || 'Completed',
      notes || ''
    );

    const createdPL = db.prepare('SELECT * FROM packing_lists WHERE packing_list_no = ?').get(packing_list_no.trim());

    if (items && Array.isArray(items) && items.length > 0) {
      const insItem = db.prepare(`
        INSERT INTO packing_list_items 
        (packing_list_id, container_no, package_no, package_type, item_name, brand_name, hs_code, qty_per_package, total_qty, unit, net_wt_kg, gross_wt_kg, measurement_cbm)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `);

      for (const it of items) {
        if (it.item_name) {
          insItem.run(
            createdPL.id,
            it.container_no || '',
            it.package_no || '',
            it.package_type || 'Carton',
            it.item_name,
            it.brand_name || '',
            it.hs_code || '',
            parseFloat(it.qty_per_package) || 1,
            parseFloat(it.total_qty || it.qty) || 1,
            it.unit || 'BAGS',
            parseFloat(it.net_wt_kg) || 0,
            parseFloat(it.gross_wt_kg) || 0,
            parseFloat(it.measurement_cbm) || 0
          );
        }
      }
    }

    const allItems = db.prepare('SELECT * FROM packing_list_items WHERE packing_list_id = ?').all(createdPL.id);

    return res.status(201).json({
      success: true,
      message: 'Packing List created successfully!',
      record: {
        ...createdPL,
        items: allItems
      }
    });
  } catch (error) {
    if (error.message.includes('UNIQUE constraint failed')) {
      return res.status(409).json({ success: false, message: `A Packing List with number "${req.body.packing_list_no}" already exists.` });
    }
    return res.status(500).json({ success: false, message: error.message });
  }
};

exports.updatePackingList = async (req, res) => {
  try {
    const { id } = req.params;
    const {
      packing_list_no,
      packing_date,
      invoice_no,
      bl_no,
      supplier_name,
      importer_name,
      total_packages,
      total_net_wt,
      total_gross_wt,
      total_cbm,
      vessel_flight,
      status,
      notes,
      items = []
    } = req.body;

    if (!packing_list_no || !packing_date || !supplier_name || !importer_name) {
      return res.status(400).json({
        success: false,
        message: 'Packing List No, Date, Supplier Name, and Importer Name are required.'
      });
    }

    const calcNet = items.reduce((sum, it) => sum + (Number(it.net_wt_kg) || 0), 0);
    const calcGross = items.reduce((sum, it) => sum + (Number(it.gross_wt_kg) || 0), 0);
    const calcCbm = items.reduce((sum, it) => sum + (Number(it.measurement_cbm) || 0), 0);
    const calcPkgs = items.reduce((sum, it) => sum + (Number(it.total_qty || it.qty) || 0), 0);

    const updatePL = db.prepare(`
      UPDATE packing_lists 
      SET packing_list_no = ?, packing_date = ?, invoice_no = ?, bl_no = ?, supplier_name = ?, importer_name = ?, total_packages = ?, total_net_wt = ?, total_gross_wt = ?, total_cbm = ?, vessel_flight = ?, status = ?, notes = ?
      WHERE id = ?
    `);

    updatePL.run(
      packing_list_no.trim(),
      packing_date,
      invoice_no || '',
      bl_no || '',
      supplier_name,
      importer_name,
      total_packages ? parseInt(total_packages) : calcPkgs,
      total_net_wt ? parseFloat(total_net_wt) : calcNet,
      total_gross_wt ? parseFloat(total_gross_wt) : calcGross,
      total_cbm ? parseFloat(total_cbm) : calcCbm,
      vessel_flight || '',
      status || 'Completed',
      notes || '',
      id
    );

    // Replace items
    db.prepare('DELETE FROM packing_list_items WHERE packing_list_id = ?').run(id);

    if (items && Array.isArray(items) && items.length > 0) {
      const insItem = db.prepare(`
        INSERT INTO packing_list_items 
        (packing_list_id, container_no, package_no, package_type, item_name, brand_name, hs_code, qty_per_package, total_qty, unit, net_wt_kg, gross_wt_kg, measurement_cbm)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `);

      for (const it of items) {
        if (it.item_name) {
          insItem.run(
            id,
            it.container_no || '',
            it.package_no || '',
            it.package_type || 'Carton',
            it.item_name,
            it.brand_name || '',
            it.hs_code || '',
            parseFloat(it.qty_per_package) || 1,
            parseFloat(it.total_qty || it.qty) || 1,
            it.unit || 'BAGS',
            parseFloat(it.net_wt_kg) || 0,
            parseFloat(it.gross_wt_kg) || 0,
            parseFloat(it.measurement_cbm) || 0
          );
        }
      }
    }

    const allItems = db.prepare('SELECT * FROM packing_list_items WHERE packing_list_id = ?').all(id);
    const updatedRecord = db.prepare('SELECT * FROM packing_lists WHERE id = ?').get(id);

    return res.status(200).json({
      success: true,
      message: 'Packing List updated successfully!',
      record: {
        ...updatedRecord,
        items: allItems
      }
    });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

exports.deletePackingList = async (req, res) => {
  try {
    const { id } = req.params;
    db.prepare('DELETE FROM packing_list_items WHERE packing_list_id = ?').run(id);
    db.prepare('DELETE FROM packing_lists WHERE id = ?').run(id);
    return res.status(200).json({ success: true, message: 'Packing List and linked package breakdown deleted.' });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

// ==================================================================
// BULK IMPORT FOR CSV AND XLSX
// ==================================================================

exports.bulkImport = async (req, res) => {
  const { tableKey } = req.params;
  const { rows } = req.body;

  if (!rows || !Array.isArray(rows) || rows.length === 0) {
    return res.status(400).json({ success: false, message: 'No valid rows provided for import.' });
  }

  // Handle Bill of Lading import separately if needed or general master tables
  if (tableKey === 'bill_of_ladings') {
    try {
      let importedCount = 0;
      for (const row of rows) {
        if (row.bl_no && row.bl_date && row.shipping_line_name) {
          const check = db.prepare('SELECT id FROM bill_of_ladings WHERE bl_no = ?').get(row.bl_no);
          if (!check) {
            const ins = db.prepare(`
              INSERT INTO bill_of_ladings 
              (bl_no, bl_date, shipping_line_name, shipper, consignee, notify_party, loading_port, loading_country, discharge_port, vessel_no, voyage_no, status)
              VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
            `);
            ins.run(
              String(row.bl_no),
              String(row.bl_date),
              String(row.shipping_line_name),
              String(row.shipper || ''),
              String(row.consignee || ''),
              String(row.notify_party || ''),
              String(row.loading_port || ''),
              String(row.loading_country || ''),
              String(row.discharge_port || ''),
              String(row.vessel_no || ''),
              String(row.voyage_no || ''),
              String(row.status || 'Confirmed')
            );
            importedCount++;
          }
        }
      }

      return res.status(200).json({
        success: true,
        message: `Successfully imported ${importedCount} of ${rows.length} Bill of Lading records.`,
        importedCount
      });
    } catch (err) {
      return res.status(500).json({ success: false, message: 'BL Import failed: ' + err.message });
    }
  }

  if (tableKey === 'bl_containers') {
    try {
      let importedCount = 0;
      const ins = db.prepare(`
        INSERT INTO bl_containers (bl_id, bl_no, container_no, container_type, container_qty, container_net_wt, container_gross_wt)
        VALUES (?, ?, ?, ?, ?, ?, ?)
      `);

      for (const row of rows) {
        if (row.bl_no && row.container_no) {
          const bl = db.prepare('SELECT id FROM bill_of_ladings WHERE bl_no = ?').get(String(row.bl_no));
          const blId = bl ? bl.id : 0;
          ins.run(
            blId,
            String(row.bl_no),
            String(row.container_no),
            String(row.container_type || '20ft Standard Dry (20DV)'),
            parseInt(row.container_qty) || 1,
            parseFloat(row.container_net_wt) || 0,
            parseFloat(row.container_gross_wt) || 0
          );
          importedCount++;
        }
      }

      return res.status(200).json({
        success: true,
        message: `Successfully imported ${importedCount} container records.`,
        importedCount
      });
    } catch (err) {
      return res.status(500).json({ success: false, message: 'Container import failed: ' + err.message });
    }
  }

  const config = TABLE_CONFIGS[tableKey];
  if (!config) {
    return res.status(400).json({ success: false, message: `Invalid master table key: ${tableKey}` });
  }

  try {
    let importedCount = 0;
    let skippedCount = 0;

    for (const row of rows) {
      // Normalize row keys to lower_case / snake_case or standard field names
      const normalizedRow = {};
      Object.keys(row).forEach(key => {
        const cleanKey = key.trim().toLowerCase().replace(/[\s_-]+/g, '_');
        normalizedRow[cleanKey] = row[key];
      });

      // Match with configured field names
      const matchedData = {};
      config.fields.forEach(field => {
        const cleanField = field.toLowerCase().replace(/[\s_-]+/g, '_');
        if (normalizedRow[cleanField] !== undefined) {
          matchedData[field] = normalizedRow[cleanField];
        } else if (normalizedRow[field] !== undefined) {
          matchedData[field] = normalizedRow[field];
        }
      });

      // Verify required fields
      const hasAllRequired = config.requiredFields.every(reqF => matchedData[reqF] !== undefined && matchedData[reqF] !== '');
      if (!hasAllRequired) {
        skippedCount++;
        continue;
      }

      const fieldNames = Object.keys(matchedData);
      const placeholders = fieldNames.map(() => '?').join(', ');
      const values = fieldNames.map(f => matchedData[f]);

      try {
        const stmt = db.prepare(`
          INSERT INTO ${config.table} (${fieldNames.join(', ')})
          VALUES (${placeholders})
        `);
        stmt.run(...values);
        importedCount++;
      } catch (insertErr) {
        // Unique constraint violation or bad data -> skip
        skippedCount++;
      }
    }

    // Log Activity
    const actStmt = db.prepare('INSERT INTO activities (user_id, title, description, type, status) VALUES (?, ?, ?, ?, ?)');
    actStmt.run(req.user ? req.user.id : null, `Bulk Import: ${tableKey}`, `Imported ${importedCount} records into ${config.table}`, 'project', 'completed');

    return res.status(200).json({
      success: true,
      message: `Successfully imported ${importedCount} records. (${skippedCount} skipped/duplicates)`,
      importedCount,
      skippedCount
    });
  } catch (error) {
    return res.status(500).json({ success: false, message: 'Bulk import failed: ' + error.message });
  }
};

// 12. Parse Document (PDF / JPG / PNG / WEBP) Bill of Lading
const { parseBillOfLadingPdf } = require('../utils/blPdfParser');

exports.parseBillOfLadingPdfHandler = async (req, res) => {
  try {
    if (!req.file || !req.file.buffer) {
      return res.status(400).json({ success: false, message: 'No file uploaded. Please select a Bill of Lading PDF or JPG/PNG image.' });
    }

    const parsedData = await parseBillOfLadingPdf(req.file.buffer, req.file.mimetype, req.file.originalname);
    
    // Log activity
    try {
      const actStmt = db.prepare('INSERT INTO activities (user_id, title, description, type, status) VALUES (?, ?, ?, ?, ?)');
      actStmt.run(req.user ? req.user.id : null, 'B/L Scanned', `Extracted data for B/L ${parsedData.bl_no} (${parsedData.shipping_line_name}) from ${req.file.originalname}`, 'project', 'completed');
    } catch (e) {}

    return res.status(200).json({
      success: true,
      message: 'Bill of Lading document processed successfully!',
      data: parsedData
    });
  } catch (error) {
    console.error('Error parsing BL Document:', error);
    return res.status(500).json({
      success: false,
      message: 'Failed to extract data from PDF: ' + error.message
    });
  }
};

// 13. Authority Letter Templates Handlers
exports.getAuthorityLetterTemplates = async (req, res) => {
  try {
    const templates = db.prepare('SELECT * FROM authority_letter_templates ORDER BY id ASC').all();
    return res.status(200).json({ success: true, count: templates.length, templates });
  } catch (error) {
    return res.status(500).json({ success: false, message: 'Failed to fetch templates: ' + error.message });
  }
};

exports.updateAuthorityLetterTemplate = async (req, res) => {
  try {
    const { id } = req.params;
    const {
      carrier_name,
      recipient_header,
      salutation,
      subject_template,
      body_template,
      indemnity_clause,
      signatory_closing,
      signatory_title,
      notes
    } = req.body;

    const existing = db.prepare('SELECT * FROM authority_letter_templates WHERE id = ? OR carrier_key = ?').get(id, id);
    if (!existing) {
      return res.status(404).json({ success: false, message: 'Template not found.' });
    }

    const updateStmt = db.prepare(`
      UPDATE authority_letter_templates 
      SET carrier_name = ?, recipient_header = ?, salutation = ?, subject_template = ?, body_template = ?,
          indemnity_clause = ?, signatory_closing = ?, signatory_title = ?, notes = ?
      WHERE id = ?
    `);

    updateStmt.run(
      carrier_name || existing.carrier_name,
      recipient_header !== undefined ? recipient_header : existing.recipient_header,
      salutation !== undefined ? salutation : existing.salutation,
      subject_template || existing.subject_template,
      body_template || existing.body_template,
      indemnity_clause !== undefined ? indemnity_clause : existing.indemnity_clause,
      signatory_closing || existing.signatory_closing,
      signatory_title || existing.signatory_title,
      notes !== undefined ? notes : existing.notes,
      existing.id
    );

    const updated = db.prepare('SELECT * FROM authority_letter_templates WHERE id = ?').get(existing.id);
    return res.status(200).json({ success: true, message: 'Authority letter template updated successfully!', template: updated });
  } catch (error) {
    return res.status(500).json({ success: false, message: 'Failed to update template: ' + error.message });
  }
};

exports.createAuthorityLetterTemplate = async (req, res) => {
  try {
    const {
      carrier_key,
      carrier_name,
      recipient_header,
      salutation,
      subject_template,
      body_template,
      indemnity_clause,
      signatory_closing,
      signatory_title,
      notes
    } = req.body;

    if (!carrier_key || !carrier_name || !recipient_header || !subject_template || !body_template) {
      return res.status(400).json({ success: false, message: 'Carrier key, Carrier name, Recipient header, Subject template, and Body template are required.' });
    }

    const insStmt = db.prepare(`
      INSERT INTO authority_letter_templates 
      (carrier_key, carrier_name, recipient_header, salutation, subject_template, body_template, indemnity_clause, signatory_closing, signatory_title, notes)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);

    insStmt.run(
      carrier_key.trim().toLowerCase(),
      carrier_name.trim(),
      recipient_header.trim(),
      salutation || 'Dear Sir/Madam.',
      subject_template.trim(),
      body_template.trim(),
      indemnity_clause || '',
      signatory_closing || 'Yours Faithfully,',
      signatory_title || 'MANAGER/DIRECTOR',
      notes || ''
    );

    const created = db.prepare('SELECT * FROM authority_letter_templates WHERE carrier_key = ?').get(carrier_key.trim().toLowerCase());
    return res.status(201).json({ success: true, message: 'Authority letter template created successfully!', template: created });
  } catch (error) {
    return res.status(500).json({ success: false, message: 'Failed to create template: ' + error.message });
  }
};

// 14. Parse Document (PDF / JPG / PNG / WEBP) Commercial Invoice
const { parseInvoicePdf } = require('../utils/invoicePdfParser');

exports.parseInvoicePdfHandler = async (req, res) => {
  try {
    if (!req.file || !req.file.buffer) {
      return res.status(400).json({ success: false, message: 'No file uploaded. Please select a Commercial Invoice PDF or JPG/PNG image scan.' });
    }

    const parsedData = await parseInvoicePdf(req.file.buffer, req.file.mimetype, req.file.originalname);
    
    // Log activity
    try {
      const actStmt = db.prepare('INSERT INTO activities (user_id, title, description, type, status) VALUES (?, ?, ?, ?, ?)');
      actStmt.run(
        req.user ? req.user.id : null,
        'Invoice Scanned',
        `Extracted data for Invoice ${parsedData.invoice_no} (${parsedData.currency} ${parsedData.importer_name}) from ${req.file.originalname}`,
        'project',
        'completed'
      );
    } catch (e) {}

    return res.status(200).json({
      success: true,
      message: 'Commercial Invoice document processed successfully!',
      data: parsedData
    });
  } catch (error) {
    console.error('Error parsing Invoice Document:', error);
    return res.status(500).json({
      success: false,
      message: 'Failed to extract data from document: ' + error.message
    });
  }
};
