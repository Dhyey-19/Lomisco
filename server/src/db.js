const { DatabaseSync } = require('node:sqlite');
const path = require('path');
const fs = require('fs');
const bcrypt = require('bcryptjs');

// Ensure data directory exists
const dataDir = path.join(__dirname, '..', 'data');
if (!fs.existsSync(dataDir)) {
  fs.mkdirSync(dataDir, { recursive: true });
}

const dbPath = path.join(dataDir, 'lomisco.db');
const db = new DatabaseSync(dbPath);

// Initialize schema
function initDatabase() {
  db.exec(`
    -- Core System Tables
    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      username TEXT UNIQUE NOT NULL,
      email TEXT UNIQUE NOT NULL,
      password_hash TEXT NOT NULL,
      full_name TEXT NOT NULL,
      avatar TEXT,
      role TEXT DEFAULT 'Admin',
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      last_login DATETIME
    );

    CREATE TABLE IF NOT EXISTS sessions (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL,
      token TEXT UNIQUE NOT NULL,
      remember_me INTEGER DEFAULT 0,
      expires_at DATETIME NOT NULL,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS activities (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER,
      title TEXT NOT NULL,
      description TEXT,
      type TEXT DEFAULT 'info',
      status TEXT DEFAULT 'completed',
      timestamp DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE SET NULL
    );

    CREATE TABLE IF NOT EXISTS projects (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      category TEXT NOT NULL,
      status TEXT DEFAULT 'In Progress',
      progress INTEGER DEFAULT 0,
      members_count INTEGER DEFAULT 1,
      due_date TEXT,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS notifications (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER,
      title TEXT NOT NULL,
      message TEXT NOT NULL,
      type TEXT DEFAULT 'info',
      is_read INTEGER DEFAULT 0,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE
    );

    -- ==================================================================
    -- MASTER TABLES (User Request Schema)
    -- ==================================================================

    -- 2. AccountGroup Master Table
    CREATE TABLE IF NOT EXISTS account_groups (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      group_name TEXT UNIQUE NOT NULL,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );

    -- 1. AccountLedger Master Table
    CREATE TABLE IF NOT EXISTS account_ledgers (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      group_name TEXT NOT NULL,
      name TEXT NOT NULL,
      address TEXT,
      country TEXT,
      importer_tax_code TEXT,
      contact_person TEXT,
      contact_no TEXT,
      email TEXT,
      opening_balance REAL DEFAULT 0,
      closing_balance REAL DEFAULT 0,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );

    -- 3. ShippingLine Master Table
    CREATE TABLE IF NOT EXISTS shipping_lines (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      shipping_line_name TEXT UNIQUE NOT NULL,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );

    -- 4. PortCountry Master Table
    CREATE TABLE IF NOT EXISTS port_countries (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      port_name TEXT NOT NULL,
      country TEXT NOT NULL,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );

    -- 5. Brand Master Table
    CREATE TABLE IF NOT EXISTS brands (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      brand_name TEXT UNIQUE NOT NULL,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );

    -- 6. ItemGroup Master Table
    CREATE TABLE IF NOT EXISTS item_groups (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      group_name TEXT UNIQUE NOT NULL,
      description TEXT,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );

    -- 7. ItemMaster Master Table
    CREATE TABLE IF NOT EXISTS item_masters (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      item_name TEXT NOT NULL,
      item_group TEXT,
      packing TEXT,
      brand_name TEXT,
      rate REAL DEFAULT 0,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );

    -- 8. Container Master Table
    CREATE TABLE IF NOT EXISTS containers (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      container_type TEXT UNIQUE NOT NULL,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );

    -- 8. BillOfLading Master / Transaction Header Table
    CREATE TABLE IF NOT EXISTS bill_of_ladings (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      bl_no TEXT UNIQUE NOT NULL,
      bl_date TEXT NOT NULL,
      shipping_line_name TEXT NOT NULL,
      shipper TEXT NOT NULL,
      consignee TEXT NOT NULL,
      notify_party TEXT,
      loading_port TEXT NOT NULL,
      loading_country TEXT,
      discharge_port TEXT NOT NULL,
      vessel_no TEXT,
      voyage_no TEXT,
      status TEXT DEFAULT 'Confirmed',
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );

    -- 8.1 BL Containers Sub-Table (1-to-Many with BillOfLading)
    CREATE TABLE IF NOT EXISTS bl_containers (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      bl_id INTEGER NOT NULL,
      bl_no TEXT NOT NULL,
      container_no TEXT NOT NULL,
      item_group TEXT,
      container_type TEXT NOT NULL,
      container_qty INTEGER DEFAULT 1,
      container_net_wt REAL DEFAULT 0,
      container_gross_wt REAL DEFAULT 0,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (bl_id) REFERENCES bill_of_ladings (id) ON DELETE CASCADE
    );

    -- 9. Commercial Invoices Table (Supports 1-to-many link with Bill of Lading & Container Freight/Insurance)
    CREATE TABLE IF NOT EXISTS invoices (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      invoice_no TEXT UNIQUE NOT NULL,
      invoice_date TEXT NOT NULL,
      bl_no TEXT,
      supplier_name TEXT NOT NULL,
      importer_name TEXT NOT NULL,
      loading_port TEXT,
      loading_country TEXT,
      discharge_port TEXT,
      vessel_no TEXT,
      voyage_no TEXT,
      currency TEXT DEFAULT 'USD',
      incoterm TEXT DEFAULT 'CIF',
      payment_terms TEXT DEFAULT '30 Days TT',
      no_of_containers INTEGER DEFAULT 0,
      container_type TEXT,
      freight_rate_per_container REAL DEFAULT 0,
      total_freight REAL DEFAULT 0,
      total_insurance REAL DEFAULT 0,
      fob_amount REAL DEFAULT 0,
      total_amount REAL DEFAULT 0,
      status TEXT DEFAULT 'Confirmed',
      notes TEXT,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );

    -- 9.1 Invoice Line Items Table (Container-wise Item Breakdown)
    CREATE TABLE IF NOT EXISTS invoice_items (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      invoice_id INTEGER NOT NULL,
      container_no TEXT,
      item_name TEXT NOT NULL,
      item_group TEXT,
      brand_name TEXT,
      hs_code TEXT,
      qty REAL DEFAULT 1,
      unit TEXT DEFAULT 'PCS',
      unit_price REAL DEFAULT 0,
      total_price REAL DEFAULT 0,
      net_weight REAL DEFAULT 0,
      gross_weight REAL DEFAULT 0,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (invoice_id) REFERENCES invoices (id) ON DELETE CASCADE
    );

    -- 10. Packing Lists Table
    CREATE TABLE IF NOT EXISTS packing_lists (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      packing_list_no TEXT UNIQUE NOT NULL,
      packing_date TEXT NOT NULL,
      invoice_no TEXT,
      supplier_name TEXT NOT NULL,
      importer_name TEXT NOT NULL,
      total_packages INTEGER DEFAULT 0,
      total_net_wt REAL DEFAULT 0,
      total_gross_wt REAL DEFAULT 0,
      total_cbm REAL DEFAULT 0,
      vessel_flight TEXT,
      status TEXT DEFAULT 'Completed',
      notes TEXT,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );

    -- 10.1 Packing List Package Breakdown Table
    CREATE TABLE IF NOT EXISTS packing_list_items (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      packing_list_id INTEGER NOT NULL,
      package_no TEXT,
      package_type TEXT DEFAULT 'Carton',
      item_name TEXT NOT NULL,
      qty_per_package REAL DEFAULT 1,
      total_qty REAL DEFAULT 1,
      net_wt_kg REAL DEFAULT 0,
      gross_wt_kg REAL DEFAULT 0,
      measurement_cbm REAL DEFAULT 0,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (packing_list_id) REFERENCES packing_lists (id) ON DELETE CASCADE
    );

    -- 11. Authority Letter Shipping Line Templates Table
    CREATE TABLE IF NOT EXISTS authority_letter_templates (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      carrier_key TEXT UNIQUE NOT NULL,
      carrier_name TEXT NOT NULL,
      recipient_header TEXT NOT NULL,
      salutation TEXT DEFAULT 'Dear Sir/Madam.',
      subject_template TEXT NOT NULL,
      body_template TEXT NOT NULL,
      indemnity_clause TEXT,
      signatory_closing TEXT DEFAULT 'Yours Faithfully,',
      signatory_title TEXT DEFAULT 'MANAGER/DIRECTOR',
      notes TEXT,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );
  `);

  // Seed default admin user if none exists
  const userCountStmt = db.prepare('SELECT COUNT(*) as count FROM users');
  const userCount = userCountStmt.get();

  if (userCount.count === 0) {
    const salt = bcrypt.genSaltSync(10);
    const adminHash = bcrypt.hashSync('password123', salt);

    const insertUser = db.prepare(`
      INSERT INTO users (username, email, password_hash, full_name, avatar, role)
      VALUES (?, ?, ?, ?, ?, ?)
    `);

    insertUser.run(
      'admin',
      'admin@lomisco.io',
      adminHash,
      'Alex Vance',
      'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150&auto=format&fit=crop&q=80',
      'Super Admin'
    );

    // Seed default projects
    const insertProject = db.prepare(`
      INSERT INTO projects (name, category, status, progress, members_count, due_date)
      VALUES (?, ?, ?, ?, ?, ?)
    `);

    insertProject.run('Lomisco Core UI', 'Frontend', 'In Progress', 85, 4, '2026-09-15');
    insertProject.run('Neural Analytics Pipeline', 'Backend', 'In Progress', 62, 6, '2026-10-01');
    insertProject.run('Mobile App Integration', 'Mobile', 'Pending', 30, 3, '2026-11-20');
    insertProject.run('Cloud Database Migration', 'Infrastructure', 'Completed', 100, 5, '2026-08-10');

    // Seed default activities
    const insertActivity = db.prepare(`
      INSERT INTO activities (user_id, title, description, type, status, timestamp)
      VALUES (?, ?, ?, ?, ?, ?)
    `);

    insertActivity.run(1, 'System Initialized', 'Lomisco local engine initialized successfully', 'system', 'completed', new Date(Date.now() - 3600000 * 5).toISOString());
    insertActivity.run(1, 'Admin Login', 'Alex Vance signed in from local dashboard', 'auth', 'completed', new Date(Date.now() - 3600000 * 3).toISOString());
    insertActivity.run(1, 'Project Milestone', 'Lomisco Core UI reached 85% completion', 'project', 'completed', new Date(Date.now() - 3600000 * 1).toISOString());
    insertActivity.run(1, 'Security Audit', 'Automated local token encryption verified', 'security', 'completed', new Date().toISOString());

    // Seed default notifications
    const insertNotification = db.prepare(`
      INSERT INTO notifications (user_id, title, message, type, is_read, created_at)
      VALUES (?, ?, ?, ?, ?, ?)
    `);

    insertNotification.run(1, 'Welcome to Lomisco', 'Master tables and Bill of Lading modules are ready for management & bulk import.', 'info', 0, new Date().toISOString());
    insertNotification.run(1, 'Database Connected', 'Local SQLite engine is active and running in server/data.', 'success', 0, new Date().toISOString());
  }

  // Seed default Master Data if empty
  seedMasterData();
}

