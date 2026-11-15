import { beforeEach, expect, jest, test } from '@jest/globals';
import { createEventInCalendarAsync } from 'expo-calendar/legacy';

import { addVisitToCalendar } from './calendar';

jest.mock('expo-calendar/legacy', () => ({ createEventInCalendarAsync: jest.fn() }));

const createEventMock = jest.mocked(createEventInCalendarAsync);

const VISIT = {
  title: 'Fixify: Electrician, Nour Khalil',
  start: '2026-11-09T10:00:00.000',
  end: '2026-11-09T11:30:00.000',
  location: 'Hamra, Bliss St',
  notes: 'Kitchen socket sparks',
};

beforeEach(() => {
  jest.resetAllMocks();
});

test('opens a Beirut event at the visit time with a reminder an hour before', async () => {
  await addVisitToCalendar(VISIT);

  expect(createEventMock).toHaveBeenCalledTimes(1);
  const [event] = createEventMock.mock.calls[0];
  // 10:00 and 11:30 in Beirut (UTC+2 in November).
  expect((event?.startDate as Date).getTime()).toBe(Date.UTC(2026, 10, 9, 8, 0));
  expect((event?.endDate as Date).getTime()).toBe(Date.UTC(2026, 10, 9, 9, 30));
  expect(event).toMatchObject({
    title: VISIT.title,
    timeZone: 'Asia/Beirut',
    location: VISIT.location,
    notes: VISIT.notes,
    alarms: [{ relativeOffset: -60 }],
  });
});

test('passes on a calendar that fails to open', async () => {
  createEventMock.mockRejectedValue(new Error('No calendar app'));

  await expect(addVisitToCalendar(VISIT)).rejects.toThrow('No calendar app');
});
