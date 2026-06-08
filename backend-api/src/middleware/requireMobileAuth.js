import { getActiveMobileSessionFromCookie } from '../services/mobileSessionService.js';

export async function requireMobileAuth(req, res, next) {
  try {
    const session = await getActiveMobileSessionFromCookie(req.cookies?.mobile_session);
    req.mobileSession = session;
    req.transactionId = session.transactionId;
    next();
  } catch (err) {
    next(err);
  }
}
