import { Vendor } from '../models/Vendor.js';
import { getShopAvailability } from '../utils/time.js';

const CHECK_INTERVAL_MS = 30_000;

export function emitVendorStatus(io, vendor, availability) {
  if (!io || !vendor) return;
  const payload = {
    slug: vendor.slug,
    isOpen: availability.isOpenNow,
    isScheduledClosed: availability.isScheduledClosed,
    scheduleEnabled: availability.scheduleEnabled,
    nextOpenLabel: availability.nextOpenLabel,
    openTime: availability.openTime,
    closeTime: availability.closeTime,
    openDays: availability.openDays,
  };
  io.to(`vendor:${vendor._id}`).emit('vendor:status', payload);
  io.to(`shop:${vendor.slug}`).emit('vendor:status', payload);
}

export async function syncScheduledVendors(io) {
  const now = new Date();
  const scheduled = await Vendor.find({ scheduleEnabled: true }).select(
    '_id slug isOpen scheduleEnabled openDays openTime closeTime'
  );

  for (const vendor of scheduled) {
    const availability = getShopAvailability(vendor, now);
    if (Boolean(vendor.isOpen) !== availability.isOpenNow) {
      await Vendor.updateOne(
        { _id: vendor._id },
        { $set: { isOpen: availability.isOpenNow } }
      );
      vendor.isOpen = availability.isOpenNow;
      emitVendorStatus(io, vendor, availability);
    }
  }
}

export function startShopScheduler(io) {
  // Run immediately on startup so stale flags are corrected right away
  syncScheduledVendors(io).catch(() => {});

  const timer = setInterval(() => {
    syncScheduledVendors(io).catch(() => {});
  }, CHECK_INTERVAL_MS);

  if (typeof timer.unref === 'function') {
    timer.unref();
  }

  return () => clearInterval(timer);
}
