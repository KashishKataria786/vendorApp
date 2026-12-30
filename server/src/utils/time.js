const istFormatter = new Intl.DateTimeFormat('en-CA', {
  timeZone: 'Asia/Kolkata',
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
});

const istHourFormatter = new Intl.DateTimeFormat('en-US', {
  timeZone: 'Asia/Kolkata',
  hour: 'numeric',
  hour12: false,
});

const istTimePartsFormatter = new Intl.DateTimeFormat('en-US', {
  timeZone: 'Asia/Kolkata',
  weekday: 'short',
  hour: '2-digit',
  minute: '2-digit',
  hour12: false,
});

const DAY_INDEX = {
  Sun: 0,
  Mon: 1,
  Tue: 2,
  Wed: 3,
  Thu: 4,
  Fri: 5,
  Sat: 6,
};

const DAY_NAMES = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

export function getIstDayKey(date = new Date()) {
  return istFormatter.format(date);
}

export function getIstHour(date = new Date()) {
  const hour = Number(istHourFormatter.format(date));
  return hour === 24 ? 0 : hour;
}

export function getIstDayRange(dayKey) {
  // IST is UTC+05:30
  const start = new Date(`${dayKey}T00:00:00.000+05:30`);
  const end = new Date(`${dayKey}T23:59:59.999+05:30`);
  return { start, end };
}

function parseTimeToMinutes(hhmm, fallback = 0) {
  if (typeof hhmm !== 'string' || !/^\d{2}:\d{2}$/.test(hhmm)) return fallback;
  const [h, m] = hhmm.split(':').map(Number);
  if (h < 0 || h > 23 || m < 0 || m > 59) return fallback;
  return h * 60 + m;
}

export function formatTime12h(hhmm) {
  if (typeof hhmm !== 'string' || !/^\d{2}:\d{2}$/.test(hhmm)) return hhmm || '';
  const [hRaw, m] = hhmm.split(':').map(Number);
  const period = hRaw >= 12 ? 'PM' : 'AM';
  const h12 = hRaw % 12 === 0 ? 12 : hRaw % 12;
  return `${h12}:${String(m).padStart(2, '0')} ${period}`;
}

export function getIstWeekdayAndMinutes(date = new Date()) {
  const parts = istTimePartsFormatter.formatToParts(date);
  const weekdayStr = parts.find((p) => p.type === 'weekday')?.value || 'Sun';
  let hour = Number(parts.find((p) => p.type === 'hour')?.value || 0);
  if (hour === 24) hour = 0;
  const minute = Number(parts.find((p) => p.type === 'minute')?.value || 0);
  return {
    dayIndex: DAY_INDEX[weekdayStr] ?? 0,
    minutes: hour * 60 + minute,
  };
}

export function findNextOpenLabel(vendor, now = new Date()) {
  const openDays = Array.isArray(vendor.openDays) ? vendor.openDays : [];
  if (openDays.length === 0) return null;

  const openTime = vendor.openTime || '09:00';
  const openMin = parseTimeToMinutes(openTime, 9 * 60);
  const { dayIndex, minutes } = getIstWeekdayAndMinutes(now);
  const formattedTime = formatTime12h(openTime);

  for (let offset = 0; offset < 7; offset += 1) {
    const candidateDay = (dayIndex + offset) % 7;
    if (!openDays.includes(candidateDay)) continue;
    if (offset === 0 && minutes >= openMin) continue;

    if (offset === 0) return `Today at ${formattedTime}`;
    if (offset === 1) return `Tomorrow at ${formattedTime}`;
    return `${DAY_NAMES[candidateDay]} at ${formattedTime}`;
  }

  // Fallback if only open day is today and openTime already passed
  if (openDays.includes(dayIndex)) {
    return `${DAY_NAMES[dayIndex]} at ${formattedTime}`;
  }
  return null;
}

export function isWithinSchedule(vendor, now = new Date()) {
  const openDays = Array.isArray(vendor.openDays)
    ? vendor.openDays
    : [0, 1, 2, 3, 4, 5, 6];
  if (openDays.length === 0) return false;

  const openMin = parseTimeToMinutes(vendor.openTime || '09:00', 9 * 60);
  const closeMin = parseTimeToMinutes(vendor.closeTime || '21:00', 21 * 60);
  const { dayIndex, minutes } = getIstWeekdayAndMinutes(now);

  if (openMin === closeMin) {
    return openDays.includes(dayIndex);
  }

  // Normal daytime window (e.g. 09:00 -> 21:00)
  if (openMin < closeMin) {
    return openDays.includes(dayIndex) && minutes >= openMin && minutes < closeMin;
  }

  // Overnight window (e.g. 18:00 -> 02:00 next day)
  const prevDay = (dayIndex + 6) % 7;
  return (
    (openDays.includes(dayIndex) && minutes >= openMin) ||
    (openDays.includes(prevDay) && minutes < closeMin)
  );
}

export function getCurrentWindowEnd(vendor, now = new Date()) {
  if (!isWithinSchedule(vendor, now)) return null;

  const openMin = parseTimeToMinutes(vendor.openTime || '09:00', 9 * 60);
  const closeMin = parseTimeToMinutes(vendor.closeTime || '21:00', 21 * 60);
  const { minutes } = getIstWeekdayAndMinutes(now);

  // Minutes remaining until the current open window ends
  let minsUntilEnd;
  if (openMin === closeMin) {
    minsUntilEnd = 24 * 60 - minutes;
  } else if (openMin < closeMin) {
    minsUntilEnd = closeMin - minutes;
  } else {
    // Overnight window: either before midnight or after midnight
    minsUntilEnd = minutes >= openMin ? 24 * 60 - minutes + closeMin : closeMin - minutes;
  }

  return new Date(now.getTime() + minsUntilEnd * 60_000);
}

export function isManualCloseActive(vendor, now = new Date()) {
  if (!vendor?.manualCloseUntil) return false;
  const until = new Date(vendor.manualCloseUntil);
  return !Number.isNaN(until.getTime()) && now < until;
}

export function getShopAvailability(vendor, now = new Date()) {
  const scheduleEnabled = Boolean(vendor.scheduleEnabled);
  const openDays = Array.isArray(vendor.openDays)
    ? vendor.openDays
    : [0, 1, 2, 3, 4, 5, 6];
  const openTime = vendor.openTime || '09:00';
  const closeTime = vendor.closeTime || '21:00';

  if (scheduleEnabled) {
    const manualClosed = !vendor.isOpen && isManualCloseActive(vendor, now);
    const withinSchedule = isWithinSchedule(vendor, now);
    const isOpenNow = manualClosed ? false : withinSchedule;
    return {
      isOpenNow,
      isScheduledClosed: !isOpenNow,
      isManualCloseOverride: manualClosed,
      nextOpenLabel: isOpenNow ? null : findNextOpenLabel(vendor, now),
      openTime,
      closeTime,
      openDays,
      scheduleEnabled,
    };
  }

  return {
    isOpenNow: Boolean(vendor.isOpen),
    isScheduledClosed: false,
    isManualCloseOverride: false,
    nextOpenLabel: null,
    openTime,
    closeTime,
    openDays,
    scheduleEnabled,
  };
}
