import { prisma } from '../../lib/prisma.js';
import { success } from '../../utils/apiResponse.js';
import { createError } from '../../utils/errors.js';
import { logSlotUpdated } from '../../utils/audit-log.js';
import { buildPublicImageUrl } from '../../utils/imageUrl.js';
import {
  applyLatestTelemetry,
  getLatestTelemetry,
  getLatestTelemetryMap,
} from '../../services/telemetryService.js';
import { updateMachineSlot as updateMachineSlotAllocation } from '../../services/adminService.js';
import { publishMachineCommand } from '../../services/mqttService.js';
import {
  broadcastFillModeUpdate,
  buildFillModeSlotSnapshot,
  endFillMode as endFillModeState,
  getFillModeSlotSnapshot,
  getFillModeStatus as getFillModeState,
  startFillMode as startFillModeState,
} from '../../services/fillModeService.js';
import {
  formatMachineAdmin,
  MACHINE_SELECT_ADMIN,
  resolveMachineRef,
} from '../../utils/resolveMachine.js';

const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

const SERVICE_STATUSES = ['ACTIVE', 'INACTIVE', 'MAINTENANCE'];
const CONNECTION_STATUSES = ['ONLINE', 'STALE', 'OFFLINE'];
const REGISTRATION_STATUSES = ['REGISTERED', 'UNREGISTERED'];
const OPERATIONAL_STATES = [
  'IDLE',
  'PAYMENT_PENDING',
  'DISPENSING',
  'ERROR',
  'DOOR_OPEN',
  'DOOR_OPEN_ADMIN',
  'DOOR_OPEN_CUSTOMER',
];

const SORT_FIELDS = {
  name: 'name',
  location: 'location',
  province: 'province',
  serviceStatus: 'status',
  service_status: 'status',
  status: 'status',
  connectionStatus: 'connectionStatus',
  connection_status: 'connectionStatus',
  firmwareVersion: 'firmwareVersion',
  firmware_version: 'firmwareVersion',
  carrier: 'carrier',
  salesCount: 'salesCount',
  sales_count: 'salesCount',
  totalRevenue: 'totalRevenue',
  total_revenue: 'totalRevenue',
  lastSeenAt: 'lastSeenAt',
  last_seen_at: 'lastSeenAt',
  lastTransactionAt: 'lastTransactionAt',
  last_transaction_at: 'lastTransactionAt',
  createdAt: 'createdAt',
  created_at: 'createdAt',
  updatedAt: 'updatedAt',
  updated_at: 'updatedAt',
  registrationStatus: 'registrationStatus',
  registration_status: 'registrationStatus',
};

function assertMachineUuid(uuid) {
  if (!UUID_REGEX.test(String(uuid ?? '').trim())) {
    throw createError('Invalid machine uuid', 400, 'VALIDATION_ERROR');
  }
}

function positiveInt(value, fallback, max = 100) {
  const parsed = Number.parseInt(value, 10);
  if (!Number.isInteger(parsed) || parsed < 1) return fallback;
  return Math.min(parsed, max);
}

function orderBy(sortBy = 'created_at', sortOrder = 'desc') {
  return {
    [SORT_FIELDS[sortBy] ?? 'createdAt']: String(sortOrder).toLowerCase() === 'asc' ? 'asc' : 'desc',
  };
}

function readValue(payload, telemetry, ...keys) {
  for (const key of keys) {
    if (payload[key] !== undefined) return payload[key];
    if (telemetry[key] !== undefined) return telemetry[key];
  }
  return undefined;
}

function optionalString(value) {
  if (value === undefined) return undefined;
  if (value === null || value === '') return null;
  return String(value).trim();
}

function optionalInt(field, value) {
  if (value === undefined) return undefined;
  if (value === null || value === '') return null;
  const parsed = Number.parseInt(value, 10);
  if (!Number.isFinite(parsed)) throw createError(`${field} must be a number`, 400, 'VALIDATION_ERROR');
  return parsed;
}

