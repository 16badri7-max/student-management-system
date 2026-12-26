const Notification = require('../models/Notification');

/**
 * @desc    Get notifications for logged-in user
 * @route   GET /api/notifications
 * @access  Private
 */
const getNotifications = async (req, res, next) => {
  try {
    const query =
      req.user.role === 'admin'
        ? {}
        : {
            $or: [
              { targetRole: 'all' },
              { targetRole: req.user.role },
              { recipient: req.user._id },
            ],
          };

    const notifications = await Notification.find(query)
      .populate('createdBy', 'name role')
      .sort({ createdAt: -1 })
      .limit(50)
      .lean();

    const userIdStr = String(req.user._id);
    const enriched = notifications.map((n) => ({
      ...n,
      isRead: Array.isArray(n.readBy) && n.readBy.some((id) => String(id) === userIdStr),
    }));

    res.json({ success: true, count: enriched.length, data: enriched });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Create a notification
 * @route   POST /api/notifications
 * @access  Admin, Faculty
 */
const createNotification = async (req, res, next) => {
  try {
    const { title, message, type, targetRole, recipient } = req.body;
    const notification = await Notification.create({
      title,
      message,
      type: type || 'info',
      targetRole: targetRole || 'all',
      recipient: recipient || null,
      createdBy: req.user._id,
    });

    const populated = await Notification.findById(notification._id).populate('createdBy', 'name role');
    res.status(201).json({ success: true, data: populated });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Mark notification as read
 * @route   PUT /api/notifications/:id/read
 * @access  Private
 */
const markAsRead = async (req, res, next) => {
  try {
    const notification = await Notification.findByIdAndUpdate(
      req.params.id,
      { $addToSet: { readBy: req.user._id } },
      { new: true }
    );

    if (!notification) {
      return res.status(404).json({ success: false, message: 'Notification not found' });
    }

    res.json({ success: true, data: notification });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Delete a notification
 * @route   DELETE /api/notifications/:id
 * @access  Admin
 */
const deleteNotification = async (req, res, next) => {
  try {
    const notification = await Notification.findByIdAndDelete(req.params.id);
    if (!notification) {
      return res.status(404).json({ success: false, message: 'Notification not found' });
    }
    res.json({ success: true, message: 'Notification deleted' });
  } catch (error) {
    next(error);
  }
};

module.exports = { getNotifications, createNotification, markAsRead, deleteNotification };
