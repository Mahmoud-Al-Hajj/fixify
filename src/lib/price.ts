// A price as the server sends it: DECIMAL(10,2) as a string, so up to eight
// whole digits and always two decimals (fixify-server schema.sql requests.price). It stays
// a string; nothing here parses it into a number.
const PRICE = /^(\d{1,8})\.(\d{2})$/;

export function isPrice(value: string): boolean {
  return PRICE.test(value);
}

// "0.00": a free job, such as a return visit done for nothing.
export function isFree(value: string): boolean {
  const match = PRICE.exec(value);
  return match !== null && /^0+$/.test(match[1]) && match[2] === '00';
}

// A price as a provider types it, the server's rule for a quote: up to eight
// whole digits, at most two decimals, and more than zero
// (fixify-server src/routes/requests.schema.ts PRICE). Checked as text, so
// the price is still never parsed into a number.
const QUOTE_PRICE = /^\d{1,8}(\.\d{1,2})?$/;

export function quotePriceProblem(text: string): string | undefined {
  const price = text.trim();
  if (!price) return 'Enter a price';
  if (!QUOTE_PRICE.test(price)) return 'Enter a price like 40 or 40.50';
  if (!/[1-9]/.test(price)) return 'The price must be more than 0';
  return undefined;
}

// A part's estimated price as typed: optional, and unlike a quote it may be
// zero (fixify-server src/routes/requests.schema.ts saveRequestItemsSchema).
export function partPriceProblem(text: string): string | undefined {
  const price = text.trim();
  return price === '' || QUOTE_PRICE.test(price) ? undefined : 'Enter a price like 40 or 40.50';
}

// A callout rate as typed: blank means no rate, and a rate must be more than
// zero. Stricter than the server, which accepts 0
// (fixify-server src/routes/providers.schema.ts replaceOwnCategoriesSchema):
// "from $0.00" says nothing. A 0 rate set outside the app reads "from Free",
// left as is (Mahmoud, 2026-11-30).
export function ratePriceProblem(text: string): string | undefined {
  return text.trim() === '' ? undefined : quotePriceProblem(text);
}

// A typed quote price or a server price as whole cents, from the digits
// alone (never a float): "40.5" -> 4050. Null for anything else.
function toCents(text: string): number | null {
  const match = /^(\d{1,8})(?:\.(\d{1,2}))?$/.exec(text.trim());
  if (!match) return null;
  return Number(match[1]) * 100 + Number((match[2] ?? '').padEnd(2, '0'));
}

// Whether a typed price is strictly below a return visit's cap (the
// original's price): fixify-server src/libraries/quote-rules.ts
// assertReturnVisitPrice. False when either isn't a price.
export function isBelowPrice(typed: string, cap: string): boolean {
  const a = toCents(typed);
  const b = toCents(cap);
  return a !== null && b !== null && a < b;
}

// A lower price on a return visit, as typed: a quote price, more than 0 (Free
// is its own choice), and below the cap.
export function returnPriceProblem(text: string, cap: string): string | undefined {
  const problem = quotePriceProblem(text);
  if (problem !== undefined) return problem;
  return isBelowPrice(text, cap) ? undefined : `Enter less than ${formatPrice(cap)}`;
}

// The one place a price becomes display text: "1250.00" -> "$1,250.00", and
// "0.00" -> "Free" (a free return visit). A caller whose sentence reads wrong
// with "Free" checks isFree and words it itself.
export function formatPrice(value: string): string {
  const match = PRICE.exec(value);
  if (!match) {
    throw new Error(`Not a price: "${value}"`);
  }
  if (isFree(value)) return 'Free';
  const [, whole, cents] = match;
  return `$${whole.replace(/\B(?=(\d{3})+(?!\d))/g, ',')}.${cents}`;
}
