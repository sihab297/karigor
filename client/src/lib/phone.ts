const BANGLA_DIGITS = '০১২৩৪৫৬৭৮৯';

// the same tidy-up the server does: "+880 1712-345678" or Bangla digits -> "01712345678"
export function normalizeBdPhone(input: string): string {
  const asciiDigits = input.replace(/[০-৯]/g, (digit) => String(BANGLA_DIGITS.indexOf(digit)));
  const compact = asciiDigits.replace(/[\s\-()]/g, '');
  return compact.replace(/^\+?88(?=01)/, '');
}
