/** Writes prices, which the backend gives in minor units (paise, cents). */

const CURRENCY_SYMBOLS = { INR: "₹", USD: "$", EUR: "€", GBP: "£" };

export function formatPrice(priceMinor, currency) {
  const major = priceMinor / 100;
  const symbol = CURRENCY_SYMBOLS[currency] || `${currency} `;
  // A discounted price is often not a whole amount; show it to the paisa
  // (₹799.20, not ₹799.2) and leave whole amounts bare.
  const digits = Number.isInteger(major) ? 0 : 2;
  return `${symbol}${major.toLocaleString(undefined, { minimumFractionDigits: digits, maximumFractionDigits: digits })}`;
}

/** "₹999 a month" or "₹2,700 every 3 months", for use inside a sentence. */
export function recurringPrice({ amount, currency, interval, intervalCount }) {
  const unit = interval.toLowerCase();
  const price = formatPrice(amount, currency);
  return intervalCount === 1 ? `${price} a ${unit}` : `${price} every ${intervalCount} ${unit}s`;
}
