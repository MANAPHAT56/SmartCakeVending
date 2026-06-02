import { prisma } from '../lib/prisma.js';
import { getStripe } from '../config/stripe.js';
import { logger } from '../lib/logger.js';
import { createError } from '../utils/errors.js';
import { buildTransactionSnapshot } from '../utils/transactionSnapshot.js';

const MIN_SLOT = 1;
const MAX_SLOT = 12;

function toStripeAmountTHB(price) {
  return Math.round(Number(price) * 100);
}

function resolveBillingEmail(machineId, billingEmail) {
  const fromRequest = typeof billingEmail === 'string' ? billingEmail.trim() : '';
  if (fromRequest) {
    return fromRequest;
  }

  const fromEnv = process.env.STRIPE_PROMPTPAY_BILLING_EMAIL?.trim();
  if (fromEnv) {
    return fromEnv;
  }

  return `machine-${machineId}@no-reply.vending.local`;
}

function extractPromptPayQr(paymentIntent) {
  const qr = paymentIntent.next_action?.promptpay_display_qr_code;

  if (!qr) {
    return null;
  }

  return {
    image_url_png: qr.image_url_png ?? null,
    image_url_svg: qr.image_url_svg ?? null,
    data: qr.data ?? null,
  };
}

async function resolveSlotForCheckout(machineId, slotNumber) {
  const machine = await prisma.machine.findUnique({
    where: { id: machineId },
    // 1. เปลี่ยนจาก isOnline เป็น connectionStatus
    select: { id: true, status: true, connectionStatus: true }, 
  });

  if (!machine) {
    throw createError(`Machine with id ${machineId} not found`, 404, 'MACHINE_NOT_FOUND');
  }

  if (machine.status !== 'ACTIVE') {
    throw createError('Machine is not available for checkout', 409, 'MACHINE_UNAVAILABLE');
  }

  // 2. เช็กเงื่อนไขจากค่า Enum ของ connectionStatus แทน
  if (machine.connectionStatus !== 'ONLINE') { 
    throw createError('Machine is currently offline', 409, 'MACHINE_OFFLINE');
  }

  const slot = await prisma.slot.findUnique({
    where: {
      machineId_slotNumber: {
        machineId,
        slotNumber,
      },
    },
    include: { product: true },
  });

  if (!slot) {
    throw createError(`Slot ${slotNumber} is not configured for this machine`, 404, 'SLOT_NOT_FOUND');
  }

  if (!slot.productId || !slot.product) {
    throw createError(`Slot ${slotNumber} has no product assigned`, 409, 'SLOT_EMPTY');
  }

  if (slot.stockQuantity < 1) {
    throw createError(`Slot ${slotNumber} is out of stock`, 409, 'OUT_OF_STOCK');
  }

  return slot;
}

export async function createCheckout({ machineId, slotNumber, billingEmail }) {
  if (!Number.isInteger(machineId) || machineId < 1) {
    throw createError('machine_id must be a positive integer', 400, 'VALIDATION_ERROR');
  }

  if (!Number.isInteger(slotNumber) || slotNumber < MIN_SLOT || slotNumber > MAX_SLOT) {
    throw createError(`slot_number must be between ${MIN_SLOT} and ${MAX_SLOT}`, 400, 'VALIDATION_ERROR');
  }

  const slot = await resolveSlotForCheckout(machineId, slotNumber);
  const product = slot.product;
  const amount = Number(product.price);
  const amountInSatang = toStripeAmountTHB(amount);

  if (amountInSatang < 100) {
    throw createError('Product price is below Stripe minimum for THB', 400, 'INVALID_PRICE');
  }

  const snapshot = buildTransactionSnapshot(product, 1);

  const transaction = await prisma.transaction.create({
    data: {
      machineId,
      slotNumber,
      productId: product.id,
      amount: product.price,
      paymentStatus: 'PENDING',
      ...snapshot,
    },
  });

  const stripe = getStripe();

  try {
    const paymentIntent = await stripe.paymentIntents.create({
      amount: amountInSatang,
      currency: 'thb',
      payment_method_types: ['promptpay'],
      metadata: {
        transaction_id: String(transaction.id),
        machine_id: String(machineId),
        slot_number: String(slotNumber),
        product_id: String(product.id),
      },
    });

    const confirmParams = {
      payment_method_data: {
        type: 'promptpay',
        billing_details: {
          email: resolveBillingEmail(machineId, billingEmail),
        },
      },
    };

    if (process.env.STRIPE_RETURN_URL) {
      confirmParams.return_url = process.env.STRIPE_RETURN_URL;
    }

    const confirmedIntent = await stripe.paymentIntents.confirm(paymentIntent.id, confirmParams);

    await prisma.transaction.update({
      where: { id: transaction.id },
      data: { stripePaymentIntentId: confirmedIntent.id },
    });

    logger.info('checkout.created', 'PromptPay PaymentIntent created', {
      transaction_id: transaction.id,
      machine_id: machineId,
      slot_number: slotNumber,
      payment_intent_id: confirmedIntent.id,
      amount,
      currency: 'thb',
    });

    return {
      transaction_id: transaction.id,
      payment_intent_id: confirmedIntent.id,
      client_secret: confirmedIntent.client_secret,
      amount,
      currency: 'thb',
      payment_status: confirmedIntent.status,
      promptpay: extractPromptPayQr(confirmedIntent),
      product: {
        id: product.id,
        name: product.name,
        price: amount,
        image_url: product.imageUrl,
      },
    };
  } catch (err) {
    await prisma.transaction.update({
      where: { id: transaction.id },
      data: { paymentStatus: 'FAILED' },
    });

    logger.error('checkout.stripe_failed', 'Failed to create or confirm PaymentIntent', {
      transaction_id: transaction.id,
      machine_id: machineId,
      slot_number: slotNumber,
      stripe_error: err.type ?? null,
      stripe_code: err.code ?? null,
      message: err.message,
    });

    if (err.statusCode) {
      throw err;
    }

    throw createError(
      err.message ?? 'Unable to initiate PromptPay payment',
      502,
      'STRIPE_ERROR',
    );
  }
}
