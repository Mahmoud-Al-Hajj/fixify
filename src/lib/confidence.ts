import { CONFIDENCE, type Confidence } from '@/lib/enums';
import { ACTIVE, COMPLETED, ENDED, type Tone } from '@/lib/jobStatus';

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
const CONFIDENCE_TONES: Record<Confidence, Tone> = {
  [CONFIDENCE.HIGH]: ACTIVE,
  [CONFIDENCE.MEDIUM]: COMPLETED,
  [CONFIDENCE.LOW]: ENDED,
};

export function confidenceTone(confidence: Confidence): Tone {
  return CONFIDENCE_TONES[confidence];
}
