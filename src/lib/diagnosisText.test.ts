import { expect, test } from '@jest/globals';

import type { IntakeDiagnosis } from '@/api/intake';

import { partLine, shareText } from './diagnosisText';

const diagnosis: IntakeDiagnosis = {
  observations: ['Water drips from the trap.', 'The cabinet floor is wet.'],
  title: 'Leaking sink trap',
  confidence: 'medium',
  missingInfo: null,
  category: 'Plumber',
  categoryId: 1,
  serviceType: 'repair',
  durationMinutes: 60,
  explanation: 'The trap joint is loose.',
  isUrgent: false,
  safetyNote: null,
  suggestedParts: [],
};

test('lists the title, the trade, what it noticed and the disclaimer', () => {
  expect(shareText(diagnosis)).toBe(
    [
      'Leaking sink trap',
      'Trade: Plumber',
      '• Water drips from the trap.',
      '• The cabinet floor is wet.',
      'AI suggestion, not an inspection',
    ].join('\n'),
  );
});

test('puts the safety note after the trade, labelled', () => {
  const text = shareText({ ...diagnosis, safetyNote: 'Turn off the water first.' });

  expect(text).toContain('Trade: Plumber\nSafety: Turn off the water first.\n• Water drips');
});

test('says the trade is not decided when no trade fits', () => {
  expect(shareText({ ...diagnosis, category: null, categoryId: null })).toContain(
    'Leaking sink trap\nTrade not decided\n',
  );
});

test('goes straight to the disclaimer with no observations', () => {
  expect(shareText({ ...diagnosis, observations: [] })).toBe(
    'Leaking sink trap\nTrade: Plumber\nAI suggestion, not an inspection',
  );
});

test('keeps at most four observations', () => {
  const text = shareText({ ...diagnosis, observations: ['a', 'b', 'c', 'd', 'e'] });

  expect(text).toContain('• d');
  expect(text).not.toContain('• e');
});

test('a part reads quantity first, with its unit when it has one', () => {
  expect(partLine({ name: 'Rubber washers', quantity: 2, unit: null })).toBe('2 × Rubber washers');
  expect(partLine({ name: 'Copper pipe', quantity: 3, unit: 'm' })).toBe('3 m Copper pipe');
});
