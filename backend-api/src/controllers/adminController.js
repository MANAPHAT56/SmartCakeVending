import * as adminService from '../services/adminService.js';
import { createPresignedUpload } from '../services/s3Service.js';
import { success } from '../utils/apiResponse.js';
import { publishOpenDoorByAdmin } from '../services/mqttService.js';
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
    const slot       = await adminService.updateMachineSlot(machineId, slotNumber, req.body);

    await adminService.logAdminAction({
      userId:    req.user.id,
      machineId,
      action:    'UPDATE_SLOT',
      details: {
        slotNumber,
        productName: req.body.name,
        oldPrice:    slot.old_price,   // ++ มาจาก service
        newPrice:    req.body.price,
        newStock:    req.body.stock_quantity,
      },
    });

    // ไม่ส่ง old_price ออกไปหา client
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

    const result = await adminService.updateMachineStatus(machineId, status);

    // ++ log
    await adminService.logAdminAction({
      userId:    req.user.id,
      machineId,
      action:    'UPDATE_MACHINE_STATUS',
      details:   { newStatus: status },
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
    const machineId  = Number.parseInt(req.params.machineId, 10);
    const slotNumber = Number.parseInt(req.body.slot, 10);
    const adminId    = req.user.id; // ← มาจาก JWT middleware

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

    // ส่ง adminId เข้าไปด้วย
    const result = await publishOpenDoorByAdmin(machineId, slotNumber, adminId);

    // log ลง AdminLog
    await adminService.logAdminAction({
      userId:    adminId,
      machineId,
      action:    'OPEN_SLOT',
      details:   JSON.stringify({ slotNumber }),
    });

    return success(res, {
      message: 'Open door command published',
      mqtt:    result,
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