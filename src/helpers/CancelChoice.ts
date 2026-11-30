import { makeAutoObservable } from 'mobx';

import type { CancelWindow } from '@/api/requests';
import { ReasonForm } from '@/helpers/ReasonForm';
import { cancelReasonsFor, cancelWindowState, type CancelWindowState } from '@/lib/cancelWindow';
import { CANCEL_REASON, type CancelReason, type RequestActorRole } from '@/lib/enums';

// One side's cancel of the job on screen: the reason and note picked, and
// where the job stands against its cancel window. Held by both job stores;
// the window is read from the job each time. Methods take the clock, so
// they read it when the screen renders.
export class CancelChoice {
  readonly form = new ReasonForm<CancelReason>(CANCEL_REASON.OTHER);

  constructor(
    private readonly role: RequestActorRole,
    private readonly window: () => CancelWindow | null,
  ) {
    makeAutoObservable<this, 'role' | 'window'>(this, { role: false, window: false });
  }

  state(now: Date = new Date()): CancelWindowState {
    return cancelWindowState(this.window(), now);
  }

  // This side's reasons, or only Other inside the window.
  reasons(now: Date = new Date()): readonly CancelReason[] {
    return cancelReasonsFor(this.role, this.state(now));
  }
}
