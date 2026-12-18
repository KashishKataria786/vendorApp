export function buildUpiLink({ upiId, stallName, amount, tokenNumber }) {
  const params = new URLSearchParams({
    pa: upiId,
    pn: stallName,
    am: String(amount),
    cu: 'INR',
    tn: `Token ${tokenNumber}`,
  });
  return `upi://pay?${params.toString()}`;
}
