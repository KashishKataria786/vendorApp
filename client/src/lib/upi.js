export function buildUpiParams({ upiId, stallName, amount, tokenNumber }) {
  return new URLSearchParams({
    pa: upiId,
    pn: stallName,
    am: String(amount),
    cu: 'INR',
    tn: `Token ${tokenNumber}`,
  });
}

export function buildUpiLink({ upiId, stallName, amount, total, tokenNumber }) {
  const value = amount ?? total ?? 0;
  const params = buildUpiParams({ upiId, stallName, amount: value, tokenNumber });
  return `upi://pay?${params.toString()}`;
}

export const UPI_APPS = [
  {
    id: 'gpay',
    name: 'Google Pay',
    scheme: 'tez://upi/pay',
    accent: '#1A73E8',
    short: 'GPay',
  },
  {
    id: 'phonepe',
    name: 'PhonePe',
    scheme: 'phonepe://pay',
    accent: '#5F259F',
    short: 'PhonePe',
  },
  {
    id: 'paytm',
    name: 'Paytm',
    scheme: 'paytmmp://upi/pay',
    accent: '#00BAF2',
    short: 'Paytm',
  },
  {
    id: 'cred',
    name: 'CRED UPI',
    scheme: 'credpay://upi/pay',
    accent: '#111111',
    short: 'CRED',
  },
];

export function buildUpiAppLink(app, { upiId, stallName, amount, total, tokenNumber }) {
  const value = amount ?? total ?? 0;
  const params = buildUpiParams({ upiId, stallName, amount: value, tokenNumber });
  return `${app.scheme}?${params.toString()}`;
}
