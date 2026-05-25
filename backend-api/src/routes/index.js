import { Router } from 'express';
import machineRoutes from './machineRoutes.js';
import checkoutRoutes from './checkoutRoutes.js';
import transactionRoutes from './transactionRoutes.js';
import adminRoutes from './adminRoutes.js';

const router = Router();

router.use('/machines', machineRoutes);
router.use('/checkout', checkoutRoutes);
router.use('/transactions', transactionRoutes);
router.use('/admin', adminRoutes);

router.get('/health', (req, res) => {
  res.json({ success: true, data: { status: 'ok' } });
});

export default router;
