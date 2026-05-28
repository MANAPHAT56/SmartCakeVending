import { prisma } from '../lib/prisma.js';
import { createError } from '../utils/errors.js';

function formatTransaction(transaction) {
  return {
    transaction_id: transaction.id,
    machine_id: transaction.machineId,
    slot_number: transaction.slotNumber,
    amount: Number(transaction.amount),
    payment_status: transaction.paymentStatus,
    stripe_payment_intent_id: transaction.stripePaymentIntentId,
    created_at: transaction.createdAt.toISOString(),
    updated_at: transaction.updatedAt.toISOString(),
    product: transaction.product
      ? {
          id: transaction.product.id,
          name: transaction.product.name,
          price: Number(transaction.product.price),
          image_url: transaction.product.imageUrl,
        }
      : null,
  };
}

export async function getTransactionStatus(transactionId) {
  if (!Number.isInteger(transactionId) || transactionId < 1) {
    throw createError('transaction_id must be a positive integer', 400, 'VALIDATION_ERROR');
  }

  const transaction = await prisma.transaction.findUnique({
    where: { id: transactionId },
    include: {
      product: {
        select: { id: true, name: true, price: true, imageUrl: true },
      },
    },
  });

  if (!transaction) {
    throw createError(`Transaction with id ${transactionId} not found`, 404, 'TRANSACTION_NOT_FOUND');
  }

  return formatTransaction(transaction);
}

export async function getTransactions(page = 1, limit = 10, filters = {}) {
  // Debug log — ลบออกได้หลัง verify
  console.log('Filters received by service:', JSON.stringify(filters));

  const where = {};

  // paymentStatus — Prisma enum field ชื่อ paymentStatus (camelCase)
  if (filters.paymentStatus) {
    where.paymentStatus = filters.paymentStatus;
  }

  // machineId — Int
  if (filters.machineId !== undefined) {
    where.machineId = filters.machineId; // ต้องเป็น Int แล้วจาก controller
  }

  // slotNumber — Int
  if (filters.slotNumber !== undefined) {
    where.slotNumber = filters.slotNumber;
  }

  // productId — Int (FK)
  if (filters.productId !== undefined) {
    where.productId = filters.productId;
  }

  // Date range
  if (filters.startDate || filters.endDate) {
    where.createdAt = {};
    if (filters.startDate) where.createdAt.gte = new Date(filters.startDate);
    if (filters.endDate)   where.createdAt.lte = new Date(filters.endDate);
  }

  // Amount range — Decimal
  if (filters.minAmount !== undefined || filters.maxAmount !== undefined) {
    where.amount = {};
    if (filters.minAmount !== undefined) where.amount.gte = filters.minAmount;
    if (filters.maxAmount !== undefined) where.amount.lte = filters.maxAmount;
  }

  console.log('Prisma where clause:', JSON.stringify(where));

  const skip = (page - 1) * limit;

  const [totalItems, transactions] = await prisma.$transaction([
    prisma.transaction.count({ where }),
    prisma.transaction.findMany({
      where,
      skip,
      take: limit,
      orderBy: { createdAt: 'desc' },
      include: {
        product: {
          select: { id: true, name: true, price: true, imageUrl: true },
        },
      },
    }),
  ]);

  const totalPages = Math.ceil(totalItems / limit);

  return {
    data: transactions.map(formatTransaction),
    pagination: {
      current_page: page,
      per_page: limit,
      total_pages: totalPages,
      total_items: totalItems,
    },
  };
}