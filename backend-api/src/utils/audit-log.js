import { prisma } from '../lib/prisma.js';

// ─── Helpers ─────────────────────────────────────────────────────────────────

function buildChanges(before, after) {
  const changes = {};
  const allKeys = new Set([...Object.keys(before), ...Object.keys(after)]);

  for (const key of allKeys) {
    if (before[key] !== after[key]) {
      changes[key] = {
        from: before[key] ?? null,
        to: after[key] ?? null,
      };
    }
  }

  return changes;
}

// ─── Core (private) ──────────────────────────────────────────────────────────

async function writeLog({ userId, machineId, action, details, targetType, targetId, ipAddress, userAgent }) {
  try {
    return await prisma.adminLog.create({
      data: { userId, machineId, action, details, targetType, targetId, ipAddress, userAgent },
    });
  } catch (err) {
    console.error('[AdminLog] Failed to write log:', err);
  }
}

// ─── Public Functions ─────────────────────────────────────────────────────────

export async function logMachineStatusUpdated({ userId, machineId, before, after, ipAddress, userAgent }) {
  const changes = buildChanges(before, after);
  if (Object.keys(changes).length === 0) return;

  return writeLog({
    userId, machineId,
    action: 'MACHINE_STATUS_UPDATED',
    details: { machineId, changes },
    targetType: 'MACHINE',
    targetId: machineId,
    ipAddress, userAgent,
  });
}

export async function logSlotOpened({ userId, machineId, slotNumber, reason, commandId, ipAddress, userAgent }) {
  return writeLog({
    userId, machineId,
    action: 'SLOT_OPENED',
    details: { machineId, slotNumber, reason, ...(commandId ? { commandId } : {}) },
    targetType: 'SLOT',
    ipAddress, userAgent,
  });
}

export async function logSlotUpdated({ userId, machineId, slotNumber, before, after, ipAddress, userAgent }) {
  const changes = buildChanges(before, after);
  if (Object.keys(changes).length === 0) return;

  return writeLog({
    userId, machineId,
    action: 'SLOT_UPDATED',
    details: { machineId, slotNumber, changes },
    targetType: 'SLOT',
    ipAddress, userAgent,
  });
}

export async function logNotificationForceResolved({
  userId,
  machineId,
  notificationId,
  type,
  unresolvedItems,
  ipAddress,
  userAgent,
}) {
  return writeLog({
    userId,
    machineId,
    action: 'NOTIFICATION_FORCE_RESOLVED',
    details: {
      notificationId,
      type,
      unresolvedItems,
      reason: 'ADMIN_FORCE_RESOLVE',
    },
    targetType: 'NOTIFICATION',
    targetId: notificationId,
    ipAddress,
    userAgent,
  });
}

export async function logNotificationItemAcknowledged({
  userId,
  machineId,
  notificationId,
  itemId,
  slotNumber,
  productName,
  ipAddress,
  userAgent,
}) {
  return writeLog({
    userId,
    machineId,
    action: 'NOTIFICATION_ITEM_ACKNOWLEDGED',
    details: { notificationId, itemId, slotNumber, productName },
    targetType: 'NOTIFICATION_ITEM',
    targetId: itemId,
    ipAddress,
    userAgent,
  });
}

export async function logNotificationItemsAcknowledged({
  userId,
  machineId,
  notificationId,
  items,
  ipAddress,
  userAgent,
}) {
  return writeLog({
    userId,
    machineId,
    action: 'NOTIFICATION_ITEMS_ACKNOWLEDGED',
    details: { notificationId, items },
    targetType: 'NOTIFICATION',
    targetId: notificationId,
    ipAddress,
    userAgent,
  });
}

export async function logNotificationItemCompleted({
  userId,
  machineId,
  notificationId,
  itemId,
  slotNumber,
  productName,
  stockAfter,
  ipAddress,
  userAgent,
}) {
  return writeLog({
    userId,
    machineId,
    action: 'NOTIFICATION_ITEM_COMPLETED',
    details: { notificationId, itemId, slotNumber, productName, stockChange: { from: 0, to: stockAfter ?? 1 } },
    targetType: 'NOTIFICATION_ITEM',
    targetId: itemId,
    ipAddress,
    userAgent,
  });
}

export async function logNotificationItemsCompleted({
  userId,
  machineId,
  notificationId,
  items,
  ipAddress,
  userAgent,
}) {
  return writeLog({
    userId,
    machineId,
    action: 'NOTIFICATION_ITEMS_COMPLETED',
    details: { notificationId, items, stockChange: { from: 0, to: 1 } },
    targetType: 'NOTIFICATION',
    targetId: notificationId,
    ipAddress,
    userAgent,
  });
}

export async function logProductCreated({ userId, productId, name, price, ipAddress, userAgent }) {
  return writeLog({
    userId,
    action: 'PRODUCT_CREATED',
    details: { productId, name, price },
    targetType: 'PRODUCT',
    targetId: productId,
    ipAddress, userAgent,
  });
}

export async function logProductUpdated({ userId, productId, before, after, ipAddress, userAgent }) {
  const changes = buildChanges(before, after);
  if (Object.keys(changes).length === 0) return;

  return writeLog({
    userId,
    action: 'PRODUCT_UPDATED',
    details: { productId, changes },
    targetType: 'PRODUCT',
    targetId: productId,
    ipAddress, userAgent,
  });
}

export async function logProductDeleted({ userId, productId, name, price, ipAddress, userAgent }) {
  return writeLog({
    userId,
    action: 'PRODUCT_DELETED',
    details: { productId, name, price },
    targetType: 'PRODUCT',
    targetId: productId,
    ipAddress, userAgent,
  });
}

export async function logProductRestored({ userId, productId, name, price, ipAddress, userAgent }) {
  return writeLog({
    userId,
    action: 'PRODUCT_RESTORED',
    details: { productId, name, price },
    targetType: 'PRODUCT',
    targetId: productId,
    ipAddress, userAgent,
  });
}