function optionalNumber(field, value) {
  if (value === undefined) return undefined;
  if (value === null || value === '') return null;
  const parsed = Number(value);
  if (!Number.isFinite(parsed)) throw createError(`${field} must be a number`, 400, 'VALIDATION_ERROR');
  return parsed;
}

function machineDataFromBody(body = {}, { partial = false } = {}) {
  const telemetry = body.telemetry ?? {};
  const data = {};

  if (body.name !== undefined) {
    const name = String(body.name).trim();
    if (!name) throw createError('name is required', 400, 'VALIDATION_ERROR');
    data.name = name;
  } else if (!partial) {
    throw createError('name is required', 400, 'VALIDATION_ERROR');
  }

  if (body.location !== undefined) {
    const location = String(body.location).trim();
    if (!location) throw createError('location is required', 400, 'VALIDATION_ERROR');
    data.location = location;
  } else if (!partial) {
    throw createError('location is required', 400, 'VALIDATION_ERROR');
  }

  const status = readValue(body, telemetry, 'serviceStatus', 'service_status', 'status');
  if (status !== undefined) {
    if (!SERVICE_STATUSES.includes(status)) {
      throw createError('Invalid serviceStatus', 400, 'VALIDATION_ERROR');
    }
    data.status = status;
  } else if (!partial) {
    data.status = 'ACTIVE';
  }

  const connectionStatus = readValue(body, telemetry, 'connectionStatus', 'connection_status');
  if (connectionStatus !== undefined) {
    if (!CONNECTION_STATUSES.includes(connectionStatus)) {
      throw createError('Invalid connectionStatus', 400, 'VALIDATION_ERROR');
    }
    data.connectionStatus = connectionStatus;
  }

  const operationalState = readValue(body, telemetry, 'operationalState', 'operational_state');
  if (operationalState !== undefined) {
    if (!OPERATIONAL_STATES.includes(operationalState)) {
      throw createError('Invalid operationalState', 400, 'VALIDATION_ERROR');
    }
    data.operationalState = operationalState;
  }

  const stringFields = [
    ['firmwareVersion', 'firmware_version'],
    ['carrier', 'carrier'],
    ['signalType', 'signal_type'],
  ];
  for (const [field, snake] of stringFields) {
    const value = optionalString(readValue(body, telemetry, field, snake));
    if (value !== undefined) data[field] = value;
  }

  const intFields = [
    ['restartCount', 'restart_count'],
    ['rssi', 'rssi'],
    ['freeHeap', 'free_heap'],
    ['uptimeSeconds', 'uptime_seconds'],
  ];
  for (const [field, snake] of intFields) {
    const value = optionalInt(field, readValue(body, telemetry, field, snake));
    if (value !== undefined) data[field] = value;
  }

  const province = optionalString(body.province);
  if (province !== undefined) data.province = province;

  for (const field of ['latitude', 'longitude']) {
    const value = optionalNumber(field, body[field]);
    if (value !== undefined) data[field] = value;
  }

  return data;
}

async function findMachineByUuid(uuid, { includeDeleted = false } = {}) {
  assertMachineUuid(uuid);
  const machine = await prisma.machine.findFirst({
    where: {
      uuid,
      ...(includeDeleted ? {} : { isDeleted: false }),
    },
    select: MACHINE_SELECT_ADMIN,
  });
  if (!machine) throw createError('Machine not found', 404, 'MACHINE_NOT_FOUND');
  return machine;
}

