import { prisma } from '../lib/prisma.js';
import { createError } from '../utils/errors.js';

const MIN_SLOT = 1;
const MAX_SLOT = 12;
export async function logAdminAction({ userId, machineId, action, details }) {
  try {
    return await prisma.adminLog.create({
      data: { userId, machineId, action, details },
    });
  } catch (err) {
    console.error('[AdminLog] Failed to write log:', err);
  }
}
export async function listProducts() {
  const products = await prisma.product.findMany({
    orderBy: { name: 'asc' },
  });

  return products.map((product) => ({
    id: product.id,
    name: product.name,
    price: Number(product.price),
    image_url: product.imageUrl,
    description: product.description,
  }));
}

export async function listMachines(status = null) {
  const machines = await prisma.machine.findMany({
    where: status ? { status } : undefined,
    orderBy: { name: 'asc' },
    select: {
      id: true,
      name: true,
      location: true,
      status: true,
      connectionStatus: true,
      operationalState: true,
      lastSeenAt: true,
    },
  });

  return {
    machines: machines.map((machine) => ({
      id: machine.id,
      name: machine.name,
      location: machine.location,
      service_status:    machine.status,
      connection_status: machine.connectionStatus,
      operational_state: machine.operationalState,
      last_seen_at:      machine.lastSeenAt,
    })),
  };
}

export async function getAdminMachineSlots(machineId) {
  const machine = await prisma.machine.findUnique({
    where: { id: machineId },
    select: {
      id: true,
      name: true,
      location: true,
      status: true,
      connectionStatus: true,
      operationalState: true,
      lastSeenAt: true,
    },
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

    return {
      id: slot.id,
      slot_number: slot.slotNumber,
      stock_quantity: slot.stockQuantity,
      product: slot.product
        ? {
            id: slot.product.id,
            name: slot.product.name,
            price: Number(slot.product.price),
            image_url: slot.product.imageUrl,
            description: slot.product.description,
          }
        : null,
    };
  });

  return {
    machine: {
      id: machine.id,
      name: machine.name,
      location: machine.location,
      service_status:    machine.status,
      connection_status: machine.connectionStatus,
      operational_state: machine.operationalState,
      last_seen_at:      machine.lastSeenAt,
    },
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

  const { name, price, description, image_url, stock_quantity } = payload;

  if (!name?.trim()) {
    throw createError('Product name is required', 400, 'VALIDATION_ERROR');
  }

  if (price === undefined || price === null || Number.isNaN(Number(price)) || Number(price) < 0) {
    throw createError('Valid price is required', 400, 'VALIDATION_ERROR');
  }

  if (stock_quantity !== undefined && (!Number.isInteger(stock_quantity) || stock_quantity < 0)) {
    throw createError('stock_quantity must be a non-negative integer', 400, 'VALIDATION_ERROR');
  }

  const machine = await prisma.machine.findUnique({ where: { id: machineId } });
  if (!machine) {
    throw createError(`Machine with id ${machineId} not found`, 404, 'MACHINE_NOT_FOUND');
  }

  const existingSlot = await prisma.slot.findUnique({
    where: { machineId_slotNumber: { machineId, slotNumber } },
    include: { product: true },
  });
const oldPrice = existingSlot?.product ? Number(existingSlot.product.price) : null;

  const productData = {
    name: name.trim(),
    price: Number(price),
    description: description?.trim() || null,
    imageUrl: image_url?.trim() || null,
  };

  const result = await prisma.$transaction(async (tx) => {
    let product;

    if (existingSlot?.productId) {
      const sharedSlotCount = await tx.slot.count({
        where: {
          productId: existingSlot.productId,
          OR: [
            { machineId: { not: machineId } },
            { slotNumber: { not: slotNumber } },
          ],
        },
      });

      if (sharedSlotCount > 0) {
        product = await tx.product.create({ data: productData });
      } else {
        product = await tx.product.update({
          where: { id: existingSlot.productId },
          data: productData,
        });
      }
    } else {
      product = await tx.product.create({ data: productData });
    }

    const slot = await tx.slot.upsert({
      where: { machineId_slotNumber: { machineId, slotNumber } },
      update: {
        productId: product.id,
        stockQuantity: stock_quantity ?? existingSlot?.stockQuantity ?? 0,
      },
      create: {
        machineId,
        slotNumber,
        productId: product.id,
        stockQuantity: stock_quantity ?? 0,
      },
      include: { product: true },
    });

    return slot;
  });

  return {
    id: result.id,
    slot_number: result.slotNumber,
    stock_quantity: result.stockQuantity,
     old_price: oldPrice, // ++ ส่งกลับไปให้ controller
    product: {
      id: result.product.id,
      name: result.product.name,
      price: Number(result.product.price),
      image_url: result.product.imageUrl,
      description: result.product.description,
    },
  };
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
  });

  return updatedMachine;
}
// เดิม logAdminAction ไม่มี try/catch → แก้ให้ไม่พัง main flow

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
        machine: { select: { id: true, name: true } },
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
      machine:    log.machine ?? null,
    })),
    pagination: { page, limit, total, totalPages: Math.ceil(total / limit) },
  };
}