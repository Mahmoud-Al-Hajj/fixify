import { observer } from 'mobx-react-lite';

import { SegmentTabs } from '@/components/ui/SegmentTabs';
import type { RequestActorRole } from '@/lib/enums';
import { JOB_GROUPS, jobsStore, type JobCounts, type JobGroupKey } from '@/stores/jobs/JobsStore';

function isGroup(key: string): key is JobGroupKey {
  return Object.values(JOB_GROUPS).some((groups) => groups.some((group) => group === key));
}

function select(key: string): void {
  if (isGroup(key)) jobsStore.setSelectedGroup(key);
}

export interface JobTabsProps {
  role: RequestActorRole;
  // The first tab's name in the role's voice: "To do" or "Requests".
  toDoLabel: string;
}

function tabName(group: JobGroupKey, toDoLabel: string): string {
  if (group === 'toDo') return toDoLabel;
  if (group === 'waiting') return 'Waiting';
  return group === 'booked' ? 'Booked' : 'Past';
}

// The tabs that carry a count: the jobs that still need something. Past only
// grows, so it has none.
function countOf(group: JobGroupKey, counts: JobCounts): number | null {
  return group === 'past' ? null : counts[group];
}

// The jobs list's tabs, in the role's order: the first answer still to come
// (and, for the provider, quotes waiting on the customer), booked or under
// way, and finished.
export const JobTabs = observer(function JobTabs({ role, toDoLabel }: JobTabsProps) {
  const { counts, selectedGroup } = jobsStore;
  const tabs = JOB_GROUPS[role].map((group) => {
    const name = tabName(group, toDoLabel);
    const count = countOf(group, counts);
    return {
      key: group,
      label: count === null ? name : `${name} ${count}`,
      accessibilityLabel: count === null ? name : `${name}, ${count}`,
    };
  });
  return <SegmentTabs tabs={tabs} selectedKey={selectedGroup} onSelect={select} />;
});
