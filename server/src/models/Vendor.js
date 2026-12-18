import mongoose from 'mongoose';

const vendorSchema = new mongoose.Schema({
  stallName: { type: String, required: true, trim: true, minlength: 2, maxlength: 40 },
  ownerName: { type: String, required: true, trim: true, minlength: 1, maxlength: 40 },
  phone: {
    type: String,
    required: true,
    unique: true,
    match: /^[6-9]\d{9}$/,
  },
  passwordHash: { type: String, required: true },
  slug: { type: String, required: true, unique: true, lowercase: true, trim: true },
  upiId: {
    type: String,
    default: '',
    trim: true,
  },
  isOpen: { type: Boolean, default: true },
  language: { type: String, enum: ['en', 'hi'], default: 'hi' },
  createdAt: { type: Date, default: Date.now },
});

vendorSchema.methods.toPublicProfile = function toPublicProfile() {
  return {
    id: this._id,
    stallName: this.stallName,
    ownerName: this.ownerName,
    phone: this.phone,
    slug: this.slug,
    upiId: this.upiId || '',
    isOpen: this.isOpen,
    language: this.language,
    createdAt: this.createdAt,
  };
};

export const Vendor = mongoose.model('Vendor', vendorSchema);
