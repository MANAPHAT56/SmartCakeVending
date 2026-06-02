import { prisma } from '../lib/prisma.js';
import { createError } from '../utils/errors.js';
import {
  formatMachineAdmin,
  formatMachineRelationBrief,
  MACHINE_SELECT_ADMIN,
} from '../utils/resolveMachine.js';
import { formatProductPublic } from '../utils/productDto.js';
import { applyLatestTelemetry, getLatestTelemetry, getLatestTelemetryMap } from './telemetryService.js';

const MIN_SLOT = 1;
const MAX_SLOT = 12;
const MACHINE_STATUSES = ['ACTIVE', 'INACTIVE', 'MAINTENANCE'];
const CONNECTION_STATUSES = ['ONLINE', 'STALE', 'OFFLINE'];
const OPERATIONAL_STATES = [
  'IDLE',
  'PAYMENT_PENDING',
  'DISPENSING',
  'ERROR',
  'DOOR_OPEN',
  'DOOR_OPEN_ADMIN',
  'DOOR_OPEN_CUSTOMER',
];

const MACHINE_SORT_FIELDS = {
  name: 'name',
  location: 'location',
  province: 'province',
  status: 'status',
  connectionStatus: 'connectionStatus',
  service_status: 'status',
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
};

function toPositiveInt(value, fallback, max = 100) {
  const parsed = Number.parseInt(value, 10);
  if (!Number.isInteger(parsed) || parsed < 1) return fallback;
  return Math.min(parsed, max);
}

function normalizeSort(sortBy = 'created_at', sortOrder = 'desc') {
  return {
    [MACHINE_SORT_FIELDS[sortBy] ?? 'createdAt']: String(sortOrder).toLowerCase() === 'asc' ? 'asc' : 'desc',
  };
}

function normalizeMachinePayload(payload = {}, { partial = false } = {}) {
  const telemetry = payload.telemetry ?? {};
  const data = {};

  const read = (...keys) => {
    for (const key of keys) {
      if (payload[key] !== undefined) return payload[key];
      if (telemetry[key] !== undefined) return telemetry[key];
    }
    return undefined;
  };

  const setString = (field, value, { required = false } = {}) => {
    if (value === undefined) {
      if (required && !partial) throw createError(`${field} is required`, 400, 'VALIDATION_ERROR');
      return;
    }
    const trimmed = String(value).trim();
    if (!trimmed && (required || value !== null)) {
      throw createError(`${field} cannot be empty`, 400, 'VALIDATION_ERROR');
    }
    data[field] = trimmed || null;
  };

  setString('name', payload.name, { required: true });
  setString('location', payload.location, { required: true });

  if (payload.status !== undefined) {
    if (!MACHINE_STATUSES.includes(payload.status)) {
      throw createError('Invalid status. Must be ACTIVE, INACTIVE or MAINTENANCE', 400, 'VALIDATION_ERROR');
    }
    data.status = payload.status;
  } else if (!partial) {
    data.status = 'ACTIVE';
  }

  if (payload.connectionStatus !== undefined || payload.connection_status !== undefined) {
    const connectionStatus = payload.connectionStatus ?? payload.connection_status;
    if (!CONNECTION_STATUSES.includes(connectionStatus)) {
      throw createError('Invalid connectionStatus. Must be ONLINE, STALE or OFFLINE', 400, 'VALIDATION_ERROR');
    }
    data.connectionStatus = connectionStatus;
  }

  if (payload.operationalState !== undefined || payload.operational_state !== undefined) {
    const operationalState = payload.operationalState ?? payload.operational_state;
    if (!OPERATIONAL_STATES.includes(operationalState)) {
      throw createError('Invalid operationalState', 400, 'VALIDATION_ERROR');
    }
    data.operationalState = operationalState;
  }

  const stringTelemetry = [
    ['firmwareVersion', 'firmware_version'],
    ['hardwareVersion', 'hardware_version'],
    ['carrier', 'carrier'],
    ['signalType', 'signal_type'],
    ['province', 'province'],
  ];
  for (const [field, snake] of stringTelemetry) {
    const value = read(field, snake);
    if (value !== undefined) data[field] = value === null || value === '' ? null : String(value).trim();
  }

  const intTelemetry = [
    ['restartCount', 'restart_count'],
    ['rssi', 'rssi'],
    ['freeHeap', 'free_heap'],
    ['uptimeSeconds', 'uptime_seconds'],
  ];
  for (const [field, snake] of intTelemetry) {
    const value = read(field, snake);
    if (value !== undefined) {
      if (value === null || value === '') {
        data[field] = null;
      } else {
        const parsed = Number.parseInt(value, 10);
        if (!Number.isFinite(parsed)) throw createError(`${field} must be a number`, 400, 'VALIDATION_ERROR');
        data[field] = parsed;
      }
    }
  }

  for (const [field, snake] of [['latitude', 'latitude'], ['longitude', 'longitude']]) {
    const value = read(field, snake);
    if (value !== undefined) {
      if (value === null || value === '') {
        data[field] = null;
      } else {
        const parsed = Number(value);
        if (!Number.isFinite(parsed)) throw createError(`${field} must be a number`, 400, 'VALIDATION_ERROR');
        data[field] = parsed;
      }
    }
  }

  return data;
}


