import { prisma } from '../lib/prisma.js';
import { getStripe } from '../config/stripe.js';
import { logger } from '../lib/logger.js';
import { createError } from '../utils/errors.js';
import { buildPublicImageUrl } from '../utils/imageUrl.js';
import { buildTransactionSnapshot } from '../utils/transactionSnapshot.js';
import { updateTransactionState } from './redisStateService.js';

const MIN_SLOT = 1;
const MAX_SLOT = 12;

export function toStripeAmountTHB(price) {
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

export function extractPromptPayQr(paymentIntent) {
  const qr = paymentIntent?.next_action?.promptpay_display_qr_code;

  if (!qr) {
    return null;
  }

  return {
    image_url_png: qr.image_url_png ?? null,
    image_url_svg: qr.image_url_svg ?? null,
    data: qr.data ?? null,
  };
}

function formatCheckoutProduct(product) {
  return {
    id: product.id,
    name: product.name,
    price: Number(product.price),
    image_url: buildPublicImageUrl(product.imageUrl),
  };
}

export async function resolveSlotForCheckout(machineId, slotNumber) {
  const machine = await prisma.machine.findUnique({
    where: { id: machineId },
    select: { id: true, status: true, connectionStatus: true }, 
  });

  if (!machine) {
    throw createError(`Machine with id ${machineId} not found`, 404, 'MACHINE_NOT_FOUND');
  }

  if (machine.status !== 'ACTIVE') {
    throw createError('Machine is not available for checkout', 409, 'MACHINE_UNAVAILABLE');
  }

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

export async function createCheckout({ machineId, slotNumber }) {
  if (!Number.isInteger(machineId) || machineId < 1) {
    throw createError('machine_id must be a positive integer', 400, 'VALIDATION_ERROR');
  }

  if (!Number.isInteger(slotNumber) || slotNumber < MIN_SLOT || slotNumber > MAX_SLOT) {
    throw createError(`slot_number must be between ${MIN_SLOT} and ${MAX_SLOT}`, 400, 'VALIDATION_ERROR');
  }

  const slot = await resolveSlotForCheckout(machineId, slotNumber);
  const product = slot.product;
  const amount = Number(product.price);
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

  // 💡 คำนวณเวลาหมดอายุ (15 นาทีจากเวลาที่สร้าง)
  const expiresAt = new Date(transaction.createdAt.getTime() + 15 * 60 * 1000);

  return {
    transaction_id: transaction.id,
    amount,
    currency: 'thb',
    payment_status: 'PENDING',
    expiresAt: expiresAt, // 💡 ส่งค่านี้กลับไปให้ Controller
    product: {
      ...formatCheckoutProduct(product),
      price: amount,
    },
  };
}
export async function findActiveCheckout(machineId) {
  // ค้นหารายการล่าสุดของตู้นี้ที่มีสถานะ PENDING ในฐานข้อมูล
  return await prisma.transaction.findFirst({
    where: {
      machineId,
      paymentStatus: 'PENDING', // แก้จากเดิมที่เป็น Array ให้เหลือแค่ค่าที่มีใน Enum
    },
    orderBy: {
      createdAt: 'desc',
    },
  });
}
export async function payCheckout({ transactionId, billingEmail, owner }) {
  const transaction = await prisma.transaction.findUnique({
    where: { id: transactionId },
    include: { product: true }
  });

  if (!transaction) {
    throw createError(`Transaction ${transactionId} not found`, 404, 'TRANSACTION_NOT_FOUND');
  }

  // Check if we already have a payment intent that matches the current cart
  if (transaction.stripePaymentIntentId) {
    const stripe = getStripe();
    const existingIntent = await stripe.paymentIntents.retrieve(transaction.stripePaymentIntentId);
    
    if (existingIntent && existingIntent.status !== 'canceled') {
      return {
        transaction_id: transaction.id,
        payment_intent_id: existingIntent.id,
        client_secret: existingIntent.client_secret,
        amount: Number(transaction.amount),
        currency: 'thb',
        payment_status: existingIntent.status,
        promptpay: extractPromptPayQr(existingIntent),
        product: formatCheckoutProduct(transaction.product),
      };
    }
  }

  const amount = Number(transaction.amount);
  const amountInSatang = toStripeAmountTHB(amount);

  if (amountInSatang < 100) {
    throw createError('Product price is below Stripe minimum for THB', 400, 'INVALID_PRICE');
  }

  const stripe = getStripe();

  try {
    const paymentIntent = await stripe.paymentIntents.create({
      amount: amountInSatang,
      currency: 'thb',
      payment_method_types: ['promptpay'],
      metadata: {
        transaction_id: String(transaction.id),
        machine_id: String(transaction.machineId),
        slot_number: String(transaction.slotNumber),
        product_id: String(transaction.productId),
        cart_version: String((await updateTransactionState(transaction.id, {})).cartVersion),
        owner: 'bankloncake',
      },
    });

    const confirmParams = {
      payment_method_data: {
        type: 'promptpay',
        billing_details: {
          email: resolveBillingEmail(transaction.machineId, billingEmail),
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

    // Update state to include paymentIntentId and checkoutOwner
    await updateTransactionState(transaction.id, {
      paymentIntentId: confirmedIntent.id,
      checkoutOwner: owner,
      paymentChannel: owner
    });

    logger.info('checkout.payment_initiated', 'PromptPay PaymentIntent created via payCheckout', {
      transaction_id: transaction.id,
      machine_id: transaction.machineId,
      slot_number: transaction.slotNumber,
      payment_intent_id: confirmedIntent.id,
      amount,
      currency: 'thb',
      owner,
    });

    return {
      transaction_id: transaction.id,
      payment_intent_id: confirmedIntent.id,
      client_secret: confirmedIntent.client_secret,
      amount,
      currency: 'thb',
      payment_status: confirmedIntent.status,
      promptpay: extractPromptPayQr(confirmedIntent),
      product: formatCheckoutProduct(transaction.product),
    };
  } catch (err) {
    logger.error('checkout.stripe_failed', 'Failed to create or confirm PaymentIntent', {
      transaction_id: transaction.id,
      machine_id: transaction.machineId,
      slot_number: transaction.slotNumber,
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

export async function updateCheckoutCart(transactionId, newSlotNumber) {
  const transaction = await prisma.transaction.findUnique({
    where: { id: transactionId },
    include: { product: true }
  });

  if (!transaction) {
    throw createError('Transaction not found', 404, 'TRANSACTION_NOT_FOUND');
  }

  const slot = await resolveSlotForCheckout(transaction.machineId, newSlotNumber);
  const product = slot.product;
  const newAmount = Number(product.price);
  const snapshot = buildTransactionSnapshot(product, 1);

  // If there was a payment intent, we might want to cancel it in Stripe
  if (transaction.stripePaymentIntentId) {
    try {
      const stripe = getStripe();
      await stripe.paymentIntents.cancel(transaction.stripePaymentIntentId);
    } catch (e) {
      // ignore cancellation errors
    }
  }

  const updatedTx = await prisma.transaction.update({
    where: { id: transactionId },
    data: {
      slotNumber: newSlotNumber,
      productId: product.id,
      amount: product.price,
      stripePaymentIntentId: null, // invalidate old intent
      ...snapshot,
    }
  });

  // Increment cart version
  await updateTransactionState(transactionId, { paymentIntentId: null }, { incrementCart: true });

  return {
    transaction_id: updatedTx.id,
    amount: newAmount,
    currency: 'thb',
    product: {
      ...formatCheckoutProduct(product),
      price: newAmount,
    },
  };
}
