import mqtt from 'mqtt';
import { prisma } from '../lib/prisma.js';

import {
  logApplication,
  logMqttError,
  logMqttInfo,
} from './loggingService.js';
import {
  handleMachineError,
  handleOutOfStock,
  resolveMachineError,
  handleMachineOffline,
  resolveOfflineNotification,
} from '../services/notificationService.js';
import {
  updateMachineConnectionStatus,
  getMachinesForHeartbeatSeed,
} from '../services/machineService.js';
import { storeLatestTelemetry } from './telemetryService.js';
import {
  broadcastMachineStatus,
} from '../routes/machineStream.js';


let client = null;
let connectPromise = null;

// in-memory heartbeat cache
const machineHeartbeatCache = new Map();
const machineConnectionCache = new Map();

// timings
const HEARTBEAT_TIMEOUT_MS = Number.parseInt(process.env.HEARTBEAT_TIMEOUT_MS ?? '90000', 10);
const HEARTBEAT_STALE_MS = Number.parseInt(process.env.HEARTBEAT_STALE_MS ?? '45000', 10);
const HEARTBEAT_CHECK_INTERVAL_MS = Number.parseInt(process.env.HEARTBEAT_CHECK_INTERVAL_MS ?? '15000', 10);

let heartbeatChecker = null;

function getBrokerUrl() {
  return process.env.MQTT_BROKER_URL ?? null;
}

function buildConnectOptions() {
  const options = {
    clientId:
      process.env.MQTT_CLIENT_ID ??
      'vending-backend-api-development',

    clean: true,

    protocol: 'mqtts',

    reconnectPeriod: Number.parseInt(
      process.env.MQTT_RECONNECT_PERIOD_MS ?? '5000',
      10,
    ),
  };

  if (process.env.MQTT_USERNAME) {
    options.username = process.env.MQTT_USERNAME;
  }

  if (process.env.MQTT_PASSWORD) {
    options.password = process.env.MQTT_PASSWORD;
  }

  return options;
}

async function setConnectionStatus(machineId, connectionStatus) {
  const cached = machineConnectionCache.get(String(machineId));

  if (cached === connectionStatus) {
    return;
  }

  machineConnectionCache.set(String(machineId), connectionStatus);

  try {
    await updateMachineConnectionStatus(machineId, connectionStatus);

    if (connectionStatus === 'OFFLINE' && cached !== undefined && cached !== 'OFFLINE') {
      const machine = await prisma.machine.findUnique({
        where: { id: Number(machineId) },
        select: { status: true, lastSeenAt: true },
      });
      
      if (
        machine && 
        machine.lastSeenAt !== null && 
        machine.status !== 'INACTIVE' && 
        machine.status !== 'MAINTENANCE'
      ) {
        await handleMachineOffline({ machineId }).catch(err => {
          logMqttError('mqtt.offline_notification_failed', 'Failed to trigger offline notification', { machineId, message: err.message });
        });
      }
    }

    await broadcastMachineStatus(machineId, {
      machineId,
      type: 'connection_status',
      connectionStatus,
    });

    logMqttInfo(
      'mqtt.connection_status_updated',
      'Machine connection status updated',
      { machineId, connectionStatus },
    );
  } catch (err) {
    logMqttError(
      'mqtt.connection_status_update_failed',
      'Failed to update machine connection status',
      { machineId, connectionStatus, message: err.message },
    );
  }
}

function updateHeartbeat(machineId) {
  machineHeartbeatCache.set(String(machineId), Date.now());
}

async function seedHeartbeatCache() {
  try {
    const machines = await getMachinesForHeartbeatSeed();
    const now = Date.now();
    for (const m of machines) {
      const idStr = String(m.id);
      if (!machineHeartbeatCache.has(idStr)) {
        // If lastSeenAt exists, use it. Otherwise use a timestamp that triggers STALE or OFFLINE immediately
        const lastSeen = m.lastSeenAt ? m.lastSeenAt.getTime() : (now - HEARTBEAT_TIMEOUT_MS);
        machineHeartbeatCache.set(idStr, lastSeen);
        machineConnectionCache.set(idStr, m.connectionStatus);
      }
    }
    logMqttInfo('mqtt.heartbeat_seeded', `Seeded heartbeat cache with ${machines.length} machines`);
  } catch (err) {
    logMqttError('mqtt.seed_failed', 'Failed to seed heartbeat cache', { message: err.message });
  }
}

function startHeartbeatChecker() {
  if (heartbeatChecker) {
    return;
  }

  // Seed the cache on startup so machines that were previously ONLINE/STALE are checked
  seedHeartbeatCache();

  heartbeatChecker = setInterval(async () => {
    const now = Date.now();

    for (const [machineId, lastSeen] of machineHeartbeatCache) {
      const diff = now - lastSeen;

      if (diff >= HEARTBEAT_TIMEOUT_MS) {
        await setConnectionStatus(machineId, 'OFFLINE');
        continue;
      }

      if (diff >= HEARTBEAT_STALE_MS) {
        await setConnectionStatus(machineId, 'STALE');
        continue;
      }

      await setConnectionStatus(machineId, 'ONLINE');
    }
  }, HEARTBEAT_CHECK_INTERVAL_MS);
}

