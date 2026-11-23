import type { IntakeDiagnosis, IntakePhoto, PhotoBox } from '@/api/intake';
import { CONFIDENCE, isEnumValue, MISSING_INFO_KIND, SERVICE_TYPE } from '@/lib/enums';

// The server returns at most 4 observations (fixify-server diagnosis-schema.ts diagnosisSchema).
export const MAX_OBSERVATIONS = 4;

// Whether a diagnosis is the shape the server promises, in the intake and on
// a job's brief. A server older than prompt v5 sends no observations or
// missingInfo, which fails here: the client ships only after fixify-server
// 18bcbbd is deployed.
export function isWellFormedDiagnosis(diagnosis: IntakeDiagnosis): boolean {
  const { observations, missingInfo } = diagnosis;
  return (
    isEnumValue(CONFIDENCE, diagnosis.confidence) &&
    isEnumValue(SERVICE_TYPE, diagnosis.serviceType) &&
    Array.isArray(observations) &&
    observations.length <= MAX_OBSERVATIONS &&
    observations.every((observation) => typeof observation === 'string') &&
    (missingInfo === null ||
      (isEnumValue(MISSING_INFO_KIND, missingInfo.kind) && typeof missingInfo.ask === 'string'))
  );
}

// One thing the AI noticed and, when it was seen in a photo, which photo and
// where in it.
export interface ObservationView {
  text: string;
  spot: { photo: IntakePhoto; box: PhotoBox } | null;
}

// The same check the server makes before sending a box
// (diagnosis-schema.ts isDrawableBox).
function isDrawableBox(box: unknown): box is PhotoBox {
  if (!Array.isArray(box) || box.length !== 4) return false;
  if (!box.every((n) => Number.isInteger(n) && n >= 0 && n <= 1000)) return false;
  const [ymin, xmin, ymax, xmax] = box as PhotoBox;
  return ymin < ymax && xmin < xmax;
}

// The observations with their spots. A hint never fails the diagnosis: no
// observationPhotos (a server before prompt v8), a list of another length, a
// malformed entry or a photo not among the given ones each leave the
// observation as plain text.
export function observationViews(
  diagnosis: IntakeDiagnosis,
  photos: readonly IntakePhoto[],
): ObservationView[] {
  const { observations, observationPhotos } = diagnosis;
  const entries =
    Array.isArray(observationPhotos) && observationPhotos.length === observations.length
      ? observationPhotos
      : [];
  return observations.map((text, index) => {
    const entry = entries[index] ?? null;
    const photo =
      entry !== null && isDrawableBox(entry.box)
        ? photos.find(({ id }) => id === entry.photoId)
        : undefined;
    return { text, spot: entry !== null && photo !== undefined ? { photo, box: entry.box } : null };
  });
}
