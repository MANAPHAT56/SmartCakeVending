// sseAdmin.js
import express from 'express';
import { prisma } from '../lib/prisma.js';
import { resolveMachineRef } from '../utils/resolveMachine.js';
import { authenticateToken, requireAdmin } from '../middleware/authMiddleware.js';

const router = express.Router();

/** Cache internal id → public uuid for SSE payloads (physical layer still uses numeric id). */
const uuidByInternalId = new Map();

async function resolveMachineUuid(internalId) {
  const id = Number(internalId);
  if (!Number.isInteger(id) || id < 1) return null;
  if (uuidByInternalId.has(id)) return uuidByInternalId.get(id);
  const row = await prisma.machine.findUnique({
    where: { id },
    select: { uuid: true },
  });
  if (row?.uuid) uuidByInternalId.set(id, row.uuid);
  return row?.uuid ?? null;
}

async function enrichSsePayload(payload) {
  const internalId = payload.machineId ?? payload.machine_id;
  if (internalId == null) return payload;
  const machine_uuid = await resolveMachineUuid(internalId);
  return machine_uuid ? { ...payload, machine_uuid } : payload;
}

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
export async function broadcastAdminEvent(payload) {
  if (adminClients.size === 0) return;
  const enriched = await enrichSsePayload(payload);
  const data = `data: ${JSON.stringify(enriched)}\n\n`;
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
export async function broadcastMachineStatus(machineId, payload) {
  const enriched = await enrichSsePayload({ ...payload, machineId });

  // ส่งไป per-machine clients (หน้า detail) — keyed by internal id
  const clients = sseClients.get(String(machineId));
  if (clients) {
    const data = `data: ${JSON.stringify(enriched)}\n\n`;
    for (const res of clients) {
      res.write(data);
    }
  }

  // ส่งไป global admin dashboard ด้วย
  await broadcastAdminEvent(enriched);
}

// ─────────────────────────────────────────────
// Routes
// ─────────────────────────────────────────────

// Global stream สำหรับ Admin Dashboard
router.get('/admin/stream', authenticateToken, requireAdmin, (req, res) => {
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

// Per-machine stream สำหรับหน้า detail เครื่องเดียว (รับ uuid หรือ legacy id)
router.get('/admin/machines/:machineId/stream', authenticateToken,requireAdmin,async (req, res, next) => {
  try {
    const { id: machineId } = await resolveMachineRef(req.params.machineId);
    const clientKey = String(machineId);

    res.setHeader('Content-Type', 'text/event-stream');
    res.setHeader('Cache-Control', 'no-cache');
    res.setHeader('Connection', 'keep-alive');
    res.flushHeaders();

    if (!sseClients.has(clientKey)) {
      sseClients.set(clientKey, new Set());
    }
    sseClients.get(clientKey).add(res);
    console.log(`[SSE] Machine ${clientKey} connected, total: ${sseClients.get(clientKey).size}`);

    const heartbeat = setInterval(() => res.write(': ping\n\n'), 30_000);

    req.on('close', () => {
      clearInterval(heartbeat);
      sseClients.get(clientKey)?.delete(res);
      if (sseClients.get(clientKey)?.size === 0) {
        sseClients.delete(clientKey);
      }
      console.log(`[SSE] Machine ${clientKey} disconnected`);
    });
  } catch (err) {
    next(err);
  }
});

export default router;