import { expect, test } from '@jest/globals';

import { confidenceAsk, confidenceLabel, confidenceLine } from './confidence';
import { CONFIDENCE } from './enums';

test('every level has a label', () => {
  expect(confidenceLabel(CONFIDENCE.LOW)).toBe('Low');
  expect(confidenceLabel(CONFIDENCE.HIGH)).toBe('High');
});

test('while the customer can diagnose again, the line only says how sure', () => {
  expect(confidenceLine(CONFIDENCE.LOW, true)).toBe('Low confidence: not sure yet.');
  expect(confidenceLine(CONFIDENCE.MEDIUM, true)).toBe('Medium confidence: a likely cause.');
});

test('with no attempt left, low and medium hand over to the provider', () => {
  expect(confidenceLine(CONFIDENCE.LOW, false)).toBe(
    'Low confidence. Your provider checks it on site.',
  );
  expect(confidenceLine(CONFIDENCE.MEDIUM, false)).toBe(
    'Medium confidence: a likely cause. Your provider checks it on site.',
  );
});

test('high reads the same either way', () => {
  expect(confidenceLine(CONFIDENCE.HIGH, true)).toBe(confidenceLine(CONFIDENCE.HIGH, false));
});

test('the AI asks for more on a medium or low read while it can diagnose again', () => {
  expect(confidenceAsk(CONFIDENCE.MEDIUM, true)).toBe(
    'A close-up of the problem could make me surer. Can you send one?',
  );
  expect(confidenceAsk(CONFIDENCE.LOW, true)).toBe(
    "I'm not sure yet. Can you send a close-up or tell me more? Then I'll diagnose again.",
  );
});

test('the AI asks nothing when it is sure or out of attempts', () => {
  expect(confidenceAsk(CONFIDENCE.HIGH, true)).toBeNull();
  expect(confidenceAsk(CONFIDENCE.LOW, false)).toBeNull();
  expect(confidenceAsk(CONFIDENCE.MEDIUM, false)).toBeNull();
});
