import { expect, test } from '@jest/globals';

import { confidenceGuidance, confidenceLabel } from './confidence';
import { CONFIDENCE } from './enums';

test('every level has a label', () => {
  expect(confidenceLabel(CONFIDENCE.LOW)).toBe('Low');
  expect(confidenceLabel(CONFIDENCE.HIGH)).toBe('High');
});

test('a low read asks for more while the customer can diagnose again', () => {
  expect(confidenceGuidance(CONFIDENCE.LOW, true)).toBe(
    'Not sure yet. Add a close-up or more detail, then diagnose again.',
  );
});

test('with no attempt left, low and medium hand over to the provider', () => {
  expect(confidenceGuidance(CONFIDENCE.LOW, false)).toBe(
    'Not sure. Your provider checks it on site.',
  );
  expect(confidenceGuidance(CONFIDENCE.MEDIUM, false)).toBe(
    'A likely cause. Your provider checks it on site.',
  );
});

test('high reads the same either way', () => {
  expect(confidenceGuidance(CONFIDENCE.HIGH, true)).toBe(
    confidenceGuidance(CONFIDENCE.HIGH, false),
  );
});
