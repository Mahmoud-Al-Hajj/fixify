import { createEventInCalendarAsync } from 'expo-calendar/legacy';

import { BEIRUT_TIME_ZONE, wallClockToInstant } from '@/lib/dateTime';

export const CALENDAR_ERROR_MESSAGE = "Couldn't open your calendar.";

const REMINDER_MINUTES_BEFORE = 60;

export interface CalendarVisit {
  title: string;
  // Wall-clock times from the server, unchanged.
  start: string;
  end: string;
  location: string;
  notes: string;
}

// The one place the app hands a visit to the phone's calendar. Opens the
// calendar app's own new-event screen, filled in; the user saves or backs
// out there, so no calendar permission is asked for. Rejects when no
// calendar app can take it, so the caller reports that.
export async function addVisitToCalendar({
  title,
  start,
  end,
  location,
  notes,
}: CalendarVisit): Promise<void> {
  await createEventInCalendarAsync({
    title,
    startDate: wallClockToInstant(start),
    endDate: wallClockToInstant(end),
    timeZone: BEIRUT_TIME_ZONE,
    location,
    notes,
    alarms: [{ relativeOffset: -REMINDER_MINUTES_BEFORE }],
  });
}
