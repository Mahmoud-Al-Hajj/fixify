import { makeAutoObservable, runInAction } from 'mobx';

import { saveRequestItems, type RequestItem, type SaveRequestItem } from '@/api/requests';
import { LeavingSubmit } from '@/helpers/LeavingSubmit';
import { ApiError, toUserMessage } from '@/lib/apiClient';
import { CONFLICT_CODE } from '@/lib/enums';
import { partPriceProblem } from '@/lib/price';
import { authStore } from '@/stores/auth/AuthStore';

// fixify-server src/routes/requests.schema.ts saveRequestItemsSchema.
export const PARTS_MAX = 50;
export const PART_NAME_MAX = 120;
export const PART_QUANTITY_MAX = 65535;

export const PART_NAME_MISSING_MESSAGE = 'Enter the part';
export const PART_NAME_TOO_LONG_MESSAGE = `Keep it to ${PART_NAME_MAX} characters or fewer`;
export const PART_QUANTITY_MESSAGE = `Enter a whole number from 1 to ${PART_QUANTITY_MAX}`;
export const PARTS_NOT_SAVED_MESSAGE =
  "This job changed, so the parts weren't saved. Go back to see it.";

export type PartField = 'name' | 'quantity' | 'price';

// One line being edited, as typed. The unit isn't editable: a kept part sends
// its own back, and a new part has none.
export interface PartRow {
  key: string;
  id: string | null;
  name: string;
  quantity: string;
  unit: string | null;
  price: string;
}

export type PartRowErrors = Partial<Record<PartField, string>>;

function rowFrom(item: RequestItem): PartRow {
  return {
    key: item.id,
    id: item.id,
    name: item.name,
    quantity: String(item.quantity),
    unit: item.unit,
    price: item.estimatedUnitPrice ?? '',
  };
}

function quantityIsValid(text: string): boolean {
  const quantity = text.trim();
  return /^\d+$/.test(quantity) && Number(quantity) >= 1 && Number(quantity) <= PART_QUANTITY_MAX;
}

function rowProblems({ name, quantity, price }: PartRow): PartRowErrors {
  const problems: PartRowErrors = {};
  const length = name.trim().length;
  if (length === 0) problems.name = PART_NAME_MISSING_MESSAGE;
  else if (length > PART_NAME_MAX) problems.name = PART_NAME_TOO_LONG_MESSAGE;
  if (!quantityIsValid(quantity)) problems.quantity = PART_QUANTITY_MESSAGE;
  const priceProblem = partPriceProblem(price);
  if (priceProblem !== undefined) problems.price = priceProblem;
  return problems;
}

function bodyItem(row: PartRow): SaveRequestItem {
  const price = row.price.trim();
  return {
    ...(row.id !== null ? { id: row.id } : {}),
    name: row.name.trim(),
    quantity: Number(row.quantity.trim()),
    unit: row.unit,
    estimatedUnitPrice: price === '' ? null : price,
  };
}

// A 409 means the job closed since the form opened.
function submitErrorMessage(err: unknown): string {
  if (
    err instanceof ApiError &&
    err.status === 409 &&
    (err.code === CONFLICT_CODE.CONFLICT || err.code === CONFLICT_CODE.INVALID_TRANSITION)
  ) {
    return PARTS_NOT_SAVED_MESSAGE;
  }
  return toUserMessage(err);
}

// The provider's parts list for one job, saved whole. Fields' problems show
// from the first Save. Sent once, never retried; the job screen shows the
// result when it refetches on focus. User-scoped, so it is cleared on sign-out.
export class PartsFormStore {
  jobId: string | null = null;
  rows: PartRow[] = [];
  // Unsaved edits, which a return to this form keeps.
  isDirty = false;
  showErrors = false;
  readonly saving = new LeavingSubmit();
  error: string | null = null;
  // Only the newest submit may write its result.
  private submitSeq = 0;
  private nextKey = 0;

  constructor() {
    makeAutoObservable<this, 'submitSeq' | 'nextKey'>(this, { submitSeq: false, nextKey: false });
  }

  get isSubmitting(): boolean {
    return this.saving.isSubmitting;
  }

  get canAddRow(): boolean {
    return this.rows.length < PARTS_MAX;
  }

  // By row key; empty until the first Save.
  get rowErrors(): Record<string, PartRowErrors> {
    if (!this.showErrors) return {};
    return Object.fromEntries(this.rows.map((row) => [row.key, rowProblems(row)]));
  }

  // Runs on every focus, from the list the job screen holds.
  open(jobId: string, items: RequestItem[]): void {
    if (jobId !== this.jobId || !this.isDirty) {
      this.clear();
      this.jobId = jobId;
      this.rows = items.map(rowFrom);
    }
    this.saving.open();
    this.error = null;
  }

  addRow(): void {
    if (!this.canAddRow) return;
    this.rows.push({
      key: `new-${++this.nextKey}`,
      id: null,
      name: '',
      quantity: '1',
      unit: null,
      price: '',
    });
    this.isDirty = true;
  }

  removeRow(key: string): void {
    this.rows = this.rows.filter((row) => row.key !== key);
    this.isDirty = true;
  }

  setField(key: string, field: PartField, text: string): void {
    const row = this.rows.find((candidate) => candidate.key === key);
    if (row === undefined) return;
    row[field] = text;
    this.isDirty = true;
  }

  // True when the server saved the list.
  async submit(): Promise<boolean> {
    const id = this.jobId;
    if (id === null || this.isSubmitting) return false;
    this.showErrors = true;
    if (this.rows.some((row) => Object.keys(rowProblems(row)).length > 0)) return false;
    const seq = ++this.submitSeq;
    this.saving.begin();
    this.error = null;
    try {
      await saveRequestItems(id, { items: this.rows.map(bodyItem) });
      this.saving.succeeded();
      if (seq !== this.submitSeq) return false;
      runInAction(() => {
        this.isDirty = false;
        this.showErrors = false;
      });
      return true;
    } catch (err) {
      runInAction(() => {
        this.saving.failed();
        if (seq === this.submitSeq) this.error = submitErrorMessage(err);
      });
      return false;
    }
  }

  reset(): void {
    this.submitSeq++;
    this.jobId = null;
    this.saving.reset();
    this.clear();
  }

  private clear(): void {
    this.rows = [];
    this.isDirty = false;
    this.showErrors = false;
    this.error = null;
  }
}

export const partsFormStore = new PartsFormStore();
authStore.onSignOut(() => partsFormStore.reset());
