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
  updateCheckoutSlot,
  cancelKioskSwitch
} from '../controllers/mobileCheckoutController.js';
import { simulateMobilePayment } from '../controllers/mockPaymentController.js';
import { requireKioskAuth } from '../middleware/kioskAuthMiddleware.js';
import { requireMobileAuth } from '../middleware/requireMobileAuth.js';
import {paymentRateLimit} from '../middleware/paymentRateLimit.js';
const router = Router();

// Create mobile order session (Returns session_id, secret, expires_at, qr_url)
router.post('/', requireKioskAuth, createMobileSession);

// Validate mobile-entry/{secret} and attach mobile session cookie
router.get('/entry/:secret', getMobileSessionBySecret);

// Read mobile order session details
router.get('/:transactionId/session', getMobileSession);

// Cancel mobile session via Kiosk Switch (ใช้สิทธิ์ของตู้เพื่อสั่งยกเลิกตามที่ client เรียก)
router.post('/sessions/:sessionId/cancel', requireKioskAuth, invalidateMobileSession);
router.post('/:transactionId/cancel-by-kiosk-switch', requireKioskAuth, cancelKioskSwitch);
// Protected mobile checkout APIs (สิทธิ์ฝั่งลูกค้าผ่านมือถือ)
const checkoutRouter = Router();
checkoutRouter.get('/current', getCurrentMobileSession);
checkoutRouter.use(requireMobileAuth);
checkoutRouter.post('/select-payment-channel', paymentRateLimit, selectPaymentChannel);
checkoutRouter.post('/pay', paymentRateLimit, payCheckout);
checkoutRouter.post('/mock-pay', simulateMobilePayment);
checkoutRouter.post('/update-slot', updateCheckoutSlot);
checkoutRouter.post('/invalidate', invalidateMobileSession);

router.use('/checkout', checkoutRouter);

export default router;
