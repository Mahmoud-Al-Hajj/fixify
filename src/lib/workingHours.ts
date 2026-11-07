import type { WeeklyHours } from '@/api/providers';

// A provider's weekly hours as the app edits them: one window for every day
// they work, picked in 30-minute steps from 06:00 to 22:00. Times are the
// server's "HH:MM" strings, so they compare as text.

export const HALF_HOURS: readonly string[] = Array.from({ length: 33 }, (_, i) => {
  const minutes = 6 * 60 + i * 30;
  return `${String(Math.floor(minutes / 60)).padStart(2, '0')}:${minutes % 60 === 0 ? '00' : '30'}`;
});

// The week from Monday, as it reads in Lebanon; weekday 0 is Sunday
// (fixify-server src/libraries/slot-rules.ts:29).
export const WEEKDAYS: readonly { weekday: number; label: string }[] = [
  { weekday: 1, label: 'Mon' },
  { weekday: 2, label: 'Tue' },
  { weekday: 3, label: 'Wed' },
  { weekday: 4, label: 'Thu' },
  { weekday: 5, label: 'Fri' },
  { weekday: 6, label: 'Sat' },
  { weekday: 0, label: 'Sun' },
];

// "09:30" → "9:30".
export function timeLabel(time: string): string {
  return time.replace(/^0/, '');
}

// One window a day, the same on every day: what the app's form can show.
export function isOneWindowEveryDay(hours: readonly WeeklyHours[]): boolean {
  const [first] = hours;
  return (
    new Set(hours.map((h) => h.weekday)).size === hours.length &&
    hours.every((h) => h.startTime === first.startTime && h.endTime === first.endTime)
  );
}

// "Mon–Fri", or "Mon, Wed, Sat" when the days aren't in a row.
function daysLabel(weekdays: ReadonlySet<number>): string {
  const indexes = WEEKDAYS.flatMap((day, i) => (weekdays.has(day.weekday) ? [i] : []));
  const inARow = indexes.every((index, i) => i === 0 || index === indexes[i - 1] + 1);
  if (indexes.length > 2 && inARow) {
    return `${WEEKDAYS[indexes[0]].label}–${WEEKDAYS[indexes.at(-1)!].label}`;
  }
  return indexes.map((index) => WEEKDAYS[index].label).join(', ');
}

// One line for the provider home: "Mon–Fri, 9:00–17:00".
export function hoursSummary(hours: readonly WeeklyHours[]): string {
  if (hours.length === 0) return "Not set: customers can't book you";
  if (!isOneWindowEveryDay(hours)) return 'Different hours by day';
  const { startTime, endTime } = hours[0];
  const days = daysLabel(new Set(hours.map((h) => h.weekday)));
  return `${days}, ${timeLabel(startTime)}–${timeLabel(endTime)}`;
}
