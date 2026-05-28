import express from 'express';
import { prisma } from '../lib/prisma.js';

const router = express.Router();

// GET /api/admin/notifications?type=OUT_OF_STOCK&unreadOnly=true
router.get('/admin/notifications', async (req, res) => {
  const { type, unreadOnly } = req.query;

  const where = {};
  if (type)                     where.type    = type;
  if (unreadOnly === 'true')    where.isRead  = false;
  where.resolvedAt = null; // แสดงเฉพาะที่ยัง active

  const notifications = await prisma.notification.findMany({
    where,
    orderBy: { createdAt: 'desc' },
    include: {
      machine: { select: { id: true, name: true, location: true } },
      _count:  { select: { items: true } },
    },
  });

  res.json({ success: true, data: notifications });
});

// GET /api/admin/notifications/:id  — detail + items
router.get('/admin/notifications/:id', async (req, res) => {
  const notification = await prisma.notification.findUnique({
    where: { id: Number(req.params.id) },
    include: {
      machine: { select: { id: true, name: true, location: true } },
      items:   true,
    },
  });

  if (!notification) return res.status(404).json({ success: false, message: 'Not found' });
  res.json({ success: true, data: notification });
});

// PATCH /api/admin/notifications/:id/read
router.patch('/admin/notifications/:id/read', async (req, res) => {
  const updated = await prisma.notification.update({
    where: { id: Number(req.params.id) },
    data:  { isRead: true },
  });
  res.json({ success: true, data: updated });
});

export default router;