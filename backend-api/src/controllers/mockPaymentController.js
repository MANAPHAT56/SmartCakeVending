import { simulateSucceededPayment } from '../services/mockPaymentService.js';
import { success } from '../utils/apiResponse.js';

export async function simulateKioskPayment(req, res, next) {
  try {
    const transactionId = Number.parseInt(req.params.transactionId, 10);
    const result = await simulateSucceededPayment(transactionId);
    return success(res, result);
  } catch (err) {
    next(err);
  }
}

export async function simulateMobilePayment(req, res, next) {
  try {
    const result = await simulateSucceededPayment(req.transactionId);
    return success(res, result);
  } catch (err) {
    next(err);
  }
}
