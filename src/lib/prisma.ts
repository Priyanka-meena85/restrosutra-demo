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
    msg.includes('does not exist')
  ) {
    return NextResponse.json(
      {
        error:
          'Database not connected or not initialized. Start PostgreSQL and run: npx prisma db push && npm run db:seed',
      },
      { status: 503 }
    );
  }
  console.error(fallbackMessage, err);
  return NextResponse.json({ error: fallbackMessage }, { status: 500 });
}
