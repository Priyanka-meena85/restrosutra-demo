import NextAuth from 'next-auth';
import { NextResponse, type NextRequest } from 'next/server';
import { authOptions } from '@/lib/auth';
import { checkRateLimit } from '@/lib/security';

const authHandler = NextAuth(authOptions);

export async function GET(
  req: NextRequest,
  context: { params: Promise<{ nextauth: string[] }> }
) {
  return authHandler(req, context);
}

export async function POST(
  req: NextRequest,
  context: { params: Promise<{ nextauth: string[] }> }
) {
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
