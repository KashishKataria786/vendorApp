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
  tagline: {
    type: String,
    default: '',
    trim: true,
    maxlength: 80,
  },
  isOpen: { type: Boolean, default: true },
  language: { type: String, enum: ['en', 'hi'], default: 'hi' },

  // Custom theme & customer panel design
  themePrimary: { type: String, default: '#FC8019', trim: true, maxlength: 7 },
  themeSurface: { type: String, default: '#FFF9F3', trim: true, maxlength: 7 },
  themeInk: { type: String, default: '#1C1917', trim: true, maxlength: 7 },
  themeSidebar: { type: String, default: '#181615', trim: true, maxlength: 7 },
  customerLayout: { type: String, enum: ['grid', 'list'], default: 'grid' },
  cardRadius: { type: String, enum: ['sharp', 'soft', 'pill'], default: 'soft' },
  heroBannerUrl: { type: String, default: '', trim: true, maxlength: 500 },

  // Main logo
  logoType: {
    type: String,
    enum: ['monogram', 'icon', 'url'],
    default: 'monogram',
  },
  logoIcon: { type: String, default: 'store', trim: true, maxlength: 24 },
  logoText: { type: String, default: '', trim: true, maxlength: 3 },
  logoUrl: { type: String, default: '', trim: true, maxlength: 500 },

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
    tagline: this.tagline || '',
    isOpen: this.isOpen,
    language: this.language,
    themePrimary: this.themePrimary || '#FC8019',
    themeSurface: this.themeSurface || '#FFF9F3',
    themeInk: this.themeInk || '#1C1917',
    themeSidebar: this.themeSidebar || '#181615',
    customerLayout: this.customerLayout || 'grid',
    cardRadius: this.cardRadius || 'soft',
    heroBannerUrl: this.heroBannerUrl || '',
    logoType: this.logoType || 'monogram',
    logoIcon: this.logoIcon || 'store',
    logoText: this.logoText || '',
    logoUrl: this.logoUrl || '',
    createdAt: this.createdAt,
  };
};

export const Vendor = mongoose.model('Vendor', vendorSchema);
