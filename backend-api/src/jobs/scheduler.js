import cron from 'node-cron';
import { expireTransactions } from '../workers/expireTransactionsWorker.js';
import { expireRegistrationCodes } from '../workers/expireRegistrationCodesWorker.js';
import { syncStripePayouts, exportPayoutsToExcel } from '../workers/stripePayoutWorker.js';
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

  logger.info(
    'scheduler.start',
    'Registration code expiration scheduler started',
  );

  // โค้ดลงทะเบียนมีอายุเป็นชั่วโมง ไม่จำเป็นต้องเช็คถี่เท่า transaction
  // รันทุก 5 นาทีก็เพียงพอ
  cron.schedule('*/5 * * * *', async () => {
    try {
      await expireRegistrationCodes();
    } catch (err) {
      logger.error(
        'scheduler.expire_registration_codes_failed',
        err.message,
      );
    }
  });

  logger.info(
    'scheduler.start',
    'Stripe payouts sync scheduler started',
  );

  // Sync Stripe Payouts every day at 00:00 Asia/Bangkok
  cron.schedule('0 0 * * *', async () => {
    try {
      const success = await syncStripePayouts();
      if (success) {
        await exportPayoutsToExcel();
      }
    } catch (err) {
      logger.error(
        'scheduler.stripe_payouts_sync_failed',
        err.message,
      );
    }
  }, {
    timezone: "Asia/Bangkok"
  });
}