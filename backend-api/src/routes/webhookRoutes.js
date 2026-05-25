import { Router } from 'express';
import { handleStripeWebhook } from '../controllers/webhookController.js';

const router = Router();

router.post('/', handleStripeWebhook);

export default router;
