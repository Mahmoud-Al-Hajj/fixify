import { makeAutoObservable } from 'mobx';

// The busy state of a form whose screen goes back once the server stores it.
// A stored save stays submitting: re-enabling the form in the commit that
// pops its screen crashed Fabric (docs/decisions.md, "A form that leaves on
// success stays submitting"). It clears on a failure and on the next open(),
// unless a save still waits on the server, so a visit opened meanwhile stays
// blocked.
export class LeavingSubmit {
  isSubmitting = false;
  private inFlight = false;

  constructor() {
    makeAutoObservable<this, 'inFlight'>(this, { inFlight: false });
  }

  begin(): void {
    this.isSubmitting = true;
    this.inFlight = true;
  }

  // The server stored it: the form stays disabled while its screen leaves.
  succeeded(): void {
    this.inFlight = false;
  }

  failed(): void {
    this.inFlight = false;
    this.isSubmitting = false;
  }

  open(): void {
    this.isSubmitting = this.inFlight;
  }

  reset(): void {
    this.inFlight = false;
    this.isSubmitting = false;
  }
}
