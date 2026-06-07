import { Router } from 'express';
import { createMobileSession, getMobileSession, switchToKiosk, paySuccess } from '../controllers/mobileController.js';
import { requireKioskAuth } from '../middleware/kioskAuthMiddleware.js';

const router = Router();

// Create mobile order session (Returns transaction_id and qr_url)
router.post('/', requireKioskAuth, createMobileSession);

// Read mobile order session for QR-scanned mobile app
router.get('/:transactionId/session', getMobileSession);

// Switch kiosk screen to PromptPay
router.post('/:transactionId/switch-to-kiosk', switchToKiosk);

// Trigger successful payment for mobile order
router.post('/:transactionId/pay-success', paySuccess);

export default router;
