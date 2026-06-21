import { prisma } from '../lib/prisma.js';
import { broadcastAdminEvent } from '../routes/machineStream.js';


// ─── helpers ──────────────────────────────────────────────


async function findActiveUnresolvedNotification(machineId, type) {
  return prisma.notification.findFirst({
    where: {
      machineId,
      type,
      resolvedAt: null,
    },
    include: { items: true },
    orderBy: {
      createdAt: 'desc',
    },
  });
}
function buildStockMessage(machineName, count) {
  return `ตู้ ${machineName} มีสินค้า ${count} ช่องหมดสต็อก`;
}

async function broadcastNotification(notification) {
  broadcastAdminEvent({
    type: 'notification.updated',
    notification: {
      id:        notification.id,
      type:      notification.type,
      machineId: notification.machineId,
      title:     notification.title,
      message:   notification.message,
      isRead:    notification.isRead,
      count:     notification.items?.length ?? 0,
      createdAt: notification.createdAt,
    },
  });
}

// ─── OUT_OF_STOCK ──────────────────────────────────────────

export async function handleOutOfStock({ machineId, slotNumber, productId, productName }) {
  const machine = await prisma.machine.findUnique({
    where: { id: Number(machineId) },
    select: { name: true },
  });
  const machineName = machine?.name ?? `#${machineId}`;

  const existing = await findActiveUnresolvedNotification(Number(machineId), 'OUT_OF_STOCK');

  if (existing) {
    // slot นี้มี item อยู่แล้วหรือยัง
    const alreadyLogged = existing.items.some((i) => i.slotNumber === slotNumber);
    if (alreadyLogged) return;

    const newCount = existing.items.length + 1;
    const updated = await prisma.notification.update({
      where: { id: existing.id },
      data: {
        message: buildStockMessage(machineName, newCount),
        items: {
          create: { 
            slotNumber, 
            productId: productId ?? null, // 🟢 2. เพิ่ม productId ตอนอัปเดต
            productName: productName ?? 'ไม่ทราบสินค้า' 
          },
        },
      },
      include: { items: true },
    });

    await broadcastNotification(updated);
    return updated;
  }

  // สร้างใหม่
  const created = await prisma.notification.create({
    data: {
      type:      'OUT_OF_STOCK',
      machineId: Number(machineId),
      title:     `สินค้าหมด — ${machineName}`,
      message:   buildStockMessage(machineName, 1),
      items: {
        create: { 
          slotNumber, 
          productId: productId ?? null, // 🟢 3. เพิ่ม productId ตอนสร้างใหม่
          productName: productName ?? 'ไม่ทราบสินค้า' 
        },
      },
    },
    include: { items: true },
  });

  await broadcastNotification(created);
  return created;
}
// ─── DOOR_OPEN ─────────────────────────────────────────────
// ใช้เฉพาะกรณี "ประตูถูกงัด / เปิดโดยไม่ได้รับอนุญาต"
// DOOR_OPEN_ADMIN และ DOOR_OPEN_CUSTOMER ไม่ผ่านฟังก์ชันนี้

