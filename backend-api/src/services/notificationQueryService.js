import { prisma } from '../lib/prisma.js';

// ─── List (Paginated) ──────────────────────────────────────

export async function listNotifications({ type, unreadOnly, includeResolved, searchQuery, page = 1, limit = 20 }) {
  const where = {};

  if (type && type !== 'ALL')       where.type   = type;
  if (unreadOnly === 'true')        where.isRead = false;
  if (includeResolved !== 'true')   where.resolvedAt = null;

  // ค้นหาข้อความจาก title, message หรือชื่อตู้ (ถ้ามี)
  if (searchQuery) {
    where.OR = [
      { title: { contains: searchQuery } },
      { message: { contains: searchQuery } },
      { machine: { is: { name: { contains: searchQuery } } } }
    ];
  }

  const skip = (Number(page) - 1) * Number(limit);
  const take = Number(limit);

  // ใช้ Transaction ยิง count และดึง data พร้อมกัน
 const [total, data] = await prisma.$transaction([ // ✅ แก้เป็น prisma.$transaction
    prisma.notification.count({ where }),
    prisma.notification.findMany({
      where,
      skip,
      take,
      orderBy: { createdAt: 'desc' },
      include: {
        machine: { select: { id: true, name: true, location: true } },
        items:   { orderBy: [{ status: 'asc' }, { slotNumber: 'asc' }, { createdAt: 'asc' }] },
        _count:  { select: { items: true } },
      },
    })
  ]);

  return {
    data,
    meta: {
      total,
      page: Number(page),
      limit: take,
      totalPages: Math.ceil(total / take)
    }
  };
}

// ─── Get one ───────────────────────────────────────────────

export async function getNotificationById(id) {
  return prisma.notification.findUnique({
    where: { id: Number(id) },
    include: {
      machine: { select: { id: true, name: true, location: true } },
      items: { orderBy: [{ status: 'asc' }, { slotNumber: 'asc' }, { createdAt: 'asc' }] },
      activities: { orderBy: { createdAt: 'asc' } },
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
  if (type && type !== 'ALL') where.type = type;

  return prisma.notification.updateMany({
    where,
    data: { isRead: true },
  });
}

