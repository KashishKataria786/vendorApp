import mongoose from 'mongoose';

const counterSchema = new mongoose.Schema({
  vendorId: { type: mongoose.Schema.Types.ObjectId, ref: 'Vendor', required: true },
  dayKey: { type: String, required: true },
  seq: { type: Number, default: 0 },
});

counterSchema.index({ vendorId: 1, dayKey: 1 }, { unique: true });

export const Counter = mongoose.model('Counter', counterSchema);
