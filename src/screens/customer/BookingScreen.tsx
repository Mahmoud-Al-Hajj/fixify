import { router } from 'expo-router';
import { observer } from 'mobx-react-lite';
import { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';

import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { EmptyState } from '@/components/ui/EmptyState';
import { FormScrollView } from '@/components/ui/FormScrollView';
import { IconBadge } from '@/components/ui/IconBadge';
import { ListGroup } from '@/components/ui/ListGroup';
import { Notice } from '@/components/ui/Notice';
import { Screen } from '@/components/ui/Screen';
import { SwitchRow } from '@/components/ui/SwitchRow';
import { TextInput } from '@/components/ui/TextInput';
import { Typography } from '@/components/ui/Typography';
import { formatDay, formatDuration, formatTime, formatTimeRange } from '@/lib/dateTime';
import { bookingFormStore } from '@/stores/BookingFormStore';
import { theme } from '@/theme/theme';

// Booking the time chosen on a profile. No Figma frame; built from tokens.
// Success is shown only from the server's 201.
export const BookingScreen = observer(function BookingScreen() {
  const store = bookingFormStore;
  const { draft } = store;

  // Reset on unmount, not on Done: dismissAll() navigates only after the next
  // commit, so resetting on press re-rendered this screen as the no-draft
  // state while it was still showing.
  useEffect(() => () => bookingFormStore.leave(), []);

  if (draft === null) {
    return (
      <Screen edges={['right', 'bottom', 'left']}>
        <View style={styles.state}>
          <EmptyState message="Choose a time on the provider's profile first." />
          <Button
            label="Go back"
            fullWidth
            onPress={() => (router.canGoBack() ? router.back() : router.replace('/'))}
          />
        </View>
      </Screen>
    );
  }

  const { created } = store;
  if (created !== null) {
    return (
      <Screen edges={['right', 'bottom', 'left']}>
        <View style={styles.state}>
          <View style={styles.centered}>
            <IconBadge name="checkmark" tone="secondary" popIn />
          </View>
          <Typography variant="heading5" color="text.heading" align="center">
            Request sent
          </Typography>
          <Typography variant="bodyM" color="textMuted.default" align="center">
            Request sent to {draft.providerName}. They&apos;ll reply with a quote.
          </Typography>
          <Card variant="flat">
            <View style={styles.summary}>
              {created.requestedStart !== null ? (
                <Typography variant="bodyLMedium" color="text.heading">
                  {formatDay(created.requestedStart)}, {formatTime(created.requestedStart)}
                </Typography>
              ) : null}
              <Typography variant="bodyM" color="textMuted.default">
                {created.addressText}
              </Typography>
            </View>
          </Card>
          <Button
            label="See your job"
            fullWidth
            onPress={() => {
              router.dismissAll();
              router.push({ pathname: '/jobs/[id]', params: { id: created.id } });
            }}
          />
          <Button
            label="Done"
            variant="outlinePrimary"
            fullWidth
            onPress={() => router.dismissAll()}
          />
        </View>
      </Screen>
    );
  }

  return (
    <Screen edges={['right', 'bottom', 'left']}>
      <FormScrollView>
        <Card>
          <View style={styles.summary}>
            <Typography variant="heading6" color="text.heading">
              {draft.providerName}
            </Typography>
            <Typography variant="caption" color="textMuted.default">
              {draft.categoryName}
            </Typography>
            <Typography variant="bodyM">
              {formatDay(draft.start)}, {formatTimeRange(draft.start, draft.end)}
            </Typography>
            <Typography variant="caption" color="textMuted.default">
              {formatDuration(draft.durationMinutes)}
            </Typography>
          </View>
        </Card>

        {/* From a session, the customer's own messages are the description. */}
        {store.isFromSession ? null : (
          <TextInput
            label="Describe the problem"
            placeholder="What's wrong, and where in your home?"
            value={store.description}
            onChangeText={(value) => store.setDescription(value)}
            error={store.descriptionError}
            multiline
          />
        )}
        <TextInput
          label="Address"
          placeholder="Area, street, building, floor"
          value={store.address}
          onChangeText={(value) => store.setAddress(value)}
          error={store.addressError}
        />
        <ListGroup>
          <SwitchRow
            label="Urgent"
            supporting="Tells the provider this can't wait"
            value={store.isUrgent}
            onValueChange={() => store.toggleUrgent()}
          />
        </ListGroup>

        {store.error ? <Notice message={store.error} /> : null}
        <Button
          label="Send request"
          fullWidth
          loading={store.isSubmitting}
          onPress={() => store.submit()}
        />
      </FormScrollView>
    </Screen>
  );
});

const styles = StyleSheet.create({
  state: {
    flex: 1,
    justifyContent: 'center',
    gap: theme.spacing.md,
    padding: theme.spacing.lg,
  },
  summary: {
    gap: theme.spacing.xs,
  },
  centered: {
    alignItems: 'center',
  },
});
