import jwt from 'jsonwebtoken';
import bcrypt from 'bcryptjs';
import { PrismaClient } from '@prisma/client';
import { OAuth2Client } from 'google-auth-library';

const googleClient = new OAuth2Client(process.env.GOOGLE_CLIENT_ID);
const prisma = new PrismaClient(); // หากมีไฟล์ที่ export prisma ไว้แล้ว ให้ import จากไฟล์นั้นแทน

import jwtConfig from '../config/auth.js';
import logger from '../utils/logger.js';
// import { recordFailedAttempt, clearFailedAttempts } from '../middleware/loginRateLimiter.js';

// ─────────────────────────────────────────────
// Cookie Configuration
// ─────────────────────────────────────────────
const COOKIE_NAME = 'authToken';
const REFRESH_COOKIE_NAME = 'refreshToken';

const cookieSecure = process.env.NODE_ENV === 'production';

// production + หลาย subdomain → ใช้ 'none' (ต้องคู่กับ secure: true)
// development → ใช้ 'lax' (ไม่มี HTTPS)
const cookieSameSite = process.env.COOKIE_SAME_SITE || (cookieSecure ? 'none' : 'lax');

const accessCookieOptions = {
  httpOnly: true,
  secure: cookieSecure,
  sameSite: cookieSameSite,
  maxAge: 15 * 60 * 1000, // 15 minutes
  path: '/',
};

const refreshCookieOptions = {
  httpOnly: true,
  secure: cookieSecure,
  sameSite: cookieSameSite,
  maxAge: 7 * 24 * 60 * 60 * 1000, // 7 days
  path: '/',
};

// clearCookie ต้องใช้ options ที่ตรงกับตอน set ทุกอย่าง (ยกเว้น maxAge)
// ไม่งั้น browser จะไม่ลบ cookie ให้
const clearAccessOptions = { ...accessCookieOptions, maxAge: undefined };
const clearRefreshOptions = { ...refreshCookieOptions, maxAge: undefined };

// ─────────────────────────────────────────────
// Helper Functions
// ─────────────────────────────────────────────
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

const clearAuthCookies = (res) => {
  res.clearCookie(COOKIE_NAME, clearAccessOptions);
  res.clearCookie(REFRESH_COOKIE_NAME, clearRefreshOptions);
};

// ─────────────────────────────────────────────
// Controller Functions
// ─────────────────────────────────────────────
export const googleLogin = async (req, res) => {
  try {
    const { token } = req.body;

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

    // 2. ค้นหา User ในระบบ
    let user = await prisma.user.findUnique({ where: { email } });

    // 3. ถ้าไม่มี ให้สมัครสมาชิกอัตโนมัติ
    if (!user) {
      user = await prisma.user.create({
        data: {
          email,
          role: 'USER',
          // googleId: payload.sub // ถ้าสร้างฟิลด์นี้ไว้ใน Prisma schema
        },
      });
    }

    // 4. ออก JWT และ Cookie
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
      where: { email: email.toLowerCase().trim() },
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
      },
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
    // const ip = req.ip; // uncomment เมื่อเปิดใช้ rate limiter

    if (!email || !password) {
      return res.status(400).json({ error: 'Email and password are required' });
    }

    const user = await prisma.user.findUnique({
      where: { email: email.toLowerCase().trim() },
    });

    if (!user) {
      // await recordFailedAttempt(email, ip);
      return res.status(401).json({ error: 'Invalid credentials' });
    }

    const isValid = await bcrypt.compare(password, user.password);
    if (!isValid) {
      // await recordFailedAttempt(email, ip);
      return res.status(401).json({ error: 'Invalid credentials' });
    }

    // await clearFailedAttempts(email, ip);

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
  const token = req.cookies?.[REFRESH_COOKIE_NAME];

  if (!token) {
    return res.status(401).json({ error: 'No refresh token', code: 'NO_REFRESH_TOKEN' });
  }

  try {
    const decoded = jwt.verify(token, jwtConfig.refreshSecret);
    const user = await prisma.user.findUnique({
      where: { id: decoded.userId },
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
    // ✅ แก้ไข: ใช้ clearAuthCookies แทน — options ตรงกับตอน set
    clearAuthCookies(res);
    return res.status(401).json({ error: 'Session expired', code: 'REFRESH_EXPIRED' });
  }
};

export const logout = (req, res) => {
  // ✅ แก้ไข: ใช้ clearAuthCookies แทน — options ตรงกับตอน set
  clearAuthCookies(res);
  res.json({ message: 'Logged out successfully' });
};

export const getProfile = async (req, res) => {
  try {
    const user = await prisma.user.findUnique({
      where: { id: req.user.id },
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
