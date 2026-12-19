import bcrypt from 'bcryptjs';
import mongoose from 'mongoose';
import { nanoid } from 'nanoid';
import { env } from '../config/env.js';
import { Vendor } from '../models/Vendor.js';
import { MenuItem } from '../models/MenuItem.js';
import { Order } from '../models/Order.js';
import { Counter } from '../models/Counter.js';
import { getIstDayKey } from '../utils/time.js';

export async function seedDatabase({ skipIfExists = false } = {}) {
  if (env.nodeEnv === 'production') {
    throw new Error('Seed script refuses to run when NODE_ENV=production');
  }

  const existing = await Vendor.findOne({ phone: '9999999999' });
  if (existing && skipIfExists) {
    return existing;
  }

  if (existing) {
    await Promise.all([
      MenuItem.deleteMany({ vendorId: existing._id }),
      Order.deleteMany({ vendorId: existing._id }),
      Counter.deleteMany({ vendorId: existing._id }),
      Vendor.deleteOne({ _id: existing._id }),
    ]);
  }

  const passwordHash = await bcrypt.hash('demo1234', 10);
  const vendor = await Vendor.create({
    stallName: 'Sharma Ji Chai',
    ownerName: 'Ramesh Sharma',
    phone: '9999999999',
    passwordHash,
    slug: 'sharma-ji-chai',
    upiId: 'sharmaji@upi',
    tagline: 'Fresh kulhad masala chai, crisp samosas & quick street bites',
    isOpen: true,
    language: 'hi',
    themePrimary: '#FC8019',
    themeSurface: '#FFF9F3',
    themeInk: '#1C1917',
    themeSidebar: '#181615',
    customerLayout: 'grid',
    cardRadius: 'soft',
  });

  const itemDefs = [
    {
      name: 'Masala chai',
      price: 15,
      category: 'Chai',
      emoji: '☕',
      dietType: 'veg',
      serves: '1',
      variants: [
        { label: 'Regular', price: 15 },
        { label: 'Large Kulhad', price: 25 },
      ],
      imageUrl: 'https://images.unsplash.com/photo-1571934811356-5cc061b6821f?auto=format&fit=crop&w=600&q=80',
      isAvailable: true,
      sortOrder: 1,
    },
    {
      name: 'Adrak chai',
      price: 20,
      category: 'Chai',
      emoji: '☕',
      dietType: 'veg',
      serves: '1',
      imageUrl: 'https://images.unsplash.com/photo-1561336313-0bd5e0b27ec8?auto=format&fit=crop&w=600&q=80',
      isAvailable: true,
      sortOrder: 2,
    },
    {
      name: 'Samosa (2 pc)',
      price: 30,
      category: 'Snacks',
      emoji: '🥟',
      dietType: 'veg',
      serves: '1-2',
      variants: [
        { label: 'Half Plate (1 pc)', price: 15 },
        { label: 'Full Plate (2 pc)', price: 30 },
      ],
      imageUrl: 'https://images.unsplash.com/photo-1601050690597-df0568f70950?auto=format&fit=crop&w=600&q=80',
      isAvailable: true,
      sortOrder: 3,
    },
    {
      name: 'Bun maska',
      price: 25,
      category: 'Snacks',
      emoji: '🍞',
      dietType: 'veg',
      serves: '1',
      imageUrl: 'https://images.unsplash.com/photo-1509440159596-0249088772ff?auto=format&fit=crop&w=600&q=80',
      isAvailable: true,
      sortOrder: 4,
    },
    {
      name: 'Maggi',
      price: 40,
      category: 'Snacks',
      emoji: '🍜',
      dietType: 'veg',
      serves: '1-2',
      variants: [
        { label: 'Half Plate', price: 40 },
        { label: 'Full Plate', price: 70 },
      ],
      imageUrl: 'https://images.unsplash.com/photo-1612929633738-8fe44f7ec841?auto=format&fit=crop&w=600&q=80',
      isAvailable: true,
      sortOrder: 5,
    },
    {
      name: 'Nimbu soda',
      price: 25,
      category: 'Cold drinks',
      emoji: '🍋',
      dietType: 'veg',
      serves: '1',
      imageUrl: 'https://images.unsplash.com/photo-1513558161293-cdaf765ed2fd?auto=format&fit=crop&w=600&q=80',
      isAvailable: false,
      sortOrder: 6,
    },
    {
      name: 'Cold coffee',
      price: 50,
      category: 'Cold drinks',
      emoji: '🧋',
      dietType: 'veg',
      serves: '1',
      imageUrl: 'https://images.unsplash.com/photo-1461023058943-07fcbe16d735?auto=format&fit=crop&w=600&q=80',
      isAvailable: true,
      sortOrder: 7,
    },
  ];

  const items = await MenuItem.insertMany(
    itemDefs.map((item) => ({ ...item, vendorId: vendor._id }))
  );

  const byName = Object.fromEntries(items.map((item) => [item.name, item]));
  const dayKey = getIstDayKey();
  const now = Date.now();
  const minsAgo = (m) => new Date(now - m * 60 * 1000);

  const orderSpecs = [
    {
      tokenNumber: 1,
      items: [{ item: byName['Masala chai'], qty: 2 }, { item: byName['Bun maska'], qty: 1 }],
      paymentMethod: 'cash',
      paymentStatus: 'paid',
      status: 'done',
      createdAt: minsAgo(240),
      preparingAt: minsAgo(238),
      readyAt: minsAgo(235),
      doneAt: minsAgo(233),
      customerName: 'Amit',
    },
    {
      tokenNumber: 2,
      items: [{ item: byName['Adrak chai'], qty: 3 }],
      paymentMethod: 'upi',
      paymentStatus: 'paid',
      status: 'done',
      createdAt: minsAgo(210),
      preparingAt: minsAgo(209),
      readyAt: minsAgo(205),
      doneAt: minsAgo(204),
    },
    {
      tokenNumber: 3,
      items: [{ item: byName['Samosa (2 pc)'], qty: 2 }, { item: byName['Masala chai'], qty: 2 }],
      paymentMethod: 'cash',
      paymentStatus: 'paid',
      status: 'done',
      createdAt: minsAgo(175),
      preparingAt: minsAgo(173),
      readyAt: minsAgo(169),
      doneAt: minsAgo(167),
      customerName: 'Priya',
    },
    {
      tokenNumber: 4,
      items: [{ item: byName['Maggi'], qty: 1 }],
      paymentMethod: 'upi',
      paymentStatus: 'unpaid',
      status: 'cancelled',
      createdAt: minsAgo(150),
      cancelledAt: minsAgo(148),
      note: 'Too long wait',
    },
    {
      tokenNumber: 5,
      items: [{ item: byName['Cold coffee'], qty: 2 }],
      paymentMethod: 'upi',
      paymentStatus: 'paid',
      status: 'done',
      createdAt: minsAgo(125),
      preparingAt: minsAgo(124),
      readyAt: minsAgo(120),
      doneAt: minsAgo(118),
    },
    {
      tokenNumber: 6,
      items: [{ item: byName['Masala chai'], qty: 4 }, { item: byName['Samosa (2 pc)'], qty: 1 }],
      paymentMethod: 'cash',
      paymentStatus: 'paid',
      status: 'done',
      createdAt: minsAgo(90),
      preparingAt: minsAgo(89),
      readyAt: minsAgo(84),
      doneAt: minsAgo(82),
    },
    {
      tokenNumber: 7,
      items: [{ item: byName['Maggi'], qty: 2 }, { item: byName['Adrak chai'], qty: 2 }],
      paymentMethod: 'upi',
      paymentStatus: 'paid',
      status: 'done',
      createdAt: minsAgo(60),
      preparingAt: minsAgo(58),
      readyAt: minsAgo(53),
      doneAt: minsAgo(51),
      customerName: 'Vikram',
    },
    {
      tokenNumber: 8,
      items: [{ item: byName['Bun maska'], qty: 2 }, { item: byName['Masala chai'], qty: 2 }],
      paymentMethod: 'cash',
      paymentStatus: 'paid',
      status: 'done',
      createdAt: minsAgo(35),
      preparingAt: minsAgo(34),
      readyAt: minsAgo(30),
      doneAt: minsAgo(28),
    },
    {
      tokenNumber: 9,
      items: [{ item: byName['Samosa (2 pc)'], qty: 1 }, { item: byName['Adrak chai'], qty: 1 }],
      paymentMethod: 'upi',
      paymentStatus: 'paid',
      status: 'ready',
      createdAt: minsAgo(12),
      preparingAt: minsAgo(10),
      readyAt: minsAgo(6),
      customerName: 'Neha',
    },
    {
      tokenNumber: 10,
      items: [{ item: byName['Maggi'], qty: 1 }, { item: byName['Cold coffee'], qty: 1 }],
      paymentMethod: 'cash',
      paymentStatus: 'unpaid',
      status: 'preparing',
      createdAt: minsAgo(7),
      preparingAt: minsAgo(5),
      note: 'Less spicy',
    },
    {
      tokenNumber: 11,
      items: [{ item: byName['Masala chai'], qty: 3 }],
      paymentMethod: 'upi',
      paymentStatus: 'unpaid',
      status: 'new',
      createdAt: minsAgo(2),
      customerName: 'Rohan',
    },
    {
      tokenNumber: 12,
      items: [{ item: byName['Samosa (2 pc)'], qty: 2 }, { item: byName['Bun maska'], qty: 1 }],
      paymentMethod: 'cash',
      paymentStatus: 'unpaid',
      status: 'new',
      createdAt: minsAgo(1),
    },
  ];

  const ordersToInsert = orderSpecs.map((spec) => {
    const orderItems = spec.items.map(({ item, qty }) => ({
      menuItemId: item._id,
      name: item.name,
      price: item.price,
      qty,
      emoji: item.emoji,
    }));
    const total = orderItems.reduce((sum, i) => sum + i.price * i.qty, 0);
    return {
      vendorId: vendor._id,
      publicId: nanoid(10),
      dayKey,
      tokenNumber: spec.tokenNumber,
      items: orderItems,
      total,
      customerName: spec.customerName || '',
      note: spec.note || '',
      paymentMethod: spec.paymentMethod,
      paymentStatus: spec.paymentStatus,
      status: spec.status,
      createdAt: spec.createdAt,
      preparingAt: spec.preparingAt || null,
      readyAt: spec.readyAt || null,
      doneAt: spec.doneAt || null,
      cancelledAt: spec.cancelledAt || null,
    };
  });

  await Order.insertMany(ordersToInsert);
  await Counter.create({ vendorId: vendor._id, dayKey, seq: orderSpecs.length });

  return vendor;
}

const isMain = process.argv[1] && import.meta.url.endsWith(process.argv[1].replace(/\\/g, '/'));
if (isMain) {
  (async () => {
    if (env.nodeEnv === 'production') {
      process.stderr.write('Refusing to run seed in production.\n');
      process.exit(1);
    }
    if (!env.mongoUri) {
      process.stderr.write('MONGODB_URI is required to run standalone seed.\n');
      process.exit(1);
    }
    await mongoose.connect(env.mongoUri);
    const vendor = await seedDatabase();
    process.stdout.write(`Seeded vendor "${vendor.stallName}" (slug: ${vendor.slug})\n`);
    await mongoose.disconnect();
  })().catch((err) => {
    process.stderr.write(`Seed failed: ${err.message}\n`);
    process.exit(1);
  });
}
