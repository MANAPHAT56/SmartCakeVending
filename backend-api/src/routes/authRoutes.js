import express from 'express';
// เปลี่ยน path ให้ตรงกับ controller และ middleware ปัจจุบันของคุณนะครับ

import { authenticateToken } from '../middleware/authMiddleware.js';
// import { loginRateLimiter } from '../middleware/loginRateLimiter.js';
import { googleLogin, register, login, refreshToken, logout, getProfile, verifyToken } from '../controllers/authController.js';


const router = express.Router();

// Public Routes (เข้าถึงได้เลย)
router.post('/register', register);
router.post('/login',  login);
router.post('/refresh', refreshToken);
router.post('/logout', logout);
router.post('/google', googleLogin);
// Protected Routes (ต้องล็อกอินก่อน)
router.get('/me', authenticateToken, getProfile);
router.get('/verify', authenticateToken, verifyToken);

export default router;