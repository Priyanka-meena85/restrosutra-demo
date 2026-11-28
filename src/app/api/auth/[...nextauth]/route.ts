import NextAuth from 'next-auth';
import { NextResponse, type NextRequest } from 'next/server';
import { authOptions } from '@/lib/auth';
import { checkRateLimit } from '@/lib/security';

const authHandler = NextAuth(authOptions);

function ensureOriginNextAuthUrl(req: NextRequest) {
  const host = req.headers.get('host');
  if (
    host &&
    !host.includes('localhost') &&
    (!process.env.NEXTAUTH_URL || process.env.NEXTAUTH_URL.includes('localhost'))
  ) {
    const proto = req.headers.get('x-forwarded-proto') || 'https';
    process.env.NEXTAUTH_URL = `${proto}://${host}`;
  }
}

export async function GET(
  req: NextRequest,
  context: { params: Promise<{ nextauth: string[] }> }
) {
  ensureOriginNextAuthUrl(req);
  return authHandler(req, context);
}

export async function POST(
  req: NextRequest,
  context: { params: Promise<{ nextauth: string[] }> }
) {
  ensureOriginNextAuthUrl(req);
  const { nextauth } = await context.params;
  const isLoginAttempt = nextauth?.[0] === 'callback' && nextauth?.[1] === 'credentials';

  if (isLoginAttempt) {
    const rl = checkRateLimit(req, 'auth:login', 30, 60_000);
    if (!rl.ok) {
      return NextResponse.json(
        { error: 'Too many login attempts. Please wait 1 minute.' },
        { status: 429 }
      );
    }
  }

  return authHandler(req, context);
}
