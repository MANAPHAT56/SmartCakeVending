import { prisma } from '../lib/prisma.js';
import { logWebhookEvent } from './loggingService.js';
import { publishOpenDoorByCustomer } from './mqttService.js';
import { broadcastMachineStatus } from '../routes/machineStream.js'; // หรือ sseAdmin.js แล้วแต่ path
import {
  buildPaymentUpdatedPayload,
  notifyPaymentUpdated,
} from './paymentEventService.js';
import { createError } from '../utils/errors.js';
import { handleOutOfStock } from './notificationService.js';
import { applyProductAnalyticsOnSuccess } from './productAnalyticsService.js';
import { invalidateMobileSessionForTransaction } from './mobileSessionService.js';
import { sendPayoutNotificationEmail } from './emailService.js';

export async function handlePaymentIntentSucceeded(paymentIntent) {
  const paymentIntentId = paymentIntent.id;
  const metadata = paymentIntent.metadata ?? {};
  const transactionId = metadata.transaction_id
    ? Number.parseInt(metadata.transaction_id, 10)
    : null;

  let transaction = null;

  if (transactionId && !Number.isNaN(transactionId)) {
    transaction = await prisma.transaction.findUnique({
      where: { id: transactionId },
    });
  }

  if (!transaction) {
    transaction = await prisma.transaction.findFirst({
      where: { stripePaymentIntentId: paymentIntentId },
    });
  }

  if (!transaction) {
    logWebhookEvent('warn', 'webhook.transaction_not_found', 'No transaction matched PaymentIntent', {
      payment_intent_id: paymentIntentId,
      metadata,
    });
    throw createError('Transaction not found for PaymentIntent', 404, 'TRANSACTION_NOT_FOUND');
  }

  if (transaction.paymentStatus === 'SUCCEEDED') {
    logWebhookEvent('info', 'webhook.duplicate', 'Payment already processed (idempotent skip)', {
      transaction_id: transaction.id,
      payment_intent_id: paymentIntentId,
    });
    notifyPaymentUpdated(
      buildPaymentUpdatedPayload({
        transaction_id: transaction.id,
        payment_status: 'SUCCEEDED',
        machine_id: transaction.machineId,
        slot_number: transaction.slotNumber,
      }),
    );
    return { transaction_id: transaction.id, already_processed: true };
  }

  const machineId = Number(metadata.machine_id ?? transaction.machineId);
  const slotNumber = Number(metadata.slot_number ?? transaction.slotNumber);

  const result = await prisma.$transaction(async (tx) => {
    const updated = await tx.transaction.updateMany({
      where: {
        id: transaction.id,
        paymentStatus: 'PENDING',
      },
      data: {
        paymentStatus: 'SUCCEEDED',
        stripePaymentIntentId: paymentIntentId,
      },
    });

    if (updated.count === 0) {
      const current = await tx.transaction.findUnique({ where: { id: transaction.id } });
      if (current?.paymentStatus === 'SUCCEEDED') {
        return { transaction_id: transaction.id, already_processed: true };
      }
      throw createError('Transaction is not in a payable state', 409, 'INVALID_TRANSACTION_STATE');
    }

    const slot = await tx.slot.findUnique({
      where: {
        machineId_slotNumber: {
          machineId,
          slotNumber,
        },
      },
    });

    if (!slot) {
      throw createError(`Slot ${slotNumber} not found during fulfillment`, 404, 'SLOT_NOT_FOUND');
    }

    if (slot.stockQuantity < 1) {
      logWebhookEvent('warn', 'webhook.stock_already_empty', 'Payment succeeded but slot stock is zero', {
        transaction_id: transaction.id,
        machine_id: machineId,
        slot_number: slotNumber,
      });
      throw createError('Out of stock', 400, 'OUT_OF_STOCK');
    } else {
      await tx.slot.update({
        where: { id: slot.id },
        data: { stockQuantity: { decrement: 1 } },
      });
    }

    const succeededTx = await tx.transaction.findUnique({
      where: { id: transaction.id },
      select: { productId: true, amount: true, quantity: true },
    });

    if (succeededTx) {
      await applyProductAnalyticsOnSuccess(tx, {
        productId: succeededTx.productId,
        amount: succeededTx.amount,
        quantity: succeededTx.quantity,
      });

      await tx.machine.update({
        where: { id: machineId },
        data: {
          salesCount: { increment: succeededTx.quantity ?? 1 },
          totalRevenue: { increment: succeededTx.amount },
          lastTransactionAt: new Date(),
        },
      });
    }

    return { transaction_id: transaction.id, already_processed: false };
  });

  logWebhookEvent('info', 'webhook.payment_fulfilled', 'PromptPay payment fulfilled and stock decremented', {
    transaction_id: result.transaction_id,
    payment_intent_id: paymentIntentId,
    machine_id: machineId,
    slot_number: slotNumber,
    already_processed: result.already_processed,
  });

if (!result.already_processed) {
  // ── SSE: broadcast stock update ──────────────────────────
const updatedSlot = await prisma.slot.findUnique({
    where: { machineId_slotNumber: { machineId, slotNumber } },
    select: { 
      id: true, 
      stockQuantity: true, 
      productId: true, // 👈 เพิ่มบรรทัดนี้ เพื่อดึง ID สินค้าออกมาด้วย
      product: { select: { name: true } } 
    },
  });
  await broadcastMachineStatus(machineId, {
    type: 'stock_update',
    slotNumber,
    slotId: updatedSlot?.id ?? null,
    stock: updatedSlot?.stockQuantity ?? 0,
  });

  const updatedMachine = await prisma.machine.findUnique({
    where: { id: machineId },
    select: {
      salesCount: true,
      totalRevenue: true,
      lastTransactionAt: true,
    },
  });

  await broadcastMachineStatus(machineId, {
    type: 'sales_metrics_update',
    sales_count: updatedMachine?.salesCount ?? 0,
    total_revenue: Number(updatedMachine?.totalRevenue ?? 0),
    last_transaction_at: updatedMachine?.lastTransactionAt ?? null,
  });

  // ── Notification: OUT_OF_STOCK ────────────────────────────
 if ((updatedSlot?.stockQuantity ?? 0) === 0) {
    await handleOutOfStock({
      machineId,
      slotNumber,
      productId: updatedSlot?.productId ?? null,       // 👈 เพิ่มบรรทัดนี้
      productName: updatedSlot?.product?.name ?? null, 
    });
  }
  try {
    const mqttResult = await publishOpenDoorByCustomer(machineId, slotNumber);
    result.mqtt = {
      published: true,
      topic: mqttResult.topic,
      payload: mqttResult.payload,
    };

    logWebhookEvent('info', 'webhook.mqtt_command_sent', 'Open door MQTT command published', {
      transaction_id: result.transaction_id,
      machine_id: machineId,
      slot_number: slotNumber,
      topic: mqttResult.topic,
    });
  } catch (err) {
    result.mqtt = {
      published: false,
      error: err.message,
      code: err.code ?? 'MQTT_PUBLISH_ERROR',
    };

    logWebhookEvent('error', 'webhook.mqtt_command_failed', 'Payment succeeded but MQTT publish failed', {
      transaction_id: result.transaction_id,
      machine_id: machineId,
      slot_number: slotNumber,
      error: err.message,
      code: err.code ?? 'MQTT_PUBLISH_ERROR',
    });
  }
}

  notifyPaymentUpdated(
    buildPaymentUpdatedPayload({
      transaction_id: result.transaction_id,
      payment_status: 'SUCCEEDED',
      machine_id: machineId,
      slot_number: slotNumber,
      mqtt: result.mqtt ?? null,
    }),
  );

  await invalidateMobileSessionForTransaction(result.transaction_id);

  return result;
}

