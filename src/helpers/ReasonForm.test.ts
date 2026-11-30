import { expect, test } from '@jest/globals';

import {
  NOTE_REQUIRED_MESSAGE,
  NOTE_TOO_LONG_MESSAGE,
  PICK_REASON_MESSAGE,
  ReasonForm,
} from '@/helpers/ReasonForm';

type Reason = 'changed_plans' | 'other';

function form(): ReasonForm<Reason> {
  return new ReasonForm<Reason>('other');
}

test('nothing is flagged before a send is tried', () => {
  const f = form();
  f.select('other');
  expect([f.reasonError, f.noteError]).toEqual([undefined, undefined]);
});

test('a send with no reason gives no body and asks for one', () => {
  const f = form();
  expect(f.body()).toBeNull();
  expect(f.reasonError).toBe(PICK_REASON_MESSAGE);
});

test('other needs a note; a blank one counts as none', () => {
  const f = form();
  f.select('other');
  f.setNote('   ');
  expect(f.noteRequired).toBe(true);
  expect(f.body()).toBeNull();
  expect(f.noteError).toBe(NOTE_REQUIRED_MESSAGE);
});

test('a note over 300 characters is flagged at once and blocks the send', () => {
  const f = form();
  f.select('changed_plans');
  f.setNote('a'.repeat(301));
  expect(f.noteError).toBe(NOTE_TOO_LONG_MESSAGE);
  expect(f.body()).toBeNull();
});

test('300 characters after trimming pass', () => {
  const f = form();
  f.select('other');
  f.setNote(` ${'a'.repeat(300)} `);
  expect(f.body()).toEqual({ reason: 'other', note: 'a'.repeat(300) });
});

test('the body trims the note and leaves a blank one out', () => {
  const f = form();
  f.select('changed_plans');
  f.setNote('  ');
  expect(f.body()).toEqual({ reason: 'changed_plans' });
  f.setNote('  Found a closer one ');
  expect(f.body()).toEqual({ reason: 'changed_plans', note: 'Found a closer one' });
});

test('reset clears the pick, the note and the shown errors', () => {
  const f = form();
  f.body();
  f.setNote('x');
  f.reset();
  expect([f.reason, f.note, f.reasonError]).toEqual([null, '', undefined]);
});
