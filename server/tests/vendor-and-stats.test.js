import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import request from 'supertest';
import mongoose from 'mongoose';
import { MongoMemoryServer } from 'mongodb-memory-server';
import { createApp } from '../src/app.js';
import { Vendor } from '../src/models/Vendor.js';
import { MenuItem } from '../src/models/MenuItem.js';
import { Order } from '../src/models/Order.js';
import { Counter } from '../src/models/Counter.js';
import { signVendorToken } from '../src/middleware/auth.js';
import { getIstDayKey } from '../src/utils/time.js';
import { seedDatabase } from '../src/scripts/seed.js';

let mongod;
let app;

beforeAll(async () => {
  mongod = await MongoMemoryServer.create();
  await mongoose.connect(mongod.getUri());
  app = createApp();
});

afterAll(async () => {
  await mongoose.disconnect();
  await mongod.stop();
});

beforeEach(async () => {
  await Promise.all([
    Vendor.deleteMany({}),
    MenuItem.deleteMany({}),
    Order.deleteMany({}),
    Counter.deleteMany({}),
  ]);
});

async function createVendorWithItem(phone, slug) {
  const vendor = await Vendor.create({
    stallName: `Stall ${slug}`,
    ownerName: 'Owner',
    phone,
    passwordHash: 'hash',
    slug,
    upiId: 'stall@upi',
    isOpen: true,
    language: 'en',
  });
  const item = await MenuItem.create({
    vendorId: vendor._id,
    name: 'Chai',
    price: 20,
    category: 'Chai',
    emoji: '☕',
    isAvailable: true,
  });
  const token = signVendorToken(vendor._id);
  return { vendor, item, token };
}

