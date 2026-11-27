// Every time from the server is a Beirut wall-clock time with no offset,
// "YYYY-MM-DDTHH:mm:ss.SSS" (fixify-server CLAUDE.md "Time handling"). It is
// never parsed with new Date(string), which applies the device's zone, and
// never converted with toISOString.
const WALL_CLOCK = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2}):(\d{2})\.(\d{3})$/;

export interface WallClock {
  year: number;
  month: number;
  day: number;
  hour: number;
  minute: number;
}

function matchWallClock(value: string): WallClock | null {
  const match = WALL_CLOCK.exec(value);
  if (!match) return null;
  const [year, month, day, hour, minute, second] = match.slice(1, 7).map(Number);
  // Date.UTC rolls an impossible date over ("02-30" becomes March 2); reading
  // the fields back catches it.
  const date = new Date(Date.UTC(year, month - 1, day, hour, minute, second));
  if (
    date.getUTCFullYear() !== year ||
    date.getUTCMonth() !== month - 1 ||
    date.getUTCDate() !== day ||
    date.getUTCHours() !== hour ||
    date.getUTCMinutes() !== minute ||
    date.getUTCSeconds() !== second
  ) {
    return null;
  }
  return { year, month, day, hour, minute };
}

export function isWallClock(value: string): boolean {
  return matchWallClock(value) !== null;
}

export function parseWallClock(value: string): WallClock {
  const wallClock = matchWallClock(value);
  if (!wallClock) {
    throw new Error(`Not a wall-clock time: "${value}"`);
  }
  return wallClock;
}

// Whether a wall-clock time falls on `day`'s date as the phone reads it.
// Only the date digits are compared; nothing is converted.
export function isOnDate(value: string, day: Date): boolean {
  const { year, month, day: date } = parseWallClock(value);
  return year === day.getFullYear() && month === day.getMonth() + 1 && date === day.getDate();
}

export const BEIRUT_TIME_ZONE = 'Asia/Beirut';

// How far Beirut's clock is ahead of UTC at `instant`, in milliseconds,
// read through Intl so the rules (DST included) come from the zone data.
function beirutOffsetMs(instant: number): number {
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone: BEIRUT_TIME_ZONE,
    hourCycle: 'h23',
    year: 'numeric',
    month: 'numeric',
    day: 'numeric',
    hour: 'numeric',
    minute: 'numeric',
    second: 'numeric',
  }).formatToParts(new Date(instant));
  const field = (type: Intl.DateTimeFormatPartTypes) =>
    Number(parts.find((part) => part.type === type)?.value);
  const asUtc = Date.UTC(
    field('year'),
    field('month') - 1,
    field('day'),
    field('hour'),
    field('minute'),
    field('second'),
  );
  if (Number.isNaN(asUtc)) {
    throw new Error(`No ${BEIRUT_TIME_ZONE} time for ${instant}`);
  }
  return asUtc - Math.floor(instant / 1000) * 1000;
}

// The one conversion out of wall-clock time (docs/decisions.md, "Times"):
// the instant a Beirut wall-clock time names, for the phone's calendar app,
// which takes instants. The offset is read twice so a time near a DST switch
// gets the offset in force at that time, not at the first guess.
export function wallClockToInstant(value: string): Date {
  const { year, month, day, hour, minute } = parseWallClock(value);
  const asUtc = Date.UTC(year, month - 1, day, hour, minute);
  const guess = asUtc - beirutOffsetMs(asUtc);
  return new Date(asUtc - beirutOffsetMs(guess));
}

// Whether a wall-clock time is at or before `now` (the phone's clock): only
// for what a screen says ahead of the server, which decides for itself.
// With `afterMinutes`, whether that many minutes past it have gone by.
export function hasPassed(value: string, now: Date, afterMinutes = 0): boolean {
  return wallClockToInstant(value).getTime() + afterMinutes * 60_000 <= now.getTime();
}

