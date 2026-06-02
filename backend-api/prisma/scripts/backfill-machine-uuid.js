/**
 * Backfill machines.uuid with UUIDv4 for any row still NULL.
 * Safe to re-run (idempotent).
 *
 * Usage (after nullable column exists, before NOT NULL migration if split):
 *   node prisma/scripts/backfill-machine-uuid.js
 */
import crypto from 'node:crypto';
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
  const rows = await prisma.$queryRaw`SELECT id FROM machines WHERE uuid IS NULL`;

  if (rows.length === 0) {
    console.log('[backfill-machine-uuid] All machines already have uuid.');
    return;
  }

  console.log(`[backfill-machine-uuid] Backfilling ${rows.length} machine(s)...`);

  for (const row of rows) {
    const uuid = crypto.randomUUID();
    await prisma.machine.update({
      where: { id: row.id },
      data: { uuid },
    });
    console.log(`  machine id=${row.id} -> uuid=${uuid}`);
  }

  console.log('[backfill-machine-uuid] Done.');
}

main()
  .catch((err) => {
    console.error('[backfill-machine-uuid] Failed:', err);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
