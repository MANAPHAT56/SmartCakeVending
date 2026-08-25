import { Prisma } from '@prisma/client';

import { prisma } from '../lib/prisma.js';
import { broadcastAdminEvent } from '../routes/machineStream.js';

const SLOT_NOTIFICATION_TYPES = new Set(['OUT_OF_STOCK']);

function activeDedupKey(machineId, type) {
  return `${Number(machineId)}:${type}`;
}

function toSlotNumber(slotNumber) {
  const parsed = Number(slotNumber);
  return Number.isInteger(parsed) && parsed > 0 ? parsed : null;
}

function buildTitle(type, machineName) {
  if (type === 'OUT_OF_STOCK') return `สินค้าหมด - ${machineName}`;
  if (type === 'OFFLINE') return `ตู้ขาดการติดต่อ - ${machineName}`;
  return `เครื่องขัดข้อง - ${machineName}`;
}

function buildMessage(type, machineName, activeCount, slotNumber = null) {
  if (type === 'OUT_OF_STOCK') {
    return `ตู้ ${machineName} มีสินค้า ${activeCount} ช่องที่ยังหมดสต็อก`;
  }

  return `ตู้ ${machineName} รายงานข้อผิดพลาด`;
}

function createHttpError(message, statusCode = 400) {
  const err = new Error(message);
  err.statusCode = statusCode;
  return err;
}

async function getMachineName(machineId, tx = prisma) {
  const machine = await tx.machine.findUnique({
    where: { id: Number(machineId) },
    select: { name: true },
  });
  return machine?.name ?? `#${machineId}`;
}

function notificationInclude() {
  return {
    machine: { select: { id: true, name: true, location: true } },
    items: {
      orderBy: [{ status: 'asc' }, { slotNumber: 'asc' }, { createdAt: 'asc' }],
      include: {
        acknowledgedBy: { select: { id: true, email: true } },
      },
    },
    activities: { orderBy: { createdAt: 'asc' } },
  };
}

function summarizeItems(items = []) {
  const active = items.filter((item) => item.status === 'ACTIVE');
  return {
    totalItemCount: items.length,
    activeItemCount: active.length,
    resolvedItemCount: items.length - active.length,
  };
}

async function broadcastNotification(notification, { eventKind, slotNumber = null, shouldAlert = false } = {}) {
  const summary = summarizeItems(notification.items);
  await broadcastAdminEvent({
    type: 'notification.updated',
    eventKind,
    shouldAlert,
    slotNumber,
    notification: {
      id: notification.id,
      type: notification.type,
      machineId: notification.machineId,
      title: notification.title,
      message: notification.message,
      isRead: notification.isRead,
      resolvedAt: notification.resolvedAt,
      createdAt: notification.createdAt,
      updatedAt: notification.updatedAt,
      machine: notification.machine,
      items: notification.items ?? [],
      activities: notification.activities ?? [],
      count: summary.activeItemCount,
      ...summary,
    },
  });
}

async function broadcastStockUpdates(machineId, slots = []) {
  for (const slot of slots) {
    await broadcastAdminEvent({
      type: 'stock_update',
      machineId,
      slotNumber: slot.slotNumber,
      slotId: slot.id,
      stock: slot.stockQuantity,
    });
  }
}

async function findActiveNotification(machineId, type, tx = prisma) {
  return tx.notification.findFirst({
    where: {
      machineId: Number(machineId),
      type,
      resolvedAt: null,
    },
    include: notificationInclude(),
    orderBy: { createdAt: 'desc' },
  });
}

async function fetchNotification(id, tx = prisma) {
  return tx.notification.findUnique({
    where: { id: Number(id) },
    include: notificationInclude(),
  });
}

async function createSlotNotification(tx, { machineId, type, slotNumber, productId, productName, detail }) {
  const machineName = await getMachineName(machineId, tx);
  return tx.notification.create({
    data: {
      type,
      machineId: Number(machineId),
      activeDedupKey: activeDedupKey(machineId, type),
      title: buildTitle(type, machineName),
      message: buildMessage(type, machineName, 1, slotNumber),
      items: {
        create: {
          slotNumber,
          status: 'ACTIVE',
          productId: productId ?? null,
          productName: productName ?? null,
          detail: detail ?? null,
        },
      },
      activities: {
        create: {
          action: 'TRIGGERED',
          slotNumber,
          detail: detail ?? `${type} detected`,
        },
      },
    },
    include: notificationInclude(),
  });
}

