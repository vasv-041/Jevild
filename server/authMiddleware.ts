import type { NextFunction, Request, Response } from 'express';
import { getApp, getApps, initializeApp } from 'firebase-admin/app';
import { getAuth } from 'firebase-admin/auth';
import firebaseConfig from '../firebase-applet-config.json' with { type: 'json' };

const adminApp = getApps().length
  ? getApp()
  : initializeApp({
      projectId: firebaseConfig.projectId,
    });

export interface AuthenticatedRequest extends Request {
  authUser?: {
    uid: string;
    email: string;
    emailVerified: boolean;
  };
}

export async function requireFirebaseAuth(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction,
): Promise<void> {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    res.status(401).json({
      error: 'Authentication required. Please sign in with your Jevild account.',
    });
    return;
  }

  const token = authHeader.slice('Bearer '.length).trim();
  if (!token || token.length > 8192) {
    res.status(401).json({ error: 'Invalid authentication token format.' });
    return;
  }

  try {
    const decoded = await getAuth(adminApp).verifyIdToken(token);
    if (!decoded.uid) {
      res.status(401).json({ error: 'Authentication token missing subject UID.' });
      return;
    }

    if (decoded.email_verified !== true) {
      res.status(403).json({
        error: 'Verified email is required before running security analyses.',
      });
      return;
    }

    req.authUser = {
      uid: decoded.uid,
      email: decoded.email ?? '',
      emailVerified: true,
    };
    next();
  } catch (err) {
    console.error('Firebase token verification failed:', err instanceof Error ? err.message : err);
    res.status(401).json({
      error: 'Your session token is invalid or expired. Please sign in again.',
    });
  }
}
