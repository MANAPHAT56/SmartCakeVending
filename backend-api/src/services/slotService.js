import { prisma } from '../lib/prisma.js';

const SLOT_COUNT = 12;

function formatProduct(product) {
  // กรองสินค้าที่ถูก soft delete ออก → แสดงเป็น null (slot ว่าง)
  if (!product || product.isDeleted) {
    return null;
  }

  return {
    id:          product.id,
    name:        product.name,
    price:       Number(product.price),
    image_url:   product.imageUrl,
    description: product.description,
  };
}

function formatSlot(slot) {
  return {
    id:             slot.id,
    slot_number:    slot.slotNumber,
    stock_quantity: slot.stockQuantity,
    product:        formatProduct(slot.product),
  };
}

export async function getMachineSlotsWithProducts(machineId) {
  const machine = await prisma.machine.findUnique({
    where: { id: machineId },
    select: {
      id:               true,
      name:             true,
      location:         true,
      status:           true,
      connectionStatus: true,
    },
  });

  if (!machine) {
    const err = new Error(`Machine with id ${machineId} not found`);
    err.statusCode = 404;
    err.code = 'MACHINE_NOT_FOUND';
    throw err;
  }

  const slots = await prisma.slot.findMany({
    where:   { machineId },
    include: { product: true }, // ดึงมาทั้งหมด แล้วให้ formatProduct กรอง isDeleted เอง
    orderBy: { slotNumber: 'asc' },
  });

  const slotMap = new Map(slots.map((slot) => [slot.slotNumber, slot]));

  const normalizedSlots = Array.from({ length: SLOT_COUNT }, (_, index) => {
    const slotNumber = index + 1;
    const existing = slotMap.get(slotNumber);

    if (existing) {
      return formatSlot(existing);
    }

    return {
      id:             null,
      slot_number:    slotNumber,
      stock_quantity: 0,
      product:        null,
    };
  });

  return {
    machine: {
      id:        machine.id,
      name:      machine.name,
      location:  machine.location,
      status:    machine.status,
      is_online: machine.connectionStatus === 'ONLINE',
    },
    slots: normalizedSlots,
  };
}