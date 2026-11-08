import type { ProviderSummary } from '@/api/providers';

function experience(years: number): string {
  if (years === 0) return 'Less than 1 year experience';
  return `${years} ${years === 1 ? 'year' : 'years'} experience`;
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
