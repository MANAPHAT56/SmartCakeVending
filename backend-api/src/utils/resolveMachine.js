import { prisma } from '../lib/prisma.js';
import { createError } from './errors.js';

const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

const MACHINE_SELECT_PUBLIC = {
  id: true,
  uuid: true,
  name: true,
  location: true,
  status: true,
  connectionStatus: true,
  operationalState: true,
  lastSeenAt: true,
  salesCount: true,
  totalRevenue: true,
  lastTransactionAt: true,
  firmwareVersion: true,
  hardwareVersion: true,
  restartCount: true,
  rssi: true,
  freeHeap: true,
  uptimeSeconds: true,
  carrier: true,
  signalType: true,
  latitude: true,
  longitude: true,
  province: true,
  isDeleted: true,
  deletedAt: true,
  registrationStatus: true,
  kioskSecret: true,
};

export const MACHINE_SELECT_ADMIN = MACHINE_SELECT_PUBLIC;

export function isMachineUuid(value) {
  return typeof value === 'string' && UUID_REGEX.test(value.trim());
}

export function isLegacyMachineId(value) {
  const raw = String(value).trim();
  const n = Number.parseInt(raw, 10);
  return Number.isInteger(n) && n >= 1 && String(n) === raw;
}

/**
 * Resolve a machine by public UUID or legacy numeric id (transition period).
 * @param {string|number} identifier - route param, body field, etc.
 * @returns {Promise<{ machine: object, id: number, uuid: string }>}
 */
export async function resolveMachineRef(identifier, { includeDeleted = false } = {}) {
  if (identifier == null || String(identifier).trim() === '') {
    throw createError('Machine identifier is required', 400, 'VALIDATION_ERROR');
  }

  const raw = String(identifier).trim();

  if (isMachineUuid(raw)) {
    const machine = await prisma.machine.findUnique({
      where: { uuid: raw },
      select: MACHINE_SELECT_PUBLIC,
    });
    if (!machine) {
      throw createError(`Machine with uuid ${raw} not found`, 404, 'MACHINE_NOT_FOUND');
    }
    if (machine.isDeleted && !includeDeleted) {
      throw createError(`Machine with uuid ${raw} not found`, 404, 'MACHINE_NOT_FOUND');
    }
    return { machine, id: machine.id, uuid: machine.uuid };
  }

  if (isLegacyMachineId(raw)) {
    const id = Number.parseInt(raw, 10);
    const machine = await prisma.machine.findUnique({
      where: { id },
      select: MACHINE_SELECT_PUBLIC,
    });
    if (!machine) {
      throw createError(`Machine with id ${id} not found`, 404, 'MACHINE_NOT_FOUND');
    }
    if (machine.isDeleted && !includeDeleted) {
      throw createError(`Machine with id ${id} not found`, 404, 'MACHINE_NOT_FOUND');
    }
    return { machine, id: machine.id, uuid: machine.uuid };
  }

  throw createError(
    'Invalid machine identifier (expected UUID or positive integer id)',
    400,
    'VALIDATION_ERROR',
  );
}

/**
 * Public API DTO — logical layer only (no internal numeric id).
 * @param {object} machine - Prisma row with uuid, name, location
 * @param {object} [extra] - e.g. service_status, is_online
 */
export function formatMachinePublic(machine, extra = {}) {
  return {
    machineUuid: machine.uuid,
    machine_uuid: machine.uuid,
    name: machine.name,
    location: machine.location,
    ...extra,
  };
}

/** List/detail admin + public machine registry */
export function formatMachineAdmin(machine) {
  return formatMachinePublic(machine, {
    service_status: machine.status,
    serviceStatus: machine.status,
    connection_status: machine.connectionStatus,
    connectionStatus: machine.connectionStatus,
    operational_state: machine.operationalState,
    operationalState: machine.operationalState,
    last_seen_at: machine.lastSeenAt,
    lastSeenAt: machine.lastSeenAt,
    sales_count: machine.salesCount ?? 0,
    salesCount: machine.salesCount ?? 0,
    total_revenue: Number(machine.totalRevenue ?? 0),
    totalRevenue: Number(machine.totalRevenue ?? 0),
    last_transaction_at: machine.lastTransactionAt ?? null,
    lastTransactionAt: machine.lastTransactionAt ?? null,
    is_deleted: Boolean(machine.isDeleted),
    isDeleted: Boolean(machine.isDeleted),
    deleted_at: machine.deletedAt ?? null,
    deletedAt: machine.deletedAt ?? null,
    registration_status: machine.registrationStatus ?? 'UNREGISTERED',
    registrationStatus: machine.registrationStatus ?? 'UNREGISTERED',
    telemetry: {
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
    },
  });
}

/** Customer slots view (public machines/:ref/slots) */
export function formatMachineCustomerSlots(machine) {
  return formatMachinePublic(machine, {
    status: machine.status,
    is_online: machine.connectionStatus === 'ONLINE',
  });
}

/** Nested machine on admin logs (no internal id) */
export function formatMachineRelationBrief(machine) {
  if (!machine) return null;
  return {
    machine_uuid: machine.uuid,
    name: machine.name,
  };
}
