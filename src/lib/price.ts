// A price as the server sends it: DECIMAL(10,2) as a string, so up to eight
// whole digits and always two decimals (fixify-server schema.sql:54). It stays
// a string; nothing here parses it into a number.
const PRICE = /^(\d{1,8})\.(\d{2})$/;

export function isPrice(value: string): boolean {
  return PRICE.test(value);
}

// The one place a price becomes display text: "1250.00" -> "$1,250.00".
export function formatPrice(value: string): string {
  const match = PRICE.exec(value);
  if (!match) {
    throw new Error(`Not a price: "${value}"`);
  }
  const [, whole, cents] = match;
  return `$${whole.replace(/\B(?=(\d{3})+(?!\d))/g, ',')}.${cents}`;
}
