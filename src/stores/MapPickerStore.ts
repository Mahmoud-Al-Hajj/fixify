import { makeAutoObservable, runInAction } from 'mobx';

import {
  BEIRUT,
  isInLebanonBounds,
  MAP_ATTRIBUTION_URL,
  roundPoint,
  type GeoPoint,
  type MapFocus,
} from '@/lib/geo';
import { openUrl } from '@/lib/links';
import { lastKnownPoint, locate, type LocateResult } from '@/lib/location';
import { authStore } from '@/stores/AuthStore';

// Without a pin the map opens on the city; with one, on the street.
export const CITY_ZOOM = 12;
export const STREET_ZOOM = 17;

const ATTRIBUTION_ERROR = "Couldn't open the page.";

// "Use my location" when it finds nothing to move to.
export const LOCATE_ERROR: Record<Exclude<LocateResult['kind'], 'found'> | 'outside', string> = {
  denied: "Fixify can't use your location. Move the map to your address instead.",
  off: "Your phone's location is off. Turn it on, or move the map to your address.",
  unavailable: "Couldn't find your location. Move the map to your address instead.",
  outside: "You're outside Lebanon; pin your address by hand.",
};

// 'closed' until the picker opens, so the map never mounts at a stale point.
export type MapStatus = 'closed' | 'loading' | 'ready' | 'failed';

// The map picker: where the map opened, where its centre (the pin) rests,
// and whether the map has loaded. The pin is confirmed into
// BookingFormStore; this store only follows the map.
export class MapPickerStore {
  start: GeoPoint = BEIRUT;
  startZoom = CITY_ZOOM;
  center: GeoPoint = BEIRUT;
  status: MapStatus = 'closed';
  isMoving = false;
  // The customer has dragged the map since it opened: the hint goes.
  hasMoved = false;
  // Bumped to mount the map afresh: on opening and on retry.
  mapKey = 0;
  attributionError: string | null = null;
  isLocating = false;
  locateError: string | null = null;
  // Where "Use my location" moves the map.
  focus: MapFocus | null = null;
  // Bumped by every opening and closing, so a lookup that outlives its
  // picker never lands.
  private openSeq = 0;
  private focusSeq = 0;

  constructor() {
    makeAutoObservable<this, 'openSeq' | 'focusSeq'>(this, { openSeq: false, focusSeq: false });
  }

  // The pin can be confirmed only on a loaded map at rest.
  get canConfirm(): boolean {
    return this.status === 'ready' && !this.isMoving;
  }

  // The hint shows on a loaded map until the first drag.
  get showsHint(): boolean {
    return this.status === 'ready' && !this.hasMoved;
  }

  // At the booking's pin; else where the phone recently was, if location is
  // already allowed (it never asks here); else Beirut.
  async open(pin: GeoPoint | null): Promise<void> {
    const seq = ++this.openSeq;
    this.clear();
    if (pin !== null) {
      this.mount(pin, STREET_ZOOM);
      return;
    }
    const here = await lastKnownPoint();
    if (seq !== this.openSeq) return;
    if (here !== null && isInLebanonBounds(here)) {
      this.mount(roundPoint(here), STREET_ZOOM);
    } else {
      this.mount(BEIRUT, CITY_ZOOM);
    }
  }

  moveStarted(byUser: boolean): void {
    this.isMoving = true;
    if (byUser) this.hasMoved = true;
  }

  moveEnded(center: GeoPoint): void {
    this.center = roundPoint(center);
    this.isMoving = false;
  }

  loaded(): void {
    if (this.status === 'loading') this.status = 'ready';
  }

  failed(): void {
    if (this.status === 'loading') this.status = 'failed';
  }

  // Loads the map again where the customer had moved it, never by itself.
  retry(): void {
    if (this.status !== 'failed') return;
    this.start = this.center;
    this.status = 'loading';
    this.isMoving = false;
    this.mapKey++;
  }

  // "Use my location": asks for permission only now, on the tap.
  async locate(): Promise<void> {
    if (this.status !== 'ready' || this.isLocating) return;
    const seq = this.openSeq;
    this.isLocating = true;
    this.locateError = null;
    const result = await locate();
    if (seq !== this.openSeq) return;
    this.located(result);
  }

  async openAttribution(): Promise<void> {
    this.attributionError = null;
    try {
      await openUrl(MAP_ATTRIBUTION_URL);
    } catch {
      runInAction(() => {
        this.attributionError = ATTRIBUTION_ERROR;
      });
    }
  }

  // When the picker is gone, and on sign-out (the centre is near the
  // customer's home).
  close(): void {
    this.openSeq++;
    this.clear();
  }

  private located(result: LocateResult): void {
    this.isLocating = false;
    if (result.kind !== 'found') {
      this.locateError = LOCATE_ERROR[result.kind];
    } else if (!isInLebanonBounds(result.point)) {
      this.locateError = LOCATE_ERROR.outside;
    } else {
      this.focus = { point: roundPoint(result.point), zoom: STREET_ZOOM, seq: ++this.focusSeq };
    }
  }

  private mount(start: GeoPoint, zoom: number): void {
    this.start = start;
    this.startZoom = zoom;
    this.center = start;
    this.status = 'loading';
    this.mapKey++;
  }

  private clear(): void {
    this.start = BEIRUT;
    this.startZoom = CITY_ZOOM;
    this.center = BEIRUT;
    this.status = 'closed';
    this.isMoving = false;
    this.hasMoved = false;
    this.attributionError = null;
    this.isLocating = false;
    this.locateError = null;
    this.focus = null;
  }
}

export const mapPickerStore = new MapPickerStore();
authStore.onSignOut(() => mapPickerStore.close());