// "Tue 20 Oct, 9:00" in the device's locale (or `locale`). The Date carries
// the Beirut digits in its UTC fields and the formatter reads them back in
// UTC, so the device's zone never shifts the time.
export function formatSlotStart(value: string, locale?: string): string {
  return formatWallClock(
    value,
    { weekday: 'short', day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' },
    locale,
  );
}

// Every formatter here: the wall-clock digits go into the Date's UTC fields
// and are read back in UTC.
function formatWallClock(
  value: string,
  options: Intl.DateTimeFormatOptions,
  locale: string | undefined,
): string {
  const { year, month, day, hour, minute } = parseWallClock(value);
  return new Intl.DateTimeFormat(locale, { ...options, timeZone: 'UTC' }).format(
    new Date(Date.UTC(year, month - 1, day, hour, minute)),
  );
}

// "Sun 18 Oct": a day heading over its slots.
export function formatDay(value: string, locale?: string): string {
  return formatWallClock(value, { weekday: 'short', day: 'numeric', month: 'short' }, locale);
}

// "Wed": the top line of a day tile.
export function formatWeekdayShort(value: string, locale?: string): string {
  return formatWallClock(value, { weekday: 'short' }, locale);
}

// "11": the day of the month, under its weekday.
export function formatDayOfMonth(value: string, locale?: string): string {
  return formatWallClock(value, { day: 'numeric' }, locale);
}

// "14:00" or "2:00 PM", as the locale writes a time.
export function formatTime(value: string, locale?: string): string {
  return formatWallClock(value, { hour: 'numeric', minute: '2-digit' }, locale);
}

// "Sun 18 Oct at 14:00": one moment in a sentence or a spoken label.
export function formatDayAtTime(value: string, locale?: string): string {
  return `${formatDay(value, locale)} at ${formatTime(value, locale)}`;
}

// "14:00 – 15:30": a visit or a slot, as the locale writes a time.
export function formatTimeRange(start: string, end: string, locale?: string): string {
  return `${formatTime(start, locale)} – ${formatTime(end, locale)}`;
}

// "18 Oct 2026": when a review was written.
export function formatDate(value: string, locale?: string): string {
  return formatWallClock(value, { day: 'numeric', month: 'short', year: 'numeric' }, locale);
}

const DAY_MS = 24 * 60 * 60 * 1000;

// A day heading over a feed: "Today", "Yesterday", the weekday within the
// week ("Wednesday"), else "Sun 18 Oct", or "18 Oct 2025" in another year.
// `today` is the phone's own date; only the date digits are compared.
export function dayHeading(value: string, today: Date, locale?: string): string {
  const { year, month, day } = parseWallClock(value);
  const daysAgo =
    (Date.UTC(today.getFullYear(), today.getMonth(), today.getDate()) -
      Date.UTC(year, month - 1, day)) /
    DAY_MS;
  if (daysAgo === 0) return 'Today';
  if (daysAgo === 1) return 'Yesterday';
  if (daysAgo > 1 && daysAgo < 7) return formatWallClock(value, { weekday: 'long' }, locale);
  return year === today.getFullYear() ? formatDay(value, locale) : formatDate(value, locale);
}

// Whole minutes from `start` to `end` on the wall clock, as the server measures
// a visit's length (fixify-server src/libraries/visits.ts endAfterMove): digits only,
// so a DST switch between them changes nothing.
export function minutesBetween(start: string, end: string): number {
  const toUtcMs = (value: string) => {
    const { year, month, day, hour, minute } = parseWallClock(value);
    return Date.UTC(year, month - 1, day, hour, minute);
  };
  return Math.round((toUtcMs(end) - toUtcMs(start)) / 60_000);
}

// "45 minutes", "1 hour", "1 hour 30 minutes", "2 hours": a job's length.
export function formatDuration(minutes: number): string {
  const hours = Math.floor(minutes / 60);
  const rest = minutes % 60;
  const parts = [
    hours > 0 ? `${hours} ${hours === 1 ? 'hour' : 'hours'}` : null,
    rest > 0 || hours === 0 ? `${rest} ${rest === 1 ? 'minute' : 'minutes'}` : null,
  ];
  return parts.filter((part) => part !== null).join(' ');
}
