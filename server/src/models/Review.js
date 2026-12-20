import mongoose from 'mongoose';

const reviewSchema = new mongoose.Schema({
  vendorId: { type: mongoose.Schema.Types.ObjectId, ref: 'Vendor', required: true },
  menuItemId: { type: mongoose.Schema.Types.ObjectId, ref: 'MenuItem', required: true },
  orderPublicId: { type: String, trim: true, maxlength: 32, default: '' },
  customerName: { type: String, trim: true, maxlength: 30, default: 'Guest' },
  rating: { type: Number, required: true, min: 1, max: 5 },
  comment: { type: String, trim: true, maxlength: 240, default: '' },
  createdAt: { type: Date, default: Date.now },
});

reviewSchema.index({ menuItemId: 1, createdAt: -1 });
reviewSchema.index({ vendorId: 1, createdAt: -1 });

export const Review = mongoose.model('Review', reviewSchema);
