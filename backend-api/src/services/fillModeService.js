import { getRedisClient } from '../lib/redis.js';
import { prisma } from '../lib/prisma.js';
import { broadcastMachineStatus } from '../routes/machineStream.js';
import { buildPublicImageUrl } from '../utils/imageUrl.js';

export const FILL_MODE_TTL_SECONDS = 60 * 60;

function fillModeKey(machineId) {
  return `FILL_MODE_OPEN:${machineId}`;
}

function fillModeOpenSlotsKey(machineId) {
  return `FILL_MODE_OPEN_SLOTS:${machineId}`;
}

function normalizeOpenSlots(openSlots = []) {
  return new Set(
    openSlots
      .map((slot) => Number.parseInt(slot, 10))
      .filter((slot) => Number.isInteger(slot) && slot >= 1 && slot <= 12),
  );
}

function fillModeStatusPayload(active, ttlSeconds) {
  const serverTimeMs = Date.now();
  return {
    active,
    ttlSeconds,
    serverTimeMs,
    expiresAtMs: active && ttlSeconds > 0 ? serverTimeMs + (ttlSeconds * 1000) : null,
  };
}

async function getCachedOpenSlots(machineId) {
  const redis = await getRedisClient();
  const raw = await redis.get(fillModeOpenSlotsKey(machineId));
  if (!raw) return [];

  try {
    const parsed = JSON.parse(raw);
    return Array.from(normalizeOpenSlots(Array.isArray(parsed) ? parsed : []));
  } catch {
    return [];
  }
}

async function setCachedOpenSlots(machineId, openSlots = [], ttlSeconds = FILL_MODE_TTL_SECONDS) {
  const redis = await getRedisClient();
  const normalized = Array.from(normalizeOpenSlots(openSlots));
  await redis.set(fillModeOpenSlotsKey(machineId), JSON.stringify(normalized), {
    EX: Math.max(1, Number(ttlSeconds) || FILL_MODE_TTL_SECONDS),
  });
  return normalized;
}

export async function getFillModeStatus(machineId, { refresh = false } = {}) {
  const redis = await getRedisClient();
  const key = fillModeKey(machineId);
  const exists = await redis.exists(key);

  if (!exists) {
    return fillModeStatusPayload(false, 0);
  }

  if (refresh) {
    await redis.expire(key, FILL_MODE_TTL_SECONDS);
    return fillModeStatusPayload(true, FILL_MODE_TTL_SECONDS);
  }

  const ttl = await redis.ttl(key);
  return ttl > 0
    ? fillModeStatusPayload(true, ttl)
    : fillModeStatusPayload(false, 0);
}

export async function startFillMode(machineId) {
  const redis = await getRedisClient();
  await redis.set(fillModeKey(machineId), '1', { EX: FILL_MODE_TTL_SECONDS });
  await redis.del(fillModeOpenSlotsKey(machineId));
  return fillModeStatusPayload(true, FILL_MODE_TTL_SECONDS);
}

export async function endFillMode(machineId) {
  const redis = await getRedisClient();
  await redis.del([fillModeKey(machineId), fillModeOpenSlotsKey(machineId)]);
  return fillModeStatusPayload(false, 0);
}

export async function getFillModeSlotSnapshot(machineId) {
  const openSlots = await getCachedOpenSlots(machineId);
  return buildFillModeSlotSnapshot(machineId, openSlots);
}

export async function buildFillModeSlotSnapshot(machineId, openSlots = []) {
  const openSlotSet = normalizeOpenSlots(openSlots);
  const slots = await prisma.slot.findMany({
    where: { machineId: Number(machineId) },
    include: { product: true },
    orderBy: { slotNumber: 'asc' },
  });

  const slotMap = new Map(slots.map((slot) => [slot.slotNumber, slot]));

  return Array.from({ length: 12 }, (_, index) => {
    const slotNumber = index + 1;
    const slot = slotMap.get(slotNumber);
    const product = slot?.product && !slot.product.isDeleted
      ? {
          id: slot.product.id,
          name: slot.product.name,
          price: Number(slot.product.price),
          image_url: buildPublicImageUrl(slot.product.imageUrl),
          description: slot.product.description,
        }
      : null;

    return {
      id: slot?.id ?? null,
      slot_number: slotNumber,
      stock_quantity: slot?.stockQuantity ?? 0,
      is_empty: !slot || slot.stockQuantity <= 0,
      door_open: openSlotSet.has(slotNumber),
      product,
    };
  });
}

export async function broadcastFillModeUpdate(machineId, payload = {}) {
  await broadcastMachineStatus(machineId, {
    machineId,
    type: 'fill_mode_update',
    ...payload,
  });
}

export async function handleFillModeDoorStatus(machineId, openSlots = [], payload = {}) {
  const status = await getFillModeStatus(machineId);
  const cachedOpenSlots = await setCachedOpenSlots(machineId, openSlots, status.ttlSeconds);
  const slots = await buildFillModeSlotSnapshot(machineId, cachedOpenSlots);
  await broadcastFillModeUpdate(machineId, {
    ...status,
    operationalState: 'DOOR_OPEN_FILL_SLOT',
    open_slots: cachedOpenSlots,
    slots,
    ts: payload.ts ?? Date.now(),
  });
  return slots;
}

export async function handleFillModeEnded(machineId) {
  await endFillMode(machineId);
  await broadcastFillModeUpdate(machineId, {
    active: false,
    operationalState: 'IDLE',
    action: 'FILLING_END',
    ttlSeconds: 0,
    ts: Date.now(),
  });
}
