// What a detail screen shows for the id it was opened with.
export const DETAIL_STATE = {
  MISSING: 'missing',
  ERROR: 'error',
  LOADING: 'loading',
  READY: 'ready',
} as const;

export type DetailState = (typeof DETAIL_STATE)[keyof typeof DETAIL_STATE];

export interface DetailInputs {
  // The screen was opened with an id at all.
  hasId: boolean;
  // The store holds that id; until open() runs it may hold another.
  isCurrent: boolean;
  hasItem: boolean;
  error: string | null;
}

// A held item shows even with an error, so a failed refresh keeps it on
// screen. An error or item left from another id still reads as loading.
export function detailState({ hasId, isCurrent, hasItem, error }: DetailInputs): DetailState {
  if (!hasId) return DETAIL_STATE.MISSING;
  if (!isCurrent) return DETAIL_STATE.LOADING;
  if (hasItem) return DETAIL_STATE.READY;
  return error !== null ? DETAIL_STATE.ERROR : DETAIL_STATE.LOADING;
}
