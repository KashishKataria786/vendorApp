import { nanoid } from 'nanoid';
import { Vendor } from '../models/Vendor.js';
import { MenuItem } from '../models/MenuItem.js';
import { Order } from '../models/Order.js';
import { AppError } from '../middleware/error.js';
import { getIstDayKey, getShopAvailability } from '../utils/time.js';
import { nextTokenNumber } from './tokenService.js';

export async function createPublicOrder(slug, payload) {
  const vendor = await Vendor.findOne({ slug: slug.toLowerCase() });
  if (!vendor) {
    throw new AppError(404, 'NOT_FOUND', 'Stall not found.');
  }
  const availability = getShopAvailability(vendor);
  if (!availability.isOpenNow) {
    const returnMsg = availability.nextOpenLabel
      ? ` We will open ${availability.nextOpenLabel}.`
      : ' Try again later.';
    throw new AppError(409, 'VENDOR_CLOSED', `This stall is closed right now.${returnMsg}`);
  }
  if (payload.paymentMethod === 'upi' && !vendor.upiId) {
    throw new AppError(400, 'UPI_UNAVAILABLE', 'This stall only accepts cash right now.');
  }

  // Merge duplicate menuItemId + variantLabel lines safely
  const lineMap = new Map();
  for (const line of payload.items) {
    const variantLabel = (line.variantLabel || '').trim();
    const key = `${line.menuItemId}::${variantLabel.toLowerCase()}`;
    const prev = lineMap.get(key);
    const nextQty = (prev?.qty || 0) + line.qty;
    if (nextQty > 20) {
      throw new AppError(400, 'VALIDATION_ERROR', 'Maximum 20 of the same item per order.');
    }
    lineMap.set(key, {
      menuItemId: line.menuItemId,
      variantLabel,
      qty: nextQty,
    });
  }

  const itemIds = Array.from(new Set(Array.from(lineMap.values()).map((l) => l.menuItemId)));
  const dbItems = await MenuItem.find({
    _id: { $in: itemIds },
    vendorId: vendor._id,
  });

  const dbMap = new Map(dbItems.map((it) => [String(it._id), it]));
  const orderItems = [];
  let total = 0;

  for (const { menuItemId, variantLabel, qty } of lineMap.values()) {
    const dbItem = dbMap.get(menuItemId);
    if (!dbItem || !dbItem.isAvailable || dbItem.isHidden) {
      const label = dbItem ? dbItem.name : 'An item in your cart';
      throw new AppError(400, 'ITEM_UNAVAILABLE', `${label} is not available right now.`);
    }

    let resolvedPrice = dbItem.price;
    let resolvedVariant = '';
    const hasVariants = Array.isArray(dbItem.variants) && dbItem.variants.length > 0;
    if (hasVariants) {
      const matched = variantLabel
        ? dbItem.variants.find(
            (v) => v.label.trim().toLowerCase() === variantLabel.toLowerCase()
          )
        : dbItem.variants[0];
      if (!matched) {
        throw new AppError(
          400,
          'ITEM_UNAVAILABLE',
          `Selected option "${variantLabel}" is not available for ${dbItem.name}.`
        );
      }
      resolvedPrice = matched.price;
      resolvedVariant = matched.label;
    }

    const snapshotName = resolvedVariant
      ? `${dbItem.name} (${resolvedVariant})`
      : dbItem.name;

    orderItems.push({
      menuItemId: dbItem._id,
      name: snapshotName,
      variantLabel: resolvedVariant,
      price: resolvedPrice,
      qty,
      emoji: dbItem.emoji,
    });
    total += resolvedPrice * qty;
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
