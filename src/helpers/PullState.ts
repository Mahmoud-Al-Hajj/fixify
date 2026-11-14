import { makeAutoObservable, runInAction } from 'mobx';

// A pull to refresh: its spinner shows only while a load the user pulled for
// runs, not on the refetch every focus sends.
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
