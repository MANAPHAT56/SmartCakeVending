import * as adminService from '../services/adminService.js';
import { createPresignedUpload } from '../services/s3Service.js';
import { success } from '../utils/apiResponse.js';
import { resolveMachineRef } from '../utils/resolveMachine.js';
import { publishOpenDoorByAdmin } from '../services/mqttService.js';
import {
  logMachineStatusUpdated,
  logSlotOpened,
  logSlotUpdated
} from '../utils/audit-log.js';

export async function listProducts(req, res, next) {
  try {
    const products = await adminService.listProducts();
    return success(res, { products });
  } catch (err) {
    next(err);
  }
}

export async function getMachineSlots(req, res, next) {
  try {
    const { id: machineId } = await resolveMachineRef(req.params.machineId);
    const data = await adminService.getAdminMachineSlots(machineId);
    return success(res, data);
  } catch (err) {
    next(err);
  }
}
export async function updateSlot(req, res, next) {
  try {
    const { id: machineId } = await resolveMachineRef(req.params.machineId);
    const slotNumber = Number.parseInt(req.params.slotNumber, 10);

    // ── สร้าง auditContext เพื่อส่งไปให้ Service ─────────────────────────────
    const auditContext = {
      userId: req.user.id,
      ipAddress: req.ip,
      userAgent: req.headers['user-agent'],
    };

    // ── before snapshot ──────────────────────────────────────────────────────
    const snapshot   = await adminService.getAdminMachineSlots(machineId);
    const beforeSlot = snapshot.slots.find((s) => s.slot_number === slotNumber);
    const before = {
      productId:     beforeSlot?.product?.id        ?? null,
      productName:   beforeSlot?.product?.name      ?? null,
      price:         beforeSlot?.product?.price     ?? null,
      imageUrl:      beforeSlot?.product?.image_url ?? null,
      stockQuantity: beforeSlot?.stock_quantity     ?? null,
    };

    // ── update ───────────────────────────────────────────────────────────────
    // ส่ง auditContext เป็นพารามิเตอร์ตัวที่ 4
    const slot = await adminService.updateMachineSlot(machineId, slotNumber, req.body, auditContext);

    // ── log ──────────────────────────────────────────────────────────────────
    await logSlotUpdated({
      userId: req.user.id,
      machineId,
      slotNumber,
      before,
      after: {
        productId:     slot.product.id,
        productName:   slot.product.name,
        price:         slot.product.price,
        imageUrl:      slot.product.image_url ?? null,
        stockQuantity: slot.stock_quantity,
      },
      ipAddress: req.ip,
      userAgent: req.headers['user-agent'],
    });

    const { old_price, ...slotResponse } = slot;
    return success(res, { slot: slotResponse });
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

export async function updateMachine(req, res, next) {
  try {
    const { id: machineId } = await resolveMachineRef(req.params.machineId);
    const machine = await adminService.updateMachine(machineId, req.body);
    return success(res, { machine });
  } catch (err) {
    next(err);
  }
}

export async function createMachine(req, res, next) {
  try {
    const machine = await adminService.createMachine(req.body);
    return success(res, { machine }, 201);
  } catch (err) {
    next(err);
  }
}

export async function getMachineDetail(req, res, next) {
  try {
    const includeDeleted = req.query.include_deleted === 'true';
    const { id: machineId } = await resolveMachineRef(req.params.machineId, { includeDeleted });
    const machine = await adminService.getMachineDetail(machineId, { includeDeleted });
    return success(res, { machine });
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
      sortBy: req.query.sortBy ?? req.query.sort_by,
      sortOrder: req.query.sortOrder ?? req.query.sort_order,
      includeDeleted: req.query.include_deleted === 'true',
    });
    return success(res, result);
  } catch (err) {
    next(err);
  }
}

export async function deleteMachine(req, res, next) {
  try {
    const { id: machineId } = await resolveMachineRef(req.params.machineId);
    const machine = await adminService.deleteMachine(machineId);
    return success(res, { machine });
  } catch (err) {
    next(err);
  }
}

export async function restoreMachine(req, res, next) {
  try {
    const { id: machineId } = await resolveMachineRef(req.params.machineId, { includeDeleted: true });
    const machine = await adminService.restoreMachine(machineId);
    return success(res, { machine });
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

    return success(res, {
      message: 'Open door command published',
      mqtt: result,
    });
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
      page:      page      ? Number(page)      : 1,
      limit:     limit     ? Number(limit)     : 50,
      machineId: resolvedMachineId,
      action:    action    || undefined,
    });
    return success(res, result);
  } catch (err) {
    next(err);
  }
}
