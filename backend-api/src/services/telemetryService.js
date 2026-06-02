import { prisma } from '../lib/prisma.js';
import { getRedisClient } from '../lib/redis.js';
import { logApplication } from './loggingService.js';

const MACHINE_SET_KEY = 'telemetry:machines';
const KEY_PREFIX = 'telemetry:machine:';
const DEFAULT_TTL_SECONDS = 60 * 60 * 24 * 7;

const TELEMETRY_FIELDS = [
  'firmwareVersion',
  'hardwareVersion',
  'restartCount',
  'rssi',
  'freeHeap',
  'uptimeSeconds',
  'carrier',
  'signalType',
  'latitude',
  'longitude',
  'province',
];

const VALID_OPERATIONAL_STATES = new Set([
  'IDLE',
  'PAYMENT_PENDING',
  'DISPENSING',
  'ERROR',
  'DOOR_OPEN',
  'DOOR_OPEN_ADMIN',
  'DOOR_OPEN_CUSTOMER',
]);

let flushTimer = null;

function telemetryKey(machineId) {
  return `${KEY_PREFIX}${machineId}`;
}

function readFirst(payload, ...keys) {
  for (const key of keys) {
    if (payload[key] !== undefined) return payload[key];
  }
  return undefined;
}

function toNullableString(value) {
  if (value === undefined || value === null || value === '') return undefined;
  return String(value);
}

function toNullableInt(value) {
  if (value === undefined || value === null || value === '') return undefined;
  const n = Number.parseInt(value, 10);
  return Number.isFinite(n) ? n : undefined;
}

function toNullableDecimal(value) {
  if (value === undefined || value === null || value === '') return undefined;
  const n = Number(value);
  return Number.isFinite(n) ? n : undefined;
}

export function normalizeTelemetryPayload(payload = {}, receivedAt = new Date()) {
  const telemetry = {
    firmwareVersion: toNullableString(readFirst(payload, 'firmwareVersion', 'firmware_version')),
    hardwareVersion: toNullableString(readFirst(payload, 'hardwareVersion', 'hardware_version')),
    restartCount: toNullableInt(readFirst(payload, 'restartCount', 'restart_count')),
    rssi: toNullableInt(payload.rssi),
    freeHeap: toNullableInt(readFirst(payload, 'freeHeap', 'free_heap')),
    uptimeSeconds: toNullableInt(readFirst(payload, 'uptimeSeconds', 'uptime_seconds', 'uptime')),
    carrier: toNullableString(payload.carrier),
    signalType: toNullableString(readFirst(payload, 'signalType', 'signal_type')),
    latitude: toNullableDecimal(payload.latitude),
    longitude: toNullableDecimal(payload.longitude),
    province: toNullableString(payload.province),
  };

  const operationalState = readFirst(payload, 'operationalState', 'operational_state') ?? 'IDLE';

  return {
    ...telemetry,
    operationalState: VALID_OPERATIONAL_STATES.has(operationalState) ? operationalState : 'IDLE',
    lastSeenAt: receivedAt.toISOString(),
  };
}

export async function storeLatestTelemetry(machineId, payload) {
  const id = Number(machineId);
  if (!Number.isInteger(id) || id < 1) {
    return null;
  }

  const redis = await getRedisClient();
  const telemetry = normalizeTelemetryPayload(payload);

  await redis
    .multi()
    .set(telemetryKey(id), JSON.stringify(telemetry), { EX: DEFAULT_TTL_SECONDS })
    .sAdd(MACHINE_SET_KEY, String(id))
    .exec();

  return telemetry;
}

export async function getLatestTelemetry(machineId) {
  const id = Number(machineId);
  if (!Number.isInteger(id) || id < 1) return null;

  const redis = await getRedisClient();
  const raw = await redis.get(telemetryKey(id));
  return raw ? JSON.parse(raw) : null;
}

export async function getLatestTelemetryMap(machineIds = []) {
  const ids = machineIds
    .map((id) => Number(id))
    .filter((id) => Number.isInteger(id) && id > 0);

  if (ids.length === 0) return new Map();

  const redis = await getRedisClient();
  const values = await redis.mGet(ids.map(telemetryKey));
  const map = new Map();

  ids.forEach((id, index) => {
    if (values[index]) {
      map.set(id, JSON.parse(values[index]));
    }
  });

  return map;
}

