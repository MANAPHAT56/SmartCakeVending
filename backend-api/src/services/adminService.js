import { prisma } from '../lib/prisma.js';
import { createError } from '../utils/errors.js';

const MIN_SLOT = 1;
const MAX_SLOT = 12;


// includeDeleted = false → หน้าปกติ (ไม่เอาสินค้าที่ลบ)
// includeDeleted = true  → หน้าจัดการสินค้า (เอาทั้งหมด เพื่อ restore)
export async function listProducts({ includeDeleted = false } = {}) {
  const products = await prisma.product.findMany({
    where: includeDeleted ? undefined : { isDeleted: false },
    orderBy: { name: 'asc' },
  });

  return products.map((product) => ({
    id: product.id,
    name: product.name,
    price: Number(product.price),
    image_url: product.imageUrl,
    description: product.description,
    is_deleted: product.isDeleted,
    deleted_at: product.deletedAt,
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
  });

  return updatedMachine;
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