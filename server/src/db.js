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

    -- 6. ItemMaster Master Table
    CREATE TABLE IF NOT EXISTS item_masters (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      item_name TEXT NOT NULL,
      packing TEXT,
      brand_name TEXT,
      rate REAL DEFAULT 0,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );

    -- 7. Container Master Table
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
      container_type TEXT NOT NULL,
      container_qty INTEGER DEFAULT 1,
      container_net_wt REAL DEFAULT 0,
      container_gross_wt REAL DEFAULT 0,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (bl_id) REFERENCES bill_of_ladings (id) ON DELETE CASCADE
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
    ['Sundry Debtors', 'Sundry Creditors', 'Shipping Agents', 'Freight Forwarders', 'Custom House Agents', 'Bank Accounts'].forEach(g => insGroup.run(g));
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
    insPort.run('Port of Nhava Sheva (JNPT)', 'India');
    insPort.run('Port of Mundra', 'India');
    insPort.run('Port of Jebel Ali', 'United Arab Emirates');
    insPort.run('Port of Singapore', 'Singapore');
    insPort.run('Port of Rotterdam', 'Netherlands');
    insPort.run('Port of Shanghai', 'China');
    insPort.run('Port of Los Angeles', 'United States');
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

    insLedger.run('Sundry Debtors', 'Global Traders LLC', 'Bay Square Tower 4, Business Bay', 'United Arab Emirates', 'AE1009841284', 'Ahmed Al-Maktoum', '+971 4 883 9120', 'ahmed@globaltraders.ae', 50000, 68500);
    insLedger.run('Sundry Creditors', 'Horizon Agri Export Ltd', 'Plot 42, Industrial Area, Gandhidham', 'India', '24AAACH1234F1Z8', 'Rajesh Sharma', '+91 98250 12345', 'exports@horizonagri.in', 120000, 85000);
    insLedger.run('Sundry Debtors', 'Pacific Rim Foods Corp', '789 Ocean Blvd, Long Beach, CA', 'United States', 'US95-4820194', 'David Miller', '+1 562 990 4100', 'dmiller@pacificrimfoods.com', 25000, 42000);
    insLedger.run('Shipping Agents', 'Apex Ocean Logistics', 'Marina South Pier #03-12', 'Singapore', 'SG201824901K', 'Grace Tan', '+65 6789 0123', 'operations@apexocean.sg', 0, 15000);
  }

  // 7. Item Masters
  const itemCount = db.prepare('SELECT COUNT(*) as count FROM item_masters').get().count;
  if (itemCount === 0) {
    const insItem = db.prepare(`
      INSERT INTO item_masters (item_name, packing, brand_name, rate)
      VALUES (?, ?, ?, ?)
    `);

    insItem.run('1121 Steam Basmati Rice', '25 Kg Non-Woven Bags', 'Lomisco Prime', 1450.00);
    insItem.run('Organic White Sesame Seeds 99/1', '50 Kg Paper Bags', 'Apex Global', 2200.00);
    insItem.run('Refined Cane Sugar ICUMSA 45', '50 Kg PP Bags with Liner', 'Royal Crown', 580.00);
    insItem.run('Cold Pressed Castor Oil Commercial', '200 Ltr HDPE Drums', 'Horizon Agro', 1850.00);
  }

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
      (bl_id, bl_no, container_no, container_type, container_qty, container_net_wt, container_gross_wt)
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `);

    insBLContainer.run(bl1.id, 'MSCU94820194', 'MSCU7123984', '20ft Standard Dry (20DV)', 1040, 26000.00, 26250.00);
    insBLContainer.run(bl1.id, 'MSCU94820194', 'MEDU8492015', '20ft Standard Dry (20DV)', 1040, 26000.00, 26250.00);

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
    insBLContainer.run(bl2.id, 'MAEU77239011', 'MSKU9012487', '40ft High Cube (40HC)', 2100, 52500.00, 53100.00);
  }
}

initDatabase();

module.exports = db;
