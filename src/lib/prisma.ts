import { PrismaClient } from '@prisma/client';
import { NextResponse } from 'next/server';

const globalForPrisma = globalThis as unknown as {
  prisma: PrismaClient | undefined;
};

export const prisma =
  globalForPrisma.prisma ??
  new PrismaClient({
    log: process.env.NODE_ENV === 'development' ? ['error', 'warn'] : ['error'],
  });

if (process.env.NODE_ENV !== 'production') {
  globalForPrisma.prisma = prisma;
}

export function dbErrorResponse(err: unknown, fallbackMessage = 'Internal server error') {
  const msg = err instanceof Error ? err.message : '';
  if (
    msg.includes("Can't reach database server") ||
    msg.includes('ECONNREFUSED') ||
    msg.includes('does not exist') ||
    msg.includes('Environment variable not found: DATABASE_URL')
  ) {
    return NextResponse.json(
      {
        error:
          'Database not configured or unreachable. Set DATABASE_URL & DIRECT_URL in Environment Variables.',
      },
      { status: 503 }
    );
  }
  console.error(fallbackMessage, err);
  return NextResponse.json({ error: fallbackMessage }, { status: 500 });
}
