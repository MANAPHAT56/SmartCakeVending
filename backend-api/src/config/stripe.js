import Stripe from 'stripe';
import { createError } from '../utils/errors.js';

let stripeClient;

export function getStripe() {
  if (!stripeClient) {
    const secretKey = process.env.STRIPE_SECRET_KEY;

    if (!secretKey) {
      throw createError('STRIPE_SECRET_KEY is not configured', 500, 'STRIPE_CONFIG_ERROR');
    }

    stripeClient = new Stripe(secretKey);
  }

  return stripeClient;
}

export function getWebhookSecret() {
  const secret = process.env.STRIPE_WEBHOOK_SECRET;

  if (!secret) {
    throw createError('STRIPE_WEBHOOK_SECRET is not configured', 500, 'STRIPE_CONFIG_ERROR');
  }

  return secret;
}
