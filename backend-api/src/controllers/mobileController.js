import * as checkoutService from '../services/checkoutService.js';
import { resolveMachineRef } from '../utils/resolveMachine.js';
import { success } from '../utils/apiResponse.js';
import { notifyCustomEventDual } from '../services/paymentEventService.js';
import { getTransactionStatus } from '../services/transactionService.js';
import { getMachineSlotsWithProducts } from '../services/slotService.js';
import { updateTransactionState } from '../services/redisStateService.js';
import { prisma } from '../lib/prisma.js';
import {
  buildMobileSessionDetails,
  createMobileSession as createSessionRecord,
  formatMobileSession,
  getActiveMobileSessionById,
  getActiveMobileSessionFromCookie,
  getActiveMobileSessionBySecret,
  getMobileSessionFromCookie,
  getMobileSessionCookie,
  findSessionByTransactionId,
} from '../services/mobileSessionService.js';
import {findActiveCheckout} from '../services/checkoutService.js';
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

    // Filter out heavy payment details to keep entry lightweight and separated
    return success(res, {
      session_id: details.session_id,
      kiosk_id: details.kiosk_id,
      transaction_id: details.transaction_id,
      secret: details.secret,
      expires_at: details.expires_at,
      completed_at: details.completed_at,
      invalidated_at: details.invalidated_at,
      machine: inventory.machine,
      slots: inventory.slots,
      transaction: details.transaction,
    });
  } catch (err) {
    next(err);
  }
}

export async function getCurrentMobileSession(req, res, next) {
  try {
    const session = await getMobileSessionFromCookie(req.cookies?.mobile_session, {
      allowInactive: true,
    });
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

    // 1. เช็ค Active Checkout ก่อน
    const activeTx = await checkoutService.findActiveCheckout(machineId);

    let transactionId;

    if (activeTx) {
      if (activeTx.paymentStatus === 'PROCESSING') {
        return res.status(409).json({
          success: false,
          code: 'PAYMENT_PROCESSING',
          message: 'Current transaction is processing payment. Please wait.',
        });
      }

      if (activeTx.paymentStatus === 'PENDING') {
        if (activeTx.slotNumber !== slotNumber) {
          const updated = await checkoutService.updateCheckoutCart(activeTx.id, slotNumber);
          transactionId = updated.transaction_id;
        } else {
          transactionId = activeTx.id;
        }
      }
    }

    if (!transactionId) {
      const newCheckout = await checkoutService.createCheckout({ machineId, slotNumber });
      transactionId = newCheckout.transaction_id;
    }

    // 2. เช็ค session เดิมว่ามีและหมดอายุหรือยัง
    const existingSession = await findSessionByTransactionId(transactionId);
    const isExpired = existingSession && existingSession.expiresAt < new Date();

    if (isExpired) {
      // session หมดอายุ → ทิ้ง transaction เดิม สร้างใหม่ทั้งคู่
      const newCheckout = await checkoutService.createCheckout({ machineId, slotNumber });
      transactionId = newCheckout.transaction_id;
    }

    const session = (!existingSession || isExpired)
      ? await createSessionRecord({ kioskId: machineId, transactionId })
      : existingSession;

    // 3. Reset Redis state เสมอ
    await updateTransactionState(transactionId, {
      status: 'awaiting_payment',
      checkoutOwner: 'mobile',
      paymentChannel: 'mobile',
    });

    const mobileBaseUrl = process.env.MOBILE_ORDER_BASE_URL?.replace(/\/$/, '')
      ?? 'http://localhost:5176/mobile-entry';
    const qrUrl = `${mobileBaseUrl}/${session.secret}`;

    return success(res, {
      session_id: session.id,
      transaction_id: transactionId,
      secret: session.secret,
      expires_at: session.expiresAt.toISOString(),
      qr_url: qrUrl,
    }, 201);
  } catch (err) {
    next(err);
  }
}

export async function switchSessionToKiosk(req, res, next) {
  try {
    const session = await getActiveMobileSessionById(req.params.sessionId);

    await updateTransactionState(session.transactionId, {
      checkoutOwner: 'kiosk',
      paymentChannel: 'kiosk',
    });

    const tx = await prisma.transaction.findUnique({
      where: { id: session.transactionId },
      select: { slotNumber: true, amount: true }
    });

    await notifyCustomEventDual(session.kioskId, session.transactionId, {
      type: 'SHOW_KIOSK_QR',
      session_id: session.id,
      transaction_id: session.transactionId,
      slot_number: tx.slotNumber,
      amount: Number(tx.amount),
      at: new Date().toISOString(),
    });

    return success(res, { delivered: true });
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

    await updateTransactionState(transactionId, {
      checkoutOwner: 'kiosk',
      paymentChannel: 'kiosk',
    });

    const tx = await prisma.transaction.findUnique({
      where: { id: transactionId },
      select: { slotNumber: true, amount: true }
    });

    await notifyCustomEventDual(null, transactionId, {
      type: 'SHOW_KIOSK_QR',
      transaction_id: transactionId,
      slot_number: tx?.slotNumber,
      amount: tx ? Number(tx.amount) : undefined,
      at: new Date().toISOString(),
    });

    return success(res, { delivered: true });
  } catch (err) {
    next(err);
  }
}

export async function cancelSwitchToKiosk(req, res, next) {
  try {
    const session = await getActiveMobileSessionById(req.params.sessionId);

    await updateTransactionState(session.transactionId, {
      checkoutOwner: 'mobile',
      paymentChannel: 'mobile',
    });

    await notifyCustomEventDual(session.kioskId, session.transactionId, {
      type: 'KIOSK_SWITCH_CANCELLED',
      session_id: session.id,
      transaction_id: session.transactionId,
      at: new Date().toISOString(),
    });

    return success(res, { delivered: true });
  } catch (err) {
    next(err);
  }
}

export async function invalidateMobileSession(req, res, next) {
  try {
    const session = await getActiveMobileSessionById(req.params.sessionId);
    const { invalidateMobileSessionForTransaction } = await import('../services/mobileSessionService.js');
    await invalidateMobileSessionForTransaction(session.transactionId);

    await notifyCustomEventDual(session.kioskId, session.transactionId, {
      type: 'SESSION_INVALIDATED',
      session_id: session.id,
      transaction_id: session.transactionId,
      at: new Date().toISOString(),
    });

    return success(res, { delivered: true });
  } catch (err) {
    next(err);
  }
}
