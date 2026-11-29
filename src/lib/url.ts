import { NextRequest } from 'next/server';

/**
 * Resolves the public origin (protocol + host) for generating scannable QR URLs.
 * Prefers the live request host over localhost env fallbacks so QR codes always
 * point to the deployed domain when generated from production.
 */
export function getPublicOrigin(req: NextRequest): string {
  const forwardedHost = req.headers.get('x-forwarded-host')?.split(',')[0]?.trim();
  const host = forwardedHost || req.headers.get('host');
  const forwardedProto = req.headers.get('x-forwarded-proto')?.split(',')[0]?.trim();

  if (host && !host.startsWith('localhost') && !host.startsWith('127.0.0.1')) {
    const proto = forwardedProto || 'https';
    return `${proto}://${host}`;
  }

  const envUrl = process.env.NEXT_PUBLIC_APP_URL;
  if (envUrl && !envUrl.includes('localhost') && !envUrl.includes('127.0.0.1')) {
    return envUrl.replace(/\/+$/, '');
  }

  if (host) {
    return `${forwardedProto || 'http'}://${host}`;
  }

  return req.nextUrl.origin || 'http://localhost:3000';
}
