import { createVerify } from 'node:crypto';
import type { NextFunction, Request, Response } from 'express';

const DEFAULT_FIREBASE_PROJECT_ID =
  process.env.FIREBASE_PROJECT_ID || process.env.GCLOUD_PROJECT || 'charismatic-airway-74flp';

const GOOGLE_CERTS_URL =
  'https://www.googleapis.com/robot/v1/metadata/x509/securetoken@system.gserviceaccount.com';

export interface VerifiedFirebaseUser {
  uid: string;
  email: string;
  name?: string;
  picture?: string;
}

export type FirebaseTokenVerifier = (idToken: string) => Promise<VerifiedFirebaseUser>;

interface CertCache {
  certs: Record<string, string>;
  expiresAtMs: number;
}

let certCache: CertCache | null = null;

function decodeBase64Url(input: string): Buffer {
  const normalized = input.replace(/-/g, '+').replace(/_/g, '/');
  const pad = normalized.length % 4 === 0 ? '' : '='.repeat(4 - (normalized.length % 4));
  return Buffer.from(normalized + pad, 'base64');
}

function parseMaxAgeSeconds(cacheControl: string | null): number {
  if (!cacheControl) return 3600;
  const match = cacheControl.match(/max-age=(\d+)/i);
  return match ? Math.max(60, Number(match[1])) : 3600;
}

async function fetchGooglePublicCerts(): Promise<Record<string, string>> {
  const now = Date.now();
  if (certCache && certCache.expiresAtMs > now) {
    return certCache.certs;
  }

  const res = await fetch(GOOGLE_CERTS_URL);
  if (!res.ok) {
    throw new Error(`Failed to fetch Firebase public keys (HTTP ${res.status})`);
  }
  const certs = (await res.json()) as Record<string, string>;
  const maxAge = parseMaxAgeSeconds(res.headers.get('cache-control'));
  certCache = {
    certs,
    expiresAtMs: now + maxAge * 1000,
  };
  return certs;
}

export function createFirebaseTokenVerifier(
  projectId: string = DEFAULT_FIREBASE_PROJECT_ID,
  getCerts: () => Promise<Record<string, string>> = fetchGooglePublicCerts,
): FirebaseTokenVerifier {
  const expectedIssuer = `https://securetoken.google.com/${projectId}`;

  return async (idToken: string): Promise<VerifiedFirebaseUser> => {
    const parts = idToken.split('.');
    if (parts.length !== 3) {
      throw new Error('Malformed Firebase ID token');
    }

    const [encodedHeader, encodedPayload, encodedSignature] = parts;
    const header = JSON.parse(decodeBase64Url(encodedHeader).toString('utf8')) as {
      alg?: string;
      kid?: string;
    };
    const payload = JSON.parse(decodeBase64Url(encodedPayload).toString('utf8')) as {
      aud?: string;
      iss?: string;
      sub?: string;
      exp?: number;
      iat?: number;
      email?: string;
      name?: string;
      picture?: string;
    };

    if (header.alg !== 'RS256' || !header.kid) {
      throw new Error('Invalid Firebase token header');
    }

    const certs = await getCerts();
    const cert = certs[header.kid];
    if (!cert) {
      throw new Error('Unknown Firebase signing key');
    }

    const verifier = createVerify('RSA-SHA256');
    verifier.update(`${encodedHeader}.${encodedPayload}`);
    verifier.end();
    const signatureValid = verifier.verify(cert, decodeBase64Url(encodedSignature));
    if (!signatureValid) {
      throw new Error('Invalid Firebase token signature');
    }

    const nowSec = Math.floor(Date.now() / 1000);
    if (payload.aud !== projectId) {
      throw new Error('Firebase token audience mismatch');
    }
    if (payload.iss !== expectedIssuer) {
      throw new Error('Firebase token issuer mismatch');
    }
    if (!payload.sub || typeof payload.sub !== 'string') {
      throw new Error('Firebase token missing subject');
    }
    if (typeof payload.exp !== 'number' || payload.exp <= nowSec) {
      throw new Error('Firebase token expired');
    }
    if (typeof payload.iat !== 'number' || payload.iat > nowSec + 300) {
      throw new Error('Firebase token issued in the future');
    }

    return {
      uid: payload.sub,
      email: (payload.email ?? `${payload.sub}@users.goalmate.local`).toLowerCase(),
      name: payload.name,
      picture: payload.picture,
    };
  };
}

export const defaultFirebaseTokenVerifier = createFirebaseTokenVerifier();

export function extractBearerToken(req: Request): string | null {
  const auth = req.headers.authorization;
  if (!auth || !auth.startsWith('Bearer ')) return null;
  const token = auth.slice('Bearer '.length).trim();
  return token.length > 0 ? token : null;
}

export interface AuthenticatedRequest extends Request {
  firebaseUser?: VerifiedFirebaseUser;
}

export function requireFirebaseAuth(verifier: FirebaseTokenVerifier = defaultFirebaseTokenVerifier) {
  return async (req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> => {
    const token = extractBearerToken(req);
    if (!token) {
      res.status(401).json({ error: 'Missing Authorization Bearer token' });
      return;
    }

    try {
      req.firebaseUser = await verifier(token);
      next();
    } catch (err) {
      res.status(401).json({
        error: err instanceof Error ? err.message : 'Invalid or expired Firebase ID token',
      });
    }
  };
}