export async function listMachines(req, res, next) {
  try {
    const page = positiveInt(req.query.page, 1, 100000);
    const limit = positiveInt(req.query.limit, 20, 100);
    const search = String(req.query.search ?? '').trim();
    const province = String(req.query.province ?? '').trim();
    const serviceStatus = req.query.serviceStatus ?? req.query.service_status ?? req.query.status;
    const connectionStatus = req.query.connectionStatus ?? req.query.connection_status;
    const registrationStatus = req.query.registrationStatus ?? req.query.registration_status;
    const includeDeleted = req.query.include_deleted === 'true';

    const where = {
      ...(includeDeleted ? {} : { isDeleted: false }),
      ...(province ? { province } : {}),
      ...(SERVICE_STATUSES.includes(serviceStatus) ? { status: serviceStatus } : {}),
      ...(CONNECTION_STATUSES.includes(connectionStatus) ? { connectionStatus } : {}),
      ...(REGISTRATION_STATUSES.includes(registrationStatus) ? { registrationStatus } : {}),
      ...(search ? {
        OR: [
          { name: { contains: search } },
          { location: { contains: search } },
          { province: { contains: search } },
          { firmwareVersion: { contains: search } },
          { carrier: { contains: search } },
        ],
      } : {}),
    };

    const [rows, total] = await Promise.all([
      prisma.machine.findMany({
        where,
        select: MACHINE_SELECT_ADMIN,
        orderBy: orderBy(req.query.sortBy ?? req.query.sort_by, req.query.sortOrder ?? req.query.sort_order),
        skip: (page - 1) * limit,
        take: limit,
      }),
      prisma.machine.count({ where }),
    ]);

    const telemetryMap = await getLatestTelemetryMap(rows.map((machine) => machine.id)).catch(() => new Map());
    const data = rows.map((machine) => (
      applyLatestTelemetry(formatMachineAdmin(machine), telemetryMap.get(machine.id))
    ));

    return success(res, {
      data,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    });
  } catch (err) {
    next(err);
  }
}

export async function getMachine(req, res, next) {
  try {
    const machine = await findMachineByUuid(req.params.uuid, {
      includeDeleted: req.query.include_deleted === 'true',
    });
    const latestTelemetry = await getLatestTelemetry(machine.id).catch(() => null);
    return success(res, {
      machine: applyLatestTelemetry(formatMachineAdmin(machine), latestTelemetry),
    });
  } catch (err) {
    next(err);
  }
}

export async function createMachine(req, res, next) {
  try {
    const machine = await prisma.machine.create({
      data: machineDataFromBody(req.body),
      select: MACHINE_SELECT_ADMIN,
    });
    return success(res, { machine: formatMachineAdmin(machine) }, 201);
  } catch (err) {
    next(err);
  }
}

export async function updateMachine(req, res, next) {
  try {
    const current = await findMachineByUuid(req.params.uuid);
    const data = machineDataFromBody(req.body, { partial: true });
    if (Object.keys(data).length === 0) {
      throw createError('No machine fields to update', 400, 'VALIDATION_ERROR');
    }

    const machine = await prisma.machine.update({
      where: { id: current.id },
      data,
      select: MACHINE_SELECT_ADMIN,
    });

    return success(res, { machine: formatMachineAdmin(machine) });
  } catch (err) {
    next(err);
  }
}

export async function deleteMachine(req, res, next) {
  try {
    const current = await findMachineByUuid(req.params.uuid);
    const machine = await prisma.machine.update({
      where: { id: current.id },
      data: {
        isDeleted: true,
        deletedAt: new Date(),
        status: 'INACTIVE',
        connectionStatus: 'OFFLINE',
        operationalState: 'IDLE',
      },
      select: MACHINE_SELECT_ADMIN,
    });
    return success(res, { machine: formatMachineAdmin(machine) });
  } catch (err) {
    next(err);
  }
}

export async function restoreMachine(req, res, next) {
  try {
    const current = await findMachineByUuid(req.params.uuid, { includeDeleted: true });
    if (!current.isDeleted) {
      return success(res, { machine: formatMachineAdmin(current) });
    }

    const machine = await prisma.machine.update({
      where: { id: current.id },
      data: { isDeleted: false, deletedAt: null },
      select: MACHINE_SELECT_ADMIN,
    });
    return success(res, { machine: formatMachineAdmin(machine) });
  } catch (err) {
    next(err);
  }
}

