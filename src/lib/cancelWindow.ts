import type { CancelWindow } from '@/api/requests';
import { formatDayAtTime, formatTime, hasPassed } from '@/lib/dateTime';
import {
  CANCEL_REASON,
  CANCEL_REASONS_BY_ROLE,
  type CancelReason,
  type RequestActorRole,
} from '@/lib/enums';

// Where a job stands against its cancel window, by the phone's clock. The
// server sends the window (closesAt, reopensAt) and decides; the client only
// compares, so it keeps no hour count of its own (fixify-server
// src/libraries/cancel-rules.ts).
// - none: no window (not a booked job), or the visit's end has passed (a
//   missed visit): cancel and new times are free.
// - freeUntil: before closesAt; cancelling is free until then.
// - closed: from closesAt (exactly at it counts as closed) until reopensAt:
//   only other with a note cancels (a late cancel), and no new time can be
//   proposed.
export type CancelWindowState = 'none' | 'freeUntil' | 'closed';

export function cancelWindowState(window: CancelWindow | null, now: Date): CancelWindowState {
  if (window === null || hasPassed(window.reopensAt, now)) return 'none';
  return hasPassed(window.closesAt, now) ? 'closed' : 'freeUntil';
}

// The reasons a side may pick now: its own list, or only other inside the
// window (any other reason is refused there).
export function cancelReasonsFor(
  role: RequestActorRole,
  state: CancelWindowState,
): readonly CancelReason[] {
  return state === 'closed' ? [CANCEL_REASON.OTHER] : CANCEL_REASONS_BY_ROLE[role];
}

// The line under Cancel on a booked job: until when any reason cancels, or
// that it has closed, from the server's closesAt; null with no window (or past
// it). No fees exist, so the copy never says "free".
export function cancelHint(
  window: CancelWindow | null,
  state: CancelWindowState,
  otherPartyName: string,
): string | null {
  if (window === null || state === 'none') return null;
  return state === 'freeUntil'
    ? `You can cancel until ${formatDayAtTime(window.closesAt)}.`
    : `It's too late to cancel without a reason (closed at ${formatTime(window.closesAt)}). Call ${otherPartyName}, or choose Other and say why.`;
}

// A reason as the Cancel screen offers it, in the voice of whoever cancels;
// a no-show names the other party.
export function cancelReasonLabel(reason: CancelReason, otherPartyName: string): string {
  switch (reason) {
    case CANCEL_REASON.CHANGED_PLANS:
      return 'My plans changed';
    case CANCEL_REASON.FOUND_SOMEONE_ELSE:
      return 'I found someone else';
    case CANCEL_REASON.PROVIDER_NO_SHOW:
      return `${otherPartyName} didn't come`;
    case CANCEL_REASON.CANNOT_MAKE_IT:
      return "I can't make it";
    case CANCEL_REASON.CUSTOMER_NO_SHOW:
      return `${otherPartyName} wasn't there`;
    case CANCEL_REASON.JOB_NOT_SUITABLE:
      return "The job isn't right for me";
    case CANCEL_REASON.OTHER:
      return 'Other';
  }
}

// A refused cancel or new time inside the window; the clock on the phone may
// be off, so the server's refusal is the word.
export const CANCEL_WINDOW_CLOSED_MESSAGE =
  "It's too close to the visit to cancel for that reason. To cancel now, choose Other and say why.";
export const PROPOSE_WINDOW_CLOSED_MESSAGE =
  "It's too close to the visit to propose a new time. Call them, or cancel with a reason.";
