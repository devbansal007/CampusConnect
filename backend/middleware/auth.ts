import type { NextFunction, Request, Response } from 'express';
import jwt from 'jsonwebtoken';
import { env } from '../config/env.ts';
import { findUserById, StoreError, type PublicUser } from '../repositories/store.ts';
import { containsNoSqlOperator } from '../utils/validation.ts';

export interface AuthenticatedRequest extends Request {
  user?: PublicUser;
}

const COOKIE_NAME = 'cc_token';

export function signAuthToken(user: PublicUser): string {
  return jwt.sign({ sub: user.id, role: user.role }, env.jwtSecret, { expiresIn: '7d' });
}

function isHttpsRequest(req: Request): boolean {
  return req.secure || req.headers['x-forwarded-proto'] === 'https';
}

export function setAuthCookie(res: Response, req: Request, token: string): void {
  const secure = isHttpsRequest(req);
  const parts = [
    `${COOKIE_NAME}=${encodeURIComponent(token)}`,
    'Path=/',
    'HttpOnly',
    `Max-Age=${7 * 24 * 60 * 60}`,
    secure ? 'SameSite=None' : 'SameSite=Lax',
  ];
  if (secure) {
    parts.push('Secure', 'Partitioned');
  }
  res.setHeader('Set-Cookie', parts.join('; '));
}

export function clearAuthCookie(res: Response, req: Request): void {
  const secure = isHttpsRequest(req);
  const parts = [
    `${COOKIE_NAME}=`,
    'Path=/',
    'HttpOnly',
    'Max-Age=0',
    secure ? 'SameSite=None' : 'SameSite=Lax',
  ];
  if (secure) {
    parts.push('Secure', 'Partitioned');
  }
  res.setHeader('Set-Cookie', parts.join('; '));
}

function verifyMutationCsrf(req: Request): boolean {
  if (['GET', 'HEAD', 'OPTIONS'].includes(req.method)) return true;
  if (req.headers['x-requested-with'] === 'CampusConnect') return true;
  const origin = req.headers.origin;
  const host = (req.headers['x-forwarded-host'] || req.headers.host || '').toString().split(',')[0].trim();
  if (origin && host) {
    try {
      const originHost = new URL(origin).host;
      return originHost === host;
    } catch {
      return false;
    }
  }
  return false;
}

export async function authenticate(req: AuthenticatedRequest, res: Response, next: NextFunction) {
  try {
    const authHeader = req.headers.authorization;
    let token: string | undefined;
    let usedCookie = false;

    if (authHeader && authHeader.startsWith('Bearer ')) {
      token = authHeader.slice(7).trim();
    } else if (req.cookies?.[COOKIE_NAME]) {
      token = req.cookies[COOKIE_NAME];
      usedCookie = true;
    }

    if (!token) {
      res.status(401).json({ success: false, message: 'Authentication required.' });
      return;
    }

    if (usedCookie && !verifyMutationCsrf(req)) {
      res.status(403).json({ success: false, message: 'Request origin verification failed.' });
      return;
    }

    const decoded = jwt.verify(token, env.jwtSecret) as { sub?: string };
    if (!decoded.sub) {
      res.status(401).json({ success: false, message: 'Invalid session token.' });
      return;
    }

    const user = await findUserById(decoded.sub);
    if (!user) {
      res.status(401).json({ success: false, message: 'Account not found.' });
      return;
    }

    req.user = user;
    next();
  } catch {
    res.status(401).json({ success: false, message: 'Session expired or invalid. Please sign in again.' });
  }
}

export async function optionalAuthenticate(req: AuthenticatedRequest, _res: Response, next: NextFunction) {
  try {
    const authHeader = req.headers.authorization;
    let token: string | undefined;

    if (authHeader && authHeader.startsWith('Bearer ')) {
      token = authHeader.slice(7).trim();
    } else if (req.cookies?.[COOKIE_NAME]) {
      token = req.cookies[COOKIE_NAME];
    }

    if (token) {
      const decoded = jwt.verify(token, env.jwtSecret) as { sub?: string };
      if (decoded.sub) {
        const user = await findUserById(decoded.sub);
        if (user) {
          req.user = user;
        }
      }
    }
  } catch {
    // Unauthenticated or expired token resolves to guest session cleanly
  }
  next();
}

export function requireAdmin(req: AuthenticatedRequest, res: Response, next: NextFunction) {
  if (!req.user) {
    res.status(401).json({ success: false, message: 'Authentication required.' });
    return;
  }
  if (req.user.role !== 'admin') {
    res.status(403).json({ success: false, message: 'Administrator permissions are required.' });
    return;
  }
  next();
}

export function blockNoSqlOperators(req: Request, res: Response, next: NextFunction) {
  if (containsNoSqlOperator(req.body) || containsNoSqlOperator(req.query)) {
    res.status(400).json({ success: false, message: 'Invalid characters in request payload.' });
    return;
  }
  next();
}

export function errorHandler(err: unknown, _req: Request, res: Response, _next: NextFunction) {
  if (err instanceof StoreError) {
    res.status(err.statusCode).json({ success: false, message: err.message });
    return;
  }
  console.error('Unhandled API error:', err instanceof Error ? err.message : err);
  res.status(500).json({ success: false, message: 'An unexpected server error occurred.' });
}