async function addOrReactivateSlotItem(tx, notification, { type, slotNumber, productId, productName, detail }) {
  const matchingItems = notification.items.filter((item) => item.slotNumber === slotNumber);
  const activeItem = matchingItems.find((item) => item.status === 'ACTIVE');

  await tx.notificationActivity.create({
    data: {
      notificationId: notification.id,
      action: 'TRIGGERED',
      slotNumber,
      detail: detail ?? `${type} detected`,
    },
  });

  if (activeItem) {
    return { changedActiveSet: false };
  }

  const resolvedItem = matchingItems.find((item) => item.status === 'RESOLVED');
  if (resolvedItem) {
    await tx.notificationItem.update({
      where: { id: resolvedItem.id },
      data: {
        status: 'ACTIVE',
        acknowledgedAt: null,
        resolvedAt: null,
        productId: productId ?? resolvedItem.productId,
        productName: productName ?? resolvedItem.productName,
        detail: detail ?? resolvedItem.detail,
      },
    });
    return { changedActiveSet: true };
  }

  await tx.notificationItem.create({
    data: {
      notificationId: notification.id,
      slotNumber,
      status: 'ACTIVE',
      productId: productId ?? null,
      productName: productName ?? null,
      detail: detail ?? null,
    },
  });
  return { changedActiveSet: true };
}

async function refreshNotificationMessage(tx, notificationId, type, machineId, slotNumber = null) {
  const machineName = await getMachineName(machineId, tx);
  const activeCount = await tx.notificationItem.count({
    where: { notificationId, status: 'ACTIVE' },
  });

  return tx.notification.update({
    where: { id: notificationId },
    data: {
      message: buildMessage(type, machineName, activeCount, slotNumber),
    },
    include: notificationInclude(),
  });
}

async function refreshSlotNotificationReadState(tx, notificationId) {
  const pendingAckCount = await tx.notificationItem.count({
    where: {
      notificationId,
      status: 'ACTIVE',
      acknowledgedAt: null,
    },
  });

  return tx.notification.update({
    where: { id: notificationId },
    data: { isRead: pendingAckCount === 0 },
    include: notificationInclude(),
  });
}

export async function upsertSlotNotification({ machineId, type, slotNumber, productId, productName, detail }) {
  if (!SLOT_NOTIFICATION_TYPES.has(type)) {
    throw new Error(`Unsupported slot notification type: ${type}`);
  }

  const parsedMachineId = Number(machineId);
  const parsedSlotNumber = toSlotNumber(slotNumber);
  if (!parsedSlotNumber) return null;

  const machine = await prisma.machine.findUnique({
    where: { id: parsedMachineId },
    select: { status: true, isDeleted: true },
  });

  if (!machine || machine.isDeleted || machine.status === 'INACTIVE' || machine.status === 'MAINTENANCE') {
    return null;
  }

  try {
    const result = await prisma.$transaction(async (tx) => {
      const existing = await findActiveNotification(parsedMachineId, type, tx);

      if (!existing) {
        const created = await createSlotNotification(tx, {
          machineId: parsedMachineId,
          type,
          slotNumber: parsedSlotNumber,
          productId,
          productName,
          detail,
        });
        return { notification: created, eventKind: 'item.triggered', shouldAlert: true };
      }

      const { changedActiveSet } = await addOrReactivateSlotItem(tx, existing, {
        type,
        slotNumber: parsedSlotNumber,
        productId,
        productName,
        detail,
      });
      const updated = await refreshNotificationMessage(tx, existing.id, type, parsedMachineId, parsedSlotNumber);
      const notification = changedActiveSet
        ? await tx.notification.update({
            where: { id: updated.id },
            data: { isRead: false },
            include: notificationInclude(),
          })
        : updated;
      return {
        notification,
        eventKind: changedActiveSet ? 'item.triggered' : 'item.activity',
        shouldAlert: changedActiveSet,
      };
    });

    await broadcastNotification(result.notification, {
      eventKind: result.eventKind,
      slotNumber: parsedSlotNumber,
      shouldAlert: result.shouldAlert,
    });
    return result.notification;
  } catch (err) {
    if (err instanceof Prisma.PrismaClientKnownRequestError && err.code === 'P2002') {
      const existing = await findActiveNotification(parsedMachineId, type);
      if (!existing) throw err;
      return upsertSlotNotification({ machineId, type, slotNumber, productId, productName, detail });
    }
    throw err;
  }
}

export async function handleOutOfStock({ machineId, slotNumber, productId, productName }) {
  return upsertSlotNotification({
    machineId,
    type: 'OUT_OF_STOCK',
    slotNumber,
    productId,
    productName,
    detail: 'Stock reached zero',
  });
}


