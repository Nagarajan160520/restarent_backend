const express = require('express');
const router = express.Router();
const {
  getDashboardStats,
  getMonthlyReport,
  getYearlyReport,
} = require('../controllers/dashboardController');
const { protect, admin } = require('../middleware/auth');

router.get('/stats', protect, admin, getDashboardStats);
router.get('/monthly-report', protect, admin, getMonthlyReport);
router.get('/yearly-report', protect, admin, getYearlyReport);

module.exports = router;