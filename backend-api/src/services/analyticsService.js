import { prisma } from '../lib/prisma.js';
import { buildPublicImageUrl } from '../utils/imageUrl.js';

const SUCCEEDED = 'SUCCEEDED';

function parseLimit(value, fallback = 10, max = 100) {
  const n = Number.parseInt(value, 10);
  if (Number.isNaN(n) || n < 1) return fallback;
  return Math.min(n, max);
}

export async function getTopProducts({ limit = 10, startDate, endDate } = {}) {
  const take = parseLimit(limit, 10, 50);
  const createdAt = {};
  if (startDate) createdAt.gte = new Date(startDate);
  if (endDate) createdAt.lte = new Date(endDate);

  const where = {
    paymentStatus: SUCCEEDED,
    ...(Object.keys(createdAt).length ? { createdAt } : {}),
  };

  const grouped = await prisma.transaction.groupBy({
    by: ['productId', 'productName'],
    where,
    _sum: { amount: true, quantity: true },
    _count: { _all: true },
  });

  const sorted = grouped
    .map((row) => ({
      product_id: row.productId,
      product_name: row.productName,
      units_sold: Number(row._sum.quantity ?? row._count._all),
      transaction_count: row._count._all,
      revenue: Number(row._sum.amount ?? 0),
    }))
    .sort((a, b) => b.revenue - a.revenue)
    .slice(0, take);

  return {
    products: sorted,
  };
}

export async function getProductSales({ productId, startDate, endDate, page = 1, limit = 20 } = {}) {
  const take = parseLimit(limit, 20, 100);
  const skip = (page - 1) * take;
  const createdAt = {};
  if (startDate) createdAt.gte = new Date(startDate);
  if (endDate) createdAt.lte = new Date(endDate);

  const where = {
    paymentStatus: SUCCEEDED,
    ...(productId ? { productId: Number(productId) } : {}),
    ...(Object.keys(createdAt).length ? { createdAt } : {}),
  };

  const [total, rows] = await Promise.all([
    prisma.transaction.count({ where }),
    prisma.transaction.findMany({
      where,
      orderBy: { createdAt: 'desc' },
      skip,
      take,
      select: {
        id: true,
        productId: true,
        productName: true,
        productImageUrl: true,
        unitPrice: true,
        quantity: true,
        amount: true,
        machineId: true,
        slotNumber: true,
        createdAt: true,
      },
    }),
  ]);

  return {
    data: rows.map((tx) => ({
      transaction_id: tx.id,
      product_id: tx.productId,
      product_name: tx.productName,
      product_image_url: buildPublicImageUrl(tx.productImageUrl),
      unit_price: Number(tx.unitPrice),
      quantity: tx.quantity,
      amount: Number(tx.amount),
      machine_id: tx.machineId,
      slot_number: tx.slotNumber,
      created_at: tx.createdAt.toISOString(),
    })),
    pagination: {
      page,
      limit: take,
      total,
      total_pages: Math.ceil(total / take) || 1,
    },
  };
}

export async function getRevenue({ startDate, endDate, groupBy = 'day' } = {}) {
  const where = { paymentStatus: SUCCEEDED };
  if (startDate || endDate) {
    where.createdAt = {};
    if (startDate) where.createdAt.gte = new Date(startDate);
    if (endDate) where.createdAt.lte = new Date(endDate);
  }

  const agg = await prisma.transaction.aggregate({
    where,
    _sum: { amount: true, quantity: true },
    _count: { _all: true },
  });

  const transactions = await prisma.transaction.findMany({
    where,
    select: { amount: true, quantity: true, createdAt: true },
    orderBy: { createdAt: 'asc' },
  });

  const buckets = new Map();
  for (const tx of transactions) {
    const d = tx.createdAt;
    let key;
    if (groupBy === 'month') {
      key = `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, '0')}`;
    } else if (groupBy === 'year') {
      key = String(d.getUTCFullYear());
    } else {
      key = d.toISOString().slice(0, 10);
    }
    const prev = buckets.get(key) ?? { revenue: 0, units: 0, transactions: 0 };
    prev.revenue += Number(tx.amount);
    prev.units += tx.quantity;
    prev.transactions += 1;
    buckets.set(key, prev);
  }

  return {
    summary: {
      total_revenue: Number(agg._sum.amount ?? 0),
      units_sold: Number(agg._sum.quantity ?? 0),
      transaction_count: agg._count._all,
    },
    series: [...buckets.entries()].map(([period, stats]) => ({
      period,
      revenue: stats.revenue,
      units_sold: stats.units,
      transaction_count: stats.transactions,
    })),
  };
}
