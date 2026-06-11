import * as checkoutService from '../services/checkoutService.js';
import { resolveMachineRef } from '../utils/resolveMachine.js';
import { success } from '../utils/apiResponse.js';
import { getTransactionState } from '../services/redisStateService.js';
import { getTransactionStatus } from '../services/transactionService.js';
import { notifyCustomEventDual } from '../services/paymentEventService.js';

export async function createCheckout(req, res, next) {
  try {
    const machineRef = req.body.machine_uuid ?? req.body.machine_id;
    const { id: machineId } = await resolveMachineRef(machineRef);
    const slotNumber = Number.parseInt(req.body.slot_number, 10);
    const billingEmail = req.body.billing_email;

    // 1. ค้นหา Active Checkout ของตู้นี้
    const activeTx = await checkoutService.findActiveCheckout(machineId);

    if (activeTx) {
      // 2. มี Active Checkout -> เช็ค Status

      // กรณี Status = PAYMENT_PROCESSING -> Reject (409)
      if (activeTx.paymentStatus === 'PROCESSING') {
        return res.status(409).json({
          success: false,
          code: 'PAYMENT_PROCESSING',
          message: 'Current transaction is processing payment. Please wait.',
        });
      }

      // กรณี Status = CREATED / WAITING_PAYMENT (ใน DB คือ PENDING)
      if (activeTx.paymentStatus === 'PENDING') {
        let txId = activeTx.id;
        // resolvedSlot/amount ใช้สำหรับ notify — เริ่มจาก activeTx ก่อน
        let resolvedSlotNumber = activeTx.slotNumber;
        let resolvedAmount = activeTx.amount;

        // ถ้ามีการเปลี่ยน Slot/สินค้า -> ทำการ Update Items, Amount, และ PaymentIntent
        if (activeTx.slotNumber !== slotNumber) {
          const updated = await checkoutService.updateCheckoutCart(activeTx.id, slotNumber);
          txId = updated.transaction_id;
          resolvedSlotNumber = updated.slot_number ?? slotNumber;
          resolvedAmount = updated.amount ?? activeTx.amount;
        }

        // จ่ายเงิน/สร้าง PaymentIntent ใหม่สำหรับ Checkout เดิมที่อัปเดตแล้ว
        const payResult = await checkoutService.payCheckout({
          transactionId: txId,
          billingEmail,
          owner: 'kiosk',
        });

        await notifyCustomEventDual(machineId, txId, {
          type: 'KIOSK_CHECKOUT',
          transaction_id: txId,
          slot_number: resolvedSlotNumber,
          amount: Number(resolvedAmount),
          promptpay: payResult.promptpay,
          payment_intent_id: payResult.payment_intent_id,
          at: new Date().toISOString(),
        });

        return success(res, payResult, 200); // 200 OK สำหรับการ Update
      }
    }

    // 3. ไม่มี Active Checkout หรืออันเก่าเป็น PAID ไปแล้ว -> Create New Checkout
    const newCheckout = await checkoutService.createCheckout({
      machineId,
      slotNumber,
    });

    const payResult = await checkoutService.payCheckout({
      transactionId: newCheckout.transaction_id,
      billingEmail,
      owner: 'kiosk',
    });

    return success(res, payResult, 201); // 201 Created สำหรับรายการใหม่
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

    const [state, transaction] = await Promise.all([
      getTransactionState(transactionId),
      getTransactionStatus(transactionId),
    ]);

    const status =
      transaction.payment_status !== 'PENDING'
        ? transaction.payment_status
        : state?.status ?? transaction.payment_status;

    return success(res, {
      state: {
        ...(state ?? {}),
        transactionId,
        status,
        payment_status: transaction.payment_status,
        slot_number: transaction.slot_number,
        amount: transaction.amount,
        product_id: transaction.product_id,
        product_name: transaction.product_name,
        product_image_url: transaction.product_image_url,
        updatedAt: transaction.updated_at,
      },
    });
  } catch (err) {
    next(err);
  }
}