// includeDeleted = false → หน้าปกติ (ไม่เอาสินค้าที่ลบ)
// includeDeleted = true  → หน้าจัดการสินค้า (เอาทั้งหมด เพื่อ restore)
export async function listProducts({ includeDeleted = false } = {}) {
  const products = await prisma.product.findMany({
    where: includeDeleted ? undefined : { isDeleted: false },
    orderBy: { name: 'asc' },
  });

  return products.map((product) => formatProductPublic(product));
}

export async function listMachines(options = {}) {
  const page = toPositiveInt(options.page, 1, 100000);
  const limit = toPositiveInt(options.limit, 20, 100);
  const search = String(options.search ?? '').trim();
  const status = options.status && MACHINE_STATUSES.includes(options.status) ? options.status : null;
  const connectionStatus = options.connectionStatus && CONNECTION_STATUSES.includes(options.connectionStatus)
    ? options.connectionStatus
    : null;
  const province = String(options.province ?? '').trim();
  const includeDeleted = options.includeDeleted === true;

  const where = {
    ...(includeDeleted ? {} : { isDeleted: false }),
    ...(status ? { status } : {}),
    ...(connectionStatus ? { connectionStatus } : {}),
    ...(province ? { province } : {}),
    ...(search
      ? {
          OR: [
            { name: { contains: search } },
            { location: { contains: search } },
            { province: { contains: search } },
            { firmwareVersion: { contains: search } },
            { carrier: { contains: search } },
          ],
        }
      : {}),
  };

  const [machines, total] = await Promise.all([
    prisma.machine.findMany({
      where,
      orderBy: normalizeSort(options.sortBy, options.sortOrder),
      skip: (page - 1) * limit,
      take: limit,
      select: MACHINE_SELECT_ADMIN,
    }),
    prisma.machine.count({ where }),
  ]);

  let telemetryMap = new Map();
  try {
    telemetryMap = await getLatestTelemetryMap(machines.map((machine) => machine.id));
  } catch {
    telemetryMap = new Map();
  }

  const data = machines.map((machine) => (
      applyLatestTelemetry(formatMachineAdmin(machine), telemetryMap.get(machine.id))
  ));

  return {
    data,
    machines: data,
    pagination: {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit),
    },
  };
}

export async function getMachineDetail(machineId, { includeDeleted = false } = {}) {
  const machine = await prisma.machine.findFirst({
    where: {
      id: machineId,
      ...(includeDeleted ? {} : { isDeleted: false }),
    },
    select: MACHINE_SELECT_ADMIN,
  });

  if (!machine) throw createError(`Machine with id ${machineId} not found`, 404, 'MACHINE_NOT_FOUND');

  return applyLatestTelemetry(
    formatMachineAdmin(machine),
    await getLatestTelemetry(machine.id).catch(() => null),
  );
}

export async function createMachine(payload = {}) {
  const data = normalizeMachinePayload(payload);
  const machine = await prisma.machine.create({
    data,
    select: MACHINE_SELECT_ADMIN,
  });
  return formatMachineAdmin(machine);
}