export async function upsertPayoutFromWebhook(payoutObj, eventType) {
  const stripePayoutId = payoutObj.id;
  const amount = payoutObj.amount / 100;
  const currency = payoutObj.currency;
  const arrivalDate = new Date(payoutObj.arrival_date * 1000);
  const status = payoutObj.status;
  const method = payoutObj.method;
  const createdAtStripe = new Date(payoutObj.created * 1000);
  const failureMessage = payoutObj.failure_message;

  try {
    const existing = await prisma.stripePayout.findUnique({
      where: { stripePayoutId }
    });

    const isNew = !existing;
    const isStatusChanged = existing && existing.status !== status;

    await prisma.stripePayout.upsert({
      where: { stripePayoutId },
      update: {
        amount,
        currency,
        arrivalDate,
        status,
        method,
        syncedAt: new Date()
      },
      create: {
        stripePayoutId,
        amount,
        currency,
        arrivalDate,
        status,
        method,
        createdAtStripe
      }
    });

    logWebhookEvent('info', 'webhook.payout_upserted', 'Payout upserted from webhook', {
      stripe_payout_id: stripePayoutId,
      status,
      event_type: eventType
    });

    // Send email notifications
    if (eventType === 'payout.paid' || eventType === 'payout.failed') {
      if (isNew || isStatusChanged) {
        await sendPayoutNotificationEmail(eventType, {
          payoutId: stripePayoutId,
          amount,
          currency,
          arrivalDate,
          status,
          method,
          failureMessage
        });
      } else {
        logWebhookEvent('info', 'webhook.payout_email_skipped', 'Skipped email because status has not changed', {
          stripe_payout_id: stripePayoutId,
          status
        });
      }
    }

    return { handled: true, type: eventType, stripe_payout_id: stripePayoutId };
  } catch (err) {
    logWebhookEvent('error', 'webhook.payout_upsert_failed', 'Failed to upsert payout', {
      stripe_payout_id: stripePayoutId,
      error: err.message
    });
    throw err;
  }
}

