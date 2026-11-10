import { observer } from 'mobx-react-lite';

import { SegmentTabs } from '@/components/ui/SegmentTabs';
import { jobsStore, type JobGroupKey } from '@/stores/JobsStore';

const GROUPS: readonly JobGroupKey[] = ['toDo', 'booked', 'past'];

function isGroup(key: string): key is JobGroupKey {
  return GROUPS.some((group) => group === key);
}

function select(key: string): void {
  if (isGroup(key)) jobsStore.setSelectedGroup(key);
}

export interface JobTabsProps {
  // The first tab's name in the role's voice: "To do" or "Requests".
  toDoLabel: string;
}

// The jobs list's tabs, for both roles: the first answer still to come,
// booked or under way, and finished. The first two carry their counts, the
// jobs that still need something; Past only grows, so it has none.
export const JobTabs = observer(function JobTabs({ toDoLabel }: JobTabsProps) {
  const { counts, selectedGroup } = jobsStore;
  const tabs = [
    {
      key: 'toDo',
      label: `${toDoLabel} ${counts.toDo}`,
      accessibilityLabel: `${toDoLabel}, ${counts.toDo}`,
    },
    {
      key: 'booked',
      label: `Booked ${counts.booked}`,
      accessibilityLabel: `Booked, ${counts.booked}`,
    },
    { key: 'past', label: 'Past', accessibilityLabel: 'Past' },
  ];
  return <SegmentTabs tabs={tabs} selectedKey={selectedGroup} onSelect={select} />;
});
