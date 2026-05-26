import express from 'express';

const router = express.Router();

// Map ของ SSE clients: machineId → Set<res>
const sseClients = new Map();

export function broadcastMachineStatus(machineId, payload) {
  const clients = sseClients.get(String(machineId));
  if (!clients) return;
  const data = `data: ${JSON.stringify(payload)}\n\n`;
  for (const res of clients) {
    res.write(data);
  }
}

router.get('/admin/machines/:machineId/stream', (req, res) => {
  const { machineId } = req.params;
console.log*('New SSE connection for machine', machineId);
  res.setHeader('Content-Type', 'text/event-stream');
  res.setHeader('Cache-Control', 'no-cache');
  res.setHeader('Connection', 'keep-alive');
  res.flushHeaders();

  if (!sseClients.has(machineId)) {
    sseClients.set(machineId, new Set());
  }
  sseClients.get(machineId).add(res);

  // heartbeat ทุก 30s กัน connection timeout
  const heartbeat = setInterval(() => res.write(': ping\n\n'), 30_000);

  req.on('close', () => {
    clearInterval(heartbeat);
    sseClients.get(machineId)?.delete(res);
    if (sseClients.get(machineId)?.size === 0) {
      sseClients.delete(machineId);
    }
  });
});

export default router;