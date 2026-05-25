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
