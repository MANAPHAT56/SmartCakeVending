import { prisma } from '../lib/prisma.js';

/**
 * Increment cached product analytics when a sale succeeds.
 * Must run inside an existing Prisma transaction after PENDING → SUCCEEDED.
 */
export async function applyProductAnalyticsOnSuccess(tx, { productId, amount, quantity = 1 }) {
  const qty = Number.isInteger(quantity) && quantity >= 1 ? quantity : 1;
  const revenue = amount ?? 0;

  await tx.product.update({
    where: { id: productId },
    data: {
      salesCount: { increment: qty },
      totalRevenue: { increment: revenue },
    },
  });
}

/**
 * Rebuild cached analytics for one product from SUCCEEDED transactions.
 */
export async function rebuildProductAnalytics(productId) {
  const agg = await prisma.transaction.aggregate({
    where: { productId, paymentStatus: 'SUCCEEDED' },
    _count: { _all: true },
    _sum: { amount: true, quantity: true },
  });

  const salesCount = agg._sum.quantity ?? agg._count._all ?? 0;
  // When quantity was not tracked historically, fall back to transaction count
  const totalRevenue = agg._sum.amount ?? 0;

  await prisma.product.update({
    where: { id: productId },
    data: {
      salesCount: Number(salesCount),
      totalRevenue,
    },
  });

  return { salesCount: Number(salesCount), totalRevenue: Number(totalRevenue) };
}

/**
 * Rebuild analytics for all products (maintenance / after backfill).
 */
export async function rebuildAllProductAnalytics() {
  const products = await prisma.product.findMany({ select: { id: true } });
  for (const { id } of products) {
    await rebuildProductAnalytics(id);
  }
  return products.length;
}
