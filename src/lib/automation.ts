import { prisma } from './prisma';
import { isSafeExternalUrl } from './security';

interface OrderWebhookPayload {
  orderId: string;
  orderNumber: number;
  restaurantId: string;
  branchId: string;
  branchName: string;
  orderType: string;
  tableNumber?: number | null;
  customerName?: string | null;
  customerPhone?: string | null;
  totalAmount: number;
  items: Array<{ name: string; quantity: number; totalPrice: number }>;
  createdAt: string;
}

/**
 * Triggers n8n webhook + Google Sheets sync when an order is placed or completed.
 */
export async function triggerOrderAutomation(payload: OrderWebhookPayload): Promise<void> {
  const n8nUrl = process.env.N8N_WEBHOOK_URL;
  const sheetsUrl = process.env.GOOGLE_SHEETS_WEBHOOK_URL;
  const secret = process.env.N8N_WEBHOOK_SECRET || '';

  const tasks: Promise<unknown>[] = [];

  if (n8nUrl && isSafeExternalUrl(n8nUrl)) {
    tasks.push(
      fetch(n8nUrl, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-restrosutra-secret': secret,
        },
        body: JSON.stringify({ event: 'order.placed', ...payload }),
      }).catch((err) => console.error('n8n webhook dispatch failed:', err))
    );
  }

  if (sheetsUrl && isSafeExternalUrl(sheetsUrl)) {
    tasks.push(
      fetch(sheetsUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          sheet: 'Orders_And_Customers',
          orderNumber: payload.orderNumber,
          branch: payload.branchName,
          customerName: payload.customerName || 'Guest',
          customerPhone: payload.customerPhone || '',
          orderType: payload.orderType,
          totalAmount: payload.totalAmount,
          itemsSummary: payload.items.map((i) => `${i.quantity}x ${i.name}`).join(', '),
          timestamp: payload.createdAt,
        }),
      }).catch((err) => console.error('Google Sheets sync failed:', err))
    );
  }

  await Promise.allSettled(tasks);
}

/**
 * Sends a WhatsApp message via Meta WhatsApp Cloud API.
 */
export async function sendWhatsAppMessage(toPhone: string, message: string): Promise<{ sent: boolean; mock?: boolean }> {
  const token = process.env.WHATSAPP_ACCESS_TOKEN;
  const phoneNumberId = process.env.WHATSAPP_PHONE_NUMBER_ID;

  if (!token || !phoneNumberId) {
    if (process.env.NODE_ENV !== 'production') {
      console.log(`[WhatsApp Mock] To ${toPhone}: ${message}`);
    }
    return { sent: true, mock: true };
  }

  const normalizedPhone = toPhone.replace(/[^0-9]/g, '');
  const res = await fetch(`https://graph.facebook.com/v20.0/${phoneNumberId}/messages`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      messaging_product: 'whatsapp',
      to: normalizedPhone,
      type: 'text',
      text: { body: message },
    }),
  });

  return { sent: res.ok };
}

/**
 * Parses natural WhatsApp order messages like:
 * "2 Chicken Biryani, 1 Raita, Delivery" or "2 Paneer Tikka, 1 Butter Naan, Delivery Flat 12 MG Road"
 */
export async function parseWhatsAppOrderText(branchId: string, text: string) {
  const branch = await prisma.branch.findUnique({
    where: { id: branchId },
    include: {
      restaurant: {
        include: {
          menus: {
            where: { isActive: true },
            include: { items: true },
          },
        },
      },
      menuOverrides: true,
    },
  });

  if (!branch) return null;

  const allItems = branch.restaurant.menus.flatMap((m) => m.items);
  const overrideMap = new Map(branch.menuOverrides.map((o) => [o.menuItemId, o]));

  const lower = text.toLowerCase();
  const orderType = lower.includes('delivery')
    ? 'DELIVERY'
    : lower.includes('takeaway') || lower.includes('pickup')
    ? 'TAKEAWAY'
    : 'WHATSAPP';

  const segments = text.split(',').map((s) => s.trim()).filter(Boolean);
  const matchedItems: Array<{
    menuItemId: string;
    name: string;
    quantity: number;
    unitPrice: number;
    totalPrice: number;
  }> = [];

  for (const seg of segments) {
    const match = seg.match(/^(\d+)\s+(.+)$/i);
    const qty = match ? Math.max(1, parseInt(match[1], 10)) : 1;
    const query = (match ? match[2] : seg).toLowerCase();

    const found = allItems.find((item) => {
      const itemLower = item.name.toLowerCase();
      return itemLower.includes(query) || query.includes(itemLower) || (query.includes('raita') && itemLower.includes('raita'));
    });

    if (found) {
      const override = overrideMap.get(found.id);
      const isAvail = override?.isAvailable ?? found.isAvailable;
      if (!isAvail) continue;
      const price = override?.price ?? found.price;
      matchedItems.push({
        menuItemId: found.id,
        name: found.name,
        quantity: qty,
        unitPrice: price,
        totalPrice: price * qty,
      });
    }
  }

  return {
    branch,
    orderType,
    matchedItems,
  };
}
