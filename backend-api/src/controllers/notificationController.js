import * as notificationQueryService from '../services/notificationQueryService.js';

// GET /api/admin/notifications
export async function listNotifications(req, res, next) {
  try {
    const { type, unreadOnly, includeResolved } = req.query;

    const notifications = await notificationQueryService.listNotifications({
      type,
      unreadOnly,
      includeResolved,
    });

    res.json({ success: true, data: notifications });
  } catch (err) {
    next(err);
  }
}

// GET /api/admin/notifications/:id
export async function getNotification(req, res, next) {
  try {
    const notification = await notificationQueryService.getNotificationById(
      req.params.id,
    );

    if (!notification) {
      return res.status(404).json({ success: false, message: 'Not found' });
    }

    res.json({ success: true, data: notification });
  } catch (err) {
    next(err);
  }
}
// PATCH /api/notifications/:id/resolve
export async function resolveNotif(req, res, next) {
  try {
    const updated = await notificationQueryService.resolveNotificationById(req.params.id);

    if (!updated) {
      return res.status(404).json({ success: false, message: 'Not found' });
    }

    res.json({ success: true, data: updated });
  } catch (err) {
    next(err);
  }
}
// PATCH /api/admin/notifications/:id/read
export async function markRead(req, res, next) {
  try {
    const updated = await notificationQueryService.markNotificationRead(
      req.params.id,
    );

    if (!updated) {
      return res.status(404).json({ success: false, message: 'Not found' });
    }

    res.json({ success: true, data: updated });
  } catch (err) {
    next(err);
  }
}

// PATCH /api/admin/notifications/read-all
export async function markAllRead(req, res, next) {
  try {
    const { type } = req.query;

    const result = await notificationQueryService.markAllNotificationsRead({
      type,
    });

    res.json({ success: true, count: result.count });
  } catch (err) {
    next(err);
  }
}