import jwt from 'jsonwebtoken';
import bcrypt from 'bcryptjs';
import { PrismaClient } from '@prisma/client';
import { OAuth2Client } from 'google-auth-library';
const googleClient = new OAuth2Client(process.env.GOOGLE_CLIENT_ID);
const prisma = new PrismaClient(); // หากมีไฟล์ที่ export prisma ไว้แล้ว ให้ import จากไฟล์นั้นแทน

// สมมติว่า jwtConfig, logger, และ loginRateLimiter ถูกแปลงเป็น ES Modules แล้ว
import jwtConfig from '../config/auth.js';
import logger from '../utils/logger.js';
// import { recordFailedAttempt, clearFailedAttempts } from '../middleware/loginRateLimiter.js';

// ─────────────────────────────────────────────
// Cookie Configuration
// ─────────────────────────────────────────────
const COOKIE_NAME = 'authToken';
const REFRESH_COOKIE_NAME = 'refreshToken';

const accessCookieOptions = {
  httpOnly: true,
  secure: process.env.NODE_ENV === 'production',
  sameSite: 'strict',
  maxAge: 15 * 60 * 1000, 
  path: '/',
};

const refreshCookieOptions = {
  httpOnly: true,
  secure: process.env.NODE_ENV === 'production',
  sameSite: 'strict',
  maxAge: 7 * 24 * 60 * 60 * 1000, 
  path: '/api/auth/refresh', 
};

// Helper function
const setAuthCookies = (res, userId) => {
  const accessToken = jwt.sign(
    { userId },
    jwtConfig.secret,
    { expiresIn: '15m' }
  );
  const refreshToken = jwt.sign(
    { userId },
    jwtConfig.refreshSecret,
    { expiresIn: '7d' }
  );
  res.cookie(COOKIE_NAME, accessToken, accessCookieOptions);
  res.cookie(REFRESH_COOKIE_NAME, refreshToken, refreshCookieOptions);
};

// ─────────────────────────────────────────────
// Controller Functions
// ─────────────────────────────────────────────
export const googleLogin = async (req, res) => {
  try {
    const { token } = req.body; // รับ ID Token มาจาก Frontend

    if (!token) {
      return res.status(400).json({ error: 'Token is required' });
    }

    // 1. ตรวจสอบความถูกต้องของ Token กับ Google
    const ticket = await googleClient.verifyIdToken({
      idToken: token,
      audience: process.env.GOOGLE_CLIENT_ID,
    });
    const payload = ticket.getPayload();
    const email = payload.email.toLowerCase().trim();

    // 2. ค้นหา User ในระบบว่าเคยมีอีเมลนี้ไหม
    let user = await prisma.user.findUnique({ where: { email } });

    // 3. ถ้าไม่มี ให้สมัครสมาชิกให้อัตโนมัติเลย (ไม่ต้องใช้รหัสผ่าน)
    if (!user) {
      user = await prisma.user.create({
        data: {
          email: email,
          role: 'USER', // กำหนด Role พื้นฐาน
          // googleId: payload.sub // ถ้าคุณสร้างฟิลด์นี้ไว้ใน prisma
        },
      });
    }

    // 4. ออก JWT และ Cookie ให้เหมือนตอนล็อกอินปกติ (ใช้ฟังก์ชันเดิมได้เลย)
    setAuthCookies(res, user.id);

    res.json({
      user: { id: user.id, email: user.email, role: user.role },
      message: 'Google login successful',
    });
  } catch (error) {
    logger.error('Google Login error:', error);
    res.status(401).json({ error: 'Invalid Google Token' });
  }
};
export const register = async (req, res) => {
  try {
    const { email, password, role = 'user' } = req.body;

    if (!email || !password) {
      return res.status(400).json({ error: 'Email and password are required' });
    }
    if (password.length < 6) {
      return res.status(400).json({ error: 'Password must be at least 6 characters long' });
    }

    const existingUser = await prisma.user.findUnique({ 
      where: { email: email.toLowerCase().trim() } 
    });
    
    if (existingUser) {
      return res.status(400).json({ error: 'User already exists' });
    }

    const hashedPassword = await bcrypt.hash(password, 10);

    const user = await prisma.user.create({
      data: {
        email: email.toLowerCase().trim(),
        password: hashedPassword,
        role: role.toUpperCase() === 'ADMIN' ? 'ADMIN' : 'USER',
      }
    });

    setAuthCookies(res, user.id);

    res.status(201).json({
      user: { id: user.id, email: user.email, role: user.role },
      message: 'User registered successfully',
    });
  } catch (error) {
    logger.error('Registration error:', error);
    res.status(500).json({ error: 'Registration failed' });
  }
};

