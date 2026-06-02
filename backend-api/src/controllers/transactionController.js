import * as transactionService from '../services/transactionService.js';
import { resolveMachineRef } from '../utils/resolveMachine.js';
import { success } from '../utils/apiResponse.js';

export async function getTransactionById(req, res, next) {
  try {
    const transactionId = Number.parseInt(req.params.transactionId, 10);
    const result = await transactionService.getTransactionStatus(transactionId);
    return success(res, result);
  } catch (err) {
    next(err);
  }
}

export async function getAllTransactions(req, res, next) {
  try {
    // ป้องกัน browser/proxy cache → ไม่ส่ง 304
    res.set('Cache-Control', 'no-store, no-cache, must-revalidate');
    res.set('Pragma', 'no-cache');

    const page  = Number.parseInt(req.query.page,  10) || 1;
    const limit = Number.parseInt(req.query.limit, 10) || 10;

    let machineIdFilter;
    const machineRef = req.query.machine_uuid ?? req.query.machine_id;
    if (machineRef) {
      const resolved = await resolveMachineRef(machineRef);
      machineIdFilter = resolved.id;
    }

    const filters = {
      paymentStatus: req.query.payment_status || undefined,
      startDate:     req.query.start_date     || undefined,
      endDate:       req.query.end_date       || undefined,

      machineId: machineIdFilter,
      slotNumber: req.query.slot_number  ? Number.parseInt(req.query.slot_number, 10) : undefined,
      productId:  req.query.product_id   ? Number.parseInt(req.query.product_id,  10) : undefined,

      // Decimal/Float ใช้ parseFloat
      minAmount:  req.query.min_amount !== undefined ? Number.parseFloat(req.query.min_amount) : undefined,
      maxAmount:  req.query.max_amount !== undefined ? Number.parseFloat(req.query.max_amount) : undefined,
    };
    // ตัด key ที่ NaN ออก ป้องกัน Prisma รับค่าขยะ
    for (const key of ['machineId', 'slotNumber', 'productId', 'minAmount', 'maxAmount']) {
      if (Number.isNaN(filters[key])) delete filters[key];
    }

    const result = await transactionService.getTransactions(page, limit, filters);
    return success(res, result);
  } catch (err) {
    next(err);
  }
}