export async function processStripeEvent(event) {
  const obj = event.data?.object;
  if (obj?.metadata?.owner && obj.metadata.owner !== 'bankloncake') {
    logWebhookEvent('info', 'webhook.ignored', 'Ignored event not belonging to bankloncake', { type: event.type, owner: obj.metadata.owner });
    return { handled: true, type: event.type, reason: 'ignored_not_bankloncake' };
  }

  switch (event.type) {
    case 'payment_intent.succeeded': {
      return handlePaymentIntentSucceeded(obj);
    }

    case 'payment_intent.payment_failed': {
      const transactionIdRaw = obj.metadata?.transaction_id;
      const parsedId = transactionIdRaw ? Number.parseInt(transactionIdRaw, 10) : null;

      let machineId = null;
      let slotNumber = null;

      if (parsedId && !Number.isNaN(parsedId)) {
        const updated = await prisma.transaction.updateMany({
          where: {
            id: parsedId,
            paymentStatus: 'PENDING',
          },
          data: { paymentStatus: 'FAILED' },
        });

        if (updated.count > 0) {
          const tx = await prisma.transaction.findUnique({ where: { id: parsedId } });
          machineId = tx?.machineId ?? null;
          slotNumber = tx?.slotNumber ?? null;
        }
      }

      if (parsedId && !Number.isNaN(parsedId)) {
        notifyPaymentUpdated(
          buildPaymentUpdatedPayload({
            transaction_id: parsedId,
            payment_status: 'FAILED',
            machine_id: machineId,
            slot_number: slotNumber,
          }),
        );
      }

      logWebhookEvent('warn', 'webhook.payment_failed', 'PaymentIntent failed', {
        payment_intent_id: obj.id,
        transaction_id: transactionIdRaw ?? null,
      });
      return { handled: true, type: event.type };
    }

    case 'payout.created':
    case 'payout.updated':
    case 'payout.paid':
    case 'payout.failed':
    case 'payout.canceled': {
      return upsertPayoutFromWebhook(obj, event.type);
    }

    default:
      logWebhookEvent('info', 'webhook.ignored', 'Unhandled Stripe event type', { type: event.type });
      return { handled: false, type: event.type };
  }
}
