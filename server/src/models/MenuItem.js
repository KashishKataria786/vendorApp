import mongoose from 'mongoose';

const menuItemSchema = new mongoose.Schema({
  vendorId: { type: mongoose.Schema.Types.ObjectId, ref: 'Vendor', required: true },
  name: { type: String, required: true, trim: true, minlength: 1, maxlength: 40 },
  price: { type: Number, required: true, min: 1, max: 9999 },
  category: { type: String, default: 'Menu', trim: true, maxlength: 20 },
  emoji: { type: String, default: '🍽️', trim: true, maxlength: 8 },
  imageUrl: { type: String, default: '', trim: true, maxlength: 500 },
  isAvailable: { type: Boolean, default: true },
  sortOrder: { type: Number, default: 0 },
  createdAt: { type: Date, default: Date.now },
});

menuItemSchema.index({ vendorId: 1, sortOrder: 1 });

export const MenuItem = mongoose.model('MenuItem', menuItemSchema);
