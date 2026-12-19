import mongoose from 'mongoose';

const orderItemSchema = new mongoose.Schema(
  {
    menuItemId: { type: mongoose.Schema.Types.ObjectId, ref: 'MenuItem', required: true },
    name: { type: String, required: true },
    variantLabel: { type: String, default: '' },
    price: { type: Number, required: true },
    qty: { type: Number, required: true, min: 1, max: 20 },
    emoji: { type: String, default: '🍽️' },
  },
  { _id: false }
);

const orderSchema = new mongoose.Schema({
  vendorId: { type: mongoose.Schema.Types.ObjectId, ref: 'Vendor', required: true },
  publicId: { type: String, required: true, unique: true },
  dayKey: { type: String, required: true },
  tokenNumber: { type: Number, required: true },
  items: { type: [orderItemSchema], required: true },
  total: { type: Number, required: true },
  customerName: { type: String, trim: true, maxlength: 30, default: '' },
  customerPhone: { type: String, trim: true, default: '' },
  note: { type: String, trim: true, maxlength: 140, default: '' },
  paymentMethod: { type: String, enum: ['cash', 'upi'], required: true },
  paymentStatus: { type: String, enum: ['unpaid', 'paid'], default: 'unpaid' },
  status: {
    type: String,
    enum: ['new', 'preparing', 'ready', 'done', 'cancelled'],
    default: 'new',
  },
  preparingAt: { type: Date, default: null },
  readyAt: { type: Date, default: null },
  doneAt: { type: Date, default: null },
  cancelledAt: { type: Date, default: null },
  createdAt: { type: Date, default: Date.now },
});

orderSchema.index({ vendorId: 1, dayKey: 1, tokenNumber: 1 }, { unique: true });
orderSchema.index({ vendorId: 1, createdAt: -1 });

export const Order = mongoose.model('Order', orderSchema);
