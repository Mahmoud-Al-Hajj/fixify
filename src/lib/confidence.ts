import { CONFIDENCE, type Confidence } from '@/lib/enums';

// How sure the AI is, in words: shown with every diagnosis, never hidden.
const CONFIDENCE_LABELS: Record<Confidence, string> = {
  [CONFIDENCE.LOW]: 'Low',
  [CONFIDENCE.MEDIUM]: 'Medium',
  [CONFIDENCE.HIGH]: 'High',
};

export function confidenceLabel(confidence: Confidence): string {
  return CONFIDENCE_LABELS[confidence];
}

// What the customer can do about each level (PAIR: a categorical confidence
// says what action to take), while they can still diagnose again; once they
// can't, the provider is the one who checks.
const GUIDANCE_WITH_RETRY: Record<Confidence, string> = {
  [CONFIDENCE.HIGH]: 'Fairly sure, from what you sent.',
  [CONFIDENCE.MEDIUM]: 'A likely cause. A close-up photo could make it clearer.',
  [CONFIDENCE.LOW]: 'Not sure yet. Add a close-up or more detail, then diagnose again.',
};

const GUIDANCE_WITHOUT_RETRY: Record<Confidence, string> = {
  [CONFIDENCE.HIGH]: 'Fairly sure, from what you sent.',
  [CONFIDENCE.MEDIUM]: 'A likely cause. Your provider checks it on site.',
  [CONFIDENCE.LOW]: 'Not sure. Your provider checks it on site.',
};

export function confidenceGuidance(confidence: Confidence, canRetry: boolean): string {
  return (canRetry ? GUIDANCE_WITH_RETRY : GUIDANCE_WITHOUT_RETRY)[confidence];
}