export const login = async (req, res) => {
  try {
    const { email, password } = req.body;
    const ip = req.ip;

    if (!email || !password) {
      return res.status(400).json({ error: 'Email and password are required' });
    }

    const user = await prisma.user.findUnique({ 
      where: { email: email.toLowerCase().trim() } 
    });

    if (!user) {
    //   await recordFailedAttempt(email, ip);
      return res.status(401).json({ error: 'Invalid credentials' });
    }

    const isValid = await bcrypt.compare(password, user.password);
    if (!isValid) {
    //   await recordFailedAttempt(email, ip);
      return res.status(401).json({ error: 'Invalid credentials' });
    }

    //await clearFailedAttempts(email, ip);

    setAuthCookies(res, user.id);

    res.json({
      user: { id: user.id, email: user.email, role: user.role },
      message: 'Login successful',
    });
  } catch (error) {
    logger.error('Login error:', error);
    res.status(500).json({ error: 'Login failed' });
  }
};

export const refreshToken = async (req, res) => {
  const refreshToken = req.cookies?.refreshToken;

  if (!refreshToken) {
    return res.status(401).json({ error: 'No refresh token', code: 'NO_REFRESH_TOKEN' });
  }

  try {
    const decoded = jwt.verify(refreshToken, jwtConfig.refreshSecret);
    const user = await prisma.user.findUnique({ 
      where: { id: decoded.userId } 
    });

    if (!user) {
      return res.status(401).json({ error: 'User not found' });
    }

    const newAccessToken = jwt.sign(
      { userId: user.id },
      jwtConfig.secret,
      { expiresIn: '15m' }
    );
    res.cookie(COOKIE_NAME, newAccessToken, accessCookieOptions);

    res.json({ ok: true });
  } catch (err) {
    res.clearCookie(COOKIE_NAME, { httpOnly: true, secure: process.env.NODE_ENV === 'production', sameSite: 'strict', path: '/' });
    res.clearCookie(REFRESH_COOKIE_NAME, { httpOnly: true, secure: process.env.NODE_ENV === 'production', sameSite: 'strict', path: '/api/auth/refresh' });
    return res.status(401).json({ error: 'Session expired', code: 'REFRESH_EXPIRED' });
  }
};

export const logout = (req, res) => {
  res.clearCookie(COOKIE_NAME, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'strict',
    path: '/',
  });
  res.clearCookie(REFRESH_COOKIE_NAME, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'strict',
    path: '/api/auth/refresh',
  });
  res.json({ message: 'Logged out successfully' });
};

export const getProfile = async (req, res) => {
  try {
    const user = await prisma.user.findUnique({
      where: { id: req.user.id }
    });

    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }

    const { password, ...userWithoutPassword } = user;

    res.json({ user: userWithoutPassword });
  } catch (error) {
    logger.error('Profile error:', error);
    res.status(500).json({ error: 'Failed to get profile' });
  }
};

export const verifyToken = async (req, res) => {
  try {
    res.json({
      loggedIn: true,
      user: { id: req.user.id, email: req.user.email, role: req.user.role },
    });
  } catch (error) {
    res.status(500).json({ loggedIn: false, error: 'Server error' });
  }
};