import * as adminService from '../services/adminService.js';
import { createPresignedUpload } from '../services/s3Service.js';
import { success } from '../utils/apiResponse.js';
import { resolveMachineRef } from '../utils/resolveMachine.js';
import { publishOpenDoorByAdmin, publishOpenDoorsByAdmin } from '../services/mqttService.js';
import {
  logMachineStatusUpdated,
  logSlotOpened,
} from '../utils/audit-log.js';

export async function getMachineSlots(req, res, next) {
  try {
    const { id: machineId } = await resolveMachineRef(req.params.machineId);
    const data = await adminService.getAdminMachineSlots(machineId);
    return success(res, data);
  } catch (err) {
    next(err);
  }
}

export async function updateMachineStatus(req, res, next) {
  try {
    const { id: machineId, machine: currentMachine } = await resolveMachineRef(req.params.machineId);
    const { status } = req.body;

    if (!status) {
      const err = new Error('Status is required');
      err.statusCode = 400;
      throw err;
    }

    const result = await adminService.updateMachineStatus(machineId, status);

    await logMachineStatusUpdated({
      userId: req.user.id,
      machineId,
      before: { status: currentMachine.status ?? null },
      after:  { status },
      ipAddress: req.ip,
      userAgent: req.headers['user-agent'],
    });

    return success(res, { message: 'Status updated successfully', machine: result });
  } catch (err) {
    next(err);
  }
}

export async function openSlot(req, res, next) {
  try {
    const { id: machineId } = await resolveMachineRef(req.params.machineId);
    const slotNumber = Number.parseInt(req.body.slot, 10);
    const adminId = req.user.id;

    if (Number.isNaN(slotNumber) || slotNumber < 1 || slotNumber > 12) {
      const err = new Error('Invalid slot number');
      err.statusCode = 400;
      throw err;
    }

    const result = await publishOpenDoorByAdmin(machineId, slotNumber, adminId);

    await logSlotOpened({
      userId: adminId,
      machineId,
      slotNumber,
      reason: 'ADMIN_MANUAL_OPEN',
      ipAddress: req.ip,
      userAgent: req.headers['user-agent'],
    });

    return success(res, { message: 'Open door command published', mqtt: result });
  } catch (err) {
    next(err);
  }
}

export async function openSlots(req, res, next) {
  try {
    const { id: machineId } = await resolveMachineRef(req.params.machineId);
    const slots = req.body.slots;
    const adminId = req.user.id;

    if (!Array.isArray(slots) || slots.length === 0) {
      const err = new Error('Invalid slots array');
      err.statusCode = 400;
      throw err;
    }

    for (const slot of slots) {
      if (Number.isNaN(slot) || slot < 1 || slot > 12) {
        const err = new Error(`Invalid slot number: ${slot}`);
        err.statusCode = 400;
        throw err;
      }
    }

    const result = await publishOpenDoorsByAdmin(machineId, slots, adminId);

    for (const slotNumber of slots) {
      await logSlotOpened({
        userId: adminId,
        machineId,
        slotNumber,
        reason: 'ADMIN_MANUAL_OPEN_BULK',
        ipAddress: req.ip,
        userAgent: req.headers['user-agent'],
      });
    }

    return success(res, { message: 'Open doors command published', mqtt: result });
  } catch (err) {
    next(err);
  }
}

export async function createUploadPresign(req, res, next) {
  try {
    const { file_name: fileName, content_type: contentType } = req.body;
    const upload = await createPresignedUpload({ fileName, contentType });
    return success(res, upload, 201);
  } catch (err) {
    next(err);
  }
}

export async function getAdminLogs(req, res, next) {
  try {
    const { page, limit, action } = req.query;
    const machineRef = req.query.machine_uuid ?? req.query.machine_id ?? req.query.machineId;

    let resolvedMachineId;
    if (machineRef) {
      const resolved = await resolveMachineRef(machineRef);
      resolvedMachineId = resolved.id;
    }

    const result = await adminService.listAdminLogs({
      page:      page  ? Number(page)  : 1,
      limit:     limit ? Number(limit) : 50,
      machineId: resolvedMachineId,
      action:    action || undefined,
    });

    return success(res, result);
  } catch (err) {
    next(err);
  }
}
export async function listMachines(req, res, next) {
  try {
    const result = await adminService.listMachines({
      page: req.query.page,
      limit: req.query.limit,
      search: req.query.search,
      province: req.query.province,
      status: req.query.status,
      connectionStatus: req.query.connectionStatus ?? req.query.connection_status,
      registrationStatus: req.query.registrationStatus ?? req.query.registration_status,
      sortBy: req.query.sortBy ?? req.query.sort_by,
      sortOrder: req.query.sortOrder ?? req.query.sort_order,
      includeDeleted: req.query.include_deleted === 'true',
    });
    return success(res, result);
  } catch (err) {
    next(err);
  }
}
