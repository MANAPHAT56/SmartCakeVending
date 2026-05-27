import mqtt from 'mqtt';
import { logApplication, logMqttError, logMqttInfo } from './loggingService.js';
import { updateMachineOnlineStatus } from '../services/machineService.js';
import { broadcastMachineStatus } from '../routes/machineStream.js';

let client = null;
let connectPromise = null;

const machineOnlineCache = new Map();

function getBrokerUrl() {
  return process.env.MQTT_BROKER_URL ?? null;
}

function buildConnectOptions() {
  const options = {
    clientId: process.env.MQTT_CLIENT_ID ?? 'vending-backend-api',
    clean: true,
    protocol: 'mqtts', // ✅ เพิ่มบรรทัดนี้เพื่อบังคับใช้ TLS/SSL
    reconnectPeriod: Number.parseInt(process.env.MQTT_RECONNECT_PERIOD_MS ?? '5000', 10),
  };

  if (process.env.MQTT_USERNAME) {
    options.username = process.env.MQTT_USERNAME;
  }

  if (process.env.MQTT_PASSWORD) {
    options.password = process.env.MQTT_PASSWORD;
  }

  return options;
}

function attachClientListeners(mqttClient) {
  mqttClient.on('connect', () => {
    logMqttInfo('mqtt.connected', 'MQTT client connected', {
      broker_url: getBrokerUrl(),
      client_id: mqttClient.options.clientId,
    });

    mqttClient.subscribe('vending/+/status', { qos: 1 }, (err) => {
      if (err) {
        logMqttError('mqtt.subscribe_error', 'Failed to subscribe to status topics', {
          message: err.message,
        });
      }
    });
  });

  mqttClient.on('message', (topic, message) => {
    const parts = topic.split('/');
    if (parts.length !== 3 || parts[2] !== 'status') return;

    const machineId = parts[1];
    let payload;
    try {
      payload = JSON.parse(message.toString());
    } catch {
      logMqttError('mqtt.invalid_payload', 'Failed to parse status message', { topic });
      return;
    }

    logMqttInfo('mqtt.status_received', 'Machine status update', {
      machineId,
      status: payload.status,
    });

    // broadcast SSE ทุกครั้ง — UI ต้องการทุก event (door_opening, door_opened ฯลฯ)
    broadcastMachineStatus(machineId, { machineId, ...payload });

    // อัปเดต DB เฉพาะ online/offline และเฉพาะเมื่อค่าเปลี่ยนจริง
    const isOnlineEvent = payload.status === 'online';
    const isOfflineEvent = payload.status === 'offline';

    if (!isOnlineEvent && !isOfflineEvent) return;

    const newValue = isOnlineEvent;
    const cached = machineOnlineCache.get(machineId);

    if (cached === newValue) return;

    machineOnlineCache.set(machineId, newValue);

    updateMachineOnlineStatus(machineId, newValue).catch((err) =>
      logMqttError('mqtt.db_update_failed', 'Failed to update machine status in DB', {
        machineId,
        message: err.message,
      })
    );
  });

  mqttClient.on('reconnect', () => {
    logApplication('warn', 'mqtt.reconnecting', 'MQTT client reconnecting');
  });

  mqttClient.on('error', (err) => {
    logMqttError('mqtt.client_error', 'MQTT client error', {
      message: err.message,
    });
  });

  mqttClient.on('offline', () => {
    logApplication('warn', 'mqtt.offline', 'MQTT client went offline');
  });
}

export function connectMqtt() {
  const brokerUrl = getBrokerUrl();

  if (!brokerUrl) {
    logApplication('warn', 'mqtt.disabled', 'MQTT_BROKER_URL is not set; hardware commands are disabled');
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
        logMqttError('mqtt.publish_failed', 'Failed to publish open_door command', {
          topic,
          machine_id: machineId,
          slot_number: slotNumber,
          payload,
          message: err.message,
        });
        reject(err);
        return;
      }

      logMqttInfo('mqtt.published', 'Published open_door command', {
        topic,
        machine_id: machineId,
        slot_number: slotNumber,
        payload,
      });

      resolve({ topic, payload: JSON.parse(payload) });
    });
  });
}

export async function disconnectMqtt() {
  if (!client) {
    return;
  }

  await new Promise((resolve) => {
    client.unsubscribe('vending/+/status', () => resolve());
  });

  await new Promise((resolve) => {
    client.end(false, {}, () => resolve());
  });

  client = null;
  machineOnlineCache.clear();
  logMqttInfo('mqtt.disconnected', 'MQTT client disconnected');
}