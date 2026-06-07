import crypto from 'crypto';
import { prisma } from '../lib/prisma.js';

const COOKIE_NAME = 'kiosk_auth';

function secret() {
  return process.env.KIOSK_COOKIE_SECRET || process.env.JWT_SECRET || 'dev-kiosk-cookie-secret';
}

function hmac(value) {
  return crypto.createHmac('sha256', secret()).update(value).digest('hex');
}

export function signKioskCookie(machine) {
  const issuedAt = Math.floor(Date.now() / 1000);
  const payload = `${machine.uuid}.${issuedAt}`;
  return `${payload}.${hmac(payload)}`;
}

export function kioskCookieOptions() {
  return {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    maxAge: 7 * 24 * 60 * 60 * 1000,
    path: '/',
  };
}

function readCookie(token) {
  const parts = String(token ?? '').split('.');
  if (parts.length !== 3) return null;
  const [machineUuid, issuedAt, signature] = parts;
  const payload = `${machineUuid}.${issuedAt}`;
  const expected = hmac(payload);
  if (signature.length !== expected.length) return null;
  if (!crypto.timingSafeEqual(Buffer.from(signature), Buffer.from(expected))) {
    return null;
  }
  return { machineUuid };
}

export async function requireKioskAuth(req, res, next) {
  try {
    const parsed = readCookie(req.cookies?.[COOKIE_NAME]);
    if (!parsed) {
      return res.status(401).json({ success: false, message: 'Kiosk authentication required' });
    }

    const machine = await prisma.machine.findUnique({ where: { uuid: parsed.machineUuid } });
    if (!machine || machine.registrationStatus !== 'REGISTERED' || !machine.kioskSecret) {
      return res.status(401).json({ success: false, message: 'Kiosk authentication invalid' });
    }

    const requestedMachine =
      req.body?.machine_uuid ??
      req.body?.machineUuid ??
      req.params?.machineId ??
      req.params?.machineUuid;

    if (requestedMachine && String(requestedMachine) !== machine.uuid) {
      return res.status(401).json({ success: false, message: 'Kiosk machine mismatch' });
    }

    req.kioskMachine = machine;
    return next();
  } catch (err) {
    return next(err);
  }
}
