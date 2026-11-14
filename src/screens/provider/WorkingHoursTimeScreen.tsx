import { router, Stack } from 'expo-router';
import { observer } from 'mobx-react-lite';
import { useRef } from 'react';
import { FlatList } from 'react-native';

import { EmptyState } from '@/components/ui/EmptyState';
import { LoadState } from '@/components/ui/LoadState';
import { Screen } from '@/components/ui/Screen';
import { SelectRow } from '@/components/ui/SelectRow';
import { timeLabel } from '@/lib/workingHours';
import { workingHoursFormStore } from '@/stores/WorkingHoursFormStore';

export interface WorkingHoursTimeScreenProps {
  // Null when the route's field isn't start or end.
  field: 'start' | 'end' | null;
  // The day whose time this is; undefined for the time every day shares, null
  // when the route's weekday isn't 0–6.
  weekday?: number | null;
}

// A working-hours time, picked from a list as the district is
// (DistrictPickerScreen). End lists only times after Start. Opens at the
// current time; picking one goes back to the form.
export const WorkingHoursTimeScreen = observer(function WorkingHoursTimeScreen({
  field,
  weekday,
}: WorkingHoursTimeScreenProps) {
  const listRef = useRef<FlatList<string>>(null);
  const store = workingHoursFormStore;
  // A day's window; null for a closed day.
  const dayWindow = typeof weekday === 'number' ? store.perDay[weekday] : null;

  if (field === null || weekday === null || (weekday !== undefined && dayWindow === null)) {
    return (
      <Screen edges={['right', 'bottom', 'left']}>
        <LoadState>
          <EmptyState message="Pick a start or end time on the working hours screen." />
        </LoadState>
      </Screen>
    );
  }

  // Narrowed past null here, so the picker below keeps the type.
  const day = weekday;
  const isStart = field === 'start';
  const options = isStart
    ? store.startOptions
    : day === undefined
      ? store.endOptions
      : store.endOptionsFor(day);
  const window = dayWindow ?? { startTime: store.startTime, endTime: store.endTime };
  const selected = isStart ? window.startTime : window.endTime;

  function choose(time: string): void {
    if (day === undefined) {
      if (isStart) store.setStart(time);
      else store.setEnd(time);
    } else if (isStart) {
      store.setDayStart(day, time);
    } else {
      store.setDayEnd(day, time);
    }
    router.back();
  }

  return (
    <Screen edges={['right', 'bottom', 'left']}>
      <Stack.Screen options={{ title: isStart ? 'Start time' : 'End time' }} />
      <FlatList
        ref={listRef}
        data={options}
        extraData={selected}
        keyExtractor={(time) => time}
        initialScrollIndex={Math.max(0, options.indexOf(selected))}
        // Rows are one height, so the average places the current time exactly.
        onScrollToIndexFailed={({ index, averageItemLength }) =>
          listRef.current?.scrollToOffset({ offset: index * averageItemLength, animated: false })
        }
        renderItem={({ item }) => (
          <SelectRow
            label={timeLabel(item)}
            selected={item === selected}
            onPress={() => choose(item)}
          />
        )}
      />
    </Screen>
  );
});