export async function handleMachineError({ machineId, errorMessage }) {
  const parsedMachineId = Number(machineId);

  const machine = await prisma.machine.findUnique({
    where: { id: parsedMachineId },
    select: { status: true, name: true, isDeleted: true },
  });

  if (!machine || machine.isDeleted || machine.status === 'INACTIVE' || machine.status === 'MAINTENANCE') {
    return null;
  }

  const machineName = machine.name;
  const existing = await findActiveNotification(parsedMachineId, 'ERROR');

  if (existing) {
    const updated = await prisma.notification.update({
      where: { id: existing.id },
      data: {
        message: errorMessage ?? existing.message,
        updatedAt: new Date(),
      },
      include: notificationInclude(),
    });
    await broadcastNotification(updated, { eventKind: 'notification.updated', shouldAlert: false });
    return updated;
  }

  const created = await prisma.notification.create({
    data: {
      type: 'ERROR',
      machineId: parsedMachineId,
      activeDedupKey: activeDedupKey(parsedMachineId, 'ERROR'),
      title: buildTitle('ERROR', machineName),
      message: errorMessage ?? buildMessage('ERROR', machineName, 0),
    },
    include: notificationInclude(),
  });

  await broadcastNotification(created, { eventKind: 'notification.created', shouldAlert: true });
  return created;
}

export async function handleMachineOffline({ machineId }) {
  const parsedMachineId = Number(machineId);
  const machineName = await getMachineName(parsedMachineId);
  const existing = await findActiveNotification(parsedMachineId, 'OFFLINE');

  if (existing) {
    const updated = await prisma.notification.update({
      where: { id: existing.id },
      data: {
        updatedAt: new Date(),
      },
      include: notificationInclude(),
    });
    return updated;
  }

  const created = await prisma.notification.create({
    data: {
      type: 'OFFLINE',
      machineId: parsedMachineId,
      activeDedupKey: activeDedupKey(parsedMachineId, 'OFFLINE'),
      title: `ตู้ขาดการติดต่อ - ${machineName}`,
      message: `ตู้ ${machineName} ขาดการติดต่อ (Offline) เนื่องจากไม่มีการส่งข้อมูลเครือข่ายเกินเวลาที่กำหนด`,
    },
    include: notificationInclude(),
  });

  await broadcastNotification(created, { eventKind: 'notification.created', shouldAlert: true });
  return created;
}

export async function resolveSlotNotificationItem(machineId, type, slotNumber) {
  const parsedMachineId = Number(machineId);
  const parsedSlotNumber = toSlotNumber(slotNumber);

  if (!parsedSlotNumber) return null;

  const result = await prisma.$transaction(async (tx) => {
    const notification = await findActiveNotification(parsedMachineId, type, tx);
    if (!notification) return null;

    const activeItems = notification.items.filter((item) => item.status === 'ACTIVE');
    const target = activeItems.find((item) => item.slotNumber === parsedSlotNumber);

    await tx.notificationActivity.create({
      data: {
        notificationId: notification.id,
        action: 'RESOLVED',
        slotNumber: parsedSlotNumber,
        detail: `${type} cleared`,
      },
    });

    if (!target) {
      return {
        notification: await fetchNotification(notification.id, tx),
        fullyResolved: false,
      };
    }

    await tx.notificationItem.update({
      where: { id: target.id },
      data: {
        status: 'RESOLVED',
        resolvedAt: new Date(),
      },
    });

    const remainingActive = await tx.notificationItem.count({
      where: {
        notificationId: notification.id,
        status: 'ACTIVE',
      },
    });

    if (remainingActive === 0) {
      await tx.notification.update({
        where: { id: notification.id },
        data: {
          resolvedAt: new Date(),
          activeDedupKey: null,
          isRead: true,
        },
      });
    } else {
      await refreshNotificationMessage(tx, notification.id, type, parsedMachineId, parsedSlotNumber);
      await refreshSlotNotificationReadState(tx, notification.id);
    }

    return {
      notification: await fetchNotification(notification.id, tx),
      fullyResolved: remainingActive === 0,
    };
  });

  if (!result?.notification) return null;

  await broadcastNotification(result.notification, {
    eventKind: result.fullyResolved ? 'notification.resolved' : 'item.resolved',
    slotNumber: parsedSlotNumber,
    shouldAlert: false,
  });

  if (result.fullyResolved) {
    await broadcastAdminEvent({
      type: 'notification.resolved',
      notificationId: result.notification.id,
      machineId: parsedMachineId,
      notifType: type,
    });
  }

  return result.notification;
}