// ─── DOOR_OPEN ─────────────────────────────────────────────
export async function handleDoorOpen({ machineId, slotNumber }) {
  const parsedMachineId = Number(machineId);
  const parsedSlotNumber = Number(slotNumber);
  const hasSlotNumber = Number.isInteger(parsedSlotNumber) && parsedSlotNumber > 0;

  // 🟢 1. ตรวจสอบสต็อกสินค้าก่อน (ถ้ามีการระบุช่อง)
  if (hasSlotNumber) {
    const slot = await prisma.slot.findUnique({
      where: {
        machineId_slotNumber: {
          machineId: parsedMachineId,
          slotNumber: parsedSlotNumber,
        },
      },
      select: { stockQuantity: true },
    });

    // หากไม่พบข้อมูลช่อง หรือ สินค้าหมดแล้ว (สต็อก <= 0) ให้หยุดการทำงานและไม่แจ้งเตือน
    if (!slot || slot.stockQuantity <= 0) {
      console.log(`[DOOR_OPEN] Ignored: Machine ${parsedMachineId} Slot ${parsedSlotNumber} is empty. No product to steal.`);
      return null; 
    }
  }

  // 🟢 2. ดึงข้อมูลตู้เพื่อใช้ตั้งชื่อ
  const machine = await prisma.machine.findUnique({
    where: { id: parsedMachineId },
    select: { name: true },
  });
  const machineName = machine?.name ?? `#${parsedMachineId}`;

  // 🟢 3. ตรวจสอบการแจ้งเตือนที่ค้างอยู่ (Active)
  const existing = await findActiveDoorNotification(parsedMachineId);
  
  if (existing) {
    // ถ้าเจออันเดิมที่ยังไม่อ่าน/ยังไม่เคลียร์ -> อัปเดตเวลาตัวเดิมลงไป
    const updated = await prisma.notification.update({
      where: { id: existing.id },
      data: {
        updatedAt: new Date(), // บังคับดันเวลาให้เป็นปัจจุบัน
        ...(hasSlotNumber && !existing.items.some((item) => item.slotNumber === parsedSlotNumber)
          ? {
              items: {
                create: {
                  slotNumber: parsedSlotNumber,
                  detail: 'Unauthorized door open detected',
                },
              },
            }
          : {}),
      },
      include: { items: true },
    });

    await broadcastNotification(updated);
    return updated;
  }

  // 🟢 4. สร้างการแจ้งเตือนใหม่ (กรณีไม่มีค้างไว้)
  const created = await prisma.notification.create({
    data: {
      type: 'DOOR_OPEN',
      machineId: parsedMachineId,
      title: `พบการเปิดประตูผิดปกติ — ${machineName}`,
      message: hasSlotNumber
        ? `ตู้ ${machineName} ตรวจพบการเปิดช่อง ${parsedSlotNumber} โดยไม่ได้รับอนุญาต กรุณาตรวจสอบทันที`
        : `ตู้ ${machineName} ตรวจพบการเปิดประตูโดยไม่ได้รับอนุญาต กรุณาตรวจสอบทันที`,
      ...(hasSlotNumber
        ? {
            items: {
              create: {
                slotNumber: parsedSlotNumber,
                detail: 'Unauthorized door open detected',
              },
            },
          }
        : {}),
    },
    include: { items: true },
  });

  await broadcastNotification(created);
  return created;
}

// ─── ERROR ─────────────────────────────────────────────────
export async function handleMachineError({ machineId, errorMessage }) {
  const machine = await prisma.machine.findUnique({
    where: { id: Number(machineId) },
    select: { name: true },
  });
  const machineName = machine?.name ?? `#${machineId}`;

  const existing = await findActiveUnresolvedNotification(Number(machineId), 'ERROR');
  
  if (existing) {
    // 🟢 ถ้าเจออาการขัดข้องเดิมที่ยังไม่อ่าน -> ไม่ออกรายงานใหม่ แต่อัปเดตเวลาตัวเดิม (และอัปเดตข้อความ error เผื่อรหัสเปลี่ยน)
    const updated = await prisma.notification.update({
      where: { id: existing.id },
      data: {
        message: errorMessage ?? existing.message,
        updatedAt: new Date(), // บังคับดันเวลาให้เป็นปัจจุบัน
      },
      include: { items: true },
    });

    await broadcastNotification(updated);
    return updated;
  }

  // สร้างใหม่ (กรณีเครื่องเพิ่งเสียครั้งแรก)
  const created = await prisma.notification.create({
    data: {
      type:      'ERROR',
      machineId: Number(machineId),
      title:     `เครื่องขัดข้อง — ${machineName}`,
      message:   errorMessage ?? `ตู้ ${machineName} รายงานข้อผิดพลาด`,
    },
    include: { items: true },
  });

  await broadcastNotification(created);
  return created;
}
async function findActiveDoorNotification(machineId) {
  return prisma.notification.findFirst({
    where: {
      machineId,
      type: 'DOOR_OPEN',
      resolvedAt: null, // ไม่สน isRead
    },
    include: { items: true },
    orderBy: {
      createdAt: 'desc',
    },
  });
}
// ─── resolve (เมื่อ state กลับ IDLE) ──────────────────────
// resolve เฉพาะ DOOR_OPEN (งัด) และ ERROR เท่านั้น
// DOOR_OPEN_ADMIN / DOOR_OPEN_CUSTOMER ไม่มี notification ใน DB จึงไม่ต้อง resolve

export async function resolveNotification(machineId, type) {
  const targets = await prisma.notification.findMany({
    where: {
      machineId:  Number(machineId),
      type,
      resolvedAt: null,   // ← เอาแค่นี้พอ ไม่ต้องเช็ค isRead
    },
    select: { id: true },
  });

  if (targets.length === 0) return;

  const ids = targets.map((n) => n.id);

  await prisma.notification.updateMany({
    where: { id: { in: ids } },
    data:  { resolvedAt: new Date() },
  });

  for (const id of ids) {
    broadcastAdminEvent({
      type:           'notification.resolved',
      notificationId: id,
      machineId:      Number(machineId),
      notifType:      type,
    });
  }
}