export async function getAdminMachineSlots(machineId) {
  const machine = await prisma.machine.findUnique({
    where: { id: machineId },
    select: MACHINE_SELECT_ADMIN,
  });

  if (!machine) {
    throw createError(`Machine with id ${machineId} not found`, 404, 'MACHINE_NOT_FOUND');
  }

  const slots = await prisma.slot.findMany({
    where: { machineId },
    include: { product: true },
    orderBy: { slotNumber: 'asc' },
  });

  const slotMap = new Map(slots.map((slot) => [slot.slotNumber, slot]));

  const normalizedSlots = Array.from({ length: MAX_SLOT }, (_, index) => {
    const slotNumber = index + 1;
    const slot = slotMap.get(slotNumber);

    if (!slot) {
      return {
        id: null,
        slot_number: slotNumber,
        stock_quantity: 0,
        product: null,
      };
    }

    // ถ้าสินค้าใน slot ถูก soft delete → แสดงเป็น null (slot ว่าง)
    const product = slot.product && !slot.product.isDeleted
      ? {
          id: slot.product.id,
          name: slot.product.name,
          price: Number(slot.product.price),
          image_url: slot.product.imageUrl,
          description: slot.product.description,
        }
      : null;

    return {
      id: slot.id,
      slot_number: slot.slotNumber,
      stock_quantity: slot.stockQuantity,
      product,
    };
  });

  return {
    machine: applyLatestTelemetry(
      formatMachineAdmin(machine),
      await getLatestTelemetry(machine.id).catch(() => null),
    ),
    slots: normalizedSlots,
  };
}

export async function updateMachineSlot(machineId, slotNumber, payload, auditContext) {
  if (!Number.isInteger(machineId) || machineId < 1) {
    throw createError('machineId must be a positive integer', 400, 'VALIDATION_ERROR');
  }
  if (!Number.isInteger(slotNumber) || slotNumber < MIN_SLOT || slotNumber > MAX_SLOT) {
    throw createError(`slotNumber must be between ${MIN_SLOT} and ${MAX_SLOT}`, 400, 'VALIDATION_ERROR');
  }

  const { product_id, name, price, description, image_url, stock_quantity } = payload;
  const { userId, ipAddress, userAgent } = auditContext || {};

  const machine = await prisma.machine.findUnique({ where: { id: machineId } });
  if (!machine) throw createError(`Machine with id ${machineId} not found`, 404, 'MACHINE_NOT_FOUND');

  const existingSlot = await prisma.slot.findUnique({
    where: { machineId_slotNumber: { machineId, slotNumber } },
    include: { product: true },
  });
  const oldPrice = existingSlot?.product ? Number(existingSlot.product.price) : null;

  return await prisma.$transaction(async (tx) => {
    let product;
    let isNewProduct = false; // Flag สำหรับเช็คว่ามีการสร้างสินค้าใหม่

    if (product_id) {
      const existing = await tx.product.findFirst({
        where: { id: product_id, isDeleted: false },
      });
      if (!existing) {
        throw createError('สินค้านี้ถูกลบไปแล้ว ไม่สามารถเลือกใช้งานได้', 400, 'PRODUCT_DELETED');
      }

      product = await tx.product.update({
        where: { id: product_id },
        data: {
          name:        name?.trim()        || undefined,
          price:       price !== undefined  ? Number(price) : undefined,
          description: description?.trim()  || undefined,
          imageUrl:    image_url?.trim()    || undefined,
        },
      });
    } else {
      if (!name?.trim() || price === undefined || Number(price) < 0) {
        throw createError('Product name and valid price are required for new products', 400, 'VALIDATION_ERROR');
      }
      product = await tx.product.create({
        data: {
          name:        name.trim(),
          price:       Number(price),
          description: description?.trim() || null,
          imageUrl:    image_url?.trim()   || null,
        },
      });
      isNewProduct = true; // กำหนดค่าเป็น true เมื่อสร้างสำเร็จ
    }

    // 1. Log Create Product (ทำก่อนอัปเดต Slot และทำเฉพาะกรณีสร้างใหม่)
    if (isNewProduct && auditContext) {
      await logProductCreated({
        userId,
        productId: product.id,
        name:      product.name,
        price:     Number(product.price),
        ipAddress,
        userAgent,
      }, tx); // ควรส่ง tx ไปให้ logger ด้วยหาก logger บันทึกลง database เดียวกัน
    }

    const slot = await tx.slot.upsert({
      where: { machineId_slotNumber: { machineId, slotNumber } },
      update: {
        productId:     product.id,
        stockQuantity: stock_quantity !== undefined ? Number(stock_quantity) : (existingSlot?.stockQuantity ?? 0),
      },
      create: {
        machineId,
        slotNumber,
        productId:     product.id,
        stockQuantity: stock_quantity !== undefined ? Number(stock_quantity) : 0,
      },
      include: { product: true },
    });

    // 2. Log Update Slot (ทำทีหลังสุด)
    if (auditContext) {
      await logSlotUpdated({
        userId,
        machineId,
        slotNumber,
        productId: product.id,
        oldStock:  existingSlot?.stockQuantity ?? 0,
        newStock:  slot.stockQuantity,
        ipAddress,
        userAgent,
      }, tx);
    }

    return {
      id:             slot.id,
      slot_number:    slot.slotNumber,
      stock_quantity: slot.stockQuantity,
      old_price:      oldPrice,
      product: {
        id:          slot.product.id,
        name:        slot.product.name,
        price:       Number(slot.product.price),
        image_url:   slot.product.imageUrl,
        description: slot.product.description,
      },
    };
  });
}
export async function updateMachineStatus(machineId, newStatus) {
  if (!['ACTIVE', 'INACTIVE', 'MAINTENANCE'].includes(newStatus)) {
    const err = new Error('Invalid status. Must be ACTIVE, INACTIVE or MAINTENANCE');
    err.statusCode = 400;
    throw err;
  }

  const updatedMachine = await prisma.machine.update({
    where: { id: Number(machineId) },
    data: { status: newStatus },
    select: MACHINE_SELECT_ADMIN,
  });

  return formatMachineAdmin(updatedMachine);
}

