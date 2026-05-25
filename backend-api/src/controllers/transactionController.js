import * as transactionService from '../services/transactionService.js';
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
