import type { IntakeDiagnosis } from '@/api/intake';
import { MAX_OBSERVATIONS } from '@/lib/diagnosis';

export const SHARE_DISCLAIMER = 'AI suggestion, not an inspection';
export const NO_TRADE_LINE = 'Trade not decided';

// The diagnosis as plain text, shared when the card can't be sent as an image:
// the title, the trade, what the AI noticed and the disclaimer.
export function shareText(diagnosis: IntakeDiagnosis): string {
  const trade = diagnosis.category === null ? NO_TRADE_LINE : `Trade: ${diagnosis.category}`;
  const observations = diagnosis.observations
    .slice(0, MAX_OBSERVATIONS)
    .map((observation) => `• ${observation}`);
  return [diagnosis.title, trade, ...observations, SHARE_DISCLAIMER].join('\n');
}
