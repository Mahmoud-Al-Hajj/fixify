// Route params are whatever the URL says, so each is checked before a screen
// gets it. Null when missing or malformed.
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const POSITIVE_INT = /^[1-9]\d*$/;

export function uuidParam(value: string | undefined): string | null {
  return value !== undefined && UUID.test(value) ? value : null;
}

export function positiveIntParam(value: string | undefined): number | null {
  return value !== undefined && POSITIVE_INT.test(value) ? Number(value) : null;
}
