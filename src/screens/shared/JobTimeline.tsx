import { Notice } from '@/components/ui/Notice';
import { Spinner } from '@/components/ui/Spinner';
import { Timeline } from '@/components/ui/Timeline';
import type { TimelineRow } from '@/lib/jobEvents';

export interface JobTimelineProps {
  rows: readonly TimelineRow[];
  isLoading: boolean;
  error: string | null;
}

// A job's history under its title, on both sides' job screens: the entries,
// a spinner until the first answer, or why it couldn't load.
export function JobTimeline({ rows, isLoading, error }: JobTimelineProps) {
  if (rows.length > 0) return <Timeline items={rows} />;
  if (error) return <Notice message={error} />;
  return isLoading ? <Spinner accessibilityLabel="Loading the job's history" /> : null;
}
