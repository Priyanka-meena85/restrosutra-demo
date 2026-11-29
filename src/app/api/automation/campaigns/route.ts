import { NextRequest, NextResponse } from 'next/server';
import { prisma, dbErrorResponse } from '@/lib/prisma';
import { requireRole } from '@/lib/auth';
import { sendWhatsAppMessage } from '@/lib/automation';
import { CampaignType, UserRole } from '@prisma/client';

export async function GET() {
  const { error, session } = await requireRole([
    UserRole.OWNER,
    UserRole.BRANCH_MANAGER,
    UserRole.SUPER_ADMIN,
  ]);
  if (error || !session) return error!;

  const restaurantId = session.user.restaurantId;
  if (!restaurantId) return NextResponse.json({ campaigns: [], customers: [] });

  try {
    const [campaigns, customers] = await Promise.all([
      prisma.whatsappCampaign.findMany({
        where: { restaurantId },
        orderBy: { createdAt: 'asc' },
      }),
      prisma.customer.findMany({
        where: { restaurantId },
        orderBy: { lastVisitAt: 'desc' },
        take: 50,
      }),
    ]);

    return NextResponse.json({ campaigns, customers });
  } catch (err) {
    return dbErrorResponse(err, 'Failed to load campaigns');
  }
}

export async function POST(req: NextRequest) {
  const { error, session } = await requireRole([
    UserRole.OWNER,
    UserRole.BRANCH_MANAGER,
    UserRole.SUPER_ADMIN,
  ]);
  if (error || !session) return error!;

  const restaurantId = session.user.restaurantId;
  if (!restaurantId) return NextResponse.json({ error: 'No restaurant' }, { status: 400 });

  const { campaignId } = await req.json();
  const campaign = await prisma.whatsappCampaign.findUnique({ where: { id: campaignId } });
  if (!campaign || campaign.restaurantId !== restaurantId) {
    return NextResponse.json({ error: 'Campaign not found' }, { status: 404 });
  }

  const now = new Date();
  const customers = await prisma.customer.findMany({ where: { restaurantId } });

  const eligible = customers.filter((c) => {
    const daysSinceVisit = Math.floor((now.getTime() - c.lastVisitAt.getTime()) / 86400000);
    if (campaign.type === CampaignType.REVISIT_3_DAY) return daysSinceVisit >= 3 && daysSinceVisit < 15;
    if (campaign.type === CampaignType.LOST_15_DAY) return daysSinceVisit >= 15;
    if (campaign.type === CampaignType.BIRTHDAY_OFFER) {
      if (!c.birthday) return false;
      return c.birthday.getMonth() === now.getMonth() && c.birthday.getDate() === now.getDate();
    }
    return true;
  });

  let dispatched = 0;
  for (const cust of eligible) {
    await sendWhatsAppMessage(cust.phone, campaign.message);
    dispatched += 1;
  }

  const updated = await prisma.whatsappCampaign.update({
    where: { id: campaign.id },
    data: {
      sentCount: { increment: dispatched },
      lastRunAt: new Date(),
    },
  });

  return NextResponse.json({
    success: true,
    dispatched,
    campaign: updated,
  });
}

export async function PUT(req: NextRequest) {
  const { error, session } = await requireRole([
    UserRole.OWNER,
    UserRole.BRANCH_MANAGER,
    UserRole.SUPER_ADMIN,
  ]);
  if (error || !session) return error!;

  const restaurantId = session.user.restaurantId;
  if (!restaurantId) return NextResponse.json({ error: 'No restaurant' }, { status: 400 });

  const body = await req.json();
  const name = typeof body.name === 'string' ? body.name.trim() : '';
  const message = typeof body.message === 'string' ? body.message.trim() : '';
  const promoCode = typeof body.promoCode === 'string' ? body.promoCode.trim() : null;
  const type = Object.values(CampaignType).includes(body.type)
    ? (body.type as CampaignType)
    : CampaignType.CUSTOM;

  if (!name || !message) {
    return NextResponse.json({ error: 'Campaign name and message are required' }, { status: 400 });
  }

  const campaign = await prisma.whatsappCampaign.create({
    data: { restaurantId, name, type, message, promoCode },
  });

  return NextResponse.json({ campaign }, { status: 201 });
}
