import { prisma } from '../lib/prisma.js';
import { createError } from '../utils/errors.js';
import { handlePaymentIntentSucceeded } from './webhookService.js';

function assertMockPaymentsEnabled() {
  if (process.env.ENABLE_MOCK_PAYMENTS !== 'true') {
    throw createError(
      'Mock payments are disabled. Set ENABLE_MOCK_PAYMENTS=true to use this endpoint.',
      403,
      'MOCK_PAYMENTS_DISABLED',
    );
  }
}

function buildMockPaymentIntent(transaction) {
  const timestamp = Date.now();

  return {
    id: `pi_mock_${transaction.id}_${timestamp}`,
    metadata: {
      transaction_id: String(transaction.id),
      machine_id: String(transaction.machineId),
      slot_number: String(transaction.slotNumber),
      product_id: String(transaction.productId),
      mock_payment: 'true',
      owner: 'bankloncake',
    },
  };
}

export async function simulateSucceededPayment(transactionId) {
  assertMockPaymentsEnabled();

  if (!Number.isInteger(transactionId) || transactionId < 1) {
    throw createError('transaction_id must be a positive integer', 400, 'VALIDATION_ERROR');
  }

  const transaction = await prisma.transaction.findUnique({
    where: { id: transactionId },
  });

  if (!transaction) {
    throw createError(`Transaction with id ${transactionId} not found`, 404, 'TRANSACTION_NOT_FOUND');
  }

  const result = await handlePaymentIntentSucceeded(buildMockPaymentIntent(transaction));

  return {
    ...result,
    mock: true,
    payment_status: 'SUCCEEDED',
  };
}
