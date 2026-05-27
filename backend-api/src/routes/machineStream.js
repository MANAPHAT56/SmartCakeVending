// sseAdmin.js
import express from 'express';

const router = express.Router();

// ─────────────────────────────────────────────
// Global admin clients — ใช้กับ /admin/stream
// ─────────────────────────────────────────────
const adminClients = new Set();

/**
 * Broadcast event ไปหา Admin Dashboard ทุก tab ที่เปิดอยู่
 * เรียกจาก MQTT handler หรือที่อื่น ๆ
 *
 * ตัวอย่าง payload:
 *   { type: 'machine_status', machineId: 1, isOnline: false }
 *   { type: 'stock_update',   machineId: 2, slotId: 4, stock: 0 }
 *   { type: 'temperature',    machineId: 3, value: 9.5 }
 *   { type: 'error',          machineId: 1, message: 'Door open' }
 */
export function broadcastAdminEvent(payload) {
  if (adminClients.size === 0) return;
  const data = `data: ${JSON.stringify(payload)}\n\n`;
  for (const res of adminClients) {
    res.write(data);
  }
}

// ─────────────────────────────────────────────
// Per-machine clients — ใช้กับ /admin/machines/:machineId/stream
// ─────────────────────────────────────────────
const sseClients = new Map();

/**
 * Broadcast event ไปหาหน้า detail เครื่องเดียว
 * และพ่วง broadcast ไปที่ admin dashboard ด้วย (machineId แนบมาใน payload)
 */
export function broadcastMachineStatus(machineId, payload) {
  // ส่งไป per-machine clients (หน้า detail)
  const clients = sseClients.get(String(machineId));
  if (clients) {
    const data = `data: ${JSON.stringify(payload)}\n\n`;
    for (const res of clients) {
      res.write(data);
    }
  }

  // ส่งไป global admin dashboard ด้วย
  broadcastAdminEvent({ ...payload, machineId });
}

// ─────────────────────────────────────────────
// Routes
// ─────────────────────────────────────────────

// Global stream สำหรับ Admin Dashboard
router.get('/admin/stream', (req, res) => {
  res.setHeader('Content-Type', 'text/event-stream');
  res.setHeader('Cache-Control', 'no-cache');
  res.setHeader('Connection', 'keep-alive');
  res.flushHeaders();

  adminClients.add(res);
  console.log(`[SSE] Admin connected, total: ${adminClients.size}`);

  const heartbeat = setInterval(() => res.write(': ping\n\n'), 30_000);

  req.on('close', () => {
    clearInterval(heartbeat);
    adminClients.delete(res);
    console.log(`[SSE] Admin disconnected, total: ${adminClients.size}`);
  });
});

// Per-machine stream สำหรับหน้า detail เครื่องเดียว
router.get('/admin/machines/:machineId/stream', (req, res) => {
  const { machineId } = req.params;

  res.setHeader('Content-Type', 'text/event-stream');
  res.setHeader('Cache-Control', 'no-cache');
  res.setHeader('Connection', 'keep-alive');
  res.flushHeaders();

  if (!sseClients.has(machineId)) {
    sseClients.set(machineId, new Set());
  }
  sseClients.get(machineId).add(res);
  console.log(`[SSE] Machine ${machineId} connected, total: ${sseClients.get(machineId).size}`);

  const heartbeat = setInterval(() => res.write(': ping\n\n'), 30_000);

  req.on('close', () => {
    clearInterval(heartbeat);
    sseClients.get(machineId)?.delete(res);
    if (sseClients.get(machineId)?.size === 0) {
      sseClients.delete(machineId);
    }
    console.log(`[SSE] Machine ${machineId} disconnected`);
  });
});

export default router;