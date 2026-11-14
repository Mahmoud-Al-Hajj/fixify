import { expect, test } from '@jest/globals';

import { PullState } from '@/helpers/PullState';

function deferred(): { promise: Promise<void>; resolve: () => void; reject: () => void } {
  let resolve!: () => void;
  let reject!: () => void;
  const promise = new Promise<void>((res, rej) => {
    resolve = res;
    reject = () => rej(new Error('load failed'));
  });
  return { promise, resolve, reject };
}

test('isPulling is true while the load runs and false once it is done', async () => {
  const pull = new PullState();
  const load = deferred();
  const running = pull.run(() => load.promise);
  expect(pull.isPulling).toBe(true);
  load.resolve();
  await running;
  expect(pull.isPulling).toBe(false);
});

test('isPulling goes back to false when the load rejects', async () => {
  const pull = new PullState();
  const load = deferred();
  const running = pull.run(() => load.promise);
  load.reject();
  await expect(running).rejects.toThrow('load failed');
  expect(pull.isPulling).toBe(false);
});
