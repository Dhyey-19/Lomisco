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
  item_masters: {
    table: 'item_masters',
    requiredFields: ['item_name'],
    fields: ['item_name', 'packing', 'brand_name', 'rate'],
    searchFields: ['item_name', 'brand_name', 'packing']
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
    const containers = db.prepare('SELECT id, container_type FROM containers ORDER BY container_type ASC').all();
    const ledgers = db.prepare('SELECT id, name, group_name, country, contact_person, email FROM account_ledgers ORDER BY name ASC').all();

    return res.status(200).json({
      success: true,
      data: {
        accountGroups,
        shippingLines,
        portCountries,
        brands,
        containers,
        ledgers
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
        (bl_id, bl_no, container_no, container_type, container_qty, container_net_wt, container_gross_wt)
        VALUES (?, ?, ?, ?, ?, ?, ?)
      `);

      for (const c of containers) {
        if (c.container_no && c.container_type) {
          insContainer.run(
            createdBL.id,
            createdBL.bl_no,
            c.container_no.trim(),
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
