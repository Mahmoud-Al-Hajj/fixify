import { expect, test } from '@jest/globals';

import type { IntakeDiagnosis } from '@/api/intake';

import { isWellFormedDiagnosis } from './diagnosis';

const diagnosis: IntakeDiagnosis = {
  observations: ['Water drips from the trap.'],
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

test.each<[string, Partial<IntakeDiagnosis>]>([
  ['the full shape', {}],
  ['no observations (stored before prompt v5)', { observations: [] }],
  ['four observations', { observations: ['a', 'b', 'c', 'd'] }],
  ['a photo asked for', { missingInfo: { kind: 'photo', ask: 'A close-up of the joint?' } }],
  ['a detail asked for', { missingInfo: { kind: 'detail', ask: 'Since when?' } }],
])('accepts %s', (_, overrides) => {
  expect(isWellFormedDiagnosis({ ...diagnosis, ...overrides })).toBe(true);
});

test.each<[string, Partial<IntakeDiagnosis>]>([
  ['an unknown confidence', { confidence: 'sure' as IntakeDiagnosis['confidence'] }],
  ['an unknown kind of job', { serviceType: 'fix' as IntakeDiagnosis['serviceType'] }],
  ['missing observations', { observations: undefined as unknown as string[] }],
  ['five observations', { observations: ['a', 'b', 'c', 'd', 'e'] }],
  ['an observation that is not text', { observations: [3 as unknown as string] }],
  ['an unknown missing-info kind', { missingInfo: { kind: 'video' as 'photo', ask: 'A video?' } }],
  [
    'missing info without its ask',
    { missingInfo: { kind: 'photo', ask: null as unknown as string } },
  ],
])('rejects %s', (_, overrides) => {
  expect(isWellFormedDiagnosis({ ...diagnosis, ...overrides })).toBe(false);
});
