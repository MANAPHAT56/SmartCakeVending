import express from 'express';
// เปลี่ยน path ให้ตรงกับ controller และ middleware ปัจจุบันของคุณนะครับ

import { authenticateToken } from '../middleware/authMiddleware.js';
// import { loginRateLimiter } from '../middleware/loginRateLimiter.js';
import authController, { googleLogin } from '../controllers/authController.js';
const router = express.Router();

// Public Routes (เข้าถึงได้เลย)
router.post('/register', authController.register);
router.post('/login',  authController.login);
router.post('/refresh', authController.refreshToken);
router.post('/logout', authController.logout);
router.post('/google', googleLogin);
// Protected Routes (ต้องล็อกอินก่อน)
router.get('/me', authenticateToken, authController.getProfile);
router.get('/verify', authenticateToken, authController.verifyToken);

export default router;