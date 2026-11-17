import type { ProviderSummary } from '@/api/providers';
import { isOnDate } from '@/lib/dateTime';

// The provider's own line while they aren't accepting new jobs: the home's
// notice, the follow-up form and a new time.
export const NOT_ACCEPTING_MESSAGE = "Not accepting new jobs. Customers can't book you right now.";

// The search card's "Available today": the provider's earliest free slot
// falls on the phone's date. The server only offers slots from now on.
export function isAvailableToday(earliestSlot: string | null, now: Date = new Date()): boolean {
  return earliestSlot !== null && isOnDate(earliestSlot, now);
}

function experience(years: number): string {
  if (years === 0) return 'Less than 1 year experience';
  return `${years} ${years === 1 ? 'year' : 'years'} experience`;
}

function counted(count: number, one: string, many: string): string {
  return `${count} ${count === 1 ? one : many}`;
}

// The provider home's line under their name: "Today: 2 visits · 1 request to
// answer". The requests part is left out at zero; with neither, "No visits
// today".
export function todaySummary(visits: number, toAnswer: number): string {
  if (visits === 0 && toAnswer === 0) return 'No visits today';
  const parts = [visits === 0 ? 'no visits' : counted(visits, 'visit', 'visits')];
  if (toAnswer > 0) parts.push(`${counted(toAnswer, 'request', 'requests')} to answer`);
  return `Today: ${parts.join(' · ')}`;
}

// "Metn · 8 years experience", leaving out what the provider hasn't set.
export function providerDetails({
  area,
  yearsExperience,
}: Pick<ProviderSummary, 'area' | 'yearsExperience'>): string | null {
  const parts = [area, yearsExperience === null ? null : experience(yearsExperience)];
  const set = parts.filter((part): part is string => part !== null);
  return set.length > 0 ? set.join(' · ') : null;
}
