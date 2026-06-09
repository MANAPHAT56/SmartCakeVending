import * as checkoutService from '../services/checkoutService.js';
import { resolveMachineRef } from '../utils/resolveMachine.js';
import { success } from '../utils/apiResponse.js';
import { getTransactionState } from '../services/redisStateService.js';

export async function createCheckout(req, res, next) {
  try {
    const machineRef = req.body.machine_uuid ?? req.body.machine_id;
    const { id: machineId } = await resolveMachineRef(machineRef);
    const slotNumber = Number.parseInt(req.body.slot_number, 10);

    const result = await checkoutService.createCheckout({
      machineId,
      slotNumber,
    });
    
    // For kiosk standard orders, they own the checkout right away
    await checkoutService.payCheckout({
      transactionId: result.transaction_id,
      billingEmail: req.body.billing_email,
      owner: 'kiosk',
    });

    // To maintain compatibility with existing kiosk UI that expects Stripe details right after createCheckout
    // (If the kiosk wants to generate the payment immediately)
    // Actually, maybe we should let it return the payCheckout result
    const payResult = await checkoutService.payCheckout({
      transactionId: result.transaction_id,
      billingEmail: req.body.billing_email,
      owner: 'kiosk',
    });

    return success(res, payResult, 201);
  } catch (err) {
    next(err);
  }
}

export async function kioskPayCheckout(req, res, next) {
  try {
    const transactionId = Number.parseInt(req.params.transactionId, 10);
    
    // Check if Kiosk really owns it
    const state = await getTransactionState(transactionId);
    if (state && state.checkoutOwner !== 'kiosk') {
      return res.status(403).json({ success: false, message: 'Kiosk does not own this checkout' });
    }

    const result = await checkoutService.payCheckout({
      transactionId,
      billingEmail: req.body.billing_email,
      owner: 'kiosk',
    });

    return success(res, result);
  } catch (err) {
    next(err);
  }
}

export async function getKioskTransactionState(req, res, next) {
  try {
    const transactionId = Number.parseInt(req.params.transactionId, 10);
    
    const state = await getTransactionState(transactionId);
    
    if (!state) {
      return res.status(404).json({ success: false, message: 'State not found' });
    }

    return success(res, { state });
  } catch (err) {
    next(err);
  }
}
