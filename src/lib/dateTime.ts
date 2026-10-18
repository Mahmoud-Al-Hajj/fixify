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

// "Tue 20 Oct, 9:00" in the device's locale (or `locale`). The Date carries
// the Beirut digits in its UTC fields and the formatter reads them back in
// UTC, so the device's zone never shifts the time.
export function formatSlotStart(value: string, locale?: string): string {
  const { year, month, day, hour, minute } = parseWallClock(value);
  return new Intl.DateTimeFormat(locale, {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    hour: 'numeric',
    minute: '2-digit',
    timeZone: 'UTC',
  }).format(new Date(Date.UTC(year, month - 1, day, hour, minute)));
}
