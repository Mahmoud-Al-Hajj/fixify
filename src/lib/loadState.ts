// What a screen shows for a list loaded once and reloaded on focus.
export const LOAD_STATE = {
  ERROR: 'error',
  LOADING: 'loading',
  EMPTY: 'empty',
  READY: 'ready',
} as const;

export type LoadState = (typeof LOAD_STATE)[keyof typeof LOAD_STATE];

export interface ListLoadInputs {
  hasLoaded: boolean;
  // Loaded, and nothing in it.
  isEmpty: boolean;
  error: string | null;
}

// A list that has loaded stays on screen when a reload fails, as a held job
// does (lib/detailState); the error shows only while nothing has loaded.
export function listLoadState({ hasLoaded, isEmpty, error }: ListLoadInputs): LoadState {
  if (hasLoaded) return isEmpty ? LOAD_STATE.EMPTY : LOAD_STATE.READY;
  return error !== null ? LOAD_STATE.ERROR : LOAD_STATE.LOADING;
}
