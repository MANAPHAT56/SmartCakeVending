// sseAdmin.js
import express from 'express';

const router = express.Router();

// Global admin clients แทน Map แยก machine
const adminClients = new Set();

export function broadcastAdminEvent(payload) {
  if (adminClients.size === 0) return;
  const data = `data: ${JSON.stringify(payload)}\n\n`;
  for (const res of adminClients) {
    res.write(data);
  }
}

// เก็บ broadcastMachineStatus ไว้ด้วยถ้ายังใช้หน้า detail
export function broadcastMachineStatus(machineId, payload) {
  broadcastAdminEvent({ ...payload, machineId });
}

router.get('/admin/stream', (req, res) => {
  res.setHeader('Content-Type', 'text/event-stream');
  res.setHeader('Cache-Control', 'no-cache');
  res.setHeader('Connection', 'keep-alive');
  res.flushHeaders();

  adminClients.add(res);
  console.log(`Admin SSE connected, total: ${adminClients.size}`);

  const heartbeat = setInterval(() => res.write(': ping\n\n'), 30_000);

  req.on('close', () => {
    clearInterval(heartbeat);
    adminClients.delete(res);
    console.log(`Admin SSE disconnected, total: ${adminClients.size}`);
  });
});

export default router;