import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import request from 'supertest';
import mongoose from 'mongoose';
import { MongoMemoryServer } from 'mongodb-memory-server';
import { createApp } from '../src/app.js';
import { Vendor } from '../src/models/Vendor.js';
import { MenuItem } from '../src/models/MenuItem.js';
import { Order } from '../src/models/Order.js';
import { Counter } from '../src/models/Counter.js';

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

async function setupStall() {
  const vendor = await Vendor.create({
    stallName: 'Test Chai',
    ownerName: 'Ramesh',
    phone: '9876543210',
    passwordHash: 'hash',
    slug: 'test-chai',
    upiId: 'test@upi',
    isOpen: true,
    language: 'en',
  });
  const chai = await MenuItem.create({
    vendorId: vendor._id,
    name: 'Masala chai',
    price: 15,
    category: 'Chai',
    emoji: '☕',
    isAvailable: true,
  });
  const soldOut = await MenuItem.create({
    vendorId: vendor._id,
    name: 'Nimbu soda',
    price: 25,
    category: 'Drinks',
    emoji: '🍋',
    isAvailable: false,
  });
  return { vendor, chai, soldOut };
}

describe('Phase 3: Public order creation & tokens', () => {
  it('computes total on server and ignores client-tampered prices', async () => {
    const { chai } = await setupStall();
    const res = await request(app)
      .post('/api/public/vendors/test-chai/orders')
      .send({
        items: [{ menuItemId: String(chai._id), qty: 3, price: 1 }],
        total: 3,
        customerName: 'Asha',
        customerPhone: '9876543210',
        paymentMethod: 'cash',
      });

    expect(res.status).toBe(201);
    expect(res.body.total).toBe(45);
    expect(res.body.tokenNumber).toBe(1);
    expect(res.body.status).toBe('new');
  });

  it('rejects orders when vendor is closed with 409 VENDOR_CLOSED', async () => {
    const { vendor, chai } = await setupStall();
    vendor.isOpen = false;
    await vendor.save();

    const res = await request(app)
      .post('/api/public/vendors/test-chai/orders')
      .send({
        items: [{ menuItemId: String(chai._id), qty: 1 }],
        customerName: 'Asha',
        customerPhone: '9876543210',
        paymentMethod: 'cash',
      });

    expect(res.status).toBe(409);
    expect(res.body.error.code).toBe('VENDOR_CLOSED');
  });

  it('rejects sold-out items with 400 ITEM_UNAVAILABLE', async () => {
    const { soldOut } = await setupStall();

    const res = await request(app)
      .post('/api/public/vendors/test-chai/orders')
      .send({
        items: [{ menuItemId: String(soldOut._id), qty: 1 }],
        customerName: 'Asha',
        customerPhone: '9876543210',
        paymentMethod: 'cash',
      });

    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('ITEM_UNAVAILABLE');
  });

  it('assigns unique sequential tokens 1..20 for 20 parallel orders', async () => {
    const { chai } = await setupStall();

    const responses = await Promise.all(
      Array.from({ length: 20 }, () =>
        request(app)
          .post('/api/public/vendors/test-chai/orders')
          .send({
            items: [{ menuItemId: String(chai._id), qty: 1 }],
            customerName: 'Asha',
            customerPhone: '9876543210',
            paymentMethod: 'cash',
          })
      )
    );

    const tokens = responses.map((r) => {
      expect(r.status).toBe(201);
      return r.body.tokenNumber;
    });
    const sorted = [...tokens].sort((a, b) => a - b);
    expect(sorted).toEqual(Array.from({ length: 20 }, (_, i) => i + 1));
  });

  it('rejects orders missing customer name or valid phone number', async () => {
    const { chai } = await setupStall();
    const res = await request(app)
      .post('/api/public/vendors/test-chai/orders')
      .send({
        items: [{ menuItemId: String(chai._id), qty: 1 }],
        paymentMethod: 'cash',
      });

    expect(res.status).toBe(400);
  });
});
