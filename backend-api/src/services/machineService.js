import { prisma } from '../lib/prisma.js';

export async function getMachineById(machineId) {
  const machine = await prisma.machine.findUnique({
    where: { id: machineId },
    select: {
      id: true,
      name: true,
      location: true,
      status: true,
      isOnline: true,
    },
  });

  if (!machine) {
    const err = new Error(`Machine with id ${machineId} not found`);
    err.statusCode = 404;
    err.code = 'MACHINE_NOT_FOUND';
    throw err;
  }

  return {
    machine: {
      id: machine.id,
      name: machine.name,
      location: machine.location,
      status: machine.status,
      is_online: machine.isOnline,
    },
  };
}

// 🟢 [แก้ไขแล้ว] เปลี่ยนมาใช้ Prisma และอัปเดตฟิลด์ updatedAt เพื่อบันทึกเวลา
export async function updateMachineOnlineStatus(machineId, isOnline) {
  await prisma.machine.update({
    where: { 
      id: Number(machineId) 
    },
    data: {
      isOnline: isOnline,
      updatedAt: new Date() 
    },
  });
}

