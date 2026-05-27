import jwt from 'jsonwebtoken';
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient(); // หากมีไฟล์ที่ export prisma ไว้แล้ว ให้ import จากไฟล์นั้นแทน

// สมมติว่า jwtConfig และ logger ถูกแปลงเป็น ES Modules แล้ว
import jwtConfig from '../config/auth.js';
import logger from '../utils/logger.js';

export const authenticateToken = async (req, res, next) => {
  try {
    const token = req.cookies?.authToken;

    if (!token) {
      return res.status(401).json({ error: 'Session expired', code: 'TOKEN_MISSING' });
    }

    let decoded;
    try {
      decoded = jwt.verify(token, jwtConfig.secret);
    } catch (err) {
      if (err.name === 'TokenExpiredError') {
        return res.status(401).json({ error: 'Token expired', code: 'TOKEN_EXPIRED' });
      }
      return res.status(401).json({ error: 'Invalid token', code: 'TOKEN_INVALID' });
    }

    const user = await prisma.user.findUnique({
      where: { id: decoded.userId }
    });

    if (!user) {
      return res.status(401).json({ error: 'User not found', code: 'USER_NOT_FOUND' });
    }

    const { password, ...userWithoutPassword } = user;

    const expiresIn = decoded.exp - Math.floor(Date.now() / 1000);
    if (expiresIn < 5 * 60) {
      res.set('X-Token-Expiring', 'true');
    }

    req.user = userWithoutPassword;
    next();
  } catch (error) {
    logger.error('Auth middleware error:', error);
    res.status(500).json({ error: 'Authentication failed' });
  }
};

export const requireAdmin = (req, res, next) => {
  if (req.user?.role !== 'ADMIN') {
    return res.status(403).json({ error: 'Admin access required' });
  }
  next();
};