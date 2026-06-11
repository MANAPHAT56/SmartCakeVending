import { prisma } from '../lib/prisma.js';
import { logger } from '../lib/logger.js';
import {
  buildPaymentUpdatedPayload,
  notifyPaymentUpdated,
} from '../services/paymentEventService.js';
import {
  invalidateMobileSessionForTransaction,
} from '../services/mobileSessionService.js';

const EXPIRE_MINUTES = 15;

export async function expireTransactions() {
  const cutoff = new Date(
    Date.now() - EXPIRE_MINUTES * 60 * 1000,
  );

  const expiredTransactions = await prisma.transaction.findMany({
    where: {
      paymentStatus: 'PENDING',
      createdAt: {
        lt: cutoff,
      },
    },
    select: {
      id: true,
      machineId: true,
      slotNumber: true,
    },
  });

  if (expiredTransactions.length === 0) {
    return;
  }

  logger.info(
    'worker.expire_transactions',
    `Found ${expiredTransactions.length} expired transactions`,
  );

  for (const tx of expiredTransactions) {
    try {
      const updated = await prisma.transaction.updateMany({
        where: {
          id: tx.id,
          paymentStatus: 'PENDING',
        },
        data: {
          paymentStatus: 'EXPIRED',
        },
      });

      if (updated.count === 0) {
        continue;
      }

      await invalidateMobileSessionForTransaction(tx.id);

      notifyPaymentUpdated(
        buildPaymentUpdatedPayload({
          transaction_id: tx.id,
          payment_status: 'EXPIRED',
          machine_id: tx.machineId,
          slot_number: tx.slotNumber,
        }),
      );

      logger.info(
        'worker.transaction_expired',
        `Transaction ${tx.id} expired`,
        {
          transaction_id: tx.id,
          machine_id: tx.machineId,
          slot_number: tx.slotNumber,
        },
      );
    } catch (err) {
      logger.error(
        'worker.transaction_expire_failed',
        'Failed to expire transaction',
        {
          transaction_id: tx.id,
          error: err.message,
        },
      );
    }
  }
}