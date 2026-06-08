import { Router } from 'express';
import {
  createMobileSession,
  getCurrentMobileSession,
  getMobileSession,
  getMobileSessionBySecret,
  invalidateMobileSession,
} from '../controllers/mobileController.js';
import {
  getCurrentCheckout,
  selectPaymentChannel,
  payCheckout,
  updateCheckoutSlot
} from '../controllers/mobileCheckoutController.js';
import { requireKioskAuth } from '../middleware/kioskAuthMiddleware.js';
import { requireMobileAuth } from '../middleware/requireMobileAuth.js';

const router = Router();

// Create mobile order session (Returns session_id, secret, expires_at, qr_url)
router.post('/', requireKioskAuth, createMobileSession);

// Validate mobile-entry/{secret} and attach mobile session cookie
router.get('/entry/:secret', getMobileSessionBySecret);

// Read mobile order session details
router.get('/:transactionId/session', getMobileSession);

// Protected mobile checkout APIs
const checkoutRouter = Router();
checkoutRouter.use(requireMobileAuth);
checkoutRouter.get('/current', getCurrentMobileSession); // Just reuse the same
checkoutRouter.post('/select-payment-channel', selectPaymentChannel);
checkoutRouter.post('/pay', payCheckout);
checkoutRouter.post('/update-slot', updateCheckoutSlot);
checkoutRouter.post('/invalidate', invalidateMobileSession);

router.use('/checkout', checkoutRouter);

export default router;
