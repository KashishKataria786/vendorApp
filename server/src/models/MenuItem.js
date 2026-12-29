import mongoose from 'mongoose';

const variantSchema = new mongoose.Schema(
  {
    label: { type: String, required: true, trim: true, minlength: 1, maxlength: 24 },
    price: { type: Number, required: true, min: 1, max: 9999 },
  },
  { _id: false }
);

const menuItemSchema = new mongoose.Schema({
  vendorId: { type: mongoose.Schema.Types.ObjectId, ref: 'Vendor', required: true },
  name: { type: String, required: true, trim: true, minlength: 1, maxlength: 40 },
  price: { type: Number, required: true, min: 1, max: 9999 },
  category: { type: String, default: 'Menu', trim: true, maxlength: 20 },
  emoji: { type: String, default: '🍽️', trim: true, maxlength: 8 },
  imageUrl: { type: String, default: '', trim: true, maxlength: 500 },
  dietType: {
    type: String,
    enum: ['veg', 'non-veg', 'egg', 'none'],
    default: 'veg',
  },
  serves: { type: String, default: '', trim: true, maxlength: 24 },
  variants: { type: [variantSchema], default: [] },
  ratingAvg: { type: Number, default: 0, min: 0, max: 5 },
  ratingCount: { type: Number, default: 0, min: 0 },
  isAvailable: { type: Boolean, default: true },
  isHidden: { type: Boolean, default: false },
  sortOrder: { type: Number, default: 0 },
  createdAt: { type: Date, default: Date.now },
});

menuItemSchema.index({ vendorId: 1, sortOrder: 1 });

export const MenuItem = mongoose.model('MenuItem', menuItemSchema);
