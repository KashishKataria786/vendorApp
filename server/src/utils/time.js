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
