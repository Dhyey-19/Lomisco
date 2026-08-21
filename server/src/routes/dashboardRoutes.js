const express = require('express');
const router = express.Router();
const dashboardController = require('../controllers/dashboardController');
const { authMiddleware } = require('../middleware/authMiddleware');

router.get('/stats', authMiddleware, dashboardController.getDashboardStats);
router.get('/projects', authMiddleware, dashboardController.getProjects);
router.post('/projects', authMiddleware, dashboardController.createProject);
router.get('/activities', authMiddleware, dashboardController.getActivities);
router.get('/notifications', authMiddleware, dashboardController.getNotifications);
router.put('/notifications/:id/read', authMiddleware, dashboardController.markNotificationRead);

module.exports = router;