describe('Phase 4-6: Status transitions, vendor isolation, stats, rate limit', () => {
  it('enforces allowed status transitions and marks payment paid on done', async () => {
    const { vendor, item, token } = await createVendorWithItem('9876543210', 'stall-a');
    const order = await Order.create({
      vendorId: vendor._id,
      publicId: 'pub1234567',
      dayKey: getIstDayKey(),
      tokenNumber: 1,
      items: [{ menuItemId: item._id, name: item.name, price: item.price, qty: 2, emoji: '☕' }],
      total: 40,
      paymentMethod: 'cash',
      paymentStatus: 'unpaid',
      status: 'new',
    });

    // Invalid jump: new -> ready
    const bad = await request(app)
      .patch(`/api/orders/${order._id}/status`)
      .set('Authorization', `Bearer ${token}`)
      .send({ status: 'ready' });
    expect(bad.status).toBe(409);
    expect(bad.body.error.code).toBe('INVALID_TRANSITION');

    // Valid chain: new -> preparing -> ready -> done
    const r1 = await request(app)
      .patch(`/api/orders/${order._id}/status`)
      .set('Authorization', `Bearer ${token}`)
      .send({ status: 'preparing' });
    expect(r1.status).toBe(200);
    expect(r1.body.order.status).toBe('preparing');

    const r2 = await request(app)
      .patch(`/api/orders/${order._id}/status`)
      .set('Authorization', `Bearer ${token}`)
      .send({ status: 'ready' });
    expect(r2.status).toBe(200);
    expect(r2.body.order.status).toBe('ready');

    const r3 = await request(app)
      .patch(`/api/orders/${order._id}/status`)
      .set('Authorization', `Bearer ${token}`)
      .send({ status: 'done' });
    expect(r3.status).toBe(200);
    expect(r3.body.order.status).toBe('done');
    expect(r3.body.order.paymentStatus).toBe('paid');

    // Final state cannot transition
    const r4 = await request(app)
      .patch(`/api/orders/${order._id}/status`)
      .set('Authorization', `Bearer ${token}`)
      .send({ status: 'cancelled' });
    expect(r4.status).toBe(409);
  });

  it('isolates vendor A from vendor B menu and orders', async () => {
    const a = await createVendorWithItem('9876543210', 'vendor-a');
    const b = await createVendorWithItem('9876543211', 'vendor-b');

    const orderB = await Order.create({
      vendorId: b.vendor._id,
      publicId: 'orderb1234',
      dayKey: getIstDayKey(),
      tokenNumber: 1,
      items: [{ menuItemId: b.item._id, name: b.item.name, price: b.item.price, qty: 1, emoji: '☕' }],
      total: 20,
      paymentMethod: 'cash',
      status: 'new',
    });

    // Vendor A cannot patch Vendor B's menu item
    const menuRes = await request(app)
      .patch(`/api/menu/${b.item._id}`)
      .set('Authorization', `Bearer ${a.token}`)
      .send({ isAvailable: false });
    expect(menuRes.status).toBe(404);

    // Vendor A cannot update Vendor B's order
    const orderRes = await request(app)
      .patch(`/api/orders/${orderB._id}/status`)
      .set('Authorization', `Bearer ${a.token}`)
      .send({ status: 'preparing' });
    expect(orderRes.status).toBe(404);

    // Vendor A's order list does not include Vendor B's order
    const listRes = await request(app)
      .get('/api/orders')
      .set('Authorization', `Bearer ${a.token}`);
    expect(listRes.status).toBe(200);
    expect(listRes.body.orders).toHaveLength(0);
  });

  it('computes today stats accurately against seeded data (excluding cancelled)', async () => {
    const seeded = await seedDatabase();
    const token = signVendorToken(seeded._id);

    const res = await request(app)
      .get('/api/stats/today')
      .set('Authorization', `Bearer ${token}`);

    expect(res.status).toBe(200);
    // 12 seeded orders total, 1 cancelled (#4 Maggi) => 11 active orders
    expect(res.body.orderCount).toBe(11);
    // Sum of 11 non-cancelled seeded orders:
    // #1: 2*15+25=55 (cash), #2: 3*20=60 (upi), #3: 2*30+2*15=90 (cash),
    // #5: 2*50=100 (upi), #6: 4*15+30=90 (cash), #7: 2*40+2*20=120 (upi),
    // #8: 2*25+2*15=80 (cash), #9: 30+20=50 (upi), #10: 40+50=90 (cash),
    // #11: 3*15=45 (upi), #12: 2*30+25=85 (cash)
    // Cash = 55+90+90+80+90+85 = 490; UPI = 60+100+120+50+45 = 375; Total = 865
    expect(res.body.revenue).toBe(865);
    expect(res.body.paymentSplit).toEqual({ cash: 490, upi: 375 });
    expect(res.body.avgOrderValue).toBe(Math.round(865 / 11));
    expect(res.body.topItems[0].name).toBe('Masala chai');
    expect(res.body.topItems[0].qty).toBe(13);
  });

  it('rate limits order creation after 8 requests per IP and slug', async () => {
    process.env.ENABLE_RATE_LIMIT_TEST = 'true';
    const limitedApp = createApp();
    const { item } = await createVendorWithItem('9876543219', 'rate-stall');

    for (let i = 0; i < 8; i++) {
      const ok = await request(limitedApp)
        .post('/api/public/vendors/rate-stall/orders')
        .send({ items: [{ menuItemId: String(item._id), qty: 1 }], paymentMethod: 'cash' });
      expect(ok.status).toBe(201);
    }

    const blocked = await request(limitedApp)
      .post('/api/public/vendors/rate-stall/orders')
      .send({ items: [{ menuItemId: String(item._id), qty: 1 }], paymentMethod: 'cash' });
    expect(blocked.status).toBe(429);
    expect(blocked.body.error.code).toBe('RATE_LIMITED');
    delete process.env.ENABLE_RATE_LIMIT_TEST;
  });

  it('updates vendor custom theme, customer layout, logo, and item images publicly', async () => {
    const { token } = await createVendorWithItem('9876543288', 'theme-stall');

    const patchRes = await request(app)
      .patch('/api/vendor/me')
      .set('Authorization', `Bearer ${token}`)
      .send({
        stallName: 'Chai Corner',
        ownerName: 'Vikram',
        tagline: 'Hot chai & samosas',
        themePrimary: '#E4670B',
        themeSurface: '#FFF9F3',
        themeInk: '#1C1917',
        themeSidebar: '#181615',
        customerLayout: 'list',
        cardRadius: 'pill',
        heroBannerUrl: 'https://res.cloudinary.com/demo/image/upload/sample.jpg',
        logoType: 'url',
        logoUrl: 'https://res.cloudinary.com/demo/image/upload/logo.png',
      });

    expect(patchRes.status).toBe(200);
    expect(patchRes.body.vendor.stallName).toBe('Chai Corner');
    expect(patchRes.body.vendor.themePrimary).toBe('#E4670B');
    expect(patchRes.body.vendor.customerLayout).toBe('list');
    expect(patchRes.body.vendor.cardRadius).toBe('pill');
    expect(patchRes.body.vendor.logoType).toBe('url');
    expect(patchRes.body.vendor.logoUrl).toBe('https://res.cloudinary.com/demo/image/upload/logo.png');

    const itemRes = await request(app)
      .post('/api/menu')
      .set('Authorization', `Bearer ${token}`)
      .send({
        name: 'Kesar Chai',
        price: 25,
        category: 'Chai',
        emoji: '☕',
        imageUrl: 'https://res.cloudinary.com/demo/image/upload/chai.jpg',
      });
    expect(itemRes.status).toBe(201);
    expect(itemRes.body.item.imageUrl).toBe('https://res.cloudinary.com/demo/image/upload/chai.jpg');

    const publicRes = await request(app).get('/api/public/vendors/theme-stall');
    expect(publicRes.status).toBe(200);
    expect(publicRes.body.vendor.themePrimary).toBe('#E4670B');
    expect(publicRes.body.vendor.customerLayout).toBe('list');
    expect(publicRes.body.vendor.heroBannerUrl).toBe(
      'https://res.cloudinary.com/demo/image/upload/sample.jpg'
    );
    expect(publicRes.body.items.some((i) => i.imageUrl === 'https://res.cloudinary.com/demo/image/upload/chai.jpg')).toBe(
      true
    );

    const dirRes = await request(app).get('/api/public/vendors');
    expect(dirRes.status).toBe(200);
    expect(dirRes.body.vendors.some((v) => v.slug === 'theme-stall')).toBe(true);
  });
});
