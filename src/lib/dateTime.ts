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
