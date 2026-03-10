const mongoose = require('mongoose');

const notificationSchema = new mongoose.Schema({
  title: {
    type: String,
    required: [true, 'Please add a title'],
    trim: true,
    maxlength: [100, 'Title cannot be more than 100 characters'],
  },
  message: {
    type: String,
    required: [true, 'Please add a message'],
    maxlength: [500, 'Message cannot be more than 500 characters'],
  },
  type: {
    type: String,
    required: true,
    enum: ['info', 'success', 'warning', 'promotion'],
    default: 'info',
  },
  targetAudience: {
    type: String,
    required: true,
    enum: ['all', 'users', 'admins'],
    default: 'all',
  },
  isActive: {
    type: Boolean,
    default: true,
  },
  image: {
    type: String,
  },
  link: {
    type: String,
  },
  createdAt: {
    type: Date,
    default: Date.now,
  },
  expiresAt: {
    type: Date,
  },
});

// Index for expired notifications
notificationSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });

module.exports = mongoose.model('Notification', notificationSchema);