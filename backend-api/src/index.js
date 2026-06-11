import 'dotenv/config';
import app from './app.js';
import { connectMqtt, disconnectMqtt } from './services/mqttService.js';
import { logApplication } from './services/loggingService.js';
import { attachPaymentWebSocket } from './websocket/paymentWebSocket.js';
import { connectRedis, disconnectRedis } from './lib/redis.js';
import { startTelemetryFlushTask, stopTelemetryFlushTask } from './services/telemetryService.js';
import { startScheduler } from './jobs/scheduler.js';
const PORT = Number.parseInt(process.env.PORT ?? '3000', 10);

async function start() {
  try {
    await connectRedis();
    startTelemetryFlushTask();
  } catch (err) {
    logApplication('error', 'redis.startup_failed', 'Redis connection failed on startup', {
      message: err.message,
    });
  }

  try {
    await connectMqtt();
  } catch (err) {
    logApplication('error', 'mqtt.startup_failed', 'MQTT connection failed on startup', {
      message: err.message,
    });
  }

  const server = app.listen(PORT, () => {
    logApplication('info', 'server.started', 'Vending API listening', {
      port: PORT,
      loki_enabled: process.env.LOKI_ENABLED !== 'false',
    });
    console.log(`Vending API listening on http://localhost:${PORT}`);
     startScheduler(); // 👈 ตรงนี้
  });

  const paymentWss = attachPaymentWebSocket(server);

  const shutdown = async (signal) => {
    logApplication('info', 'server.shutdown', 'Shutting down server', { signal });
    stopTelemetryFlushTask();
    paymentWss.close();
    server.close();
    await disconnectMqtt().catch(() => {});
    await disconnectRedis().catch(() => {});
    process.exit(0);
  };

  process.on('SIGINT', () => shutdown('SIGINT'));
  process.on('SIGTERM', () => shutdown('SIGTERM'));
}

start();
