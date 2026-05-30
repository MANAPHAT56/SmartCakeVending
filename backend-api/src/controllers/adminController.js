import * as adminService from '../services/adminService.js';
import { createPresignedUpload } from '../services/s3Service.js';
import { success } from '../utils/apiResponse.js';
import { publishOpenDoorByAdmin } from '../services/mqttService.js';
import {
  logMachineStatusUpdated,
  logSlotOpened,
  logSlotUpdated,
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
    const machineId = Number.parseInt(req.params.machineId, 10);
    const data = await adminService.getAdminMachineSlots(machineId);
    return success(res, data);
  } catch (err) {
    next(err);
  }
}
export async function updateSlot(req, res, next) {
  try {
    const machineId  = Number.parseInt(req.params.machineId, 10);
    const slotNumber = Number.parseInt(req.params.slotNumber, 10);

    // ── before snapshot ──────────────────────────────────────────────────────
    const snapshot   = await adminService.getAdminMachineSlots(machineId);
    const beforeSlot = snapshot.slots.find((s) => s.slot_number === slotNumber);
    const before = {
      productId:     beforeSlot?.product?.id        ?? null,
      productName:   beforeSlot?.product?.name      ?? null,
      price:         beforeSlot?.product?.price     ?? null,
      imageUrl:      beforeSlot?.product?.image_url ?? null,  // ← เพิ่ม
      stockQuantity: beforeSlot?.stock_quantity     ?? null,
    };

    // ── update ───────────────────────────────────────────────────────────────
    const slot = await adminService.updateMachineSlot(machineId, slotNumber, req.body);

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
        imageUrl:      slot.product.image_url ?? null,  // ← เพิ่ม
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
    const machineId = Number.parseInt(req.params.machineId, 10);
    const { status } = req.body;

    if (Number.isNaN(machineId) || machineId < 1) {
      const err = new Error('Invalid machine id');
      err.statusCode = 400;
      err.code = 'VALIDATION_ERROR';
      throw err;
    }

    if (!status) {
      const err = new Error('Status is required');
      err.statusCode = 400;
      throw err;
    }

    // before snapshot ก่อน update
    const machines = await adminService.listMachines();
    const currentMachine = machines.machines.find((m) => m.id === machineId);

    const result = await adminService.updateMachineStatus(machineId, status);

    await logMachineStatusUpdated({
      userId: req.user.id,
      machineId,
      before: { status: currentMachine?.service_status ?? null },
      after:  { status },
      ipAddress: req.ip,
      userAgent: req.headers['user-agent'],
    });

    return success(res, { message: 'Status updated successfully', machine: result });
  } catch (err) {
    next(err);
  }
}

export async function listMachines(req, res, next) {
  try {
    const result = await adminService.listMachines();
    return success(res, result);
  } catch (err) {
    next(err);
  }
}

export async function openSlot(req, res, next) {
  try {
    const machineId = Number.parseInt(req.params.machineId, 10);
    const slotNumber = Number.parseInt(req.body.slot, 10);
    const adminId = req.user.id;

    if (Number.isNaN(machineId) || machineId < 1) {
      const err = new Error('Invalid machine id');
      err.statusCode = 400;
      throw err;
    }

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
    const { page, limit, machineId, action } = req.query;
    const result = await adminService.listAdminLogs({
      page:      page      ? Number(page)      : 1,
      limit:     limit     ? Number(limit)     : 50,
      machineId: machineId ? Number(machineId) : undefined,
      action:    action    || undefined,
    });
    return success(res, result);
  } catch (err) {
    next(err);
  }
}