function seedMasterData() {
  // 1. Account Groups
  const groupCount = db.prepare('SELECT COUNT(*) as count FROM account_groups').get().count;
  if (groupCount === 0) {
    const insGroup = db.prepare('INSERT INTO account_groups (group_name) VALUES (?)');
    ['Consignee / Buyer', 'Sundry Debtors', 'Sundry Creditors', 'Shipping Agents', 'Freight Forwarders', 'Custom House Agents', 'Bank Accounts'].forEach(g => insGroup.run(g));
  }

  // 2. Shipping Lines
  const lineCount = db.prepare('SELECT COUNT(*) as count FROM shipping_lines').get().count;
  if (lineCount === 0) {
    const insLine = db.prepare('INSERT INTO shipping_lines (shipping_line_name) VALUES (?)');
    ['Mediterranean Shipping Company (MSC)', 'Maersk Line', 'CMA CGM Group', 'Hapag-Lloyd', 'COSCO Shipping Lines', 'Ocean Network Express (ONE)', 'Evergreen Marine'].forEach(l => insLine.run(l));
  }

  // 3. Port Countries
  const portCount = db.prepare('SELECT COUNT(*) as count FROM port_countries').get().count;
  if (portCount === 0) {
    const insPort = db.prepare('INSERT INTO port_countries (port_name, country) VALUES (?, ?)');
    insPort.run('Port of Mombasa', 'Kenya');
    insPort.run('Port of Dar es Salaam', 'Tanzania');
    insPort.run('Port of Matadi', 'D R Congo');
    insPort.run('Kampala Inland Depot', 'Uganda');
    insPort.run('Port of Nhava Sheva (JNPT)', 'India');
    insPort.run('Port of Mundra', 'India');
    insPort.run('Port of Jebel Ali', 'United Arab Emirates');
    insPort.run('Port of Singapore', 'Singapore');
    insPort.run('Port of Rotterdam', 'Netherlands');
    insPort.run('Port of Shanghai', 'China');
  }

  // 4. Brands
  const brandCount = db.prepare('SELECT COUNT(*) as count FROM brands').get().count;
  if (brandCount === 0) {
    const insBrand = db.prepare('INSERT INTO brands (brand_name) VALUES (?)');
    ['Lomisco Prime', 'Apex Global', 'Royal Crown', 'Horizon Agro', 'Starlight Logistics'].forEach(b => insBrand.run(b));
  }

  // 5. Container Types
  const containerCount = db.prepare('SELECT COUNT(*) as count FROM containers').get().count;
  if (containerCount === 0) {
    const insContainer = db.prepare('INSERT INTO containers (container_type) VALUES (?)');
    ['20ft Standard Dry (20DV)', '40ft High Cube (40HC)', '40ft Standard Dry (40DV)', '20ft Reefer (20RF)', '40ft Reefer (40RF)', '40ft Flat Rack (40FR)', '20ft Open Top (20OT)'].forEach(c => insContainer.run(c));
  }

  // 6. Account Ledgers
  const ledgerCount = db.prepare('SELECT COUNT(*) as count FROM account_ledgers').get().count;
  if (ledgerCount === 0) {
    const insLedger = db.prepare(`
      INSERT INTO account_ledgers 
      (group_name, name, address, country, importer_tax_code, contact_person, contact_no, email, opening_balance, closing_balance)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);

    insLedger.run('Consignee / Buyer', 'AAFRIN INTERNATIONAL (U) LTD', 'PLOT NO. M424, NTINDA INDUSTRIAL AREA, KAMPALA', 'UGANDA', '1020663504', 'Director', '00243999991100', '', 0, 0);
    insLedger.run('Consignee / Buyer', 'ETS FRIENDS', 'AV DU COMMERCE, Q/LES VOLCANS, GOMA', 'D R CONGO', 'CD/GOM/RCCM/21-A00153', 'Manager', '', '', 0, 0);
    insLedger.run('Consignee / Buyer', 'ETS CARGO MALID', 'AV...KAMINA, Q...MIKENO, C/ DE GOMA, GOMA', 'D R CONGO', 'CD/GOM/RCCM/16-A-02723', 'Malid Representative', '+243990576800', 'cargomalid35@gmail.com', 0, 0);
    insLedger.run('Consignee / Buyer', 'MUNTAZIR ENTERPRISES', 'PLOT NO. M424, NTINDA INDUSTRIAL AREA, KAMPALA', 'UGANDA', '1001224659', 'Managing Director', '', '', 0, 0);
    insLedger.run('Consignee / Buyer', 'ETS STAR GENERAL TRADING', 'AV DU COMMERCE, Q/LES VOLCANS, GOMA', 'D R CONGO', 'CD/GOM/RCCM/21-1-00182', 'Commercial Manager', '0898763973 / 00243 990576800', 'etsfriends46@gmail.com', 0, 0);
    insLedger.run('Sundry Creditors', 'Horizon Agri Export Ltd', 'Plot 42, Industrial Area, Gandhidham', 'India', '24AAACH1234F1Z8', 'Rajesh Sharma', '+91 98250 12345', 'exports@horizonagri.in', 120000, 85000);
    insLedger.run('Shipping Agents', 'Apex Ocean Logistics', 'Marina South Pier #03-12', 'Singapore', 'SG201824901K', 'Grace Tan', '+65 6789 0123', 'operations@apexocean.sg', 0, 15000);
  }

  // 6. Item Groups
  try {
    db.prepare('ALTER TABLE item_masters ADD COLUMN item_group TEXT').run();
  } catch (e) {}
  try {
    db.prepare('ALTER TABLE bl_containers ADD COLUMN item_group TEXT').run();
  } catch (e) {}

  const itemGroupCount = db.prepare('SELECT COUNT(*) as count FROM item_groups').get().count;
  if (itemGroupCount === 0) {
    const insItemGroup = db.prepare('INSERT INTO item_groups (group_name, description) VALUES (?, ?)');
    insItemGroup.run('Grains & Pulses', 'Agricultural grains, basmati rice, wheat, pulses');
    insItemGroup.run('Spices & Condiments', 'Whole and ground spices, seeds, seasonings');
    insItemGroup.run('Oils & Oilseeds', 'Edible seed oils, castor oil, sesame seeds');
    insItemGroup.run('Sugar & Sweeteners', 'Refined cane sugar, raw sugar, sweeteners');
    insItemGroup.run('Metals & Minerals', 'Industrial metals, ores, and mineral concentrates');
    insItemGroup.run('Chemicals & Polymers', 'Industrial chemicals, resins, and polymers');
    insItemGroup.run('General Cargo', 'General manufactured goods and mixed commodities');
  }

  // 7. Item Masters
  const itemCount = db.prepare('SELECT COUNT(*) as count FROM item_masters').get().count;
  if (itemCount === 0) {
    const insItem = db.prepare(`
      INSERT INTO item_masters (item_name, item_group, packing, brand_name, rate)
      VALUES (?, ?, ?, ?, ?)
    `);

    insItem.run('1121 Steam Basmati Rice', 'Grains & Pulses', '25 Kg Non-Woven Bags', 'Lomisco Prime', 1450.00);
    insItem.run('Organic White Sesame Seeds 99/1', 'Oils & Oilseeds', '50 Kg Paper Bags', 'Apex Global', 2200.00);
    insItem.run('Refined Cane Sugar ICUMSA 45', 'Sugar & Sweeteners', '50 Kg PP Bags with Liner', 'Royal Crown', 580.00);
    insItem.run('Cold Pressed Castor Oil Commercial', 'Oils & Oilseeds', '200 Ltr HDPE Drums', 'Horizon Agro', 1850.00);
  } else {
    // Backfill any existing items without item_group
    try {
      db.prepare(`
        UPDATE item_masters 
        SET item_group = CASE 
          WHEN item_name LIKE '%Rice%' THEN 'Grains & Pulses'
          WHEN item_name LIKE '%Sesame%' OR item_name LIKE '%Oil%' THEN 'Oils & Oilseeds'
          WHEN item_name LIKE '%Sugar%' THEN 'Sugar & Sweeteners'
          ELSE 'Grains & Pulses'
        END
        WHERE item_group IS NULL OR item_group = ''
      `).run();
    } catch (e) {}
  }

  // Backfill bl_containers without item_group
  try {
    db.prepare(`UPDATE bl_containers SET item_group = 'Grains & Pulses' WHERE item_group IS NULL OR item_group = ''`).run();
  } catch (e) {}

  // 8. Bill of Lading & Child Containers
  const blCount = db.prepare('SELECT COUNT(*) as count FROM bill_of_ladings').get().count;
  if (blCount === 0) {
    const insBL = db.prepare(`
      INSERT INTO bill_of_ladings 
      (bl_no, bl_date, shipping_line_name, shipper, consignee, notify_party, loading_port, loading_country, discharge_port, vessel_no, voyage_no, status)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);

    insBL.run(
      'MSCU94820194',
      '2026-08-15',
      'Mediterranean Shipping Company (MSC)',
      'Horizon Agri Export Ltd',
      'Global Traders LLC',
      'Apex Ocean Logistics',
      'Port of Mundra',
      'India',
      'Port of Jebel Ali',
      'MSC ALTAIR',
      '2401E',
      'Shipped'
    );

    const bl1 = db.prepare('SELECT id FROM bill_of_ladings WHERE bl_no = ?').get('MSCU94820194');

    const insBLContainer = db.prepare(`
      INSERT INTO bl_containers 
      (bl_id, bl_no, container_no, item_group, container_type, container_qty, container_net_wt, container_gross_wt)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    `);

    insBLContainer.run(bl1.id, 'MSCU94820194', 'MSCU7123984', 'Grains & Pulses', '20ft Standard Dry (20DV)', 1040, 26000.00, 26250.00);
    insBLContainer.run(bl1.id, 'MSCU94820194', 'MEDU8492015', 'Grains & Pulses', '20ft Standard Dry (20DV)', 1040, 26000.00, 26250.00);

    // Second sample BL
    insBL.run(
      'MAEU77239011',
      '2026-08-18',
      'Maersk Line',
      'Horizon Agri Export Ltd',
      'Pacific Rim Foods Corp',
      'Pacific Rim Foods Corp',
      'Port of Nhava Sheva (JNPT)',
      'India',
      'Port of Los Angeles',
      'MAERSK MC-KINNEY MOLLER',
      '2608W',
      'Confirmed'
    );

    const bl2 = db.prepare('SELECT id FROM bill_of_ladings WHERE bl_no = ?').get('MAEU77239011');
    insBLContainer.run(bl2.id, 'MAEU77239011', 'MSKU9012487', 'Grains & Pulses', '40ft High Cube (40HC)', 2100, 52500.00, 53100.00);
  }

  // 9. Invoices Migrations & Seed
  try { db.prepare('ALTER TABLE invoices ADD COLUMN bl_no TEXT').run(); } catch (e) {}
  try { db.prepare('ALTER TABLE invoices ADD COLUMN loading_port TEXT').run(); } catch (e) {}
  try { db.prepare('ALTER TABLE invoices ADD COLUMN loading_country TEXT').run(); } catch (e) {}
  try { db.prepare('ALTER TABLE invoices ADD COLUMN discharge_port TEXT').run(); } catch (e) {}
  try { db.prepare('ALTER TABLE invoices ADD COLUMN vessel_no TEXT').run(); } catch (e) {}
  try { db.prepare('ALTER TABLE invoices ADD COLUMN voyage_no TEXT').run(); } catch (e) {}
  try { db.prepare('ALTER TABLE invoices ADD COLUMN no_of_containers INTEGER DEFAULT 0').run(); } catch (e) {}
  try { db.prepare('ALTER TABLE invoices ADD COLUMN container_type TEXT').run(); } catch (e) {}
  try { db.prepare('ALTER TABLE invoices ADD COLUMN freight_rate_per_container REAL DEFAULT 0').run(); } catch (e) {}
  try { db.prepare('ALTER TABLE invoices ADD COLUMN total_freight REAL DEFAULT 0').run(); } catch (e) {}
  try { db.prepare('ALTER TABLE invoices ADD COLUMN total_insurance REAL DEFAULT 0').run(); } catch (e) {}
  try { db.prepare('ALTER TABLE invoices ADD COLUMN fob_amount REAL DEFAULT 0').run(); } catch (e) {}
  try { db.prepare('ALTER TABLE invoice_items ADD COLUMN container_no TEXT').run(); } catch (e) {}
  try { db.prepare('ALTER TABLE invoice_items ADD COLUMN item_group TEXT').run(); } catch (e) {}
  try { db.prepare('ALTER TABLE invoice_items ADD COLUMN net_weight REAL DEFAULT 0').run(); } catch (e) {}
  try { db.prepare('ALTER TABLE invoice_items ADD COLUMN gross_weight REAL DEFAULT 0').run(); } catch (e) {}

  // Backfill existing sample invoices with BL & Freight details if missing
  try {
    db.prepare(`
      UPDATE invoices 
      SET bl_no = 'MSCU94820194', 
          loading_port = 'Port of Mundra', 
          loading_country = 'India', 
          discharge_port = 'Port of Jebel Ali',
          vessel_no = 'MSC ALTAIR',
          voyage_no = '2401E',
          no_of_containers = 5,
          container_type = '40ft High Cube (40HC)',
          freight_rate_per_container = 1500.0,
          total_freight = 7500.0,
          total_insurance = 10.0,
          fob_amount = 78500.0,
          total_amount = 86010.0
      WHERE invoice_no = 'INV-2026-8801' AND (total_freight IS NULL OR total_freight = 0)
    `).run();
    db.prepare(`
      UPDATE invoice_items 
      SET container_no = 'MSCU7123984', item_group = 'Grains & Pulses', net_weight = 25000.0, gross_weight = 25250.0
      WHERE invoice_id = 1 AND (container_no IS NULL OR container_no = '')
    `).run();
  } catch (e) {}

  const invCount = db.prepare('SELECT COUNT(*) as count FROM invoices').get().count;
  if (invCount === 0) {
    const insInv = db.prepare(`
      INSERT INTO invoices 
      (invoice_no, invoice_date, bl_no, supplier_name, importer_name, loading_port, loading_country, discharge_port, vessel_no, voyage_no, currency, incoterm, payment_terms, total_amount, status, notes)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);

    insInv.run(
      'INV-2026-8801',
      '2026-08-10',
      'MSCU94820194',
      'Horizon Agri Export Ltd',
      'Global Traders LLC',
      'Port of Mundra',
      'India',
      'Port of Jebel Ali',
      'MSC ALTAIR',
      '2401E',
      'USD',
      'FOB',
      '30% Advance, 70% against BL Copy',
      78500.00,
      'Confirmed',
      'Commercial invoice linked with Master BL MSCU94820194.'
    );

    const inv1 = db.prepare('SELECT id FROM invoices WHERE invoice_no = ?').get('INV-2026-8801');
    const insInvItem = db.prepare(`
      INSERT INTO invoice_items 
      (invoice_id, container_no, item_name, item_group, brand_name, hs_code, qty, unit, unit_price, total_price, net_weight, gross_weight)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);

    insInvItem.run(inv1.id, 'MSCU7123984', 'Basmati Rice 1121 Steam', 'Grains & Pulses', 'Royal Harvest', '1006.30', 25.0, 'MT', 1450.00, 36250.00, 25000.0, 25250.0);
    insInvItem.run(inv1.id, 'MEDU8492015', 'Whole Green Cardamom 8mm', 'Spices & Condiments', 'Golden Crown', '0908.31', 3.0, 'MT', 14083.33, 42250.00, 3000.0, 3050.0);

    // Second sample Invoice
    insInv.run(
      'INV-2026-8802',
      '2026-08-16',
      'MAEU77239011',
      'Horizon Agri Export Ltd',
      'Pacific Rim Foods Corp',
      'Port of Nhava Sheva (JNPT)',
      'India',
      'Port of Los Angeles',
      'MAERSK MC-KINNEY MOLLER',
      '2608W',
      'USD',
      'CIF',
      '100% Irrevocable LC at Sight',
      54000.00,
      'Approved',
      'Commercial invoice linked with Master BL MAEU77239011.'
    );

    const inv2 = db.prepare('SELECT id FROM invoices WHERE invoice_no = ?').get('INV-2026-8802');
    insInvItem.run(inv2.id, 'MSKU9012487', 'Roasted Robusta Coffee Beans', 'Grains & Pulses', 'Supreme Agro', '0901.21', 12.0, 'MT', 4500.00, 54000.00, 12000.0, 12200.0);
  }

  // 10. Packing Lists Seed
  const plCount = db.prepare('SELECT COUNT(*) as count FROM packing_lists').get().count;
  if (plCount === 0) {
    const insPL = db.prepare(`
      INSERT INTO packing_lists 
      (packing_list_no, packing_date, invoice_no, supplier_name, importer_name, total_packages, total_net_wt, total_gross_wt, total_cbm, vessel_flight, status, notes)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);

    insPL.run(
      'PL-2026-4401',
      '2026-08-12',
      'INV-2026-8801',
      'Horizon Agri Export Ltd',
      'Global Traders LLC',
      1040,
      28000.00,
      28450.00,
      56.8,
      'MSC ALTAIR / 2401E',
      'Completed',
      'Palletized and shrink-wrapped export packing.'
    );

    const pl1 = db.prepare('SELECT id FROM packing_lists WHERE packing_list_no = ?').get('PL-2026-4401');
    const insPLItem = db.prepare(`
      INSERT INTO packing_list_items 
      (packing_list_id, package_no, package_type, item_name, qty_per_package, total_qty, net_wt_kg, gross_wt_kg, measurement_cbm)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);

    insPLItem.run(pl1.id, 'CTN 001-1000', 'Carton', 'Basmati Rice 1121 Steam (25kg Bags)', 1, 1000, 25000.00, 25350.00, 48.0);
    insPLItem.run(pl1.id, 'CTN 1001-1040', 'Carton', 'Whole Green Cardamom 8mm (10kg Bags)', 1, 40, 3000.00, 3100.00, 8.8);
  }

  // 11. Ensure AFRIASIA GLOBAL LOGISTICS clearing agent exists in ledgers
  const afriasiaCheck = db.prepare('SELECT id FROM account_ledgers WHERE name LIKE ?').get('%AFRIASIA GLOBAL LOGISTICS%');
  if (!afriasiaCheck) {
    try {
      db.prepare(`
        INSERT INTO account_ledgers 
        (group_name, name, address, country, importer_tax_code, contact_person, contact_no, email, opening_balance, closing_balance)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `).run(
        'Shipping Agents',
        'AFRIASIA GLOBAL LOGISTICS LTD',
        'P.O BOX 16589 – 80100, MOMBASA',
        'KENYA',
        'P051239840Z',
        'Operations Manager',
        '+254 711 000 888',
        'operations@afriasiaglobal.co.ke',
        0,
        0
      );
    } catch (e) {}
  }

  // 12. Seed Authority Letter Shipping Line Templates
  const templateCount = db.prepare('SELECT COUNT(*) as count FROM authority_letter_templates').get().count;
  if (templateCount === 0) {
    const insTemplate = db.prepare(`
      INSERT INTO authority_letter_templates 
      (carrier_key, carrier_name, recipient_header, salutation, subject_template, body_template, indemnity_clause, signatory_closing, signatory_title, notes)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);

    // 1. Maersk Line (Requested Exact Format)
    insTemplate.run(
      'maersk',
      'Maersk Line',
      'THE IMPORTS MANAGER\nMAERSKLINE\n{{DISCHARGE_PORT_CITY}},{{DISCHARGE_COUNTRY}}',
      'DearSir/Madam.',
      'RE: AUTHORITY LETTER FOR MBL: {{BL_NO}} // {{CONTAINERS_LINE}} // {{CONTAINERS_SUMMARY}}',
      "This is to confirm that AFRIASIA GLOBAL LOGISTICS LTD'of P.O BOX 16589 – 80100\nis the appointed clearing Agent for our shipment through the port of {{DISCHARGE_PORT_NAME}}Up toDestination.\nWe hereby agree to indemnify you, your agents fully against any delay which may occur during clearance & transportation.\nWe therefore request your kind assistance that our clearing agent may need to have the shipment cleared and delivered to our warehouse in time.\nWe thank you in advance for your usual cooperation.",
      'We hereby agree to indemnify you, your agents fully against any delay which may occur during clearance & transportation.',
      'Yours Faithfully,',
      'MANAGER/DIRECTOR',
      'Official Maersk Line Mombasa authority letter format with appointed clearing agent and indemnity clause'
    );

    // 2. Mediterranean Shipping Company (MSC)
    insTemplate.run(
      'msc',
      'Mediterranean Shipping Company (MSC)',
      'REF: B/L NO: {{BL_NO}}\nDATE: {{LETTER_DATE}}\nTo:\nMSC Mediterranean Shipping Company S.A.\nc/o Ocean Freight (EA) LTD\nMSC Plaza, Moi Avenue, Mombasa, Kenya.',
      'Dear Sirs,',
      'Re: Authorisation to agents, B/L NO: {{BL_NO}}',
      'We write to inform you that this company has appointed {{CLEARING_AGENT_NAME}} to act as our agents, and that we have authorised them to act on our behalf in effecting delivery of consignments that we have shipped with MSC Mediterranean Shipping Company S.A. (“MSC”).\n\nThe purpose of this letter is to clarify the terms on which we have granted authority to {{CLEARING_AGENT_NAME}}:\n\n1.\tWe expressly authorise {{CLEARING_AGENT_NAME}} to request delivery from MSC of goods consigned or endorsed to {{CONSIGNEE_NAME}} under original bills of lading, and consigned to {{CONSIGNEE_NAME}} under Bill of lading / sea waybills no: {{BL_NO}}\n\n2.\tWe expressly authorise MSC to release our goods to {{CLEARING_AGENT_NAME}} upon presentation of an original bill of lading, or identification against a sea waybill of lading, unless we have given prior notice to the contrary to MSC in writing.\n\n3.\tIn consideration of MSC complying with our above request, we hereby agree to indemnify MSC and Ocean Freight (EA) LTD, their respective servants and agents and to hold all of you harmless in respect of any liability, loss, damage or expenses of whatsoever nature which any of them may sustain by reason of delivering the cargo in accordance with our request.\n\n4.\tNothing in this letter operates to relieve MSC of any of its obligations or liabilities under the contract of carriage.\n\n5.\tThe validity of this letter of authority will cease twelve (12) months from the date of this letter, after which time the authorisation shall be deemed to have expired. Within that 12-month period, we reserve the right to cancel this authorisation at any time by notification to MSC in writing.\n\nIf you have any queries, please do not hesitate to contact us.',
      'In consideration of MSC complying with our above request, we hereby agree to indemnify MSC and Ocean Freight (EA) LTD, their respective servants and agents and to hold all of you harmless.',
      'Yours faithfully,',
      '( MR. ALI ) {{CONSIGNEE_NAME}}\n[ {{CONSIGNEE_ADDRESS}}\n{{CONSIGNEE_COUNTRY}} ]',
      'Official MSC Mediterranean Shipping Company Mombasa Agency Authority Letter Format'
    );

    // 3. CMA CGM Group
    insTemplate.run(
      'cmacgm',
      'CMA CGM Group',
      "LETTER OF AUTHORITY\nFrom: {{CONSIGNEE_NAME}} {{CONSIGNEE_ADDRESS}} {{CONSIGNEE_COUNTRY}}\nTo: CMA CGM SA, 4 Quai d'Arenc - 13002 Marseille, France (“the Carrier”, \"You\", \"Your\")\nB/L Number: {{BL_NO}}\nImporter Code: {{CONSIGNEE_TAX_CODE}}",
      'Dear Sirs,',
      '',
      'We expressly authorize the company {{CLEARING_AGENT_NAME}} to take delivery of goods for our account including (but not limited to) customs handling and more generally to request delivery from the Carrier of goods consigned or endorsed to Us under original bills of lading, and/or consigned to Us under sea waybills including requesting release of any delivery order to the Authorized Party. The Authorised Party is authorised to sign all related documentation and agreements in Our name and/or on Our behalf and hereby request the Carrier to act in accordance therewith.\n\nWe hereby irrevocably and unconditionally undertake to indemnify and hold the Carrier, its underwriters, subsidiaries, agencies, sub-agencies, sub-contractors, Master and vessel(s) carrying goods under the original bills of lading or sea waybills endorsed or consigned to Us, all their directors and employees harmless in respect of any claim, liability, loss or damage of whatsoever nature (including fines, penalties, legal fees and expenses) which they may sustain arising out of or in connection with complying with Our instructions and undertake that we shall not make any claim, nor issue any proceedings, for wrongful or improper delivery of goods.\n\nWe expressly declare that Carrier shall be entitled to collect all freights, fees and charges (including without limitation demurrage, detention and storage charges) with regard to any of Our goods consignments from the Authorized Party; notwithstanding the foregoing, We are and remain primarily liable for all such freights, fees and charges towards the Carrier.\n\nWe hereby agree that this letter of authority shall be governed by and construed in accordance with the laws of France and that any dispute which may arise out of or in connection with this letter of authority be submitted to the exclusive jurisdiction of the commercial court of Marseille, France. Notwithstanding the foregoing, We agree that proceedings may be instituted against any person liable hereunder in the courts having jurisdiction in the place where any person liable hereunder has its registered office.\n\nWe confirm having read and accept to be bound by the terms and conditions of the CMA CGM bill of lading which are located on the CMA CGM Web site at the following address: http://www.cma-cgm.com/products-services/shipping-guide/bl-clauses.',
      'We hereby irrevocably and unconditionally undertake to indemnify and hold the Carrier, its underwriters, subsidiaries, agencies, sub-agencies, sub-contractors, Master and vessel(s) harmless.',
      'Best regards,',
      '[ DIRECTOR ]\n[ {{CONSIGNEE_NAME}} ]\n[ IMRAN ]\n[ {{CMA_DATE}} ]',
      'Official CMA CGM Marseille & Global Agency Letter of Authority Format'
    );

    // 4. Hapag-Lloyd
    insTemplate.run(
      'hapag',
      'Hapag-Lloyd AG',
      'REF: B/L NO: {{BL_NO}}\nDATE: {{LETTER_DATE}}\nTo:\nHapag-Lloyd AG\n{{DISCHARGE_PORT_CITY}}, {{DISCHARGE_COUNTRY}}',
      'Dear Sirs,',
      'Re: Authorisation to agents, B/L NO: {{BL_NO}}',
      'We write to inform you that this company has appointed {{CLEARING_AGENT_NAME}} to act as our agents, and that we have authorised them to act on our behalf in effecting delivery of consignments that we have shipped with Hapag-Lloyd AG (“Hapag-Lloyd”).\n\nThe purpose of this letter is to clarify the terms on which we have granted authority to {{CLEARING_AGENT_NAME}}:\n\n1.\tWe expressly authorise {{CLEARING_AGENT_NAME}} to request delivery from Hapag-Lloyd of goods consigned or endorsed to {{CONSIGNEE_NAME}} under original bills of lading, and consigned to {{CONSIGNEE_NAME}} under Bill of lading / sea waybills no: {{BL_NO}}\n\n2.\tWe expressly authorise Hapag-Lloyd to release our goods to {{CLEARING_AGENT_NAME}} upon presentation of an original bill of lading, or identification against a sea waybill of lading, unless we have given prior notice to the contrary to Hapag-Lloyd in writing.\n\n3.\tIn consideration of Hapag-Lloyd complying with our above request, we hereby agree to indemnify Hapag-Lloyd, its servants and agents and to hold all of you harmless in respect of any liability, loss, damage or expenses of whatsoever nature which any of them may sustain by reason of delivering the cargo in accordance with our request.\n\n4.\tNothing in this letter operates to relieve Hapag-Lloyd of any of its obligations or liabilities under the contract of carriage.\n\n5.\tThe validity of this letter of authority will cease twelve (12) months from the date of this letter, after which time the authorisation shall be deemed to have expired. Within that 12-month period, we reserve the right to cancel this authorisation at any time by notification to Hapag-Lloyd in writing.\n\nIf you have any queries, please do not hesitate to contact us.',
      'In consideration of Hapag-Lloyd complying with our above request, we hereby agree to indemnify Hapag-Lloyd, its servants and agents and to hold all of you harmless.',
      'Yours faithfully,',
      '( MR. ALI ) {{CONSIGNEE_NAME}}\n[ {{CONSIGNEE_ADDRESS}}\n{{CONSIGNEE_COUNTRY}} ]',
      'Official Hapag-Lloyd AG agency authority letter format'
    );

    // 5. COSCO Shipping Lines
    insTemplate.run(
      'cosco',
      'COSCO Shipping Lines',
      'THE IMPORTS MANAGER\nCOSCO SHIPPING LINES\n{{DISCHARGE_PORT_CITY}},{{DISCHARGE_COUNTRY}}',
      'DearSir/Madam.',
      'RE: AUTHORITY LETTER FOR MBL: {{BL_NO}} // {{CONTAINERS_LINE}} // {{CONTAINERS_SUMMARY}}',
      "This is to confirm that AFRIASIA GLOBAL LOGISTICS LTD'of P.O BOX 16589 – 80100\nis the appointed clearing Agent for our shipment through the port of {{DISCHARGE_PORT_NAME}}Up toDestination.\nWe hereby agree to indemnify you, your agents fully against any delay which may occur during clearance & transportation.\nWe therefore request your kind assistance that our clearing agent may need to have the shipment cleared and delivered to our warehouse in time.\nWe thank you in advance for your usual cooperation.",
      'We hereby agree to indemnify you, your agents fully against any delay which may occur during clearance & transportation.',
      'Yours Faithfully,',
      'MANAGER/DIRECTOR',
      'Official COSCO Shipping Authority Letter Format'
    );

    // 6. Ocean Network Express (ONE)
    insTemplate.run(
      'one',
      'Ocean Network Express (ONE)',
      'THE IMPORTS MANAGER\nOCEAN NETWORK EXPRESS (ONE)\n{{DISCHARGE_PORT_CITY}},{{DISCHARGE_COUNTRY}}',
      'DearSir/Madam.',
      'RE: AUTHORITY LETTER FOR MBL: {{BL_NO}} // {{CONTAINERS_LINE}} // {{CONTAINERS_SUMMARY}}',
      "This is to confirm that AFRIASIA GLOBAL LOGISTICS LTD'of P.O BOX 16589 – 80100\nis the appointed clearing Agent for our shipment through the port of {{DISCHARGE_PORT_NAME}}Up toDestination.\nWe hereby agree to indemnify you, your agents fully against any delay which may occur during clearance & transportation.\nWe therefore request your kind assistance that our clearing agent may need to have the shipment cleared and delivered to our warehouse in time.\nWe thank you in advance for your usual cooperation.",
      'We hereby agree to indemnify you, your agents fully against any delay which may occur during clearance & transportation.',
      'Yours Faithfully,',
      'MANAGER/DIRECTOR',
      'Ocean Network Express DO Authority Template'
    );

    // 7. Evergreen Marine
    insTemplate.run(
      'evergreen',
      'Evergreen Marine Corporation',
      'THE IMPORTS MANAGER\nEVERGREEN LINE\n{{DISCHARGE_PORT_CITY}},{{DISCHARGE_COUNTRY}}',
      'DearSir/Madam.',
      'RE: AUTHORITY LETTER FOR MBL: {{BL_NO}} // {{CONTAINERS_LINE}} // {{CONTAINERS_SUMMARY}}',
      "This is to confirm that AFRIASIA GLOBAL LOGISTICS LTD'of P.O BOX 16589 – 80100\nis the appointed clearing Agent for our shipment through the port of {{DISCHARGE_PORT_NAME}}Up toDestination.\nWe hereby agree to indemnify you, your agents fully against any delay which may occur during clearance & transportation.\nWe therefore request your kind assistance that our clearing agent may need to have the shipment cleared and delivered to our warehouse in time.\nWe thank you in advance for your usual cooperation.",
      'We hereby agree to indemnify you, your agents fully against any delay which may occur during clearance & transportation.',
      'Yours Faithfully,',
      'MANAGER/DIRECTOR',
      'Evergreen Marine Authority Template'
    );

    // 8. WEC Lines (Uganda) Ltd
    insTemplate.run(
      'wec',
      'WEC Lines (Uganda) Ltd',
      'The Country Manager,\nWEC Lines (Uganda) Ltd,\nKampala,\nUganda.',
      'Dear Sir,',
      'RE: AUTHORISATION TO CLEAR MBL: -{{BL_NO}} CONTAINER: {{CONTAINERS_LINE}} AT {{DISCHARGE_PORT_CITY}}',
      "We hereby authorize {{CLEARING_AGENT_NAME}} 'of {{CLEARING_AGENT_ADDRESS}} as our appointed clearing Agent to pick the Delivery Order from WEC Lines and clear out our cargo from {{DISCHARGE_PORT_NAME}}. By virtue of this letter , I undertake to return the empty container(s) in good , sound, condition as released to us by Kenya Port Authority and that in case of damages , loss etc of same , to compensate you to the extent of the damage or for its full value.\n\nWe also hereby agree to indemnify you, your servants and agents and to hold all of you harmless in respect of any liability, loss or damage of whatsoever nature which you may sustain by reason of delivering the goods to our appointed clearing agent in accordance with our request.\n\nIn the event of any proceedings being commenced against you or any of your servants or agents in connection with the delivery of the goods as aforesaid , we agree to provide you or them from time to time with sufficient funds to defend the same.\n\nThanking you in advance.",
      'We also hereby agree to indemnify you, your servants and agents and to hold all of you harmless in respect of any liability.',
      'Yours',
      'MANAGER/DIRECTOR',
      'Official WEC Lines Uganda authority to clear cargo at Mombasa template'
    );

    // 9. Generic / Standard Carrier Format
    insTemplate.run(
      'generic',
      'Standard Carrier Format',
      'THE IMPORTS MANAGER\n{{SHIPPING_LINE_NAME}}\n{{DISCHARGE_PORT_CITY}},{{DISCHARGE_COUNTRY}}',
      'DearSir/Madam.',
      'RE: AUTHORITY LETTER FOR MBL: {{BL_NO}} // {{CONTAINERS_LINE}} // {{CONTAINERS_SUMMARY}}',
      "This is to confirm that AFRIASIA GLOBAL LOGISTICS LTD'of P.O BOX 16589 – 80100\nis the appointed clearing Agent for our shipment through the port of {{DISCHARGE_PORT_NAME}}Up toDestination.\nWe hereby agree to indemnify you, your agents fully against any delay which may occur during clearance & transportation.\nWe therefore request your kind assistance that our clearing agent may need to have the shipment cleared and delivered to our warehouse in time.\nWe thank you in advance for your usual cooperation.",
      'We hereby agree to indemnify you, your agents fully against any delay which may occur during clearance & transportation.',
      'Yours Faithfully,',
      'MANAGER/DIRECTOR',
      'Universal Ocean Freight Authority Letter Template'
    );
  } else {
    // Update existing MSC, CMA CGM, and WEC Lines templates with latest formats
    try {
      db.prepare(`
        UPDATE authority_letter_templates 
        SET recipient_header = ?,
            salutation = ?,
            subject_template = ?,
            body_template = ?,
            signatory_closing = ?,
            signatory_title = ?
        WHERE carrier_key = 'msc'
      `).run(
        'REF: B/L NO: {{BL_NO}}\nDATE: {{LETTER_DATE}}\nTo:\nMSC Mediterranean Shipping Company S.A.\nc/o Ocean Freight (EA) LTD\nMSC Plaza, Moi Avenue, Mombasa, Kenya.',
        'Dear Sirs,',
        'Re: Authorisation to agents, B/L NO: {{BL_NO}}',
        'We write to inform you that this company has appointed {{CLEARING_AGENT_NAME}} to act as our agents, and that we have authorised them to act on our behalf in effecting delivery of consignments that we have shipped with MSC Mediterranean Shipping Company S.A. (“MSC”).\n\nThe purpose of this letter is to clarify the terms on which we have granted authority to {{CLEARING_AGENT_NAME}}:\n\n1.\tWe expressly authorise {{CLEARING_AGENT_NAME}} to request delivery from MSC of goods consigned or endorsed to {{CONSIGNEE_NAME}} under original bills of lading, and consigned to {{CONSIGNEE_NAME}} under Bill of lading / sea waybills no: {{BL_NO}}\n\n2.\tWe expressly authorise MSC to release our goods to {{CLEARING_AGENT_NAME}} upon presentation of an original bill of lading, or identification against a sea waybill of lading, unless we have given prior notice to the contrary to MSC in writing.\n\n3.\tIn consideration of MSC complying with our above request, we hereby agree to indemnify MSC and Ocean Freight (EA) LTD, their respective servants and agents and to hold all of you harmless in respect of any liability, loss, damage or expenses of whatsoever nature which any of them may sustain by reason of delivering the cargo in accordance with our request.\n\n4.\tNothing in this letter operates to relieve MSC of any of its obligations or liabilities under the contract of carriage.\n\n5.\tThe validity of this letter of authority will cease twelve (12) months from the date of this letter, after which time the authorisation shall be deemed to have expired. Within that 12-month period, we reserve the right to cancel this authorisation at any time by notification to MSC in writing.\n\nIf you have any queries, please do not hesitate to contact us.',
        'Yours faithfully,',
        '( MR. ALI ) {{CONSIGNEE_NAME}}\n[ {{CONSIGNEE_ADDRESS}}\n{{CONSIGNEE_COUNTRY}} ]'
      );

      db.prepare(`
        UPDATE authority_letter_templates 
        SET recipient_header = ?,
            salutation = ?,
            subject_template = ?,
            body_template = ?,
            signatory_closing = ?,
            signatory_title = ?
        WHERE carrier_key = 'cmacgm'
      `).run(
        "LETTER OF AUTHORITY\nFrom: {{CONSIGNEE_NAME}} {{CONSIGNEE_ADDRESS}} {{CONSIGNEE_COUNTRY}}\nTo: CMA CGM SA, 4 Quai d'Arenc - 13002 Marseille, France (“the Carrier”, \"You\", \"Your\")\nB/L Number: {{BL_NO}}\nImporter Code: {{CONSIGNEE_TAX_CODE}}",
        'Dear Sirs,',
        '',
        'We expressly authorize the company {{CLEARING_AGENT_NAME}} to take delivery of goods for our account including (but not limited to) customs handling and more generally to request delivery from the Carrier of goods consigned or endorsed to Us under original bills of lading, and/or consigned to Us under sea waybills including requesting release of any delivery order to the Authorized Party. The Authorised Party is authorised to sign all related documentation and agreements in Our name and/or on Our behalf and hereby request the Carrier to act in accordance therewith.\n\nWe hereby irrevocably and unconditionally undertake to indemnify and hold the Carrier, its underwriters, subsidiaries, agencies, sub-agencies, sub-contractors, Master and vessel(s) carrying goods under the original bills of lading or sea waybills endorsed or consigned to Us, all their directors and employees harmless in respect of any claim, liability, loss or damage of whatsoever nature (including fines, penalties, legal fees and expenses) which they may sustain arising out of or in connection with complying with Our instructions and undertake that we shall not make any claim, nor issue any proceedings, for wrongful or improper delivery of goods.\n\nWe expressly declare that Carrier shall be entitled to collect all freights, fees and charges (including without limitation demurrage, detention and storage charges) with regard to any of Our goods consignments from the Authorized Party; notwithstanding the foregoing, We are and remain primarily liable for all such freights, fees and charges towards the Carrier.\n\nWe hereby agree that this letter of authority shall be governed by and construed in accordance with the laws of France and that any dispute which may arise out of or in connection with this letter of authority be submitted to the exclusive jurisdiction of the commercial court of Marseille, France. Notwithstanding the foregoing, We agree that proceedings may be instituted against any person liable hereunder in the courts having jurisdiction in the place where any person liable hereunder has its registered office.\n\nWe confirm having read and accept to be bound by the terms and conditions of the CMA CGM bill of lading which are located on the CMA CGM Web site at the following address: http://www.cma-cgm.com/products-services/shipping-guide/bl-clauses.',
        'Best regards,',
        '[ DIRECTOR ]\n[ {{CONSIGNEE_NAME}} ]\n[ IMRAN ]\n[ {{CMA_DATE}} ]'
      );

      const wecExists = db.prepare("SELECT id FROM authority_letter_templates WHERE carrier_key = 'wec'").get();
      if (!wecExists) {
        db.prepare(`
          INSERT INTO authority_letter_templates 
          (carrier_key, carrier_name, recipient_header, salutation, subject_template, body_template, indemnity_clause, signatory_closing, signatory_title, notes)
          VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        `).run(
          'wec',
          'WEC Lines (Uganda) Ltd',
          'The Country Manager,\nWEC Lines (Uganda) Ltd,\nKampala,\nUganda.',
          'Dear Sir,',
          'RE: AUTHORISATION TO CLEAR MBL: -{{BL_NO}} CONTAINER: {{CONTAINERS_LINE}} AT {{DISCHARGE_PORT_CITY}}',
          "We hereby authorize {{CLEARING_AGENT_NAME}} 'of {{CLEARING_AGENT_ADDRESS}} as our appointed clearing Agent to pick the Delivery Order from WEC Lines and clear out our cargo from {{DISCHARGE_PORT_NAME}}. By virtue of this letter , I undertake to return the empty container(s) in good , sound, condition as released to us by Kenya Port Authority and that in case of damages , loss etc of same , to compensate you to the extent of the damage or for its full value.\n\nWe also hereby agree to indemnify you, your servants and agents and to hold all of you harmless in respect of any liability, loss or damage of whatsoever nature which you may sustain by reason of delivering the goods to our appointed clearing agent in accordance with our request.\n\nIn the event of any proceedings being commenced against you or any of your servants or agents in connection with the delivery of the goods as aforesaid , we agree to provide you or them from time to time with sufficient funds to defend the same.\n\nThanking you in advance.",
          'We also hereby agree to indemnify you, your servants and agents and to hold all of you harmless in respect of any liability.',
          'Yours',
          'MANAGER/DIRECTOR',
          'Official WEC Lines Uganda authority to clear cargo at Mombasa template'
        );
      } else {
        db.prepare(`
          UPDATE authority_letter_templates 
          SET recipient_header = ?,
              salutation = ?,
              subject_template = ?,
              body_template = ?,
              signatory_closing = ?,
              signatory_title = ?
          WHERE carrier_key = 'wec'
        `).run(
          'The Country Manager,\nWEC Lines (Uganda) Ltd,\nKampala,\nUganda.',
          'Dear Sir,',
          'RE: AUTHORISATION TO CLEAR MBL: -{{BL_NO}} CONTAINER: {{CONTAINERS_LINE}} AT {{DISCHARGE_PORT_CITY}}',
          "We hereby authorize {{CLEARING_AGENT_NAME}} 'of {{CLEARING_AGENT_ADDRESS}} as our appointed clearing Agent to pick the Delivery Order from WEC Lines and clear out our cargo from {{DISCHARGE_PORT_NAME}}. By virtue of this letter , I undertake to return the empty container(s) in good , sound, condition as released to us by Kenya Port Authority and that in case of damages , loss etc of same , to compensate you to the extent of the damage or for its full value.\n\nWe also hereby agree to indemnify you, your servants and agents and to hold all of you harmless in respect of any liability, loss or damage of whatsoever nature which you may sustain by reason of delivering the goods to our appointed clearing agent in accordance with our request.\n\nIn the event of any proceedings being commenced against you or any of your servants or agents in connection with the delivery of the goods as aforesaid , we agree to provide you or them from time to time with sufficient funds to defend the same.\n\nThanking you in advance.",
          'Yours',
          'MANAGER/DIRECTOR'
        );
      }

      db.prepare(`
        UPDATE authority_letter_templates 
        SET recipient_header = ?,
            salutation = ?,
            subject_template = ?,
            body_template = ?,
            signatory_closing = ?,
            signatory_title = ?
        WHERE carrier_key = 'hapag'
      `).run(
        'REF: B/L NO: {{BL_NO}}\nDATE: {{LETTER_DATE}}\nTo:\nHapag-Lloyd AG\n{{DISCHARGE_PORT_CITY}}, {{DISCHARGE_COUNTRY}}',
        'Dear Sirs,',
        'Re: Authorisation to agents, B/L NO: {{BL_NO}}',
        'We write to inform you that this company has appointed {{CLEARING_AGENT_NAME}} to act as our agents, and that we have authorised them to act on our behalf in effecting delivery of consignments that we have shipped with Hapag-Lloyd AG (“Hapag-Lloyd”).\n\nThe purpose of this letter is to clarify the terms on which we have granted authority to {{CLEARING_AGENT_NAME}}:\n\n1.\tWe expressly authorise {{CLEARING_AGENT_NAME}} to request delivery from Hapag-Lloyd of goods consigned or endorsed to {{CONSIGNEE_NAME}} under original bills of lading, and consigned to {{CONSIGNEE_NAME}} under Bill of lading / sea waybills no: {{BL_NO}}\n\n2.\tWe expressly authorise Hapag-Lloyd to release our goods to {{CLEARING_AGENT_NAME}} upon presentation of an original bill of lading, or identification against a sea waybill of lading, unless we have given prior notice to the contrary to Hapag-Lloyd in writing.\n\n3.\tIn consideration of Hapag-Lloyd complying with our above request, we hereby agree to indemnify Hapag-Lloyd, its servants and agents and to hold all of you harmless in respect of any liability, loss, damage or expenses of whatsoever nature which any of them may sustain by reason of delivering the cargo in accordance with our request.\n\n4.\tNothing in this letter operates to relieve Hapag-Lloyd of any of its obligations or liabilities under the contract of carriage.\n\n5.\tThe validity of this letter of authority will cease twelve (12) months from the date of this letter, after which time the authorisation shall be deemed to have expired. Within that 12-month period, we reserve the right to cancel this authorisation at any time by notification to Hapag-Lloyd in writing.\n\nIf you have any queries, please do not hesitate to contact us.',
        'Yours faithfully,',
        '( MR. ALI ) {{CONSIGNEE_NAME}}\n[ {{CONSIGNEE_ADDRESS}}\n{{CONSIGNEE_COUNTRY}} ]'
      );

      // Update all rest carriers (cosco, one, evergreen, generic) to Maersk format
      const maerskBody = "This is to confirm that AFRIASIA GLOBAL LOGISTICS LTD'of P.O BOX 16589 – 80100\nis the appointed clearing Agent for our shipment through the port of {{DISCHARGE_PORT_NAME}}Up toDestination.\nWe hereby agree to indemnify you, your agents fully against any delay which may occur during clearance & transportation.\nWe therefore request your kind assistance that our clearing agent may need to have the shipment cleared and delivered to our warehouse in time.\nWe thank you in advance for your usual cooperation.";
      const maerskSubject = 'RE: AUTHORITY LETTER FOR MBL: {{BL_NO}} // {{CONTAINERS_LINE}} // {{CONTAINERS_SUMMARY}}';
      const maerskSalutation = 'DearSir/Madam.';
      const maerskClosing = 'Yours Faithfully,';
      const maerskTitle = 'MANAGER/DIRECTOR';

      db.prepare(`
        UPDATE authority_letter_templates 
        SET recipient_header = 'THE IMPORTS MANAGER\nCOSCO SHIPPING LINES\n{{DISCHARGE_PORT_CITY}},{{DISCHARGE_COUNTRY}}',
            salutation = ?,
            subject_template = ?,
            body_template = ?,
            signatory_closing = ?,
            signatory_title = ?
        WHERE carrier_key = 'cosco'
      `).run(maerskSalutation, maerskSubject, maerskBody, maerskClosing, maerskTitle);

      db.prepare(`
        UPDATE authority_letter_templates 
        SET recipient_header = 'THE IMPORTS MANAGER\nOCEAN NETWORK EXPRESS (ONE)\n{{DISCHARGE_PORT_CITY}},{{DISCHARGE_COUNTRY}}',
            salutation = ?,
            subject_template = ?,
            body_template = ?,
            signatory_closing = ?,
            signatory_title = ?
        WHERE carrier_key = 'one'
      `).run(maerskSalutation, maerskSubject, maerskBody, maerskClosing, maerskTitle);

      db.prepare(`
        UPDATE authority_letter_templates 
        SET recipient_header = 'THE IMPORTS MANAGER\nEVERGREEN LINE\n{{DISCHARGE_PORT_CITY}},{{DISCHARGE_COUNTRY}}',
            salutation = ?,
            subject_template = ?,
            body_template = ?,
            signatory_closing = ?,
            signatory_title = ?
        WHERE carrier_key = 'evergreen'
      `).run(maerskSalutation, maerskSubject, maerskBody, maerskClosing, maerskTitle);

      db.prepare(`
        UPDATE authority_letter_templates 
        SET recipient_header = 'THE IMPORTS MANAGER\n{{SHIPPING_LINE_NAME}}\n{{DISCHARGE_PORT_CITY}},{{DISCHARGE_COUNTRY}}',
            salutation = ?,
            subject_template = ?,
            body_template = ?,
            signatory_closing = ?,
            signatory_title = ?
        WHERE carrier_key = 'generic'
      `).run(maerskSalutation, maerskSubject, maerskBody, maerskClosing, maerskTitle);
    } catch (e) {}

    // Migrations for Packing Lists: bl_no on packing_lists and container_no, brand_name, hs_code, unit on packing_list_items
    try { db.prepare('ALTER TABLE packing_lists ADD COLUMN bl_no TEXT').run(); } catch (e) {}
    try { db.prepare('ALTER TABLE packing_list_items ADD COLUMN container_no TEXT').run(); } catch (e) {}
    try { db.prepare('ALTER TABLE packing_list_items ADD COLUMN brand_name TEXT').run(); } catch (e) {}
    try { db.prepare('ALTER TABLE packing_list_items ADD COLUMN hs_code TEXT').run(); } catch (e) {}
    try { db.prepare('ALTER TABLE packing_list_items ADD COLUMN unit TEXT DEFAULT "BAGS"').run(); } catch (e) {}
  }
}

initDatabase();

module.exports = db;
