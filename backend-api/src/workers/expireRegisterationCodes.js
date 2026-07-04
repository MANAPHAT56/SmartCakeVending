// workers/expireRegistrationCodes.js
import { prisma } from '../lib/prisma.js';
import { logger } from '../lib/logger.js';

export async function expireRegistrationCodes() {
  const now = new Date();

  const expiredCodes = await prisma.machineRegistrationCode.findMany({
    where: {
      status: 'ACTIVE',
      expiresAt: {
        lt: now,
      },
    },
    select: {
      id: true,
      code: true,
    },
  });

  if (expiredCodes.length === 0) {
    return;
  }

  logger.info(
    'worker.expire_registration_codes',
    `Found ${expiredCodes.length} expired registration codes`,
  );

  const updated = await prisma.machineRegistrationCode.updateMany({
    where: {
      id: { in: expiredCodes.map((c) => c.id) },
      status: 'ACTIVE',
    },
    data: {
      status: 'EXPIRED',
    },
  });

  logger.info(
    'worker.registration_codes_expired',
    `Marked ${updated.count} registration codes as EXPIRED`,
    {
      code_ids: expiredCodes.map((c) => c.id),
    },
  );
}