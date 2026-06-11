import * as checkoutService from '../services/checkoutService.js';
import { success } from '../utils/apiResponse.js';
import { updateTransactionState } from '../services/redisStateService.js';
import { notifyCustomEventDual } from '../services/paymentEventService.js';
import { prisma } from '../lib/prisma.js';
import { getTransactionState } from '../services/redisStateService.js';
export async function getCurrentCheckout(req, res, next) {
  try {
    const transactionId = req.transactionId;
    const session = req.mobileSession;

    // Fetch full checkout details here if needed
    return success(res, { session });
  } catch (err) {
    next(err);
  }
}

export async function selectPaymentChannel(req, res, next) {
  try {
    const channel = req.body.channel; // 'mobile' | 'kiosk'
    const transactionId = req.transactionId;
    const session = req.mobileSession;

    if (channel !== 'mobile' && channel !== 'kiosk') {
      return res.status(400).json({ success: false, message: 'Invalid payment channel' });
    }

    const state = await updateTransactionState(transactionId, {
      checkoutOwner: channel,
      paymentChannel: channel,
    });

    if (channel === 'kiosk') {
      const tx = await prisma.transaction.findUnique({
        where: { id: transactionId },
        select: { slotNumber: true, amount: true }
      });

      await notifyCustomEventDual(session.kioskId, transactionId, {
        type: 'SHOW_KIOSK_QR',
        transaction_id: transactionId,
        session_id: session.id,
        slot_number: tx.slotNumber,
        amount: Number(tx.amount),
        at: new Date().toISOString(),
      });
    } else if (channel === 'mobile') {
      await notifyCustomEventDual(session.kioskId, transactionId, {
        type: 'KIOSK_SWITCH_CANCELLED',
        transaction_id: transactionId,
        session_id: session.id,
        at: new Date().toISOString(),
      });
    }

    return success(res, { state });
  } catch (err) {
    next(err);
  }
}

export async function payCheckout(req, res, next) {
  try {
    const transactionId = req.transactionId;
    const session = req.mobileSession;

    // Mobile calls /pay to initiate payment on mobile device
    const result = await checkoutService.payCheckout({
      transactionId,
      owner: 'mobile',
    });

    return success(res, result);
  } catch (err) {
    next(err);
  }
}

export async function updateCheckoutSlot(req, res, next) {
  try {
    const transactionId = req.transactionId;
    const session = req.mobileSession;
    const newSlotNumber = Number.parseInt(req.body.slot_number, 10);

    const result = await checkoutService.updateCheckoutCart(transactionId, newSlotNumber);

    // Notify kiosk about cart update so it can invalidate
    await notifyCustomEventDual(session.kioskId, transactionId, {
      type: 'CART_UPDATED',
      transaction_id: transactionId,
      session_id: session.id,
      at: new Date().toISOString(),
    });

    return success(res, result);
  } catch (err) {
    next(err);
  }
}
export async function cancelKioskSwitch(req, res, next) {
  try {
    const transactionId = Number.parseInt(
      req.params.transactionId,
      10,
    );

    const state = await getTransactionState(transactionId);

    if (!state) {
      return res.status(404).json({
        success: false,
        message: 'Transaction not found',
      });
    }

    await notifyCustomEventDual(
      state.kioskId,
      transactionId,
      {
        type: 'KIOSK_SWITCH_CANCELLED',
        transaction_id: transactionId,
        session_id: state.sessionId,
        at: new Date().toISOString(),
      },
    );

    return success(res, {
      cancelled: true,
    });
  } catch (err) {
    next(err);
  }
}