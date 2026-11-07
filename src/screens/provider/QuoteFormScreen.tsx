import { router, Stack, useFocusEffect } from 'expo-router';
import { observer } from 'mobx-react-lite';
import { useCallback } from 'react';
import { StyleSheet, View } from 'react-native';

import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { EmptyState } from '@/components/ui/EmptyState';
import { FormScrollView } from '@/components/ui/FormScrollView';
import { IconBadge } from '@/components/ui/IconBadge';
import { Notice } from '@/components/ui/Notice';
import { Screen } from '@/components/ui/Screen';
import { Spinner } from '@/components/ui/Spinner';
import { TextInput } from '@/components/ui/TextInput';
import { Typography } from '@/components/ui/Typography';
import type { RequestItem } from '@/api/requests';
import { formatDay, formatTime } from '@/lib/dateTime';
import { formatPrice } from '@/lib/price';
import { tradeIcon } from '@/lib/tradeIcons';
import { DetailRow } from '@/screens/shared/DetailRow';
import { providerJobStore, REQUEST_NOT_FOUND_MESSAGE } from '@/stores/ProviderJobStore';
import { quoteFormStore } from '@/stores/QuoteFormStore';
import { theme } from '@/theme/theme';

export interface QuoteFormScreenProps {
  // Null when the route's id isn't a request id.
  jobId: string | null;
}

// Back to the job once the server took the quote; the job screen refetches on
// focus and shows it.
async function send(): Promise<void> {
  if (await quoteFormStore.submit()) {
    router.back();
  }
}

// "Trap washer × 2" — the part and how many the AI suggested.
function partLabel({ name, quantity, unit }: RequestItem): string {
  return `${name} × ${quantity}${unit ? ` ${unit}` : ''}`;
}

// The provider's price for one job. No design exists; it borrows the booking
// form (BookingScreen): what is being priced first, then the field, its error
// and one button. The parts the AI suggested are shown for reference with
// their estimated unit prices, never added up.
export const QuoteFormScreen = observer(function QuoteFormScreen({ jobId }: QuoteFormScreenProps) {
  // A revision when the job this was opened from is under way on an agreed
  // price; the server needs a reason for it.
  const isRevision = providerJobStore.jobId === jobId && providerJobStore.canRevise;

  useFocusEffect(
    useCallback(() => {
      if (jobId !== null) {
        quoteFormStore.open(jobId, isRevision);
      }
    }, [jobId, isRevision]),
  );

  const store = quoteFormStore;
  const title = (
    <Stack.Screen options={{ title: isRevision ? 'Revise the price' : 'Send a quote' }} />
  );

  if (jobId === null) {
    return (
      <Screen edges={['right', 'bottom', 'left']} background="surface.background">
        <View style={styles.state}>
          <EmptyState message={REQUEST_NOT_FOUND_MESSAGE} />
        </View>
      </Screen>
    );
  }

  // Until open() runs, the store may still hold another job's price.
  if (store.jobId !== jobId) {
    return (
      <Screen edges={['right', 'bottom', 'left']} background="surface.background">
        {title}
        <View style={styles.state}>
          <Spinner accessibilityLabel="Opening the quote" />
        </View>
      </Screen>
    );
  }

  // The job screen this was opened from has already loaded the job and its
  // brief; the form works without them.
  const job = providerJobStore.jobId === jobId ? providerJobStore.job : null;
  const items = providerJobStore.jobId === jobId ? (providerJobStore.brief?.items ?? []) : [];

  return (
    <Screen edges={['right', 'bottom', 'left']} background="surface.background">
      {title}
      <FormScrollView>
        {job !== null ? (
          <Card variant="flat">
            <View style={styles.job}>
              <IconBadge name={tradeIcon(job.categoryName)} tone="primary" />
              <View style={styles.grow}>
                <Typography variant="heading7Bold" color="text.heading">
                  {job.categoryName}
                </Typography>
                <Typography variant="caption" color="textMuted.default">
                  {job.requestedStart === null
                    ? job.otherPartyName
                    : `${job.otherPartyName} · ${formatDay(job.requestedStart)}, ${formatTime(job.requestedStart)}`}
                </Typography>
              </View>
            </View>
          </Card>
        ) : null}

        {items.length > 0 ? (
          <View style={styles.section}>
            <Typography variant="heading6Semibold" color="text.heading">
              Suggested parts
            </Typography>
            <Card variant="flat">
              <View style={styles.section}>
                {items.map((item) => (
                  <DetailRow
                    key={item.id}
                    label={partLabel(item)}
                    value={
                      item.estimatedUnitPrice === null
                        ? 'No estimate'
                        : `${formatPrice(item.estimatedUnitPrice)} each`
                    }
                  />
                ))}
              </View>
            </Card>
          </View>
        ) : null}

        <View style={styles.section}>
          <Typography variant="bodyM" color="textMuted.default">
            {store.isRevision
              ? 'The customer accepts or declines the new price. Declining keeps the agreed price.'
              : 'The customer accepts or declines this price. Accepting books the time they asked for.'}
          </Typography>
          <TextInput
            label={store.isRevision ? 'New price' : 'Your price'}
            value={store.price}
            onChangeText={(text) => store.setPrice(text)}
            error={store.priceError}
            helperText="In US dollars, paid in cash"
            keyboardType="decimal-pad"
          />
          {store.isRevision ? (
            <TextInput
              label="Why the price changed"
              value={store.reason}
              onChangeText={(text) => store.setReason(text)}
              error={store.reasonError}
              helperText="The customer reads this with the new price"
              multiline
            />
          ) : null}
        </View>
        {store.error ? <Notice message={store.error} /> : null}
        <Button
          label={store.isRevision ? 'Send new price' : 'Send quote'}
          fullWidth
          loading={store.isSubmitting}
          onPress={send}
        />
      </FormScrollView>
    </Screen>
  );
});

const styles = StyleSheet.create({
  state: {
    flex: 1,
    justifyContent: 'center',
    padding: theme.spacing.lg,
  },
  job: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.sm,
  },
  grow: {
    flex: 1,
    gap: theme.spacing.xs,
  },
  section: {
    gap: theme.spacing.sm,
  },
});
