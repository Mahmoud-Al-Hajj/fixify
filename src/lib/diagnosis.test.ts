import { expect, test } from '@jest/globals';

import type { IntakeDiagnosis, ObservationPhoto, PhotoBox } from '@/api/intake';

import { isWellFormedDiagnosis, observationViews } from './diagnosis';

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

// --- Where each observation was seen (prompt v8) ---

const photos = [
  { id: 7, url: '/intake-sessions/s-1/photos/7' },
  { id: 8, url: '/intake-sessions/s-1/photos/8' },
];
const box: PhotoBox = [310, 285, 720, 610];
const twoFacts = { ...diagnosis, observations: ['Water drips from the trap.', 'Since Monday.'] };

test('an observation seen in a photo comes with that photo and its box; one from the text without', () => {
  const views = observationViews(
    { ...twoFacts, observationPhotos: [{ photoId: 8, box }, null] },
    photos,
  );

  expect(views).toEqual([
    { text: 'Water drips from the trap.', spot: { photo: photos[1], box } },
    { text: 'Since Monday.', spot: null },
  ]);
});

test.each<[string, (ObservationPhoto | null)[] | undefined]>([
  ['no observationPhotos (a server before v8)', undefined],
  ['a list shorter than the observations', [{ photoId: 7, box }]],
])('%s leaves every observation as text', (_, observationPhotos) => {
  const views = observationViews({ ...twoFacts, observationPhotos }, photos);

  expect(views.map(({ spot }) => spot)).toEqual([null, null]);
  expect(views.map(({ text }) => text)).toEqual(twoFacts.observations);
});

test.each<[string, ObservationPhoto]>([
  ['a photo not in the session', { photoId: 99, box }],
  ['a box past 1000', { photoId: 7, box: [0, 0, 1001, 500] }],
  ['a box below 0', { photoId: 7, box: [-1, 0, 500, 500] }],
  ['a box that is not whole numbers', { photoId: 7, box: [0.5, 0, 500, 500] }],
  ['a box with no height', { photoId: 7, box: [500, 0, 500, 500] }],
  ['a box with no width', { photoId: 7, box: [0, 600, 500, 400] }],
  ['a box of three numbers', { photoId: 7, box: [0, 0, 500] as unknown as PhotoBox }],
  ['no box', { photoId: 7, box: null as unknown as PhotoBox }],
])('%s leaves that observation as text', (_, entry) => {
  const views = observationViews(
    { ...twoFacts, observationPhotos: [entry, { photoId: 7, box }] },
    photos,
  );

  expect(views.map(({ spot }) => spot)).toEqual([null, { photo: photos[0], box }]);
});
