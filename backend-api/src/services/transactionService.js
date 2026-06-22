import { prisma } from '../lib/prisma.js';
import { createError } from '../utils/errors.js';
import { buildPublicImageUrl } from '../utils/imageUrl.js';

function formatTransaction(transaction) {
  const createdAt = transaction.createdAt; // ← เพิ่มบรรทัดนี้
  const expiresAt = new Date(createdAt.getTime() + 15 * 60 * 1000);

  return {
    transaction_id: transaction.id,
    machine_uuid: transaction.machine?.uuid ?? null,
    slot_number: transaction.slotNumber,
    amount: Number(transaction.amount),
    payment_status: transaction.paymentStatus,
    stripe_payment_intent_id: transaction.stripePaymentIntentId,
    created_at: transaction.createdAt.toISOString(),
    expires_at: expiresAt.toISOString(),
    updated_at: transaction.updatedAt.toISOString(),
    product_id: transaction.productId,
    product_name: transaction.productName,
    product_image_url: buildPublicImageUrl(transaction.productImageUrl),
    unit_price: Number(transaction.unitPrice),
    quantity: transaction.quantity,
  };
}
export async function getTransactionStatus(transactionId) {
  if (!Number.isInteger(transactionId) || transactionId < 1) {
    throw createError('transaction_id must be a positive integer', 400, 'VALIDATION_ERROR');
  }

  const transaction = await prisma.transaction.findUnique({
    where: { id: transactionId },
    include: {
      machine: { select: { uuid: true } },
    },
  });

  if (!transaction) {
    throw createError(`Transaction with id ${transactionId} not found`, 404, 'TRANSACTION_NOT_FOUND');
  }

  return formatTransaction(transaction);
}

export async function getTransactions(page = 1, limit = 10, filters = {}) {
  const where = {};

  if (filters.paymentStatus) {
    where.paymentStatus = filters.paymentStatus;
  }

  if (filters.machineId !== undefined) {
    where.machineId = filters.machineId;
  }

  if (filters.slotNumber !== undefined) {
    where.slotNumber = filters.slotNumber;
  }

  if (filters.productId !== undefined) {
    where.productId = filters.productId;
  }

  if (filters.startDate || filters.endDate) {
    where.createdAt = {};
    if (filters.startDate) where.createdAt.gte = new Date(filters.startDate);
    if (filters.endDate) where.createdAt.lte = new Date(filters.endDate);
  }

  if (filters.minAmount !== undefined || filters.maxAmount !== undefined) {
    where.amount = {};
    if (filters.minAmount !== undefined) where.amount.gte = filters.minAmount;
    if (filters.maxAmount !== undefined) where.amount.lte = filters.maxAmount;
  }

  const skip = (page - 1) * limit;

  const [totalItems, transactions, amountSummary, statusSummary] = await prisma.$transaction([
    prisma.transaction.count({ where }),
    prisma.transaction.findMany({
      where,
      skip,
      take: limit,
      orderBy: { createdAt: 'desc' },
      include: {
        machine: { select: { uuid: true } },
      },
    }),
    prisma.transaction.aggregate({
      where,
      _sum: { amount: true },
    }),
    prisma.transaction.groupBy({
      by: ['paymentStatus'],
      where,
      _count: { _all: true },
    }),
  ]);

  const totalPages = Math.ceil(totalItems / limit);
  const statusCounts = Object.fromEntries(
    statusSummary.map((row) => [row.paymentStatus, row._count._all]),
  );

  return {
    data: transactions.map(formatTransaction),
    pagination: {
      current_page: page,
      per_page: limit,
      total_pages: totalPages,
      total_items: totalItems,
    },
    summary: {
      total_count: totalItems,
      total_amount: Number(amountSummary._sum.amount ?? 0),
      status_counts: statusCounts,
      completed_count: statusCounts.SUCCEEDED ?? 0,
      pending_count: statusCounts.PENDING ?? 0,
    },
  };
}
