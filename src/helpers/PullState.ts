import { makeAutoObservable, runInAction } from 'mobx';

// A pull to refresh: its spinner shows only while a load the user pulled for
// runs, not on the refetch every focus sends. No catch of its own: a rejection
// passes through, so callers pass only loads that never reject (CLAUDE.md
// "Server and state", docs/decisions.md "Lint").
export class PullState {
  isPulling = false;

  constructor() {
    makeAutoObservable(this, {}, { autoBind: true });
  }

  async run(load: () => Promise<unknown>): Promise<void> {
    this.isPulling = true;
    try {
      await load();
    } finally {
      runInAction(() => {
        this.isPulling = false;
      });
    }
  }
}
