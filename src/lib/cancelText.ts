import { formatDayAtTime, hasPassed } from '@/lib/dateTime';
import { REQUEST_STATUS, type RequestStatus } from '@/lib/enums';

// What a cancel confirm says, worded for where the job stands: what is lost,
// a warning when the visit is less than a day away (other platforms charge a
// late fee there; Fixify has no payments, so it only warns), and that it is
// final. Both sides may cancel a booked or under-way job
// (fixify-server src/libraries/request-state-machine.ts TRANSITION_ACTORS).

export interface CancelPrompt {
  title: string;
  message: string;
  // A booked visit that can still move: the confirm offers a new time
  // instead (TaskRabbit asks both sides to reschedule rather than cancel).
  offersNewTime: boolean;
}

export interface CancelSubject {
  status: RequestStatus;
  // The other party's name.
  name: string;
  // The next visit's start, or the time asked for while none is booked.
  at: string | null;
  // The next visit is booked and has no open proposal (the stores' canProposeTime).
  canProposeTime: boolean;
}

// Hours before a visit inside which a cancel is called late (TaskRabbit's
// 24-hour window).
export const LATE_CANCEL_HOURS = 24;

const FINAL = "This can't be undone.";

// The time is still ahead but less than a day away. A time already passed
// isn't warned about: the visit slipped, and cancelling is the way out.
function isLateCancel(at: string | null, now: Date): boolean {
  return at !== null && hasPassed(at, now, -LATE_CANCEL_HOURS * 60) && !hasPassed(at, now);
}

function sentences(...parts: (string | null)[]): string {
  return parts.filter((part): part is string => part !== null).join(' ');
}

const NEW_TIME_INSTEAD = 'If the time is the problem, you can propose a new one instead.';

export function cancelPrompt(
  { status, name, at, canProposeTime }: CancelSubject,
  now: Date,
): CancelPrompt {
  const late = isLateCancel(at, now) ? 'This is less than a day before the visit.' : null;
  if (status === REQUEST_STATUS.IN_PROGRESS) {
    return {
      title: 'Cancel a job under way?',
      message: sentences(
        `It ends without being completed, so it can't be marked paid or reviewed. ${name} is told.`,
        FINAL,
      ),
      offersNewTime: false,
    };
  }
  if (status === REQUEST_STATUS.SCHEDULED) {
    const visit = at === null ? 'The visit' : `The visit on ${formatDayAtTime(at)}`;
    return {
      title: 'Cancel this job?',
      message: sentences(
        `${visit} is freed and ${name} is told.`,
        late,
        FINAL,
        canProposeTime ? NEW_TIME_INSTEAD : null,
      ),
      offersNewTime: canProposeTime,
    };
  }
  return {
    title: 'Cancel this request?',
    // Said the same whether or not a quote was sent.
    message: sentences(`The request closes and ${name} is told.`, late, FINAL),
    offersNewTime: false,
  };
}
