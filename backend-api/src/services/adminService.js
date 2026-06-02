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


// includeDeleted = false → หน้าปกติ (ไม่เอาสินค้าที่ลบ)
// includeDeleted = true  → หน้าจัดการสินค้า (เอาทั้งหมด เพื่อ restore)
export async function listProducts({ includeDeleted = false } = {}) {
  const products = await prisma.product.findMany({
    where: includeDeleted ? undefined : { isDeleted: false },
    orderBy: { name: 'asc' },
  });

  return products.map((product) => formatProductPublic(product));
}

export async function listMachines(status = null) {
  const machines = await prisma.machine.findMany({
    where: status ? { status } : undefined,
    orderBy: { name: 'asc' },
    select: MACHINE_SELECT_ADMIN,
  });
  let telemetryMap = new Map();
  try {
    telemetryMap = await getLatestTelemetryMap(machines.map((machine) => machine.id));
  } catch {
    telemetryMap = new Map();
  }

  return {
    machines: machines.map((machine) => (
      applyLatestTelemetry(formatMachineAdmin(machine), telemetryMap.get(machine.id))
    )),
  };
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

export async function updateMachineSlot(machineId, slotNumber, payload) {
  if (!Number.isInteger(machineId) || machineId < 1) {
    throw createError('machineId must be a positive integer', 400, 'VALIDATION_ERROR');
  }
  if (!Number.isInteger(slotNumber) || slotNumber < MIN_SLOT || slotNumber > MAX_SLOT) {
    throw createError(`slotNumber must be between ${MIN_SLOT} and ${MAX_SLOT}`, 400, 'VALIDATION_ERROR');
  }

  const { product_id, name, price, description, image_url, stock_quantity } = payload;

  const machine = await prisma.machine.findUnique({ where: { id: machineId } });
  if (!machine) throw createError(`Machine with id ${machineId} not found`, 404, 'MACHINE_NOT_FOUND');

  const existingSlot = await prisma.slot.findUnique({
    where: { machineId_slotNumber: { machineId, slotNumber } },
    include: { product: true },
  });
  const oldPrice = existingSlot?.product ? Number(existingSlot.product.price) : null;

  return await prisma.$transaction(async (tx) => {
    let product;

    if (product_id) {
      // ตรวจสอบว่าสินค้านี้ยังไม่ถูก soft delete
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
  const data = {};

  if (payload.name !== undefined) data.name = String(payload.name).trim();
  if (payload.location !== undefined) data.location = String(payload.location).trim();
  if (payload.status !== undefined) {
    if (!['ACTIVE', 'INACTIVE', 'MAINTENANCE'].includes(payload.status)) {
      throw createError('Invalid status. Must be ACTIVE, INACTIVE or MAINTENANCE', 400, 'VALIDATION_ERROR');
    }
    data.status = payload.status;
  }

  const telemetry = payload.telemetry ?? {};
  if (telemetry.firmware_version !== undefined) data.firmwareVersion = telemetry.firmware_version || null;
  if (telemetry.hardware_version !== undefined) data.hardwareVersion = telemetry.hardware_version || null;
  if (telemetry.carrier !== undefined) data.carrier = telemetry.carrier || null;
  if (telemetry.signal_type !== undefined) data.signalType = telemetry.signal_type || null;
  if (telemetry.province !== undefined) data.province = telemetry.province || null;
  if (telemetry.latitude !== undefined) data.latitude = telemetry.latitude === null ? null : Number(telemetry.latitude);
  if (telemetry.longitude !== undefined) data.longitude = telemetry.longitude === null ? null : Number(telemetry.longitude);

  if (Object.keys(data).length === 0) {
    throw createError('No machine fields to update', 400, 'VALIDATION_ERROR');
  }

  const updatedMachine = await prisma.machine.update({
    where: { id: Number(machineId) },
    data,
    select: MACHINE_SELECT_ADMIN,
  });

  return formatMachineAdmin(updatedMachine);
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
