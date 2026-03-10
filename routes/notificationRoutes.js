const express = require('express');
const router = express.Router();
const {
  createNotification,
  getAllNotifications,
  getActiveNotifications,
  getNotificationById,
  updateNotification,
  deleteNotification,
} = require('../controllers/notificationController');
const { protect, admin } = require('../middleware/auth');

router.get('/active', getActiveNotifications);
router.route('/')
  .post(protect, admin, createNotification)
  .get(protect, admin, getAllNotifications);

router.route('/:id')
  .get(protect, admin, getNotificationById)
  .put(protect, admin, updateNotification)
  .delete(protect, admin, deleteNotification);

module.exports = router;