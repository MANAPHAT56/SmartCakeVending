import * as notificationQueryService from '../services/notificationQueryService.js';
import {
  acknowledgeAllOutOfStockItems,
  acknowledgeOutOfStockItemById,
  completeAllOutOfStockItems,
  completeOutOfStockItemById,
  forceResolveNotificationById,
} from '../services/notificationService.js';
import {
  logNotificationForceResolved,
  logNotificationItemAcknowledged,
  logNotificationItemCompleted,
  logNotificationItemsAcknowledged,
  logNotificationItemsCompleted,
} from '../utils/audit-log.js';

function itemSnapshot(item) {
  return {
    id: item.id,
    slotNumber: item.slotNumber,
    productName: item.productName,
  };
}

function findItem(notification, itemId) {
  return notification.items?.find((item) => item.id === Number(itemId));
}

function requestMeta(req) {
  return {
    ipAddress: req.ip,
    userAgent: req.headers['user-agent'],
  };
}

// GET /api/admin/notifications
export async function listNotifications(req, res, next) {
  try {
    const { type, unreadOnly, includeResolved, page, limit } = req.query;
    const searchQuery = req.query.searchQuery ?? req.query.search;

    const result = await notificationQueryService.listNotifications({
      type,
      unreadOnly,
      includeResolved,
      searchQuery,
      page,
      limit
    });

    // คืนค่ารูปแบบ { success: true, data: [...], meta: {...} }
    res.json({ success: true, ...result });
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
    const result = await forceResolveNotificationById(req.params.id);

    if (!result?.updated) {
      return res.status(404).json({ success: false, message: 'Not found' });
    }

    await logNotificationForceResolved({
      userId: req.user.id,
      machineId: result.updated.machineId,
      notificationId: result.updated.id,
      type: result.updated.type,
      unresolvedItems: result.unresolvedItems,
      ipAddress: req.ip,
      userAgent: req.headers['user-agent'],
    });

    res.json({ success: true, data: result.updated });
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

// PATCH /api/admin/notifications/:id/items/:itemId/read
export async function markOutOfStockItemRead(req, res, next) {
  try {
    const updated = await acknowledgeOutOfStockItemById(
      req.params.id,
      req.params.itemId,
      req.user.id,
    );

    if (!updated) {
      return res.status(404).json({ success: false, message: 'Not found' });
    }

    const item = findItem(updated, req.params.itemId);
    if (item) {
      await logNotificationItemAcknowledged({
        userId: req.user.id,
        machineId: updated.machineId,
        notificationId: updated.id,
        itemId: item.id,
        slotNumber: item.slotNumber,
        productName: item.productName,
        ...requestMeta(req),
      });
    }

    res.json({ success: true, data: updated });
  } catch (err) {
    next(err);
  }
}

// PATCH /api/admin/notifications/:id/items/read-all
export async function markAllOutOfStockItemsRead(req, res, next) {
  try {
    const updated = await acknowledgeAllOutOfStockItems(req.params.id, req.user.id);

    if (!updated) {
      return res.status(404).json({ success: false, message: 'Not found' });
    }

    await logNotificationItemsAcknowledged({
      userId: req.user.id,
      machineId: updated.machineId,
      notificationId: updated.id,
      items: updated.items
        ?.filter((item) => item.acknowledgedById === req.user.id)
        .map(itemSnapshot),
      ...requestMeta(req),
    });

    res.json({ success: true, data: updated });
  } catch (err) {
    next(err);
  }
}

// PATCH /api/admin/notifications/:id/items/:itemId/complete
export async function completeOutOfStockItem(req, res, next) {
  try {
    const updated = await completeOutOfStockItemById(req.params.id, req.params.itemId, {
      userId: req.user.id,
      confirmRestock: req.body?.confirmRestock === true,
    });

    if (!updated) {
      return res.status(404).json({ success: false, message: 'Not found' });
    }

    const item = findItem(updated, req.params.itemId);
    if (item) {
      await logNotificationItemCompleted({
        userId: req.user.id,
        machineId: updated.machineId,
        notificationId: updated.id,
        itemId: item.id,
        slotNumber: item.slotNumber,
        productName: item.productName,
        stockAfter: 1,
        ...requestMeta(req),
      });
    }

    res.json({ success: true, data: updated });
  } catch (err) {
    next(err);
  }
}

// PATCH /api/admin/notifications/:id/items/complete-all
export async function completeAllOutOfStockItemsController(req, res, next) {
  try {
    const updated = await completeAllOutOfStockItems(req.params.id, {
      userId: req.user.id,
      confirmRestock: req.body?.confirmRestock === true,
    });

    if (!updated) {
      return res.status(404).json({ success: false, message: 'Not found' });
    }

    await logNotificationItemsCompleted({
      userId: req.user.id,
      machineId: updated.machineId,
      notificationId: updated.id,
      items: updated.items
        ?.filter((item) => item.status === 'RESOLVED')
        .map(itemSnapshot),
      ...requestMeta(req),
    });

    res.json({ success: true, data: updated });
  } catch (err) {
    next(err);
  }
}
