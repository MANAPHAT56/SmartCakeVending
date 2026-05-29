import { prisma } from '../lib/prisma.js';

// ─── List ──────────────────────────────────────────────────

export async function listNotifications({ type, unreadOnly, includeResolved }) {
  const where = {};

  if (type)                       where.type   = type;
  if (unreadOnly === 'true')      where.isRead = false;
  if (includeResolved !== 'true') where.resolvedAt = null;

  return prisma.notification.findMany({
    where,
    orderBy: { createdAt: 'desc' },
    include: {
      machine: { select: { id: true, name: true, location: true } },
      _count:  { select: { items: true } },
    },
  });
}

// ─── Get one ───────────────────────────────────────────────

export async function getNotificationById(id) {
  return prisma.notification.findUnique({
    where: { id: Number(id) },
    include: {
      machine: { select: { id: true, name: true, location: true } },
      items: true,
    },
  });
}

// ─── Mark read ─────────────────────────────────────────────

export async function markNotificationRead(id) {
  const exists = await prisma.notification.findUnique({
    where: { id: Number(id) },
  });

  if (!exists) return null;

  return prisma.notification.update({
    where: { id: Number(id) },
    data:  { isRead: true },
  });
}

// ─── Mark all read ─────────────────────────────────────────

export async function markAllNotificationsRead({ type }) {
  const where = { isRead: false, resolvedAt: null };
  if (type) where.type = type;

  return prisma.notification.updateMany({
    where,
    data: { isRead: true },
  });
}
export async function resolveNotificationById(id) {
  return prisma.notification.update({
    where: { id: Number(id) },
    data:  { resolvedAt: new Date() },
  });
}