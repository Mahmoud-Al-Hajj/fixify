import { expect, test } from '@jest/globals';

import { formatClipLength, readingLine, spokenClipLength } from './intakeText';

test.each([
  [1, 0, 'Reading your message'],
  [1, 1, 'Reading your message and 1 photo'],
  [2, 3, 'Reading your 2 messages and 3 photos'],
  [3, 0, 'Reading your 3 messages'],
])('%i messages and %i photos read as "%s"', (messages, photos, line) => {
  expect(readingLine(messages, photos)).toBe(line);
});

test.each([
  [0, '0:00'],
  [7, '0:07'],
  [42.9, '0:42'],
  [60, '1:00'],
  [-1, '0:00'],
])('%d seconds reads as "%s"', (seconds, label) => {
  expect(formatClipLength(seconds)).toBe(label);
});

test.each([
  [1, '1 second'],
  [42, '42 seconds'],
  [0, '1 second'],
])('%d seconds is read out as "%s"', (seconds, spoken) => {
  expect(spokenClipLength(seconds)).toBe(spoken);
});