export async function updateMachine(machineId, payload = {}) {
  const data = normalizeMachinePayload(payload, { partial: true });

  if (Object.keys(data).length === 0) {
    throw createError('No machine fields to update', 400, 'VALIDATION_ERROR');
  }

  const existing = await prisma.machine.findFirst({
    where: { id: Number(machineId), isDeleted: false },
    select: { id: true },
  });
  if (!existing) throw createError(`Machine with id ${machineId} not found`, 404, 'MACHINE_NOT_FOUND');

  const updatedMachine = await prisma.machine.update({
    where: { id: existing.id },
    data,
    select: MACHINE_SELECT_ADMIN,
  });

  return formatMachineAdmin(updatedMachine);
}

export async function deleteMachine(machineId) {
  const machine = await prisma.machine.findFirst({
    where: { id: Number(machineId), isDeleted: false },
    select: { id: true },
  });
  if (!machine) throw createError(`Machine with id ${machineId} not found`, 404, 'MACHINE_NOT_FOUND');

  const deleted = await prisma.machine.update({
    where: { id: machine.id },
    data: {
      isDeleted: true,
      deletedAt: new Date(),
      status: 'INACTIVE',
      connectionStatus: 'OFFLINE',
      operationalState: 'IDLE',
    },
    select: MACHINE_SELECT_ADMIN,
  });

  return formatMachineAdmin(deleted);
}

export async function restoreMachine(machineId) {
  const machine = await prisma.machine.findFirst({
    where: { id: Number(machineId), isDeleted: true },
    select: { id: true },
  });
  if (!machine) throw createError(`Deleted machine with id ${machineId} not found`, 404, 'MACHINE_NOT_FOUND');

  const restored = await prisma.machine.update({
    where: { id: machine.id },
    data: { isDeleted: false, deletedAt: null },
    select: MACHINE_SELECT_ADMIN,
  });

  return formatMachineAdmin(restored);
}

export async function listAdminLogs({ page = 1, limit = 50, machineId, action } = {}) {
  const where = {
    ...(machineId ? { machineId: Number(machineId) } : {}),
    ...(action    ? { action }                       : {}),
  };

  const [logs, total] = await Promise.all([
    prisma.adminLog.findMany({
      where,
      include: {
        user:    { select: { id: true, email: true } },
        machine: { select: { uuid: true, name: true } },
      },
      orderBy: { createdAt: 'desc' },
      skip:  (page - 1) * limit,
      take:  limit,
    }),
    prisma.adminLog.count({ where }),
  ]);

  return {
    logs: logs.map((log) => ({
      id:         log.id,
      action:     log.action,
      details:    log.details,
      created_at: log.createdAt,
      user:       log.user,
      machine:    formatMachineRelationBrief(log.machine),
    })),
    pagination: { page, limit, total, totalPages: Math.ceil(total / limit) },
  };
}
