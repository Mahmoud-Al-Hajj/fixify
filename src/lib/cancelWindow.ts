import type { CancelWindow } from '@/api/requests';
import { hasPassed } from '@/lib/dateTime';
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

// A refused cancel or new time inside the window; the clock on the phone may
// be off, so the server's refusal is the word.
export const CANCEL_WINDOW_CLOSED_MESSAGE =
  "It's too close to the visit to cancel for that reason. To cancel now, choose Other and say why.";
export const PROPOSE_WINDOW_CLOSED_MESSAGE =
  "It's too close to the visit to propose a new time. Call them, or cancel with a reason.";
