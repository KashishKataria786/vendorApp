import { nanoid } from 'nanoid';
import { Vendor } from '../models/Vendor.js';
import { MenuItem } from '../models/MenuItem.js';
import { Order } from '../models/Order.js';
import { AppError } from '../middleware/error.js';
import { getIstDayKey } from '../utils/time.js';
import { nextTokenNumber } from './tokenService.js';

export async function createPublicOrder(slug, payload) {
  const vendor = await Vendor.findOne({ slug: slug.toLowerCase() });
  if (!vendor) {
    throw new AppError(404, 'NOT_FOUND', 'Stall not found.');
  }
  if (!vendor.isOpen) {
    throw new AppError(409, 'VENDOR_CLOSED', 'This stall is closed right now. Try again later.');
  }
  if (payload.paymentMethod === 'upi' && !vendor.upiId) {
    throw new AppError(400, 'UPI_UNAVAILABLE', 'This stall only accepts cash right now.');
  }

  // Merge duplicate menuItemId lines safely
  const qtyById = new Map();
  for (const line of payload.items) {
    const prev = qtyById.get(line.menuItemId) || 0;
    const next = prev + line.qty;
    if (next > 20) {
      throw new AppError(400, 'VALIDATION_ERROR', 'Maximum 20 of the same item per order.');
    }
    qtyById.set(line.menuItemId, next);
  }

  const itemIds = Array.from(qtyById.keys());
  const dbItems = await MenuItem.find({
    _id: { $in: itemIds },
    vendorId: vendor._id,
  });

  const dbMap = new Map(dbItems.map((it) => [String(it._id), it]));
  const orderItems = [];
  let total = 0;

  for (const [id, qty] of qtyById.entries()) {
    const dbItem = dbMap.get(id);
    if (!dbItem || !dbItem.isAvailable) {
      const label = dbItem ? dbItem.name : 'An item in your cart';
      throw new AppError(400, 'ITEM_UNAVAILABLE', `${label} just sold out.`);
    }
    orderItems.push({
      menuItemId: dbItem._id,
      name: dbItem.name,
      price: dbItem.price,
      qty,
      emoji: dbItem.emoji,
    });
    total += dbItem.price * qty;
  }

  const dayKey = getIstDayKey();
  const tokenNumber = await nextTokenNumber(vendor._id, dayKey);

  const order = await Order.create({
    vendorId: vendor._id,
    publicId: nanoid(10),
    dayKey,
    tokenNumber,
    items: orderItems,
    total,
    customerName: payload.customerName || '',
    customerPhone: payload.customerPhone || '',
    note: payload.note || '',
    paymentMethod: payload.paymentMethod,
    paymentStatus: 'unpaid',
    status: 'new',
  });

  return { order, vendor };
}

const ALLOWED_TRANSITIONS = {
  new: ['preparing', 'cancelled'],
  preparing: ['ready', 'cancelled'],
  ready: ['done', 'cancelled'],
  done: [],
  cancelled: [],
};

export async function updateOrderStatus(vendorId, orderId, nextStatus) {
  const order = await Order.findOne({ _id: orderId, vendorId });
  if (!order) {
    throw new AppError(404, 'NOT_FOUND', 'Order not found.');
  }

  const allowed = ALLOWED_TRANSITIONS[order.status] || [];
  if (!allowed.includes(nextStatus)) {
    throw new AppError(
      409,
      'INVALID_TRANSITION',
      `Cannot move order from ${order.status} to ${nextStatus}.`
    );
  }

  const now = new Date();
  order.status = nextStatus;
  if (nextStatus === 'preparing') order.preparingAt = now;
  if (nextStatus === 'ready') order.readyAt = now;
  if (nextStatus === 'done') {
    order.doneAt = now;
    order.paymentStatus = 'paid';
  }
  if (nextStatus === 'cancelled') order.cancelledAt = now;

  await order.save();
  return order;
}

export async function updateOrderPayment(vendorId, orderId, paymentStatus) {
  const order = await Order.findOneAndUpdate(
    { _id: orderId, vendorId },
    { paymentStatus },
    { new: true }
  );
  if (!order) {
    throw new AppError(404, 'NOT_FOUND', 'Order not found.');
  }
  return order;
}
