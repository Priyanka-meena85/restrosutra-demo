import { PrismaClient, UserRole, OrderType, OrderStatus, PaymentMethod, PaymentStatus, TableStatus, SubscriptionPlan, SubscriptionStatus, CampaignType } from '@prisma/client';
import bcrypt from 'bcryptjs';
import QRCode from 'qrcode';
import crypto from 'crypto';

const prisma = new PrismaClient();

async function main() {
  console.log('Seeding RestroSutra database...');

  const passwordHash = await bcrypt.hash('demo1234', 12);
  const adminHash = await bcrypt.hash('admin1234', 12);
  const appUrl = process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000';

  // 1. Super Admin
  await prisma.user.upsert({
    where: { email: 'admin@restrosutra.in' },
    update: {},
    create: {
      name: 'RestroSutra Super Admin',
      email: 'admin@restrosutra.in',
      phone: '+919900000000',
      passwordHash: adminHash,
      role: UserRole.SUPER_ADMIN,
    },
  });

  // 2. Demo Restaurant: Spice Garden
  const spiceGarden = await prisma.restaurant.upsert({
    where: { slug: 'spice-garden' },
    update: {},
    create: {
      name: 'Spice Garden',
      slug: 'spice-garden',
      tagline: 'Royal North Indian & Mughlai Kitchen',
      ownerEmail: 'owner@spicegarden.com',
      ownerPhone: '+919876543210',
      razorpayMode: 'test',
    },
  });

  // Additional SaaS client restaurants for Super Admin MRR view
  const tandoorHouse = await prisma.restaurant.upsert({
    where: { slug: 'tandoor-house' },
    update: {},
    create: {
      name: 'Tandoor House',
      slug: 'tandoor-house',
      tagline: 'Charcoal Grills & Curries',
      ownerEmail: 'owner@tandoorhouse.in',
      ownerPhone: '+919811122233',
      isActive: true,
    },
  });

  const coastalCurry = await prisma.restaurant.upsert({
    where: { slug: 'coastal-curry' },
    update: {},
    create: {
      name: 'Coastal Curry Co.',
      slug: 'coastal-curry',
      tagline: 'Mangalorean & Goan Seafood',
      ownerEmail: 'owner@coastalcurry.in',
      ownerPhone: '+919822233344',
      isActive: true,
    },
  });

  // Subscriptions
  await prisma.subscription.upsert({
    where: { restaurantId: spiceGarden.id },
    update: {},
    create: {
      restaurantId: spiceGarden.id,
      plan: SubscriptionPlan.BRAND,
      status: SubscriptionStatus.ACTIVE,
      setupFee: 49000,
      monthlyFee: 5999,
      renewsAt: new Date(Date.now() + 25 * 86400000),
    },
  });

  await prisma.subscription.upsert({
    where: { restaurantId: tandoorHouse.id },
    update: {},
    create: {
      restaurantId: tandoorHouse.id,
      plan: SubscriptionPlan.GROWTH,
      status: SubscriptionStatus.ACTIVE,
      setupFee: 25000,
      monthlyFee: 3499,
      renewsAt: new Date(Date.now() + 18 * 86400000),
    },
  });

  await prisma.subscription.upsert({
    where: { restaurantId: coastalCurry.id },
    update: {},
    create: {
      restaurantId: coastalCurry.id,
      plan: SubscriptionPlan.STARTER,
      status: SubscriptionStatus.TRIAL,
      setupFee: 15000,
      monthlyFee: 1999,
      trialEndsAt: new Date(Date.now() + 10 * 86400000),
    },
  });

  // 3. Branches for Spice Garden (Purani Branch + Mall Branch)
  const puraniBranch = await prisma.branch.upsert({
    where: { slug: 'purani-branch' },
    update: {},
    create: {
      restaurantId: spiceGarden.id,
      name: 'Purani Branch',
      slug: 'purani-branch',
      address: '42 MG Road, Old Town, Bengaluru',
      city: 'Bengaluru',
      phone: '+918041234567',
      gstNumber: '29AABCS1234F1Z5',
      upiId: 'spicegarden.purani@okicici',
      latitude: 12.9716,
      longitude: 77.5946,
      geoRadiusM: 100,
      cashDrawer: 14200,
    },
  });

  const mallBranch = await prisma.branch.upsert({
    where: { slug: 'mall-branch' },
    update: {},
    create: {
      restaurantId: spiceGarden.id,
      name: 'Mall Branch',
      slug: 'mall-branch',
      address: 'Level 3, Orion Mall, Rajajinagar, Bengaluru',
      city: 'Bengaluru',
      phone: '+918049876543',
      gstNumber: '29AABCS1234F2Z4',
      upiId: 'spicegarden.mall@okicici',
      latitude: 12.9784,
      longitude: 77.6408,
      geoRadiusM: 100,
      cashDrawer: 18500,
    },
  });

  // 4. Users & Staff
  await prisma.user.upsert({
    where: { email: 'owner@spicegarden.com' },
    update: {},
    create: {
      name: 'Vikram Malhotra (Owner)',
      email: 'owner@spicegarden.com',
      phone: '+919876543210',
      passwordHash,
      role: UserRole.OWNER,
      restaurantId: spiceGarden.id,
    },
  });

  await prisma.user.upsert({
    where: { email: 'manager.purani@spicegarden.com' },
    update: {},
    create: {
      name: 'Priya Sharma (Manager)',
      email: 'manager.purani@spicegarden.com',
      passwordHash,
      role: UserRole.BRANCH_MANAGER,
      restaurantId: spiceGarden.id,
      branchId: puraniBranch.id,
    },
  });

  await prisma.user.upsert({
    where: { email: 'kitchen.purani@spicegarden.com' },
    update: {},
    create: {
      name: 'Chef Ramesh (Purani KDS)',
      email: 'kitchen.purani@spicegarden.com',
      passwordHash,
      role: UserRole.KITCHEN_STAFF,
      restaurantId: spiceGarden.id,
      branchId: puraniBranch.id,
    },
  });

  await prisma.user.upsert({
    where: { email: 'kitchen.mall@spicegarden.com' },
    update: {},
    create: {
      name: 'Chef Suresh (Mall KDS)',
      email: 'kitchen.mall@spicegarden.com',
      passwordHash,
      role: UserRole.KITCHEN_STAFF,
      restaurantId: spiceGarden.id,
      branchId: mallBranch.id,
    },
  });

  const aliUser = await prisma.user.upsert({
    where: { email: 'ali@spicegarden.com' },
    update: {},
    create: {
      name: 'Waiter Ali',
      email: 'ali@spicegarden.com',
      phone: '+919800112233',
      passwordHash,
      role: UserRole.WAITER,
      restaurantId: spiceGarden.id,
      branchId: puraniBranch.id,
    },
  });

  const raviUser = await prisma.user.upsert({
    where: { email: 'ravi@spicegarden.com' },
    update: {},
    create: {
      name: 'Waiter Ravi',
      email: 'ravi@spicegarden.com',
      phone: '+919800445566',
      passwordHash,
      role: UserRole.WAITER,
      restaurantId: spiceGarden.id,
      branchId: mallBranch.id,
    },
  });

  const waiterAli = await prisma.staff.upsert({
    where: { userId: aliUser.id },
    update: {},
    create: {
      userId: aliUser.id,
      branchId: puraniBranch.id,
      name: 'Waiter Ali',
      role: UserRole.WAITER,
      phone: '+919800112233',
      avgServeMin: 6.0,
      ordersHandled: 48,
    },
  });

  const waiterRavi = await prisma.staff.upsert({
    where: { userId: raviUser.id },
    update: {},
    create: {
      userId: raviUser.id,
      branchId: mallBranch.id,
      name: 'Waiter Ravi',
      role: UserRole.WAITER,
      phone: '+919800445566',
      avgServeMin: 9.4,
      ordersHandled: 39,
    },
  });

  // 5. Master Menu & Dishes
  const masterMenu = await prisma.menu.create({
    data: {
      restaurantId: spiceGarden.id,
      name: 'Spice Garden Master Menu',
      description: 'Unified North Indian, Tandoor & Biryani Menu',
      isActive: true,
    },
  });

  const commonCustomizations = [
    { name: 'Extra Cheese', type: 'ADD', price: 50 },
    { name: 'Extra Sauce', type: 'ADD', price: 30 },
    { name: 'Extra Capsicum', type: 'ADD', price: 25 },
    { name: 'No Onion', type: 'REMOVE', price: 0 },
    { name: 'No Tomato', type: 'REMOVE', price: 0 },
  ];

  const dishesData = [
    {
      name: 'Paneer Tikka',
      description: 'Charcoal-grilled cottage cheese marinated in spiced hung curd & saffron.',
      category: 'Starters',
      price: 260,
      isVeg: true,
      prepTimeMin: 12,
      imageUrl: 'https://images.unsplash.com/photo-1567188040759-fb8a883dc6d8?w=600&q=80',
    },
    {
      name: 'Veg Pizza',
      description: 'Wood-fired thin crust topped with bell peppers, olives, mozzarella & basil.',
      category: 'Mains',
      price: 320,
      isVeg: true,
      prepTimeMin: 15,
      imageUrl: 'https://images.unsplash.com/photo-1574071318508-1cdbab80d002?w=600&q=80',
    },
    {
      name: 'Chicken Biryani',
      description: 'Slow-cooked Hyderabadi dum biryani with aged basmati, saffron & tender chicken.',
      category: 'Biryani',
      price: 650,
      isVeg: false,
      isSignature: true,
      prepTimeMin: 18,
      imageUrl: 'https://images.unsplash.com/photo-1563379091339-03b21ab4a4f8?w=600&q=80',
    },
    {
      name: 'Seekh Kebab',
      description: 'Juicy minced lamb skewers infused with ginger, green chilli & royal garam masala.',
      category: 'Starters',
      price: 900,
      isVeg: false,
      prepTimeMin: 14,
      imageUrl: 'https://images.unsplash.com/photo-1599487488170-d11ec9c172f0?w=600&q=80',
    },
    {
      name: 'Dal Makhani',
      description: '24-hour simmered black lentils finished with white butter & cream.',
      category: 'Mains',
      price: 290,
      isVeg: true,
      prepTimeMin: 10,
      imageUrl: 'https://images.unsplash.com/photo-1546833999-b9f581a1996d?w=600&q=80',
    },
    {
      name: 'Cheese Naan',
      description: 'Tandoor-baked flatbread stuffed with melted cheddar, mozzarella & garlic butter.',
      category: 'Breads',
      price: 250,
      isVeg: true,
      prepTimeMin: 7,
      imageUrl: 'https://images.unsplash.com/photo-1601050690597-df0568f70950?w=600&q=80',
    },
    {
      name: 'Boondi Raita',
      description: 'Chilled spiced yogurt with crispy gram flour pearls & roasted cumin.',
      category: 'Sides',
      price: 90,
      isVeg: true,
      prepTimeMin: 4,
      imageUrl: 'https://images.unsplash.com/photo-1589301760014-d929f3979dbc?w=600&q=80',
    },
    {
      name: 'Gulab Jamun',
      description: 'Warm khoya dumplings soaked in cardamom rose syrup (2 pcs).',
      category: 'Desserts',
      price: 110,
      isVeg: true,
      prepTimeMin: 5,
      imageUrl: 'https://images.unsplash.com/photo-1666190092159-3171cf0fbb12?w=600&q=80',
    },
  ];

  const createdDishes: Record<string, string> = {};
  for (const dish of dishesData) {
    const item = await prisma.menuItem.create({
      data: {
        menuId: masterMenu.id,
        ...dish,
        customizations: {
          create: commonCustomizations,
        },
      },
    });
    createdDishes[dish.name] = item.id;
  }

  // Branch-Specific Overrides:
  // Paneer Tikka Rs 320 at Purani, Rs 340 at Mall
  await prisma.branchMenuOverride.create({
    data: { branchId: puraniBranch.id, menuItemId: createdDishes['Paneer Tikka'], price: 320, isAvailable: true },
  });
  await prisma.branchMenuOverride.create({
    data: { branchId: mallBranch.id, menuItemId: createdDishes['Paneer Tikka'], price: 340, isAvailable: true },
  });
  // Chicken Biryani SOLD OUT at Mall, available at Purani
  await prisma.branchMenuOverride.create({
    data: { branchId: mallBranch.id, menuItemId: createdDishes['Chicken Biryani'], isAvailable: false },
  });

  // 6. Stock Items (Purani + Mall)
  const puraniChicken = await prisma.stockItem.create({
    data: { branchId: puraniBranch.id, name: 'Chicken', unit: 'kg', quantity: 2.4, minThreshold: 3.0 }, // Low stock alert (< 3kg)!
  });
  await prisma.stockItem.createMany({
    data: [
      { branchId: puraniBranch.id, name: 'Cheese', unit: 'kg', quantity: 5.5, minThreshold: 2.0 },
      { branchId: puraniBranch.id, name: 'Chawal', unit: 'kg', quantity: 22.0, minThreshold: 5.0 },
      { branchId: puraniBranch.id, name: 'Pyaaz', unit: 'kg', quantity: 14.0, minThreshold: 4.0 },
      { branchId: puraniBranch.id, name: 'Paneer', unit: 'kg', quantity: 7.5, minThreshold: 2.5 },
    ],
  });

  await prisma.stockItem.createMany({
    data: [
      { branchId: mallBranch.id, name: 'Chicken', unit: 'kg', quantity: 0.0, minThreshold: 3.0 },
      { branchId: mallBranch.id, name: 'Cheese', unit: 'kg', quantity: 6.2, minThreshold: 2.0 },
      { branchId: mallBranch.id, name: 'Chawal', unit: 'kg', quantity: 19.0, minThreshold: 5.0 },
      { branchId: mallBranch.id, name: 'Pyaaz', unit: 'kg', quantity: 11.0, minThreshold: 4.0 },
      { branchId: mallBranch.id, name: 'Paneer', unit: 'kg', quantity: 8.0, minThreshold: 2.5 },
    ],
  });

  await prisma.menuItemIngredient.create({
    data: {
      menuItemId: createdDishes['Chicken Biryani'],
      stockItemId: puraniChicken.id,
      quantityUsed: 0.3,
    },
  });

  // 7. Tables & Scannable QR Codes (6 tables per branch)
  const puraniTables: { id: string; tableNumber: number }[] = [];
  for (let num = 1; num <= 6; num++) {
    const table = await prisma.table.create({
      data: {
        branchId: puraniBranch.id,
        tableNumber: num,
        capacity: num <= 2 ? 2 : num <= 4 ? 4 : 6,
        status: num === 1 || num === 3 ? TableStatus.OCCUPIED : num === 2 ? TableStatus.BILL_PENDING : TableStatus.FREE,
        assignedWaiterId: waiterAli.id,
      },
    });
    puraniTables.push(table);

    const token = crypto.createHash('sha256').update(`${puraniBranch.id}-${num}-restrosutra`).digest('hex').slice(0, 16);
    const targetUrl = `${appUrl}/menu/${puraniBranch.slug}/${num}?token=${token}`;
    const qrDataUrl = await QRCode.toDataURL(targetUrl, { width: 320, margin: 2 });

    await prisma.qrCode.create({
      data: {
        branchId: puraniBranch.id,
        tableId: table.id,
        token,
        targetUrl,
        qrDataUrl,
        scans: num * 11,
      },
    });
  }

  const mallTables: { id: string; tableNumber: number }[] = [];
  for (let num = 1; num <= 6; num++) {
    const table = await prisma.table.create({
      data: {
        branchId: mallBranch.id,
        tableNumber: num,
        capacity: 4,
        status: num === 1 ? TableStatus.OCCUPIED : TableStatus.FREE,
        assignedWaiterId: waiterRavi.id,
      },
    });
    mallTables.push(table);

    const token = crypto.createHash('sha256').update(`${mallBranch.id}-${num}-restrosutra`).digest('hex').slice(0, 16);
    const targetUrl = `${appUrl}/menu/${mallBranch.slug}/${num}?token=${token}`;
    const qrDataUrl = await QRCode.toDataURL(targetUrl, { width: 320, margin: 2 });

    await prisma.qrCode.create({
      data: {
        branchId: mallBranch.id,
        tableId: table.id,
        token,
        targetUrl,
        qrDataUrl,
        scans: num * 14,
      },
    });
  }

  // 8. Customers
  const custAarav = await prisma.customer.create({
    data: {
      restaurantId: spiceGarden.id,
      name: 'Aarav Mehta',
      phone: '+919845012345',
      email: 'aarav@example.com',
      totalVisits: 5,
      totalSpent: 4850,
      loyaltyStamps: 3,
      favoriteDish: 'Chicken Biryani',
      lastVisitAt: new Date(Date.now() - 3 * 86400000),
    },
  });

  await prisma.customer.create({
    data: {
      restaurantId: spiceGarden.id,
      name: 'Neha Kapoor',
      phone: '+919845098765',
      totalVisits: 2,
      totalSpent: 1920,
      favoriteDish: 'Paneer Tikka',
      lastVisitAt: new Date(Date.now() - 16 * 86400000), // 16 days lost customer
      birthday: new Date(),
    },
  });

  // 9. Orders & Payments (Purani Rs 38,420 + Mall Rs 52,180 = Rs 90,600)
  // Live active orders for KDS at Purani Branch (including one > 15 min LATE order)
  await prisma.order.create({
    data: {
      orderNumber: 1041,
      restaurantId: spiceGarden.id,
      branchId: puraniBranch.id,
      tableId: puraniTables[0].id,
      tableNumber: 1,
      waiterId: waiterAli.id,
      customerId: custAarav.id,
      customerName: 'Aarav Mehta',
      customerPhone: '+919845012345',
      orderType: OrderType.DINE_IN,
      status: OrderStatus.PREPARING,
      subtotal: 970,
      gstAmount: 48.5,
      totalAmount: 1018.5,
      billGenerated: false,
      createdAt: new Date(Date.now() - 18 * 60000), // 18 mins ago -> RED LATE alert in KDS!
      acceptedAt: new Date(Date.now() - 16 * 60000),
      preparingAt: new Date(Date.now() - 14 * 60000),
      items: {
        create: [
          {
            menuItemId: createdDishes['Chicken Biryani'],
            name: 'Chicken Biryani',
            quantity: 1,
            unitPrice: 650,
            totalPrice: 650,
            customizations: [{ name: 'No Onion', type: 'REMOVE', price: 0 }],
          },
          {
            menuItemId: createdDishes['Paneer Tikka'],
            name: 'Paneer Tikka',
            quantity: 1,
            unitPrice: 320,
            totalPrice: 320,
            customizations: [{ name: 'Extra Sauce', type: 'ADD', price: 30 }],
          },
        ],
      },
    },
  });

  await prisma.order.create({
    data: {
      orderNumber: 1042,
      restaurantId: spiceGarden.id,
      branchId: puraniBranch.id,
      tableId: puraniTables[1].id,
      tableNumber: 2,
      waiterId: waiterAli.id,
      orderType: OrderType.DINE_IN,
      status: OrderStatus.PLACED,
      subtotal: 1220,
      gstAmount: 61,
      totalAmount: 1281,
      billGenerated: true,
      billNumber: 'INV-PUR-1042',
      createdAt: new Date(Date.now() - 4 * 60000),
      items: {
        create: [
          {
            menuItemId: createdDishes['Seekh Kebab'],
            name: 'Seekh Kebab',
            quantity: 1,
            unitPrice: 900,
            totalPrice: 900,
          },
          {
            menuItemId: createdDishes['Veg Pizza'],
            name: 'Veg Pizza',
            quantity: 1,
            unitPrice: 320,
            totalPrice: 320,
            customizations: [{ name: 'Extra Cheese', type: 'ADD', price: 50 }],
          },
        ],
      },
    },
  });

  // Completed & paid orders for today's Night Closing View: Purani Rs 38,420 + Mall Rs 52,180
  const puraniCompleted = await prisma.order.create({
    data: {
      orderNumber: 1040,
      restaurantId: spiceGarden.id,
      branchId: puraniBranch.id,
      tableId: puraniTables[2].id,
      tableNumber: 3,
      waiterId: waiterAli.id,
      orderType: OrderType.DINE_IN,
      status: OrderStatus.COMPLETED,
      subtotal: 36590,
      gstAmount: 1830,
      totalAmount: 38420,
      billGenerated: true,
      billNumber: 'INV-PUR-1040',
      tasteRating: 5,
      serviceRating: 4,
      completedAt: new Date(Date.now() - 45 * 60000),
      items: {
        create: [
          {
            menuItemId: createdDishes['Chicken Biryani'],
            name: 'Chicken Biryani',
            quantity: 86,
            unitPrice: 650,
            totalPrice: 27300,
          },
          {
            menuItemId: createdDishes['Paneer Tikka'],
            name: 'Paneer Tikka',
            quantity: 29,
            unitPrice: 320,
            totalPrice: 9290,
          },
        ],
      },
    },
  });

  await prisma.payment.createMany({
    data: [
      {
        orderId: puraniCompleted.id,
        branchId: puraniBranch.id,
        amount: 21420,
        method: PaymentMethod.UPI,
        status: PaymentStatus.PAID,
        paidAt: new Date(),
      },
      {
        orderId: puraniCompleted.id,
        branchId: puraniBranch.id,
        amount: 11000,
        method: PaymentMethod.CASH,
        status: PaymentStatus.PAID,
        paidAt: new Date(),
      },
      {
        orderId: puraniCompleted.id,
        branchId: puraniBranch.id,
        amount: 6000,
        method: PaymentMethod.CARD,
        status: PaymentStatus.PAID,
        paidAt: new Date(),
      },
    ],
  });

  const mallCompleted = await prisma.order.create({
    data: {
      orderNumber: 2041,
      restaurantId: spiceGarden.id,
      branchId: mallBranch.id,
      tableId: mallTables[0].id,
      tableNumber: 1,
      waiterId: waiterRavi.id,
      orderType: OrderType.DINE_IN,
      status: OrderStatus.COMPLETED,
      subtotal: 49695,
      gstAmount: 2485,
      totalAmount: 52180,
      billGenerated: true,
      billNumber: 'INV-MAL-2041',
      tasteRating: 5,
      serviceRating: 5,
      completedAt: new Date(Date.now() - 30 * 60000),
      items: {
        create: [
          {
            menuItemId: createdDishes['Chicken Biryani'],
            name: 'Chicken Biryani',
            quantity: 55,
            unitPrice: 650,
            totalPrice: 35750,
          },
          {
            menuItemId: createdDishes['Seekh Kebab'],
            name: 'Seekh Kebab',
            quantity: 15,
            unitPrice: 900,
            totalPrice: 13500,
          },
        ],
      },
    },
  });

  await prisma.payment.createMany({
    data: [
      {
        orderId: mallCompleted.id,
        branchId: mallBranch.id,
        amount: 31180,
        method: PaymentMethod.UPI,
        status: PaymentStatus.PAID,
        paidAt: new Date(),
      },
      {
        orderId: mallCompleted.id,
        branchId: mallBranch.id,
        amount: 12000,
        method: PaymentMethod.CARD,
        status: PaymentStatus.PAID,
        paidAt: new Date(),
      },
      {
        orderId: mallCompleted.id,
        branchId: mallBranch.id,
        amount: 9000,
        method: PaymentMethod.CASH,
        status: PaymentStatus.PAID,
        paidAt: new Date(),
      },
    ],
  });

  // 10. WhatsApp Campaigns
  await prisma.whatsappCampaign.createMany({
    data: [
      {
        restaurantId: spiceGarden.id,
        name: '3-Day Revisit Offer',
        type: CampaignType.REVISIT_3_DAY,
        message: 'Aapne Paneer Tikka try kiya tha, aaj 20% OFF - Code SAVE20',
        promoCode: 'SAVE20',
        sentCount: 124,
      },
      {
        restaurantId: spiceGarden.id,
        name: '15-Day Lost Customer Winback',
        type: CampaignType.LOST_15_DAY,
        message: 'Humne aapko miss kiya! Spice Garden par aapka favourite meal intezaar kar raha hai.',
        promoCode: 'MISSYOU15',
        sentCount: 48,
      },
      {
        restaurantId: spiceGarden.id,
        name: 'Birthday Free Dessert',
        type: CampaignType.BIRTHDAY_OFFER,
        message: 'Janamdin Mubarak! Aaj Spice Garden par Free Dessert paayein.',
        promoCode: 'BDAYSWEET',
        sentCount: 19,
      },
    ],
  });

  // 11. Audit Log
  await prisma.auditLog.create({
    data: {
      restaurantId: spiceGarden.id,
      branchId: puraniBranch.id,
      actorEmail: 'owner@spicegarden.com',
      actorRole: 'OWNER',
      action: 'SEED_INITIALIZED',
      entityType: 'Restaurant',
      entityId: spiceGarden.id,
      metadata: { branches: ['Purani Branch', 'Mall Branch'] },
    },
  });

  console.log('RestroSutra seed completed successfully!');
}

main()
  .catch((e) => {
    console.error('Seed error:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
