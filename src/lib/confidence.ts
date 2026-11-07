import { CONFIDENCE, type Confidence } from '@/lib/enums';
import type { ColorPath } from '@/theme/types';

// How sure the AI is, in words: shown with every diagnosis, never hidden.
const CONFIDENCE_LABELS: Record<Confidence, string> = {
  [CONFIDENCE.LOW]: 'Low',
  [CONFIDENCE.MEDIUM]: 'Medium',
  [CONFIDENCE.HIGH]: 'High',
};

export function confidenceLabel(confidence: Confidence): string {
  return CONFIDENCE_LABELS[confidence];
}

// The diagnosis card's confidence band: the job status bands' tones (green,
// blue, gray), from sure to unsure.
const CONFIDENCE_TONES: Record<Confidence, { color: ColorPath; background: ColorPath }> = {
  [CONFIDENCE.HIGH]: { color: 'secondary.ink', background: 'secondary.tint' },
  [CONFIDENCE.MEDIUM]: { color: 'primary.default', background: 'primary.tint' },
  [CONFIDENCE.LOW]: { color: 'textMuted.default', background: 'surface.subtle' },
};

export function confidenceTone(confidence: Confidence): {
  color: ColorPath;
  background: ColorPath;
} {
  return CONFIDENCE_TONES[confidence];
}