async function acknowledgeOutOfStockItems(notificationId, { itemIds = null, userId = null } = {}) {
  const parsedNotificationId = Number(notificationId);
  if (!Number.isInteger(parsedNotificationId)) return null;

  const result = await prisma.$transaction(async (tx) => {
    const notification = await tx.notification.findUnique({
      where: { id: parsedNotificationId },
      include: notificationInclude(),
    });

    if (!notification || notification.type !== 'OUT_OF_STOCK' || notification.resolvedAt) {
      return null;
    }

    const allowedIds = itemIds ? new Set(itemIds.map(Number)) : null;
    const targets = notification.items.filter((item) =>
      item.status === 'ACTIVE' &&
      !item.acknowledgedAt &&
      (!allowedIds || allowedIds.has(item.id)),
    );

    if (allowedIds && targets.length === 0) return null;

    const now = new Date();
    for (const item of targets) {
      await tx.notificationItem.update({
        where: { id: item.id },
        data: {
          acknowledgedAt: now,
          acknowledgedById: userId ? Number(userId) : null,
        },
      });

      await tx.notificationActivity.create({
        data: {
          notificationId: parsedNotificationId,
          action: 'ACKNOWLEDGED',
          slotNumber: item.slotNumber,
          detail: `Admin acknowledged OUT_OF_STOCK item ${item.id}`,
        },
      });
    }

    return refreshSlotNotificationReadState(tx, parsedNotificationId);
  });

  if (!result) return null;

  await broadcastNotification(result, {
    eventKind: 'item.acknowledged',
    shouldAlert: false,
  });

  return result;
}

export async function acknowledgeOutOfStockItemById(notificationId, itemId, userId = null) {
  const parsedItemId = Number(itemId);
  if (!Number.isInteger(parsedItemId)) return null;
  return acknowledgeOutOfStockItems(notificationId, { itemIds: [parsedItemId], userId });
}

export async function acknowledgeAllOutOfStockItems(notificationId, userId = null) {
  return acknowledgeOutOfStockItems(notificationId, { userId });
}

async function completeOutOfStockItems(notificationId, { itemIds = null, userId = null, confirmRestock = false } = {}) {
  const parsedNotificationId = Number(notificationId);
  if (!Number.isInteger(parsedNotificationId)) return null;
  if (!confirmRestock) {
    const err = new Error('Confirm restock is required');
    err.statusCode = 400;
    throw err;
  }

  const result = await prisma.$transaction(async (tx) => {
    const notification = await tx.notification.findUnique({
      where: { id: parsedNotificationId },
      include: notificationInclude(),
    });

    if (!notification || notification.type !== 'OUT_OF_STOCK' || notification.resolvedAt) {
      return null;
    }

    const allowedIds = itemIds ? new Set(itemIds.map(Number)) : null;
    const activeTargets = notification.items.filter((item) =>
      item.status === 'ACTIVE' &&
      (!allowedIds || allowedIds.has(item.id)),
    );

    if (allowedIds && activeTargets.length === 0) return null;

    const pendingAckTargets = activeTargets.filter((item) => !item.acknowledgedAt);
    if (pendingAckTargets.length > 0) {
      throw createHttpError('กรุณารับทราบรายการสินค้าหมดก่อนกดเสร็จสิ้น', 409);
    }

    const now = new Date();
    const touchedSlots = [];

    for (const item of activeTargets) {
      if (item.slotNumber) {
        await tx.slot.updateMany({
          where: {
            machineId: notification.machineId,
            slotNumber: item.slotNumber,
            stockQuantity: { lt: 1 },
          },
          data: { stockQuantity: 1 },
        });

        const slot = await tx.slot.findUnique({
          where: {
            machineId_slotNumber: {
              machineId: notification.machineId,
              slotNumber: item.slotNumber,
            },
          },
          select: { id: true, slotNumber: true, stockQuantity: true },
        });
        if (slot) touchedSlots.push(slot);
      }

      await tx.notificationItem.update({
        where: { id: item.id },
        data: {
          status: 'RESOLVED',
          acknowledgedAt: item.acknowledgedAt ?? now,
          acknowledgedById: item.acknowledgedById ?? (userId ? Number(userId) : null),
          resolvedAt: now,
        },
      });

      await tx.notificationActivity.create({
        data: {
          notificationId: parsedNotificationId,
          action: 'RESOLVED',
          slotNumber: item.slotNumber,
          detail: `Admin confirmed restock and completed OUT_OF_STOCK item ${item.id}`,
        },
      });
    }

    const remainingActive = await tx.notificationItem.count({
      where: {
        notificationId: parsedNotificationId,
        status: 'ACTIVE',
      },
    });

    if (remainingActive === 0) {
      await tx.notification.update({
        where: { id: parsedNotificationId },
        data: {
          resolvedAt: now,
          activeDedupKey: null,
          isRead: true,
        },
      });
    } else {
      await refreshNotificationMessage(tx, parsedNotificationId, 'OUT_OF_STOCK', notification.machineId);
      await refreshSlotNotificationReadState(tx, parsedNotificationId);
    }

    return {
      notification: await fetchNotification(parsedNotificationId, tx),
      fullyResolved: remainingActive === 0,
      touchedSlots,
    };
  });

  if (!result?.notification) return null;

  await broadcastStockUpdates(result.notification.machineId, result.touchedSlots);
  await broadcastNotification(result.notification, {
    eventKind: result.fullyResolved ? 'notification.resolved' : 'item.completed',
    shouldAlert: false,
  });

  if (result.fullyResolved) {
    await broadcastAdminEvent({
      type: 'notification.resolved',
      notificationId: result.notification.id,
      machineId: result.notification.machineId,
      notifType: 'OUT_OF_STOCK',
    });
  }

  return result.notification;
}

