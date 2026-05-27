import { prisma } from '../lib/prisma.js';

export async function getMachineById(machineId) {
  const machine = await prisma.machine.findUnique({
    where: { id: Number(machineId) },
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

      service_status: machine.status,
      connection_status: machine.connectionStatus,
      operational_state: machine.operationalState,

      last_seen_at: machine.lastSeenAt,
    },
  };
}

export async function updateMachineConnectionStatus(
  machineId,
  connectionStatus,
) {
  await prisma.machine.update({
    where: {
      id: Number(machineId),
    },
    data: {
      connectionStatus,
      lastSeenAt:
        connectionStatus === 'ONLINE'
          ? new Date()
          : undefined,
    },
  });
}

export async function updateMachineHeartbeat(
  machineId,
  {
    operationalState,
    connectionStatus = 'ONLINE',
  } = {},
) {
  await prisma.machine.update({
    where: {
      id: Number(machineId),
    },
    data: {
      connectionStatus,
      operationalState,
      lastSeenAt: new Date(),
    },
  });
}

