import { Router } from 'express';
import authRoutes from './authRoutes.js'; // 1. นำเข้าไฟล์ Auth Route ที่คุณมี
import machineRoutes from './machineRoutes.js';
import checkoutRoutes from './checkoutRoutes.js';
import transactionRoutes from './transactionRoutes.js';
import adminRoutes from './adminRoutes.js';
import adminReportRoutes from './adminReportRoutes.js';
import sseRouter from './machineStream.js';
import notificationRoutes from './notificationRoutes.js';
// นำเข้า Middleware ดักสิทธิ์สำหรับป้องกันฝั่ง Admin
import { authenticateToken, requireAdmin } from '../middleware/authMiddleware.js';
import productRoutes from './productRoutes.js';
import analyticsRoutes from './analyticsRoutes.js';
import mobileRoutes from './mobileRoutes.js';
import customerRoutes from './customerRoutes.js';
import registrationRoutes from './registrationRoutes.js';
import adminRegistrationRoutes from './adminRegistrationRoutes.js';
import { requireKioskAuth } from '../middleware/kioskAuthMiddleware.js';

const router = Router();

router.use(sseRouter);

// 2. แตกเส้นทางสำหรับระบบลงทะเบียน/เข้าสู่ระบบ (/api/auth/...)
router.use('/auth', authRoutes); 
router.use(registrationRoutes);
router.use('/notifications',authenticateToken,requireAdmin, notificationRoutes);
router.use('/customer', customerRoutes);
router.use('/machines',  requireKioskAuth, machineRoutes);
router.use('/checkout', requireKioskAuth, checkoutRoutes);
router.use('/mobile', mobileRoutes);
router.use('/transactions', authenticateToken, requireAdmin, transactionRoutes);
router.use('/products', productRoutes);
router.use('/analytics', analyticsRoutes);
// ดักสิทธิ์เฉพาะแอดมินเหมือนเดิม
router.use('/admin', authenticateToken, requireAdmin, adminRegistrationRoutes);
router.use('/admin', authenticateToken, requireAdmin, adminRoutes);
router.use('/admin/reports', authenticateToken, requireAdmin, adminReportRoutes);
router.get('/health', (req, res) => {
  res.json({ success: true, data: { status: 'ok' } });
});

export default router;
