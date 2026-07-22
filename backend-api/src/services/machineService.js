import { prisma } from '../lib/prisma.js';
import { formatMachineAdmin, MACHINE_SELECT_ADMIN } from '../utils/resolveMachine.js';
import { applyLatestTelemetry, getLatestTelemetry } from './telemetryService.js';

export async function getMachineById(machineId) {
  const machine = await prisma.machine.findUnique({
    where: { id: Number(machineId) },
    select: MACHINE_SELECT_ADMIN,
  });

  if (!machine) {
    const err = new Error(`Machine with id ${machineId} not found`);
    err.statusCode = 404;
    err.code = 'MACHINE_NOT_FOUND';
    throw err;
  }

  let latestTelemetry = null;
  try {
    latestTelemetry = await getLatestTelemetry(machine.id);
  } catch {
    latestTelemetry = null;
  }

  return {
    machine: applyLatestTelemetry(formatMachineAdmin(machine), latestTelemetry),
  };
}

export async function getMachinesForHeartbeatSeed() {
  return prisma.machine.findMany({
    where: {
      connectionStatus: {
        not: 'OFFLINE'
      }
    },
    select: {
      id: true,
      lastSeenAt: true,
      connectionStatus: true,
    }
  });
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
