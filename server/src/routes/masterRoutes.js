const express = require('express');
const router = express.Router();
const masterController = require('../controllers/masterController');
const { authMiddleware } = require('../middleware/authMiddleware');

// Lookups for relational dropdowns
router.get('/lookups', authMiddleware, masterController.getLookups);

// Specialized Bill of Lading routes (Table 8 & 8.1)
router.get('/bl', authMiddleware, masterController.getBillsOfLading);
router.post('/bl', authMiddleware, masterController.createBillOfLading);
router.delete('/bl/:id', authMiddleware, masterController.deleteBillOfLading);

// Bulk Import for CSV/XLSX (for any master table)
router.post('/import/:tableKey', authMiddleware, masterController.bulkImport);

// Generic Master Table CRUD routes (Tables 1-7)
router.get('/:tableKey', authMiddleware, masterController.getRecords);
router.post('/:tableKey', authMiddleware, masterController.createRecord);
router.put('/:tableKey/:id', authMiddleware, masterController.updateRecord);
router.delete('/:tableKey/:id', authMiddleware, masterController.deleteRecord);

module.exports = router;
