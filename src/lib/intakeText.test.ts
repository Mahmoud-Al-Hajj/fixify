import { expect, test } from '@jest/globals';

import { formatClipLength, readingLine, spokenClipLength } from './intakeText';

test.each([
  [1, 0, 0, 'Reading your message'],
  [1, 1, 0, 'Reading your message and 1 photo'],
  [2, 3, 0, 'Reading your 2 messages and 3 photos'],
  [3, 0, 0, 'Reading your 3 messages'],
  [1, 0, 1, 'Reading your message and 1 voice note'],
  [1, 2, 1, 'Reading your message, 2 photos and 1 voice note'],
  [2, 1, 3, 'Reading your 2 messages, 1 photo and 3 voice notes'],
  [0, 0, 1, 'Reading your voice note'],
  [0, 3, 1, 'Reading your voice note and 3 photos'],
  [0, 1, 2, 'Reading your 2 voice notes and 1 photo'],
])('%i messages, %i photos and %i voice notes read as "%s"', (messages, photos, voices, line) => {
  expect(readingLine(messages, photos, voices)).toBe(line);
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
