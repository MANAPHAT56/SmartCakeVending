import * as checkoutService from '../services/checkoutService.js';
import { success } from '../utils/apiResponse.js';

export async function createCheckout(req, res, next) {
  try {
    const machineId = Number.parseInt(req.body.machine_id, 10);
    const slotNumber = Number.parseInt(req.body.slot_number, 10);

    const result = await checkoutService.createCheckout({
      machineId,
      slotNumber,
      billingEmail: req.body.billing_email,
    });
    return success(res, result, 201);
  } catch (err) {
    next(err);
  }
}
