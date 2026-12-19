/**
 * Formats integer paise into Indian Rupee display format (e.g., 90000 -> "₹900.00").
 * Uses pure integer division/modulo so there are zero floating-point rounding bugs.
 */
export function formatPaiseToRupees(paise) {
  if (typeof paise !== 'number' || !Number.isInteger(paise)) {
    return '₹0.00';
  }
  const isNegative = paise < 0;
  const absPaise = Math.abs(paise);
  const rupees = Math.floor(absPaise / 100);
  const remPaise = String(absPaise % 100).padStart(2, '0');
  const formattedRupees = rupees.toLocaleString('en-IN');
  return `${isNegative ? '-' : ''}₹${formattedRupees}.${remPaise}`;
}

/**
 * Safely parses a rupee input string (e.g., "900", "100.5", "100.50") into integer paise.
 * Avoids parseFloat(val) * 100 floating-point errors like 19.99 * 100 = 1998.9999999999998.
 * Returns null if the input is invalid.
 */
export function parseRupeesToPaise(input) {
  if (typeof input !== 'string') {
    input = String(input ?? '');
  }
  const trimmed = input.trim();
  if (!/^\d+(\.\d{1,2})?$/.test(trimmed)) {
    return null;
  }
  const [rupeePart, paisePart = ''] = trimmed.split('.');
  const rupees = Number(rupeePart);
  const paise = Number(paisePart.padEnd(2, '0'));
  const total = rupees * 100 + paise;
  return Number.isSafeInteger(total) ? total : null;
}