function buildTelemetryUpdateData(telemetry) {
  const data = {};

  for (const field of TELEMETRY_FIELDS) {
    if (telemetry[field] !== undefined) {
      data[field] = telemetry[field];
    }
  }

  if (telemetry.operationalState) {
    data.operationalState = telemetry.operationalState;
  }

  if (telemetry.lastSeenAt) {
    data.lastSeenAt = new Date(telemetry.lastSeenAt);
  }

  return data;
}

export async function flushTelemetryToMysql() {
  const redis = await getRedisClient();
  const machineIds = await redis.sMembers(MACHINE_SET_KEY);
  let flushed = 0;

  for (const machineId of machineIds) {
    const raw = await redis.get(telemetryKey(machineId));
    if (!raw) {
      await redis.sRem(MACHINE_SET_KEY, machineId);
      continue;
    }

    const telemetry = JSON.parse(raw);
    const data = buildTelemetryUpdateData(telemetry);

    if (Object.keys(data).length === 0) {
      continue;
    }

    try {
      await prisma.machine.update({
        where: { id: Number(machineId) },
        data,
      });
      flushed += 1;
    } catch (err) {
      logApplication('error', 'telemetry.flush_failed', 'Failed to flush telemetry to MySQL', {
        machine_id: machineId,
        message: err.message,
      });
    }
  }

  if (flushed > 0) {
    logApplication('info', 'telemetry.flushed', 'Telemetry flushed to MySQL', {
      machines: flushed,
    });
  }

  return flushed;
}

export function startTelemetryFlushTask() {
  if (flushTimer) return;

  const intervalMs = Number.parseInt(process.env.TELEMETRY_FLUSH_INTERVAL_MS ?? '300000', 10);

  flushTimer = setInterval(() => {
    flushTelemetryToMysql().catch((err) => {
      logApplication('error', 'telemetry.flush_task_failed', 'Telemetry flush task failed', {
        message: err.message,
      });
    });
  }, intervalMs);
}

export function stopTelemetryFlushTask() {
  if (!flushTimer) return;
  clearInterval(flushTimer);
  flushTimer = null;
}

export function telemetryFromMachine(machine) {
  return {
    firmware_version: machine.firmwareVersion ?? null,
    hardware_version: machine.hardwareVersion ?? null,
    restart_count: machine.restartCount ?? 0,
    rssi: machine.rssi ?? null,
    free_heap: machine.freeHeap ?? null,
    uptime_seconds: machine.uptimeSeconds ?? null,
    carrier: machine.carrier ?? null,
    signal_type: machine.signalType ?? null,
    latitude: machine.latitude == null ? null : Number(machine.latitude),
    longitude: machine.longitude == null ? null : Number(machine.longitude),
    province: machine.province ?? null,
  };
}

export function applyLatestTelemetry(machineDto, latestTelemetry) {
  if (!latestTelemetry) return machineDto;

  return {
    ...machineDto,
    operational_state: latestTelemetry.operationalState ?? machineDto.operational_state,
    last_seen_at: latestTelemetry.lastSeenAt ?? machineDto.last_seen_at,
    telemetry: {
      ...(machineDto.telemetry ?? {}),
      firmware_version: latestTelemetry.firmwareVersion ?? machineDto.telemetry?.firmware_version ?? null,
      hardware_version: latestTelemetry.hardwareVersion ?? machineDto.telemetry?.hardware_version ?? null,
      restart_count: latestTelemetry.restartCount ?? machineDto.telemetry?.restart_count ?? 0,
      rssi: latestTelemetry.rssi ?? machineDto.telemetry?.rssi ?? null,
      free_heap: latestTelemetry.freeHeap ?? machineDto.telemetry?.free_heap ?? null,
      uptime_seconds: latestTelemetry.uptimeSeconds ?? machineDto.telemetry?.uptime_seconds ?? null,
      carrier: latestTelemetry.carrier ?? machineDto.telemetry?.carrier ?? null,
      signal_type: latestTelemetry.signalType ?? machineDto.telemetry?.signal_type ?? null,
      latitude: latestTelemetry.latitude ?? machineDto.telemetry?.latitude ?? null,
      longitude: latestTelemetry.longitude ?? machineDto.telemetry?.longitude ?? null,
      province: latestTelemetry.province ?? machineDto.telemetry?.province ?? null,
    },
  };
}
