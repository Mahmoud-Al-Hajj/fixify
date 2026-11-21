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

// The confidence in words under the diagnosis's title. While the customer can
// still diagnose again, what to do about it is the AI's ask (below); once
// they can't, the provider is the one who checks (PAIR: a categorical
// confidence says what action to take).
const LINE_WITH_RETRY: Record<Confidence, string> = {
  [CONFIDENCE.HIGH]: 'High confidence, from what you sent.',
  [CONFIDENCE.MEDIUM]: 'Medium confidence: a likely cause.',
  [CONFIDENCE.LOW]: 'Low confidence: not sure yet.',
};

const LINE_WITHOUT_RETRY: Record<Confidence, string> = {
  [CONFIDENCE.HIGH]: 'High confidence, from what you sent.',
  [CONFIDENCE.MEDIUM]: 'Medium confidence: a likely cause. Your provider checks it on site.',
  [CONFIDENCE.LOW]: 'Low confidence. Your provider checks it on site.',
};

export function confidenceLine(confidence: Confidence, canRetry: boolean): string {
  return (canRetry ? LINE_WITH_RETRY : LINE_WITHOUT_RETRY)[confidence];
}

// After a medium or low read, the AI asks for what would sharpen it, in its
// own voice under the card; null when it is sure or can't diagnose again.
const ASKS: Partial<Record<Confidence, string>> = {
  [CONFIDENCE.MEDIUM]: 'A close-up of the problem could make me surer. Can you send one?',
  [CONFIDENCE.LOW]:
    "I'm not sure yet. Can you send a close-up or tell me more? Then I'll diagnose again.",
};

export function confidenceAsk(confidence: Confidence, canRetry: boolean): string | null {
  return canRetry ? (ASKS[confidence] ?? null) : null;
}
