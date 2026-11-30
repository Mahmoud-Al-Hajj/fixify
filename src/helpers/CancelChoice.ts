import { makeAutoObservable } from 'mobx';

import type { CancelWindow } from '@/api/requests';
import { LeavingSubmit } from '@/helpers/LeavingSubmit';
import { ReasonForm } from '@/helpers/ReasonForm';
import {
  cancelHint,
  cancelReasonsFor,
  cancelWindowState,
  type CancelWindowState,
} from '@/lib/cancelWindow';
import { CANCEL_REASON, type CancelReason, type RequestActorRole } from '@/lib/enums';

// One side's cancel of the job on screen: the reason and note picked, the
// Cancel screen's busy state (it leaves on success, so it stays disabled
// then: helpers/LeavingSubmit), and where the job stands against its cancel
// window. Held by both job stores; the window is read from the job each time.
// Methods take the clock, so they read it when the screen renders.
export class CancelChoice {
  readonly form = new ReasonForm<CancelReason>(CANCEL_REASON.OTHER);
  readonly submit = new LeavingSubmit();

  constructor(
    private readonly role: RequestActorRole,
    private readonly window: () => CancelWindow | null,
  ) {
    makeAutoObservable<this, 'role' | 'window'>(this, { role: false, window: false });
  }

  // The Cancel screen opens with no reason picked.
  open(): void {
    this.form.reset();
    this.submit.open();
  }

  state(now: Date = new Date()): CancelWindowState {
    return cancelWindowState(this.window(), now);
  }

  // The line under Cancel on the job screen, or null.
  hint(otherPartyName: string, now: Date = new Date()): string | null {
    return cancelHint(this.window(), this.state(now), otherPartyName);
  }

  // This side's reasons, or only Other inside the window.
  reasons(now: Date = new Date()): readonly CancelReason[] {
    return cancelReasonsFor(this.role, this.state(now));
  }

  reset(): void {
    this.form.reset();
    this.submit.reset();
  }
}
