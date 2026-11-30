import { makeAutoObservable } from 'mobx';

// fixify-server src/constants/cancel-reason.ts REASON_NOTE_MAX: the note with
// a cancel or reject reason, trimmed.
export const REASON_NOTE_MAX = 300;

export const PICK_REASON_MESSAGE = 'Pick a reason.';
export const NOTE_REQUIRED_MESSAGE = 'Say why in a few words.';
export const NOTE_TOO_LONG_MESSAGE = `Keep it to ${REASON_NOTE_MAX} characters or fewer.`;

export interface ReasonBody<T extends string> {
  reason: T;
  note?: string;
}

// A reason picked from a list, and a note: required with the list's other,
// optional otherwise, at most REASON_NOTE_MAX characters once trimmed. Held by
// the job stores for a cancel (and a return visit's decline). A missing
// reason or note shows only after a send was tried; a note too long shows at
// once.
export class ReasonForm<T extends string> {
  reason: T | null = null;
  note = '';
  private tried = false;

  constructor(private readonly other: T) {
    makeAutoObservable<this, 'other'>(this, { other: false });
  }

  get noteRequired(): boolean {
    return this.reason === this.other;
  }

  get reasonError(): string | undefined {
    return this.tried && this.reason === null ? PICK_REASON_MESSAGE : undefined;
  }

  get noteError(): string | undefined {
    const note = this.note.trim();
    if (note.length > REASON_NOTE_MAX) return NOTE_TOO_LONG_MESSAGE;
    return this.tried && this.noteRequired && note === '' ? NOTE_REQUIRED_MESSAGE : undefined;
  }

  select(reason: T): void {
    this.reason = reason;
  }

  setNote(note: string): void {
    this.note = note;
  }

  // The body to send, or null when it isn't valid yet (the errors then show).
  // A blank note is left out.
  body(): ReasonBody<T> | null {
    this.tried = true;
    const { reason } = this;
    if (reason === null || this.noteError !== undefined) return null;
    const note = this.note.trim();
    return note === '' ? { reason } : { reason, note };
  }

  reset(): void {
    this.reason = null;
    this.note = '';
    this.tried = false;
  }
}
