import { prisma } from '../lib/prisma.js';

export async function listMachines() {
  const machines = await prisma.machine.findMany({
    where: { status: 'ACTIVE' },
    orderBy: { name: 'asc' },
    select: {
      id: true,
      name: true,
      location: true,
      status: true,
      isOnline: true,
    },
  });

  return {
    machines: machines.map((machine) => ({
      id: machine.id,
      name: machine.name,
      location: machine.location,
      status: machine.status,
      is_online: machine.isOnline,
    })),
  };
}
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