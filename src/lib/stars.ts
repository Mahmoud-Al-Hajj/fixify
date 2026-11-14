export type StarFill = 'full' | 'half' | 'empty';

export const STAR_COUNT = 5;

// One decimal, as every rating is shown: 4 → "4.0".
export function formatRating(average: number): string {
  return average.toFixed(1);
}

// The average to show, or null while there are no reviews to back one.
export function ratedAverage(rating: { average: number | null; count: number }): number | null {
  return rating.count > 0 ? rating.average : null;
}

// Five stars for a 0–5 rating, to the nearest half: 4.3 → 4½, 4.8 → 5.
// Out-of-range values are clamped.
export function starFills(value: number): StarFill[] {
  const halves = Math.round(Math.min(Math.max(value, 0), STAR_COUNT) * 2);
  return Array.from({ length: STAR_COUNT }, (_, index) => {
    const remaining = halves - index * 2;
    if (remaining >= 2) return 'full';
    if (remaining === 1) return 'half';
    return 'empty';
  });
}