function attachClientListeners(mqttClient) {
  mqttClient.on('connect', () => {
    logMqttInfo(
      'mqtt.connected',
      'MQTT client connected',
      {
        broker_url: getBrokerUrl(),
        client_id: mqttClient.options.clientId,
      },
    );

    mqttClient.subscribe(
      'vending/+/status',
      { qos: 1 },
      (err) => {
        if (err) {
          logMqttError(
            'mqtt.subscribe_error',
            'Failed to subscribe to status topics',
            { message: err.message },
          );
        }
      },
    );

    startHeartbeatChecker();
  });

  mqttClient.on('message', async (topic, message) => {
    const parts = topic.split('/');

    if (parts.length !== 3 || parts[2] !== 'status') {
      return;
    }

    const machineId = parts[1];

    let payload;

    try {
      payload = JSON.parse(message.toString());
    } catch {
      logMqttError(
        'mqtt.invalid_payload',
        'Failed to parse status message',
        { topic },
      );
      return;
    }

    if (payload.type === 'LWT') {
      machineHeartbeatCache.delete(machineId);
      await setConnectionStatus(machineId, 'OFFLINE');
      logMqttInfo(
        'mqtt.lwt_received',
        'Machine MQTT last will received',
        { machineId, message: payload.errorMessage ?? null },
      );
      return;
    }

    updateHeartbeat(machineId);

    await setConnectionStatus(machineId, 'ONLINE');


    // ── HEARTBEAT: แยกออกมาต่างหาก ────────────────────────────
    // heartbeat ไม่มี operationalState จริง ไม่ควรไปแตะ notification
    // หรือ default เป็น IDLE เพราะจะไป resolve DOOR_OPEN/ERROR
    // ที่ยังไม่ได้แก้จริงโดยไม่ตั้งใจ
    if (payload.type === 'HEARTBEAT') {
      let telemetry = null;

      try {
        telemetry = await storeLatestTelemetry(machineId, payload);
      } catch (err) {
        logMqttError(
          'mqtt.telemetry_cache_failed',
          'Failed to cache machine telemetry in Redis',
          { machineId, message: err.message },
        );
      }

      if (telemetry) {
        await broadcastMachineStatus(machineId, {
          machineId,
          type: 'telemetry_update',
          connectionStatus: 'ONLINE',
          operationalState: telemetry.operationalState,
          telemetry,
        });
      }

      logMqttInfo(
        'mqtt.heartbeat_received',
        'Heartbeat received',
        { machineId },
      );

      return; // หยุดตรงนี้ ไม่ไหลต่อไปยัง operationalState/notification logic
    }
    // ─────────────────────────────────────────────────────────

    const operationalState = payload.operationalState ?? payload.operational_state ?? 'IDLE';

    let telemetry = null;

    try {
      telemetry = await storeLatestTelemetry(machineId, {
        ...payload,
        operationalState,
      });
    } catch (err) {
      logMqttError(
        'mqtt.telemetry_cache_failed',
        'Failed to cache machine telemetry in Redis',
        { machineId, message: err.message },
      );
    }

    await broadcastMachineStatus(machineId, {
      machineId,
      type: 'machine_status',
      connectionStatus: 'ONLINE',
      operationalState,
      telemetry,
      ...payload,
    });

    if (telemetry) {
      await broadcastMachineStatus(machineId, {
        machineId,
        type: 'telemetry_update',
        connectionStatus: 'ONLINE',
        operationalState,
        telemetry,
      });
    }

    // ── Notification aggregation ──────────────────────────────
    try {
      if (operationalState === 'DOOR_OPEN_ADMIN') {
        // admin สั่งเปิดจาก dashboard — log เงียบๆ (AdminLog บันทึกไว้แล้วตอน controller)
        logMqttInfo(
          'mqtt.door_open_admin',
          'Door opened by admin command',
          { machineId, adminId: payload.adminId ?? null },
        );

      } else if (operationalState === 'DOOR_OPEN_CUSTOMER') {
        // เปิดตามกระบวนการขาย — ไม่ต้องแจ้งเตือน
        logMqttInfo(
          'mqtt.door_open_customer',
          'Door opened for customer dispensing',
          { machineId },
        );

      } else if (operationalState === 'ERROR') {
        await handleMachineError({
          machineId:    Number(machineId),
          errorMessage: payload.errorMessage ?? null,
        });

      } else if (
        operationalState === 'OUT_OF_STOCK' ||
        payload.type === 'OUT_OF_STOCK' ||
        payload.eventType === 'OUT_OF_STOCK'
      ) {
        await handleOutOfStock({
          machineId: Number(machineId),
          slotNumber: payload.slot ?? payload.slotNumber ?? payload.slot_number ?? null,
          productId: payload.productId ?? payload.product_id ?? null,
          productName: payload.productName ?? payload.product_name ?? null,
        });

      } else if (operationalState === 'IDLE') {
        await resolveMachineError(Number(machineId));
        await resolveOfflineNotification(Number(machineId));
      }
    } catch (err) {
      logMqttError(
        'mqtt.notification_failed',
        'Failed to process notification',
        { machineId, operationalState, message: err.message },
      );
    }
    // ─────────────────────────────────────────────────────────

    logMqttInfo(
      'mqtt.status_received',
      'Machine status update',
      { machineId, operationalState },
    );
  });

  mqttClient.on('reconnect', () => {
    logApplication('warn', 'mqtt.reconnecting', 'MQTT client reconnecting');
  });

  mqttClient.on('error', (err) => {
    logMqttError('mqtt.client_error', 'MQTT client error', { message: err.message });
  });

  mqttClient.on('offline', () => {
    logApplication('warn', 'mqtt.offline', 'MQTT client went offline');
  });
}

