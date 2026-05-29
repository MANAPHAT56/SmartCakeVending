import express from 'express';
import { prisma } from '../lib/prisma.js';

const router = express.Router();

// GET /api/admin/notifications?type=OUT_OF_STOCK&unreadOnly=true&includeResolved=false
router.get('/admin/notifications', async (req, res) => {
  try {
    const { type, unreadOnly, includeResolved } = req.query;

    const where = {};
    if (type)                       where.type   = type;
    if (unreadOnly === 'true')      where.isRead = false;

    // ✅ default ซ่อน resolved, เปิดได้ด้วย ?includeResolved=true
    if (includeResolved !== 'true') where.resolvedAt = null;

    const notifications = await prisma.notification.findMany({
      where,
      orderBy: { createdAt: 'desc' },
      include: {
        machine: { select: { id: true, name: true, location: true } },
        _count:  { select: { items: true } },
      },
    });

    res.json({ success: true, data: notifications });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// GET /api/admin/notifications/:id
router.get('/admin/notifications/:id', async (req, res) => {
  try {
    const notification = await prisma.notification.findUnique({
      where: { id: Number(req.params.id) },
      include: {
        machine: { select: { id: true, name: true, location: true } },
        items: true,
      },
    });

    if (!notification) {
      return res.status(404).json({ success: false, message: 'Not found' });
    }

    res.json({ success: true, data: notification });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// PATCH /api/admin/notifications/:id/read
router.patch('/admin/notifications/:id/read', async (req, res) => {
  try {
    const id = Number(req.params.id);

    // ✅ ตรวจก่อนว่ามีอยู่จริง
    const exists = await prisma.notification.findUnique({ where: { id } });
    if (!exists) {
      return res.status(404).json({ success: false, message: 'Not found' });
    }

    const updated = await prisma.notification.update({
      where: { id },
      data:  { isRead: true },
    });

    res.json({ success: true, data: updated });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// ✅ PATCH /api/admin/notifications/read-all?type=OUT_OF_STOCK
router.patch('/admin/notifications/read-all', async (req, res) => {
  try {
    const { type } = req.query;

    const where = { isRead: false, resolvedAt: null };
    if (type) where.type = type;

    const result = await prisma.notification.updateMany({
      where,
      data: { isRead: true },
    });

    res.json({ success: true, count: result.count });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

export default router;