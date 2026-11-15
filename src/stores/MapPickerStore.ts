import { makeAutoObservable, runInAction } from 'mobx';

import { BEIRUT, MAP_ATTRIBUTION_URL, roundPoint, type GeoPoint } from '@/lib/geo';
import { openUrl } from '@/lib/links';
import { authStore } from '@/stores/AuthStore';

// Without a pin the map opens on the city; with one, on the street.
export const CITY_ZOOM = 12;
export const STREET_ZOOM = 17;

const ATTRIBUTION_ERROR = "Couldn't open the page.";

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

  constructor() {
    makeAutoObservable(this);
  }

  // The pin can be confirmed only on a loaded map at rest.
  get canConfirm(): boolean {
    return this.status === 'ready' && !this.isMoving;
  }

  open(pin: GeoPoint | null): void {
    this.start = pin ?? BEIRUT;
    this.startZoom = pin !== null ? STREET_ZOOM : CITY_ZOOM;
    this.center = this.start;
    this.status = 'loading';
    this.isMoving = false;
    this.hasMoved = false;
    this.attributionError = null;
    this.mapKey++;
  }

  // The hint shows on a loaded map until the first drag.
  get showsHint(): boolean {
    return this.status === 'ready' && !this.hasMoved;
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
    this.start = BEIRUT;
    this.startZoom = CITY_ZOOM;
    this.center = BEIRUT;
    this.status = 'closed';
    this.isMoving = false;
    this.hasMoved = false;
    this.attributionError = null;
  }
}

export const mapPickerStore = new MapPickerStore();
authStore.onSignOut(() => mapPickerStore.close());
