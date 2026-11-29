import { expect, test } from '@jest/globals';

import { LeavingSubmit } from './LeavingSubmit';

test('a stored save stays submitting until the form opens again', () => {
  const saving = new LeavingSubmit();

  saving.begin();
  saving.succeeded();

  expect(saving.isSubmitting).toBe(true);
  saving.open();
  expect(saving.isSubmitting).toBe(false);
});

test('a failed save clears at once', () => {
  const saving = new LeavingSubmit();

  saving.begin();
  saving.failed();

  expect(saving.isSubmitting).toBe(false);
});

test('a form opened while a save waits stays blocked until it answers', () => {
  const saving = new LeavingSubmit();

  saving.begin();
  saving.open();
  expect(saving.isSubmitting).toBe(true);

  saving.succeeded();
  saving.open();
  expect(saving.isSubmitting).toBe(false);
});

test('reset clears a save in flight', () => {
  const saving = new LeavingSubmit();

  saving.begin();
  saving.reset();
  saving.open();

  expect(saving.isSubmitting).toBe(false);
});
