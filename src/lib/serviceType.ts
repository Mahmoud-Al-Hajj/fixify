import { SERVICE_TYPE, type ServiceType } from '@/lib/enums';

// The kind of job the AI read, in words.
const SERVICE_TYPE_LABELS: Record<ServiceType, string> = {
  [SERVICE_TYPE.REPAIR]: 'Repair',
  [SERVICE_TYPE.INSTALLATION]: 'Installation',
  [SERVICE_TYPE.MAINTENANCE]: 'Maintenance',
  [SERVICE_TYPE.INSPECTION]: 'Inspection',
  [SERVICE_TYPE.OTHER]: 'Other',
};

export function serviceTypeLabel(serviceType: ServiceType): string {
  return SERVICE_TYPE_LABELS[serviceType];
}
