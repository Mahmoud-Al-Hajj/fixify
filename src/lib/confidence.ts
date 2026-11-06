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
