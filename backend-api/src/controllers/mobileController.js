import * as checkoutService from '../services/checkoutService.js';
import { resolveMachineRef } from '../utils/resolveMachine.js';
import { success } from '../utils/apiResponse.js';
import { notifyCustomEvent } from '../services/paymentEventService.js';
import { handlePaymentIntentSucceeded } from '../services/webhookService.js';
import { getTransactionStatus } from '../services/transactionService.js';
import { getMachineSlotsWithProducts } from '../services/slotService.js';

export async function getMobileSession(req, res, next) {
  try {
    const transactionId = Number.parseInt(req.params.transactionId, 10);

    if (Number.isNaN(transactionId)) {
      return res.status(400).json({ success: false, message: 'Invalid transaction ID' });
    }

    const transaction = await getTransactionStatus(transactionId);
    const { id: machineId } = await resolveMachineRef(transaction.machine_uuid);
    const inventory = await getMachineSlotsWithProducts(machineId);

    return success(res, {
      transaction,
      machine: inventory.machine,
      slots: inventory.slots,
    });
  } catch (err) {
    next(err);
  }
}

export async function createMobileSession(req, res, next) {
  try {
    const machineRef = req.body.machine_uuid ?? req.body.machine_id;
    const { id: machineId } = await resolveMachineRef(machineRef);
    const slotNumber = Number.parseInt(req.body.slot_number, 10);

    // Create a real transaction to act as a session
    const result = await checkoutService.createCheckout({
      machineId,
      slotNumber,
      billingEmail: req.body.billing_email,
    });

    const mobileBaseUrl = process.env.MOBILE_ORDER_BASE_URL?.replace(/\/$/, '')
      ?? 'https://mock-mobile-payment.banklongcake.co/pay';
    const qrUrl = `${mobileBaseUrl}/${result.transaction_id}`;

    return success(res, {
      ...result,
      transaction_id: result.transaction_id,
      qr_url: qrUrl,
    }, 201);
  } catch (err) {
    next(err);
  }
}

export async function switchToKiosk(req, res, next) {
  try {
    const transactionId = Number.parseInt(req.params.transactionId, 10);

    if (Number.isNaN(transactionId)) {
      return res.status(400).json({ success: false, message: 'Invalid transaction ID' });
    }

    const delivered = notifyCustomEvent(transactionId, {
      type: 'mobile.switch_to_kiosk',
      transaction_id: transactionId,
    });

    return success(res, { delivered: delivered > 0 });
  } catch (err) {
    next(err);
  }
}

export async function paySuccess(req, res, next) {
  try {
    const transactionId = Number.parseInt(req.params.transactionId, 10);

    if (Number.isNaN(transactionId)) {
      return res.status(400).json({ success: false, message: 'Invalid transaction ID' });
    }

    // Mock a Stripe PaymentIntent object to reuse the existing webhook success logic
    const mockPaymentIntent = {
      id: `mock_pi_mobile_${transactionId}_${Date.now()}`,
      metadata: {
        transaction_id: String(transactionId),
      },
    };

    const result = await handlePaymentIntentSucceeded(mockPaymentIntent);

    return success(res, result);
  } catch (err) {
    next(err);
  }
}
