import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';

export async function GET(
  req: NextRequest,
  context: { params: Promise<{ branchSlug: string }> }
) {
  try {
    const { branchSlug } = await context.params;
    const tableNumParam = req.nextUrl.searchParams.get('table');
    const tokenParam = req.nextUrl.searchParams.get('token');

    const branch = await prisma.branch.findUnique({
      where: { slug: branchSlug },
      include: {
        restaurant: {
          include: {
            menus: {
              where: { isActive: true },
              include: {
                items: {
                  include: {
                    customizations: true,
                    ingredients: {
                      include: { stockItem: true },
                    },
                  },
                  orderBy: { category: 'asc' },
                },
              },
            },
          },
        },
        menuOverrides: true,
        tables: {
          orderBy: { tableNumber: 'asc' },
        },
      },
    });

    if (!branch || !branch.isActive || !branch.restaurant.isActive) {
      return NextResponse.json({ error: 'Restaurant branch not found or inactive' }, { status: 404 });
    }

    // Increment QR scan counter if valid token provided
    if (tableNumParam && tokenParam) {
      await prisma.qrCode
        .updateMany({
          where: { branchId: branch.id, token: tokenParam },
          data: { scans: { increment: 1 } },
        })
        .catch(() => {});
    }

    const overrideMap = new Map(branch.menuOverrides.map((o) => [o.menuItemId, o]));

    const items = branch.restaurant.menus
      .flatMap((menu) =>
        menu.items.map((item) => {
          const override = overrideMap.get(item.id);
          const outOfIngredient = item.ingredients.some(
            (ing) => ing.stockItem.branchId === branch.id && ing.stockItem.quantity < ing.quantityUsed
          );
          const effectivePrice = override?.price ?? item.price;
          const effectiveAvailable =
            outOfIngredient ? false : (override?.isAvailable ?? item.isAvailable);

          return {
            id: item.id,
            name: item.name,
            description: item.description,
            category: item.category,
            price: effectivePrice,
            basePrice: item.price,
            isVeg: item.isVeg,
            isSignature: item.isSignature,
            isAvailable: effectiveAvailable,
            outOfStockReason: outOfIngredient ? 'Ingredient out of stock' : null,
            imageUrl: item.imageUrl,
            prepTimeMin: item.prepTimeMin,
            customizations: item.customizations,
          };
        })
      )
      .sort((a, b) => Number(b.isSignature) - Number(a.isSignature));

    const phoneParam = req.nextUrl.searchParams.get('phone');
    let loyaltyStamps = 3; // Default Spice Garden Club demo stamp preview (3/5)
    if (phoneParam) {
      const cust = await prisma.customer.findUnique({
        where: { restaurantId_phone: { restaurantId: branch.restaurant.id, phone: phoneParam } },
        select: { loyaltyStamps: true },
      });
      if (cust) loyaltyStamps = cust.loyaltyStamps;
    }

    return NextResponse.json({
      loyalty: {
        clubName: `${branch.restaurant.name} Club`,
        stamps: loyaltyStamps,
        target: 5,
        reward: 'FREE Signature Biryani',
      },
      restaurant: {
        id: branch.restaurant.id,
        name: branch.restaurant.name,
        tagline: branch.restaurant.tagline,
        razorpayMode: branch.restaurant.razorpayMode,
      },
      branch: {
        id: branch.id,
        name: branch.name,
        slug: branch.slug,
        address: branch.address,
        upiId: branch.upiId,
        gstNumber: branch.gstNumber,
        latitude: branch.latitude,
        longitude: branch.longitude,
        geoRadiusM: branch.geoRadiusM,
      },
      items,
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Failed to load menu';
    if (message.includes("Can't reach database server")) {
      return NextResponse.json(
        { error: 'Database not connected. Start PostgreSQL and run: npx prisma db push && npm run db:seed' },
        { status: 503 }
      );
    }
    console.error('GET /api/menu/[branchSlug] error:', err);
    return NextResponse.json({ error: 'Failed to load menu' }, { status: 500 });
  }
}
