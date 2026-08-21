# ⚡ Lomisco — Freight, Logistics & Export-Import ERP Platform

Lomisco is a full-stack local web software built with **React (Vite)**, **Node.js & Express**, and **Local SQLite Database**. It features authentication with persistent Remember Me, a collapsible drawer navigation system, responsive modern Light Mode UI, and a complete suite of Master Tables with Bill of Lading management and CSV/XLSX bulk import/export.

---

## 🌟 Key Features

### 1. 🔐 Authentication & Session Management
- **Signup**: Real-time password strength meter, matching password validation, and terms agreement.
- **Login**: Username/Email, show/hide password toggle, and **"Remember Me on this device"** switch:
  - **Persistent (Checked)**: 30-day session stored in `localStorage` for auto-login across browser restarts.
  - **Single Session (Unchecked)**: Session stored in `sessionStorage` (cleared when the browser tab closes).
- **1-Click Auto Fill**: Instant sign-in with default demo admin (`admin` / `password123`).

### 2. 📊 Collapsible Drawer Navigation & Dashboard
- **Sidebar Drawer**: Collapsible desktop rail (260px / 78px) + off-canvas slide-out drawer on mobile viewports (`<= 768px`) with backdrop blur.
- **Top Navbar**: Global search, notifications bell with unread indicator and "Mark as Read", user profile menu.
- **Dynamic Dashboard**: Time-based greeting (*Good morning/afternoon/evening*), 4 KPI Stat Cards, interactive SVG Traffic & Telemetry chart, active workspaces, and audit logs.
- **Pure Light Theme**: High-contrast, clean modern light palette with crisp typography and subtle elevations.

### 3. 📦 Master Tables & Relational Schema (Tables 1 – 8.1)
- **1. Account Ledger**: Party directory (Debtors, Creditors, Shipping Agents), address, tax code, opening & closing balances.
- **2. Account Group**: Group categorizations.
- **3. Shipping Line**: Ocean carriers directory (MSC, Maersk, CMA CGM, Hapag-Lloyd, etc.).
- **4. Port Country**: Seaports directory linked with countries.
- **5. Brand**: Product brand classifications.
- **6. Item Master**: Products, packings, brand association, and unit rates.
- **7. Container**: ISO container specifications (20DV, 40HC, 20RF, etc.).
- **8. Bill of Lading (B/L)**: Export/import freight header with vessel, voyage, ports, shipper, and consignee.
- **8.1 BL Containers**: Multi-row child table linked 1-to-Many with Bill of Lading (Container No, ISO Type, Package Qty, Net Weight, Gross Weight with live auto-sum calculation).

### 4. 📥 Universal CSV & Excel (XLSX) Bulk Import & Export
- Drag-and-drop file upload for `.xlsx`, `.xls`, and `.csv`.
- 1-click **"Download Sample Template"** with pre-configured headers and sample rows for all tables.
- **Live Preview Table**: Inspect parsed rows before committing to SQLite.
- **Export**: Export any table's data to Excel (`.xlsx`) or CSV.

---

## 🛠️ Tech Stack

- **Frontend**: React 18/19, Vite, Lucide Icons, Vanilla CSS Design System, XLSX.js
- **Backend**: Node.js, Express, JWT, bcryptjs, CORS, XLSX.js
- **Database**: Local SQLite via Node's native `node:sqlite` (`server/data/lomisco.db`)

---

## 🚀 Quick Start

### 1. Clone the repository
```bash
git clone https://github.com/Dhyey-19/Lomisco.git
cd Lomisco
```

### 2. Install all dependencies
```bash
npm run install:all
```

### 3. Run the development servers
```bash
npm run dev
```

- **Frontend**: [http://localhost:5173](http://localhost:5173)
- **Backend API**: [http://localhost:5000/api/health](http://localhost:5000/api/health)
- **Default Demo Admin**: `admin` / `password123`

---

## 📁 Repository Structure

```
Lomisco/
├── .gitignore               # Ignored node_modules, build outputs, and local DBs
├── README.md                # Project documentation
├── package.json             # Root monorepo scripts (concurrently)
├── client/                  # React + Vite Frontend
│   ├── public/              # Static assets & SVG favicon
│   ├── src/
│   │   ├── components/      # SidebarDrawer, Navbar, Modals, Tables, Charts
│   │   ├── context/         # AuthContext, ThemeContext, ToastContext
│   │   ├── pages/           # LoginPage, SignupPage, DashboardPage, MasterDataPage, etc.
│   │   ├── utils/           # CSV/XLSX parser, template generators, export
│   │   ├── App.jsx          # Root routing & layout
│   │   ├── index.css        # Pure Light Theme Design System
│   │   └── main.jsx
│   └── vite.config.js       # Vite config with API proxy to port 5000
└── server/                  # Express Backend
    ├── data/                # SQLite database folder (.gitkeep)
    ├── src/
    │   ├── controllers/     # authController, dashboardController, masterController
    │   ├── middleware/      # authMiddleware (JWT validation)
    │   ├── routes/          # authRoutes, dashboardRoutes, masterRoutes
    │   ├── db.js            # SQLite database schema & seed initialization
    │   └── index.js         # Express server entry point
```
