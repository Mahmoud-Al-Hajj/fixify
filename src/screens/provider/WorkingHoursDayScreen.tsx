import { router, Stack } from 'expo-router';
import { observer } from 'mobx-react-lite';
import { ScrollView, StyleSheet } from 'react-native';

import { Button } from '@/components/ui/Button';
import { EmptyState } from '@/components/ui/EmptyState';
import { ListGroup } from '@/components/ui/ListGroup';
import { LoadState } from '@/components/ui/LoadState';
import { Screen } from '@/components/ui/Screen';
import { SwitchRow } from '@/components/ui/SwitchRow';
import { Typography } from '@/components/ui/Typography';
import { WEEKDAYS } from '@/lib/workingHours';
import { HoursTimeRow } from '@/screens/provider/HoursTimeRow';
import { workingHoursFormStore } from '@/stores/WorkingHoursFormStore';
import { theme } from '@/theme/theme';

export interface WorkingHoursDayScreenProps {
  // Null when the route's weekday isn't 0–6.
  weekday: number | null;
}

// One day of the week's hours: open or closed, and its start and end. Edits
// the working-hours draft; nothing is sent until the week is saved.
export const WorkingHoursDayScreen = observer(function WorkingHoursDayScreen({
  weekday,
}: WorkingHoursDayScreenProps) {
  const day = WEEKDAYS.find((d) => d.weekday === weekday);

  if (weekday === null || day === undefined) {
    return (
      <Screen edges={['right', 'bottom', 'left']}>
        <LoadState>
          <EmptyState message="Pick a day on the working hours screen." />
        </LoadState>
      </Screen>
    );
  }

  const store = workingHoursFormStore;
  const window = store.perDay[weekday];
  return (
    <Screen edges={['right', 'bottom', 'left']} background="surface.background">
      <Stack.Screen options={{ title: day.name }} />
      <ScrollView contentContainerStyle={styles.content}>
        <ListGroup>
          <SwitchRow
            label={`Open on ${day.name}`}
            value={window !== null}
            onValueChange={(open) => store.setDayOpen(weekday, open)}
          />
          {window ? (
            <HoursTimeRow field="start" label="Start" time={window.startTime} weekday={weekday} />
          ) : null}
          {window ? (
            <HoursTimeRow field="end" label="End" time={window.endTime} weekday={weekday} />
          ) : null}
        </ListGroup>
        <Typography variant="bodySmall" color="textMuted.default">
          Saved with the rest of your week.
        </Typography>
        <Button label="Done" fullWidth onPress={() => router.back()} />
      </ScrollView>
    </Screen>
  );
});

const styles = StyleSheet.create({
  content: {
    padding: theme.spacing.lg,
    gap: theme.spacing.lg,
  },
});
