import { prisma } from '../lib/prisma.js';
import { createError } from '../utils/errors.js';

export async function getTransactionStatus(transactionId) {
  if (!Number.isInteger(transactionId) || transactionId < 1) {
    throw createError('transaction_id must be a positive integer', 400, 'VALIDATION_ERROR');
  }

  const transaction = await prisma.transaction.findUnique({
    where: { id: transactionId },
    include: {
      product: {
        select: { id: true, name: true, price: true, imageUrl: true },
      },
    },
  });

  if (!transaction) {
    throw createError(`Transaction with id ${transactionId} not found`, 404, 'TRANSACTION_NOT_FOUND');
  }

  return {
    transaction_id: transaction.id,
    machine_id: transaction.machineId,
    slot_number: transaction.slotNumber,
    amount: Number(transaction.amount),
    payment_status: transaction.paymentStatus,
    stripe_payment_intent_id: transaction.stripePaymentIntentId,
    created_at: transaction.createdAt.toISOString(),
    updated_at: transaction.updatedAt.toISOString(),
    product: transaction.product
      ? {
          id: transaction.product.id,
          name: transaction.product.name,
          price: Number(transaction.product.price),
          image_url: transaction.product.imageUrl,
        }
      : null,
  };
}
