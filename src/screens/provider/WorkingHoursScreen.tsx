import { router } from 'expo-router';
import { observer } from 'mobx-react-lite';
import { useEffect } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';

import { Button } from '@/components/ui/Button';
import { Chip } from '@/components/ui/Chip';
import { ListGroup } from '@/components/ui/ListGroup';
import { ListRow } from '@/components/ui/ListRow';
import { Notice } from '@/components/ui/Notice';
import { Screen } from '@/components/ui/Screen';
import { Section } from '@/components/ui/Section';
import { Typography } from '@/components/ui/Typography';
import { timeLabel, WEEKDAYS } from '@/lib/workingHours';
import { workingHoursFormStore } from '@/stores/WorkingHoursFormStore';
import { theme } from '@/theme/theme';

// Back to the home once the server stored the hours; it shows them.
async function save(): Promise<void> {
  if (await workingHoursFormStore.submit()) {
    router.back();
  }
}

interface TimeRowProps {
  field: 'start' | 'end';
  label: string;
  time: string;
}

// One time, opening the list it is picked from; a row as on the Account (P4).
function TimeRow({ field, label, time }: TimeRowProps) {
  return (
    <ListRow
      leadingIcon="time-outline"
      title={label}
      value={timeLabel(time)}
      actionLabel="Change"
      onPress={() => router.push({ pathname: '/hours-time', params: { field } })}
      accessibilityLabel={`${label}, ${timeLabel(time)}. Change`}
    />
  );
}

// The provider's working hours: the days they work and one window for all of
// them. No design exists; it borrows the booking form's sections. Opened once
// per visit, so coming back from a time list keeps the draft.
export const WorkingHoursScreen = observer(function WorkingHoursScreen() {
  useEffect(() => {
    workingHoursFormStore.open();
  }, []);

  const store = workingHoursFormStore;
  return (
    <Screen edges={['right', 'bottom', 'left']} background="surface.background">
      <ScrollView contentContainerStyle={styles.content}>
        <Typography variant="bodyM" color="textMuted.default">
          Customers can book times inside these hours.
          {store.losesStoredHours
            ? ' Your days had different hours. Saving sets these hours for every day you pick.'
            : ''}
        </Typography>

        <Section title="Days you work">
          <View style={styles.days}>
            {WEEKDAYS.map(({ weekday, label }) => (
              <Chip
                key={weekday}
                label={label}
                selected={store.isWorkDay(weekday)}
                onPress={() => store.toggleDay(weekday)}
              />
            ))}
          </View>
          {store.days.length === 0 ? (
            <Typography variant="caption" color="textMuted.default">
              With no days, customers can&apos;t book you.
            </Typography>
          ) : null}
        </Section>

        <Section title="Hours">
          <ListGroup>
            <TimeRow field="start" label="Start" time={store.startTime} />
            <TimeRow field="end" label="End" time={store.endTime} />
          </ListGroup>
        </Section>

        {store.error ? <Notice message={store.error} /> : null}
        <Button label="Save hours" fullWidth loading={store.isSubmitting} onPress={save} />
      </ScrollView>
    </Screen>
  );
});

const styles = StyleSheet.create({
  content: {
    padding: theme.spacing.lg,
    gap: theme.spacing.lg,
  },
  days: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: theme.spacing.sm,
  },
});