export function connectMqtt() {
  const brokerUrl = getBrokerUrl();

  if (!brokerUrl) {
    logApplication(
      'warn',
      'mqtt.disabled',
      'MQTT_BROKER_URL is not set; hardware commands are disabled',
    );
    return null;
  }

  if (client?.connected) {
    return client;
  }

  if (!connectPromise) {
    connectPromise = new Promise((resolve, reject) => {
      const mqttClient = mqtt.connect(brokerUrl, buildConnectOptions());

      attachClientListeners(mqttClient);

      mqttClient.once('connect', () => {
        client = mqttClient;
        connectPromise = null;
        resolve(mqttClient);
      });

      mqttClient.once('error', (err) => {
        if (!client) {
          connectPromise = null;
          reject(err);
        }
      });
    });
  }

  return connectPromise;
}

export function getCommandTopic(machineId) {
  return `vending/${machineId}/command`;
}

export async function publishMachineCommand(machineId, command, logMeta = {}) {
  const brokerUrl = getBrokerUrl();

  if (!brokerUrl) {
    const err = new Error('MQTT is not configured');
    err.code = 'MQTT_NOT_CONFIGURED';
    throw err;
  }

  await connectMqtt();

  if (!client?.connected) {
    const err = new Error('MQTT client is not connected');
    err.code = 'MQTT_NOT_CONNECTED';
    throw err;
  }

  const topic = getCommandTopic(machineId);
  const payload = JSON.stringify(command);

  return new Promise((resolve, reject) => {
    client.publish(topic, payload, { qos: 1 }, (err) => {
      if (err) {
        logMqttError('mqtt.publish_failed', 'Failed to publish machine command', {
          topic,
          machine_id: machineId,
          payload,
          message: err.message,
          ...logMeta,
        });
        reject(err);
        return;
      }

      logMqttInfo('mqtt.published', 'Published machine command', {
        topic,
        machine_id: machineId,
        payload,
        ...logMeta,
      });

      resolve({ topic, payload: command });
    });
  });
}

// ─── shared internal helper ───────────────────────────────────────────────────

async function _publishOpenDoor(machineId, slotNumber, extraPayload = {}, logMeta = {}) {
  return publishMachineCommand(machineId, {
    action: 'open_door',
    slot:   slotNumber,
    ...extraPayload,
  }, {
    slot_number: slotNumber,
    ...logMeta,
  });
}

// ─── Customer: เปิดหลังจ่ายเงินสำเร็จ ────────────────────────────────────────

export async function publishOpenDoorByCustomer(machineId, slotNumber) {
  return _publishOpenDoor(
    machineId,
    slotNumber,
    { operationalState: 'DOOR_OPEN_CUSTOMER' },
    { triggered_by: 'customer' },
  );
}

// ─── Admin: เปิดจาก dashboard / สั่งเอง ──────────────────────────────────────

export async function publishOpenDoorByAdmin(machineId, slotNumber, adminId) {
  return _publishOpenDoor(
    machineId,
    slotNumber,
    { operationalState: 'DOOR_OPEN_ADMIN', adminId },
    { triggered_by: 'admin', admin_id: adminId },
  );
}

export async function publishOpenDoorsByAdmin(machineId, slotNumbers, adminId) {
  return publishMachineCommand(machineId, {
    action: 'open_doors',
    slots: slotNumbers,
    operationalState: 'DOOR_OPEN_ADMIN',
    adminId,
  }, {
    slots: slotNumbers,
    triggered_by: 'admin',
    admin_id: adminId,
  });
}

export async function disconnectMqtt() {
  if (!client) {
    return;
  }

  if (heartbeatChecker) {
    clearInterval(heartbeatChecker);
    heartbeatChecker = null;
  }

  await new Promise((resolve) => {
    client.unsubscribe('vending/+/status', () => resolve());
  });

  await new Promise((resolve) => {
    client.end(false, {}, () => resolve());
  });

  client = null;

  machineHeartbeatCache.clear();
  machineConnectionCache.clear();

  logMqttInfo('mqtt.disconnected', 'MQTT client disconnected');
}
