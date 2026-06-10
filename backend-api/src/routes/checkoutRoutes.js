import { Router } from 'express';
import { createCheckout, kioskPayCheckout, getKioskTransactionState } from '../controllers/checkoutController.js';
import { simulateKioskPayment } from '../controllers/mockPaymentController.js';
import { paymentRateLimit } from '../middleware/paymentRateLimit.js';
import { requireKioskAuth } from '../middleware/kioskAuthMiddleware.js';
const router = Router();

// Used by kiosk to create a standard checkout transaction
router.post('/', requireKioskAuth, paymentRateLimit, createCheckout);

// Used by kiosk to fetch state of a specific transaction for recovery
router.get('/transactions/:transactionId/state', getKioskTransactionState);

// Used by kiosk to generate payment intent when it owns the checkout
router.post('/transactions/:transactionId/pay', kioskPayCheckout);

// Test-only endpoint: completes the transaction through the real fulfillment path without Stripe.
router.post('/transactions/:transactionId/mock-pay', simulateKioskPayment);

export default router;
