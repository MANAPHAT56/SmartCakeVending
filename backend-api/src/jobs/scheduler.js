import cron from 'node-cron';
import { expireTransactions } from '../workers/expireTransactionsWorker.js';
import { logger } from '../lib/logger.js';

export function startScheduler() {
  logger.info(
    'scheduler.start',
    'Transaction expiration scheduler started',
  );

  cron.schedule('* * * * *', async () => {
    try {
      await expireTransactions();
    } catch (err) {
      logger.error(
        'scheduler.expire_transactions_failed',
        err.message,
      );
    }
  });
}