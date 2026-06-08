import crypto from 'crypto';
import { prisma } from '../lib/prisma.js';
import { getActiveMobileSessionBySecret } from '../services/mobileSessionService.js';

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
    secure: true,
    sameSite: 'none',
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

/**
 * Tries kiosk cookie auth first.
 * Falls back to mobile session secret when no valid kiosk cookie is present.
 *
 * On success, always sets:
 *   req.kioskMachine  – the Machine record
 *   req.authMethod    – 'kiosk' | 'mobile_session'
 */
export async function requireKioskOrMobileAuth(req, res, next) {
  try {
    // ── 1. Try kiosk cookie ──────────────────────────────────────────────────
    const parsed = readCookie(req.cookies?.[COOKIE_NAME]);

    if (parsed) {
      const machine = await prisma.machine.findUnique({
        where: { uuid: parsed.machineUuid },
      });

      if (machine?.registrationStatus === 'REGISTERED' && machine.kioskSecret) {
        const requestedMachine =
          req.body?.machine_uuid ??
          req.body?.machineUuid ??
          req.params?.machineId ??
          req.params?.machineUuid;

        if (requestedMachine && String(requestedMachine) !== machine.uuid) {
          return res.status(401).json({
            success: false,
            message: 'Kiosk machine mismatch',
          });
        }

        req.kioskMachine = machine;
        req.authMethod = 'kiosk';
        return next();
      }
    }

    // ── 2. Fall back to mobile session secret ────────────────────────────────
    const mobileSecret =
      req.params?.secret ??
      req.body?.secret ??
      req.query?.secret;

    if (!mobileSecret) {
      return res.status(401).json({
        success: false,
        message: 'Kiosk authentication required',
      });
    }

    // getActiveMobileSessionBySecret throws if not found / expired
    const session = await getActiveMobileSessionBySecret(mobileSecret);

    const machine = await prisma.machine.findUnique({
      where: { id: session.kioskId },
    });

    if (!machine) {
      return res.status(401).json({
        success: false,
        message: 'Machine not found for mobile session',
      });
    }

    req.kioskMachine = machine;
    req.mobileSession = session;
    req.authMethod = 'mobile_session';
    return next();
  } catch (err) {
    return next(err);
  }
}

// Keep the original for routes that must be kiosk-only
export async function requireKioskAuth(req, res, next) {
  try {
    const parsed = readCookie(req.cookies?.[COOKIE_NAME]);
    if (!parsed) {
      return res.status(401).json({
        success: false,
        message: 'Kiosk authentication required',
      });
    }

    const machine = await prisma.machine.findUnique({
      where: { uuid: parsed.machineUuid },
    });

    if (!machine || machine.registrationStatus !== 'REGISTERED' || !machine.kioskSecret) {
      return res.status(401).json({
        success: false,
        message: 'Kiosk authentication invalid',
      });
    }

    const requestedMachine =
      req.body?.machine_uuid ??
      req.body?.machineUuid ??
      req.params?.machineId ??
      req.params?.machineUuid;

    if (requestedMachine && String(requestedMachine) !== machine.uuid) {
      return res.status(401).json({
        success: false,
        message: 'Kiosk machine mismatch',
      });
    }

    req.kioskMachine = machine;
    req.authMethod = 'kiosk';
    return next();
  } catch (err) {
    return next(err);
  }
}