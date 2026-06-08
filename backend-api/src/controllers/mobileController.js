import * as checkoutService from '../services/checkoutService.js';
import { resolveMachineRef } from '../utils/resolveMachine.js';
import { success } from '../utils/apiResponse.js';
import { notifyCustomEventDual, notifyCustomEvent } from '../services/paymentEventService.js';
import { getTransactionStatus } from '../services/transactionService.js';
import { getMachineSlotsWithProducts } from '../services/slotService.js';
import {
  buildMobileSessionDetails,
  createMobileSession as createSessionRecord,
  formatMobileSession,
  getActiveMobileSessionById,
  getActiveMobileSessionFromCookie,
  getActiveMobileSessionBySecret,
  getMobileSessionCookie,
} from '../services/mobileSessionService.js';

function setMobileSessionCookie(res, session) {
  res.cookie('mobile_session', JSON.stringify(getMobileSessionCookie(session)), {
    httpOnly: true,
    sameSite: 'none',
    secure: true,
    expires: session.expiresAt,
    path: '/',
  });
}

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

export async function getMobileSessionBySecret(req, res, next) {
  try {
    const session = await getActiveMobileSessionBySecret(req.params.secret);
    const inventory = await getMachineSlotsWithProducts(session.kioskId);
    const details = await buildMobileSessionDetails(session);

    setMobileSessionCookie(res, session);

    return success(res, {
      ...details,
      machine: inventory.machine,
      slots: inventory.slots,
    });
  } catch (err) {
    next(err);
  }
}

export async function getCurrentMobileSession(req, res, next) {
  try {
    const session = await getActiveMobileSessionFromCookie(req.cookies?.mobile_session);
    const inventory = await getMachineSlotsWithProducts(session.kioskId);
    const details = await buildMobileSessionDetails(session);

    return success(res, {
      ...details,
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

    // Create a real transaction so kiosk transfer can reuse the existing PromptPay flow.
    const result = await checkoutService.createCheckout({
      machineId,
      slotNumber,
      billingEmail: req.body.billing_email,
    });

    const session = await createSessionRecord({
      kioskId: machineId,
      transactionId: result.transaction_id,
    });

    const mobileBaseUrl = process.env.MOBILE_ORDER_BASE_URL?.replace(/\/$/, '')
      ?? 'http://localhost:5176/mobile-entry';
    const qrUrl = `${mobileBaseUrl}/${session.secret}`;

    return success(res, {
      ...result,
      mobile_session: formatMobileSession(session),
      session_id: session.id,
      expires_at: session.expiresAt.toISOString(),
      transaction_id: result.transaction_id,
      qr_url: qrUrl,
    }, 201);
  } catch (err) {
    next(err);
  }
}

export async function switchSessionToKiosk(req, res, next) {
  try {
    const session = await getActiveMobileSessionById(req.params.sessionId);
    const details = await buildMobileSessionDetails(session);
    const transaction = details.transaction || await getTransactionStatus(session.transactionId);

    const delivered = notifyCustomEventDual(session.kioskId, session.transactionId, {
      type: 'CHECKOUT_TRANSFERRED_TO_KIOSK',
      sessionId: session.id,
      session_id: session.id,
      kioskId: session.kioskId,
      kiosk_id: session.kioskId,
      cart_id: session.transactionId,
      transaction_id: session.transactionId,
      slot_number: transaction.slot_number,
      amount: transaction.amount,
      promptpay: details.payment?.promptpay || null,
      payment_intent_id: details.payment?.payment_intent_id || null,
      at: new Date().toISOString(),
    });

    return success(res, { delivered: delivered > 0 });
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

    // Fallback to old behavior since we only have transactionId here.
    // In a full implementation, we'd look up the transaction to find machineId.
    const delivered = notifyCustomEvent(transactionId, {
      type: 'mobile.switch_to_kiosk',
      transaction_id: transactionId,
    });

    return success(res, { delivered: delivered > 0 });
  } catch (err) {
    next(err);
  }
}

export async function cancelSwitchToKiosk(req, res, next) {
  try {
    const session = await getActiveMobileSessionById(req.params.sessionId);

    const delivered = notifyCustomEventDual(session.kioskId, session.transactionId, {
      type: 'KIOSK_SWITCH_CANCELLED',
      session_id: session.id,
      transaction_id: session.transactionId,
      at: new Date().toISOString(),
    });

    return success(res, { delivered: delivered > 0 });
  } catch (err) {
    next(err);
  }
}

export async function invalidateMobileSession(req, res, next) {
  try {
    const session = await getActiveMobileSessionById(req.params.sessionId);
    const { invalidateMobileSessionForTransaction } = await import('../services/mobileSessionService.js');
    await invalidateMobileSessionForTransaction(session.transactionId);

    const delivered = notifyCustomEventDual(session.kioskId, session.transactionId, {
      type: 'SESSION_INVALIDATED',
      session_id: session.id,
      transaction_id: session.transactionId,
      at: new Date().toISOString(),
    });

    return success(res, { delivered: delivered > 0 });
  } catch (err) {
    next(err);
  }
}
