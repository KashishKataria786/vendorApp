import { Counter } from '../models/Counter.js';

export async function nextTokenNumber(vendorId, dayKey) {
  const counter = await Counter.findOneAndUpdate(
    { vendorId, dayKey },
    { $inc: { seq: 1 } },
    { upsert: true, new: true }
  );
  return counter.seq;
}
