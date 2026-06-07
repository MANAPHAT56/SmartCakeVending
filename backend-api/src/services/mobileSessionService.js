import crypto from 'crypto';
import { prisma } from '../lib/prisma.js';
import { getStripe } from '../config/stripe.js';
import { createError } from '../utils/errors.js';
import { getTransactionStatus } from './transactionService.js';

const SESSION_TTL_MS = 24 * 60 * 60 * 1000;

function makeSecret() {
  return crypto.randomBytes(32).toString('base64url');
}

function isExpired(session) {
  return session.expiresAt.getTime() <= Date.now();
}

export function getMobileSessionCookie(session) {
  return {
    sessionId: session.id,
    kioskId: session.kioskId,
    expiresAt: session.expiresAt.toISOString(),
  };
}

export function formatMobileSession(session, extra = {}) {
  return {
    session_id: session.id,
    kiosk_id: session.kioskId,
    transaction_id: session.transactionId,
    secret: session.secret,
    expires_at: session.expiresAt.toISOString(),
    completed_at: session.completedAt?.toISOString() ?? null,
    invalidated_at: session.invalidatedAt?.toISOString() ?? null,
    ...extra,
  };
}

function extractPromptPayQr(paymentIntent) {
  const qr = paymentIntent?.next_action?.promptpay_display_qr_code;
  if (!qr) return null;

  return {
    image_url_png: qr.image_url_png ?? null,
    image_url_svg: qr.image_url_svg ?? null,
    data: qr.data ?? null,
  };
}

async function getMobileSessionPayment(transaction) {
  if (!transaction.stripe_payment_intent_id) {
    return null;
  }

  const stripe = getStripe();
  const paymentIntent = await stripe.paymentIntents.retrieve(transaction.stripe_payment_intent_id);

  return {
    payment_intent_id: paymentIntent.id,
    client_secret: paymentIntent.client_secret ?? null,
    status: paymentIntent.status,
    promptpay: extractPromptPayQr(paymentIntent),
  };
}

export async function createMobileSession({ kioskId, transactionId }) {
  const expiresAt = new Date(Date.now() + SESSION_TTL_MS);

  return prisma.mobileSession.create({
    data: {
      secret: makeSecret(),
      kioskId,
      transactionId,
      expiresAt,
    },
  });
}

export async function getActiveMobileSessionBySecret(secret) {
  const cleanSecret = typeof secret === 'string' ? secret.trim() : '';
  if (!cleanSecret) {
    throw createError('Mobile session secret is required', 400, 'VALIDATION_ERROR');
  }

  const session = await prisma.mobileSession.findUnique({
    where: { secret: cleanSecret },
  });

  if (!session) {
    throw createError('Mobile session not found', 404, 'MOBILE_SESSION_NOT_FOUND');
  }

  if (session.invalidatedAt || session.completedAt || isExpired(session)) {
    if (isExpired(session) && !session.invalidatedAt) {
      await prisma.mobileSession.update({
        where: { id: session.id },
        data: { invalidatedAt: new Date() },
      });
    }
    throw createError('Mobile session expired', 410, 'MOBILE_SESSION_EXPIRED');
  }

  return session;
}

export async function getActiveMobileSessionById(sessionId) {
  const cleanSessionId = typeof sessionId === 'string' ? sessionId.trim() : '';
  if (!cleanSessionId) {
    throw createError('Mobile session id is required', 400, 'VALIDATION_ERROR');
  }

  const session = await prisma.mobileSession.findUnique({
    where: { id: cleanSessionId },
  });

  if (!session) {
    throw createError('Mobile session not found', 404, 'MOBILE_SESSION_NOT_FOUND');
  }

  if (session.invalidatedAt || session.completedAt || isExpired(session)) {
    if (isExpired(session) && !session.invalidatedAt) {
      await prisma.mobileSession.update({
        where: { id: session.id },
        data: { invalidatedAt: new Date() },
      });
    }
    throw createError('Mobile session expired', 410, 'MOBILE_SESSION_EXPIRED');
  }

  return session;
}

export async function getActiveMobileSessionFromCookie(cookieValue) {
  if (!cookieValue) {
    throw createError('Mobile session cookie is missing', 401, 'MOBILE_SESSION_COOKIE_MISSING');
  }

  let parsed;
  try {
    parsed = typeof cookieValue === 'string' ? JSON.parse(cookieValue) : cookieValue;
  } catch {
    throw createError('Invalid mobile session cookie', 401, 'MOBILE_SESSION_COOKIE_INVALID');
  }

  return getActiveMobileSessionById(parsed?.sessionId);
}

export async function invalidateMobileSessionForTransaction(transactionId) {
  if (!Number.isInteger(transactionId) || transactionId < 1) {
    return null;
  }

  const now = new Date();
  const existing = await prisma.mobileSession.findUnique({
    where: { transactionId },
  });

  if (!existing) {
    return null;
  }

  if (existing.completedAt || existing.invalidatedAt) {
    return existing;
  }

  return prisma.mobileSession.update({
    where: { id: existing.id },
    data: {
      completedAt: now,
      invalidatedAt: now,
    },
  });
}

export async function buildMobileSessionDetails(session) {
  const transaction = await getTransactionStatus(session.transactionId);
  const payment = await getMobileSessionPayment(transaction);
  return formatMobileSession(session, { transaction, payment });
}
