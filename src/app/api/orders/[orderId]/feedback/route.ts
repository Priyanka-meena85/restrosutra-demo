import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { prisma, dbErrorResponse } from '@/lib/prisma';
import { checkRateLimit, sanitizeText, verifySameOrigin } from '@/lib/security';

const feedbackSchema = z.object({
  tasteRating: z.number().int().min(1).max(5),
  serviceRating: z.number().int().min(1).max(5),
  comment: z.string().max(400).optional(),
});

export async function POST(
  req: NextRequest,
  context: { params: Promise<{ orderId: string }> }
) {
  if (!verifySameOrigin(req)) {
    return NextResponse.json({ error: 'Invalid request origin' }, { status: 403 });
  }

  const rl = checkRateLimit(req, 'orders:feedback', 20, 60_000);
  if (!rl.ok) {
    return NextResponse.json({ error: 'Too many feedback requests' }, { status: 429 });
  }

  try {
    const { orderId } = await context.params;
    const body = await req.json();
    const parsed = feedbackSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });
    }

    const updated = await prisma.order.update({
      where: { id: orderId },
      data: {
        tasteRating: parsed.data.tasteRating,
        serviceRating: parsed.data.serviceRating,
        ...(parsed.data.comment ? { feedbackComment: sanitizeText(parsed.data.comment) } : {}),
      },
      select: {
        id: true,
        orderNumber: true,
        tasteRating: true,
        serviceRating: true,
        feedbackComment: true,
      },
    });

    return NextResponse.json({ feedback: updated });
  } catch (err) {
    return dbErrorResponse(err, 'Failed to save feedback');
  }
}
