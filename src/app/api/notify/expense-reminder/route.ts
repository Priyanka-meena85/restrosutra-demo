import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';

/**
 * GET /api/notify/expense-reminder
 * Nightly cron endpoint — triggered by Vercel Cron Jobs at 22:00 IST daily.
 * Protected by x-cron-secret header (must match CRON_SECRET env var).
 *
 * Returns a summary of branches with unpaid/due expenses and logs them.
 * Wire in Resend / nodemailer via SMTP_HOST env vars for email alerts.
 */
export async function GET(req: NextRequest) {
  // --- auth ---
  const secret = req.headers.get('x-cron-secret') ?? req.nextUrl.searchParams.get('secret');
  const cronSecret = process.env.CRON_SECRET;

  if (cronSecret && secret !== cronSecret) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    // Find all expenses that have a due amount > 0
    const dueExpenses = await prisma.expense.findMany({
      where: {
        OR: [
          { isPaid: false },
          { dueAmount: { gt: 0 } },
        ],
      },
      include: {
        branch: {
          select: { name: true, id: true },
        },
      },
      orderBy: { createdAt: 'asc' },
    });

    // Group by branch
    const branchMap: Record<
      string,
      { branchName: string; count: number; totalDue: number }
    > = {};

    for (const exp of dueExpenses) {
      const bid = exp.branchId;
      if (!branchMap[bid]) {
        branchMap[bid] = { branchName: exp.branch.name, count: 0, totalDue: 0 };
      }
      branchMap[bid].count += 1;
      branchMap[bid].totalDue += exp.dueAmount;
    }

    const summary = Object.values(branchMap);

    // --- Console log (always) ---
    console.log('[Expense Reminder] Nightly run at', new Date().toISOString());
    if (summary.length === 0) {
      console.log('  No pending dues. All expenses settled!');
    } else {
      for (const s of summary) {
        console.log(
          `  Branch: ${s.branchName} | Unpaid: ${s.count} | Total Due: ₹${s.totalDue.toFixed(2)}`
        );
      }
    }

    // --- Email stub (extend with nodemailer / Resend) ---
    const smtpHost = process.env.SMTP_HOST;
    if (!smtpHost && summary.length > 0) {
      console.log(
        '[Expense Reminder] Set SMTP_HOST, SMTP_PORT, SMTP_USER, SMTP_PASS, ALERT_EMAIL to enable email alerts.'
      );
    }

    return NextResponse.json({
      ok: true,
      remindedBranches: summary.length,
      totalUnpaid: dueExpenses.length,
      summary,
      timestamp: new Date().toISOString(),
    });
  } catch (err) {
    console.error('[Expense Reminder] Error:', err);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
