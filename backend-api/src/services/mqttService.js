import mqtt from 'mqtt';

import {
  logApplication,
  logMqttError,
  logMqttInfo,
} from './loggingService.js';
import {
  handleDoorOpen,
  handleMachineError,
  resolveNotification,
} from '../services/notificationService.js';
import {
  updateMachineConnectionStatus,
  updateMachineHeartbeat,
} from '../services/machineService.js';
import {
  broadcastMachineStatus,
} from '../routes/machineStream.js';

let client = null;
let connectPromise = null;

// in-memory heartbeat cache
const machineHeartbeatCache = new Map();
const machineConnectionCache = new Map();

// timings
const HEARTBEAT_TIMEOUT_MS = 90_000;
const HEARTBEAT_STALE_MS = 45_000;
const HEARTBEAT_CHECK_INTERVAL_MS = 15_000;

let heartbeatChecker = null;

function getBrokerUrl() {
  return process.env.MQTT_BROKER_URL ?? null;
}

function buildConnectOptions() {
  const options = {
    clientId:
      process.env.MQTT_CLIENT_ID ??
      'vending-backend-api',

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
  const cached = machineConnectionCache.get(machineId);

  if (cached === connectionStatus) {
    return;
  }

  machineConnectionCache.set(machineId, connectionStatus);

  try {
    await updateMachineConnectionStatus(machineId, connectionStatus);

    broadcastMachineStatus(machineId, {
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
  machineHeartbeatCache.set(machineId, Date.now());
}

function startHeartbeatChecker() {
  if (heartbeatChecker) {
    return;
  }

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

    updateHeartbeat(machineId);

    await setConnectionStatus(machineId, 'ONLINE');

    const operationalState = payload.operationalState ?? 'IDLE';

    try {
      await updateMachineHeartbeat(machineId, {
        operationalState,
        connectionStatus: 'ONLINE',
      });
    } catch (err) {
      logMqttError(
        'mqtt.heartbeat_update_failed',
        'Failed to update machine heartbeat',
        { machineId, message: err.message },
      );
    }

    broadcastMachineStatus(machineId, {
      machineId,
      type: 'machine_status',
      connectionStatus: 'ONLINE',
      operationalState,
      ...payload,
    });

    // ── Notification aggregation ──────────────────────────────
    try {
      if (operationalState === 'DOOR_OPEN') {
        await handleDoorOpen({ machineId: Number(machineId) });
      } else if (operationalState === 'ERROR') {
        await handleMachineError({
          machineId:    Number(machineId),
          errorMessage: payload.errorMessage ?? null,
        });
      } else if (operationalState === 'IDLE') {
        await resolveNotification(Number(machineId), 'DOOR_OPEN');
        await resolveNotification(Number(machineId), 'ERROR');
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

export async function publishOpenDoor(machineId, slotNumber) {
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

  const payload = JSON.stringify({
    action: 'open_door',
    slot: slotNumber,
  });

  return new Promise((resolve, reject) => {
    client.publish(topic, payload, { qos: 1 }, (err) => {
      if (err) {
        logMqttError(
          'mqtt.publish_failed',
          'Failed to publish open_door command',
          {
            topic,
            machine_id: machineId,
            slot_number: slotNumber,
            payload,
            message: err.message,
          },
        );
        reject(err);
        return;
      }

      logMqttInfo(
        'mqtt.published',
        'Published open_door command',
        {
          topic,
          machine_id: machineId,
          slot_number: slotNumber,
          payload,
        },
      );

      resolve({
        topic,
        payload: JSON.parse(payload),
      });
    });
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