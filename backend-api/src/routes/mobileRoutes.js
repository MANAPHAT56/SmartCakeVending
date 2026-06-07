import { Router } from 'express';
import {
  createMobileSession,
  getCurrentMobileSession,
  getMobileSession,
  getMobileSessionBySecret,
  switchSessionToKiosk,
  switchToKiosk,
  cancelSwitchToKiosk,
  invalidateMobileSession,
} from '../controllers/mobileController.js';
import { requireKioskAuth } from '../middleware/kioskAuthMiddleware.js';

const router = Router();

// Create mobile order session (Returns transaction_id and qr_url)
router.post('/', requireKioskAuth, createMobileSession);

// Validate mobile-entry/{secret} and attach mobile session cookie
router.get('/entry/:secret', getMobileSessionBySecret);

// Event contract for the real mobile checkout action page
router.get('/sessions/current', getCurrentMobileSession);
router.post('/sessions/:sessionId/switch-to-kiosk', switchSessionToKiosk);
router.post('/sessions/:sessionId/cancel-switch-to-kiosk', cancelSwitchToKiosk);
router.post('/sessions/:sessionId/invalidate', invalidateMobileSession);

// Read mobile order session for QR-scanned mobile app
router.get('/:transactionId/session', getMobileSession);

// Switch kiosk screen to PromptPay
router.post('/:transactionId/switch-to-kiosk', switchToKiosk);

export default router;
