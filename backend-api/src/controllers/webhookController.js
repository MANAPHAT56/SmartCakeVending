import { getStripe, getWebhookSecret } from '../config/stripe.js';
import { processStripeEvent } from '../services/webhookService.js';
import { logWebhookEvent } from '../services/loggingService.js';

export async function handleStripeWebhook(req, res) {
  const stripe = getStripe();
  const signature = req.headers['stripe-signature'];

  if (!signature) {
    logWebhookEvent('warn', 'webhook.missing_signature', 'Stripe-Signature header missing');
    return res.status(400).json({
      success: false,
      error: { code: 'MISSING_SIGNATURE', message: 'Stripe-Signature header is required' },
    });
  }

  let event;

  try {
    event = stripe.webhooks.constructEvent(req.body, signature, getWebhookSecret());
  } catch (err) {
    logWebhookEvent('error', 'webhook.signature_invalid', 'Webhook signature verification failed', {
      message: err.message,
    });
    return res.status(400).json({
      success: false,
      error: { code: 'INVALID_SIGNATURE', message: 'Webhook signature verification failed' },
    });
  }

  logWebhookEvent('info', 'webhook.received', 'Stripe webhook received', {
    event_id: event.id,
    type: event.type,
  });

  try {
    const result = await processStripeEvent(event);

    return res.status(200).json({
      success: true,
      data: {
        received: true,
        event_id: event.id,
        type: event.type,
        result,
      },
    });
  } catch (err) {
    const statusCode = err.statusCode ?? 500;
    const code = err.code ?? 'WEBHOOK_PROCESSING_ERROR';

    logWebhookEvent('error', 'webhook.processing_failed', 'Failed to process Stripe webhook', {
      event_id: event.id,
      type: event.type,
      code,
      message: err.message,
      status_code: statusCode,
    });

    if (statusCode >= 500) {
      return res.status(500).json({
        success: false,
        error: { code, message: err.message },
      });
    }

    return res.status(200).json({
      success: true,
      data: {
        received: true,
        event_id: event.id,
        type: event.type,
        skipped: true,
        reason: err.message,
      },
    });
  }
}
