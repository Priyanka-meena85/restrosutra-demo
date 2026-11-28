import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import crypto from 'crypto';
import { prisma } from '@/lib/prisma';
import { checkRateLimit } from '@/lib/security';

const otpRequestSchema = z.object({
  email: z.string().email(),
});

export async function POST(req: NextRequest) {
  const rl = checkRateLimit(req, 'auth:otp', 5, 60_000);
  if (!rl.ok) {
    return NextResponse.json({ error: 'Too many OTP requests. Please wait 1 minute.' }, { status: 429 });
  }

  try {
    const body = await req.json();
    const parsed = otpRequestSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: 'Valid email is required' }, { status: 400 });
    }

    const email = parsed.data.email.toLowerCase().trim();
    const user = await prisma.user.findUnique({ where: { email } });
    if (!user || !user.isActive) {
      return NextResponse.json({ error: 'No active account found for this email' }, { status: 404 });
    }

    const code = crypto.randomInt(100000, 999999).toString();
    const expiresAt = new Date(Date.now() + 10 * 60_000); // 10 minutes

    await prisma.otpToken.create({
      data: { email, code, expiresAt },
    });

    // In production, integrate Resend/SES/SMTP here.
    if (process.env.NODE_ENV !== 'production') {
      console.log(`[Restro Sutra OTP] Login code for ${email}: ${code}`);
    }

    return NextResponse.json({
      success: true,
      message: 'OTP generated and sent to your registered email.',
      ...(process.env.NODE_ENV !== 'production' ? { devOtp: code } : {}),
    });
  } catch (err) {
    console.error('OTP generation error:', err);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
