import type { IntakeDiagnosis } from '@/api/intake';
import { CONFIDENCE, isEnumValue, MISSING_INFO_KIND, SERVICE_TYPE } from '@/lib/enums';

// The server returns at most 4 observations (fixify-server diagnosis-schema.ts:58).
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
