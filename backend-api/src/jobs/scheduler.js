import cron from 'node-cron';
import { expireTransactions } from '../workers/expireTransactionsWorker.js';
import { expireRegistrationCodes } from '../workers/expireRegistrationCodesWorker.js';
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
}