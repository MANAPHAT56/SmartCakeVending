/**
 * Backfill transaction snapshots and rebuild product analytics from SUCCEEDED sales.
 *
 * Usage: node src/scripts/backfillTransactionSnapshots.js
 */
import { PrismaClient } from '@prisma/client';
import { rebuildAllProductAnalytics } from '../services/productAnalyticsService.js';

const prisma = new PrismaClient();

async function main() {
  const transactions = await prisma.transaction.findMany({
    include: { product: true },
    orderBy: { id: 'asc' },
  });

  console.log(`[backfill] Processing ${transactions.length} transaction(s)...`);

  let updated = 0;
  for (const tx of transactions) {
    const product = tx.product;
    const needsSnapshot =
      !tx.productName ||
      tx.unitPrice == null;

    if (!needsSnapshot && tx.quantity >= 1) {
      continue;
    }

    await prisma.transaction.update({
      where: { id: tx.id },
      data: {
        productName: tx.productName ?? product?.name ?? 'Unknown Product',
        productImageUrl: tx.productImageUrl ?? product?.imageUrl ?? null,
        unitPrice: tx.unitPrice ?? product?.price ?? tx.amount,
        quantity: tx.quantity >= 1 ? tx.quantity : 1,
      },
    });
    updated += 1;
  }

  console.log(`[backfill] Updated ${updated} transaction snapshot(s).`);

  const productCount = await rebuildAllProductAnalytics();
  console.log(`[backfill] Rebuilt analytics for ${productCount} product(s).`);
  console.log('[backfill] Done.');
}

main()
  .catch((err) => {
    console.error('[backfill] Failed:', err);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
