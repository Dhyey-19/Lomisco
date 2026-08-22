const express = require('express');
const router = express.Router();
const multer = require('multer');
const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 25 * 1024 * 1024 } });
const masterController = require('../controllers/masterController');
const { authMiddleware } = require('../middleware/authMiddleware');

// Lookups for relational dropdowns
router.get('/lookups', authMiddleware, masterController.getLookups);

// Specialized Bill of Lading routes (Table 8 & 8.1)
router.get('/bl', authMiddleware, masterController.getBillsOfLading);
router.post('/bl', authMiddleware, masterController.createBillOfLading);
router.put('/bl/:id', authMiddleware, masterController.updateBillOfLading);
router.post('/bl/parse-pdf', authMiddleware, upload.single('file'), masterController.parseBillOfLadingPdfHandler);
router.delete('/bl/:id', authMiddleware, masterController.deleteBillOfLading);

// Commercial Invoices routes
router.get('/invoices', authMiddleware, masterController.getInvoices);
router.post('/invoices', authMiddleware, masterController.createInvoice);
router.put('/invoices/:id', authMiddleware, masterController.updateInvoice);
router.post('/invoice/parse-pdf', authMiddleware, upload.single('file'), masterController.parseInvoicePdfHandler);
router.delete('/invoices/:id', authMiddleware, masterController.deleteInvoice);

// Packing Lists routes
router.get('/packing_lists', authMiddleware, masterController.getPackingLists);
router.post('/packing_lists', authMiddleware, masterController.createPackingList);
router.put('/packing_lists/:id', authMiddleware, masterController.updatePackingList);
router.delete('/packing_lists/:id', authMiddleware, masterController.deletePackingList);

// Authority Letter Templates routes
router.get('/loa/templates', authMiddleware, masterController.getAuthorityLetterTemplates);
router.post('/loa/templates', authMiddleware, masterController.createAuthorityLetterTemplate);
router.put('/loa/templates/:id', authMiddleware, masterController.updateAuthorityLetterTemplate);

// Bulk Import for CSV/XLSX (for any master or transaction table)
router.post('/import/:tableKey', authMiddleware, masterController.bulkImport);

// Generic Master Table CRUD routes (Tables 1-7)
router.get('/:tableKey', authMiddleware, masterController.getRecords);
router.post('/:tableKey', authMiddleware, masterController.createRecord);
router.put('/:tableKey/:id', authMiddleware, masterController.updateRecord);
router.delete('/:tableKey/:id', authMiddleware, masterController.deleteRecord);

module.exports = router;