export async function searchProducts(req, res, next) {
  try {
    const search = String(req.query.search ?? '').trim();
    const limit = positiveInt(req.query.limit, 20, 50);

    const products = await prisma.product.findMany({
      where: {
        isDeleted: false,
        ...(search ? { name: { contains: search } } : {}),
      },
      select: {
        id: true,
        name: true,
        price: true,
        imageUrl: true,
        description: true,
      },
      orderBy: { name: 'asc' },
      take: limit,
    });

    return success(res, {
      data: products.map((product) => ({
        id: product.id,
        name: product.name,
        price: Number(product.price),
        image_url: buildPublicImageUrl(product.imageUrl),
        description: product.description,
      })),
    });
  } catch (err) {
    next(err);
  }
}

export async function updateMachineSlot(req, res, next) {
  try {
    const machine = await findMachineByUuid(req.params.uuid);
    const slotNumber = Number.parseInt(req.params.slotNumber, 10);
    const productId = req.body.productId ?? req.body.product_id;

    const beforeSnapshot = await prisma.slot.findUnique({
      where: { machineId_slotNumber: { machineId: machine.id, slotNumber } },
      include: { product: true },
    });

    const auditContext = {
      userId: req.user?.id,
      ipAddress: req.ip,
      userAgent: req.headers['user-agent'],
    };

    const slot = await updateMachineSlotAllocation(machine.id, slotNumber, {
      ...req.body,
      product_id: productId == null || productId === '' ? undefined : Number(productId),
      stock_quantity: req.body.stock_quantity ?? req.body.stockQuantity,
    }, auditContext);

    await logSlotUpdated({
      userId: req.user.id,
      machineId: machine.id,
      slotNumber,
      before: {
        productId: beforeSnapshot?.product?.id ?? null,
        productName: beforeSnapshot?.product?.name ?? null,
        price: beforeSnapshot?.product ? Number(beforeSnapshot.product.price) : null,
        imageUrl: buildPublicImageUrl(beforeSnapshot?.product?.imageUrl),
        stockQuantity: beforeSnapshot?.stockQuantity ?? null,
      },
      after: {
        productId: slot.product.id,
        productName: slot.product.name,
        price: slot.product.price,
        imageUrl: slot.product.image_url ?? null,
        stockQuantity: slot.stock_quantity,
      },
      ipAddress: req.ip,
      userAgent: req.headers['user-agent'],
    });

    const { old_price, ...slotResponse } = slot;
    return success(res, { slot: slotResponse });
  } catch (err) {
    next(err);
  }
}

export async function getFillModeStatus(req, res, next) {
  try {
    const { id: machineId } = await resolveMachineRef(req.params.uuid);
    const status = await getFillModeState(machineId);
    const slots = await getFillModeSlotSnapshot(machineId);
    return success(res, { ...status, slots });
  } catch (err) {
    next(err);
  }
}

export async function startFillMode(req, res, next) {
  try {
    const { id: machineId } = await resolveMachineRef(req.params.uuid);
    const status = await startFillModeState(machineId);
    const mqtt = await publishMachineCommand(
      machineId,
      { action: 'start_fill_mode' },
      { triggered_by: 'admin', admin_id: req.user?.id },
    );

    await broadcastFillModeUpdate(machineId, {
      ...status,
      action: 'FILLING_START',
      ttlSeconds: status.ttlSeconds,
      slots: await buildFillModeSlotSnapshot(machineId, []),
      ts: Date.now(),
    });

    return success(res, { ...status, mqtt });
  } catch (err) {
    next(err);
  }
}

export async function endFillMode(req, res, next) {
  try {
    const { id: machineId } = await resolveMachineRef(req.params.uuid);
    const status = await endFillModeState(machineId);
    const mqtt = await publishMachineCommand(
      machineId,
      { action: 'end_fill_mode' },
      { triggered_by: 'admin', admin_id: req.user?.id },
    );

    await broadcastFillModeUpdate(machineId, {
      ...status,
      action: 'FILLING_END',
      ttlSeconds: 0,
      ts: Date.now(),
    });

    return success(res, { ...status, mqtt });
  } catch (err) {
    next(err);
  }
}