export async function completeOutOfStockItemById(notificationId, itemId, { userId = null, confirmRestock = false } = {}) {
  const parsedItemId = Number(itemId);
  if (!Number.isInteger(parsedItemId)) return null;
  return completeOutOfStockItems(notificationId, {
    itemIds: [parsedItemId],
    userId,
    confirmRestock,
  });
}

export async function completeAllOutOfStockItems(notificationId, { userId = null, confirmRestock = false } = {}) {
  return completeOutOfStockItems(notificationId, {
    userId,
    confirmRestock,
  });
}

export async function resolveMachineError(machineId) {
  const parsedMachineId = Number(machineId);
  const notification = await findActiveNotification(parsedMachineId, 'ERROR');
  if (!notification) return null;

  const updated = await prisma.notification.update({
    where: { id: notification.id },
    data: {
      resolvedAt: new Date(),
      activeDedupKey: null,
    },
    include: notificationInclude(),
  });

  await broadcastAdminEvent({
    type: 'notification.resolved',
    notificationId: updated.id,
    machineId: parsedMachineId,
    notifType: 'ERROR',
  });
  return updated;
}

export async function resolveOfflineNotification(machineId) {
  const parsedMachineId = Number(machineId);
  const notification = await findActiveNotification(parsedMachineId, 'OFFLINE');
  if (!notification) return null;

  const updated = await prisma.notification.update({
    where: { id: notification.id },
    data: {
      resolvedAt: new Date(),
      activeDedupKey: null,
    },
    include: notificationInclude(),
  });

  await broadcastNotification(updated, { eventKind: 'notification.resolved', shouldAlert: false });
  await broadcastAdminEvent({
    type: 'notification.resolved',
    notificationId: updated.id,
    machineId: parsedMachineId,
    notifType: 'OFFLINE',
  });
  return updated;
}

export async function forceResolveNotificationById(id) {
  const notificationId = Number(id);
  const existing = await fetchNotification(notificationId);
  if (!existing) return null;

  const now = new Date();
  const updated = await prisma.$transaction(async (tx) => {
    await tx.notificationItem.updateMany({
      where: { notificationId, status: 'ACTIVE' },
      data: {
        status: 'RESOLVED',
        resolvedAt: now,
      },
    });

    await tx.notificationActivity.create({
      data: {
        notificationId,
        action: 'FORCE_RESOLVED',
        detail: 'Admin force resolved notification',
      },
    });

    return tx.notification.update({
      where: { id: notificationId },
      data: {
        resolvedAt: now,
        activeDedupKey: null,
        isRead: true,
      },
      include: notificationInclude(),
    });
  });

  await broadcastNotification(updated, {
    eventKind: 'notification.force_resolved',
    shouldAlert: false,
  });
  await broadcastAdminEvent({
    type: 'notification.resolved',
    notificationId: updated.id,
    machineId: updated.machineId,
    notifType: updated.type,
  });

  return {
    updated,
    unresolvedItems: existing.items
      .filter((item) => item.status === 'ACTIVE')
      .map((item) => ({ id: item.id, slotNumber: item.slotNumber })),
  };
}
