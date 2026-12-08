import { router, Stack, useFocusEffect } from 'expo-router';
import { observer } from 'mobx-react-lite';
import { useCallback } from 'react';
import { StyleSheet, View } from 'react-native';

import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Chip } from '@/components/ui/Chip';
import { ChipRow } from '@/components/ui/ChipRow';
import { EmptyState } from '@/components/ui/EmptyState';
import { FormScrollView } from '@/components/ui/FormScrollView';
import { IconBadge } from '@/components/ui/IconBadge';
import { LoadState } from '@/components/ui/LoadState';
import { Notice } from '@/components/ui/Notice';
import { Screen } from '@/components/ui/Screen';
import { Section } from '@/components/ui/Section';
import { Spinner } from '@/components/ui/Spinner';
import { TextInput } from '@/components/ui/TextInput';
import { Typography } from '@/components/ui/Typography';
import { formatDay, formatTime } from '@/lib/dateTime';
import { formatPrice } from '@/lib/price';
import { tradeIcon } from '@/lib/tradeIcons';
import { PartRows } from '@/screens/shared/jobs/PartRows';
import {
  providerJobStore,
  REQUEST_NOT_FOUND_MESSAGE,
} from '@/stores/provider-jobs/ProviderJobStore';
import {
  quoteFormStore,
  RETURN_PRICING,
  type ReturnPricing,
} from '@/stores/provider-jobs/QuoteFormStore';
import { theme } from '@/theme/theme';

const RETURN_QUESTION = 'Price for this return visit';
const RETURN_CHOICES: readonly { pricing: ReturnPricing; label: string }[] = [
  { pricing: RETURN_PRICING.FREE, label: 'Free' },
  { pricing: RETURN_PRICING.LOWER, label: 'Lower price' },
];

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

// The provider's price for one job. No design exists; it borrows the booking
// form (BookingScreen): what is being priced first, then the field, its error
// and one button. The job's parts are shown for reference.
export const QuoteFormScreen = observer(function QuoteFormScreen({ jobId }: QuoteFormScreenProps) {
  // A revision when the job this was opened from is under way on an agreed
  // price; the server needs a reason for it.
  const isRevision = providerJobStore.isOpen(jobId) && providerJobStore.canRevise;
  // A return visit's cap, the original's price, first quote or revised.
  const cap = providerJobStore.jobFor(jobId)?.returnOf?.price ?? null;

  useFocusEffect(
    useCallback(() => {
      if (jobId !== null) {
        quoteFormStore.open(jobId, isRevision, cap);
      }
    }, [jobId, isRevision, cap]),
  );

  const store = quoteFormStore;
  const title = (
    <Stack.Screen options={{ title: isRevision ? 'Revise the price' : 'Send a quote' }} />
  );

  if (jobId === null) {
    return (
      <Screen edges={['right', 'bottom', 'left']} background="surface.background">
        <LoadState>
          <EmptyState message={REQUEST_NOT_FOUND_MESSAGE} />
        </LoadState>
      </Screen>
    );
  }

  // Until open() runs, the store may still hold another job's price.
  if (store.jobId !== jobId) {
    return (
      <Screen edges={['right', 'bottom', 'left']} background="surface.background">
        {title}
        <LoadState>
          <Spinner accessibilityLabel="Opening the quote" />
        </LoadState>
      </Screen>
    );
  }

  // The job screen this was opened from has already loaded the job and its
  // brief; the form works without them.
  const job = providerJobStore.jobFor(jobId);
  const items = providerJobStore.isOpen(jobId) ? providerJobStore.parts : [];

  return (
    <Screen edges={['right', 'bottom', 'left']} background="surface.background">
      {title}
      <FormScrollView align="top">
        {job !== null ? (
          <Card variant="flat">
            <View style={styles.job}>
              <IconBadge name={tradeIcon(job.categoryName)} tone="primary" />
              <View style={styles.grow}>
                <Typography variant="label" color="text.heading">
                  {job.categoryName}
                </Typography>
                <Typography variant="bodySmall" color="textMuted.default">
                  {job.requestedStart === null
                    ? job.otherPartyName
                    : `${job.otherPartyName} · ${formatDay(job.requestedStart)}, ${formatTime(job.requestedStart)}`}
                </Typography>
              </View>
            </View>
          </Card>
        ) : null}

        {items.length > 0 ? (
          <Section title="Parts" variant="card">
            <PartRows items={items} />
          </Section>
        ) : null}

        <View style={styles.section}>
          <Typography variant="body" color="textMuted.default">
            {store.isRevision
              ? 'The customer accepts or declines the new price. Declining keeps the agreed price.'
              : 'The customer accepts or declines this price. Accepting books the time they asked for.'}
          </Typography>
          {store.cap !== null && store.onlyFree ? (
            <Section title={RETURN_QUESTION} variant="card">
              <Typography variant="body" color="text.heading">
                Free: the earlier job was free too, so this one can only be free.
              </Typography>
            </Section>
          ) : null}
          {store.cap !== null && !store.onlyFree ? (
            <Section title={RETURN_QUESTION} variant="card">
              <Typography variant="bodySmall" color="textMuted.default">
                {`The earlier job wasn't right, so it's free or less than ${formatPrice(store.cap)}.`}
              </Typography>
              <ChipRow accessibilityLabel={RETURN_QUESTION} selection="single">
                {RETURN_CHOICES.map(({ pricing, label }) => (
                  <Chip
                    key={pricing}
                    label={label}
                    selected={store.pricing === pricing}
                    selection="single"
                    onPress={() => store.choosePricing(pricing)}
                  />
                ))}
              </ChipRow>
              {store.pricingError ? (
                <Typography variant="bodySmall" color="status.error">
                  {store.pricingError}
                </Typography>
              ) : null}
            </Section>
          ) : null}
          {store.showsPrice ? (
            <TextInput
              label={store.isRevision ? 'New price' : 'Your price'}
              value={store.price}
              onChangeText={(text) => store.setPrice(text)}
              error={store.priceError}
              helperText={
                store.cap === null
                  ? 'In US dollars, paid in cash'
                  : `Less than ${formatPrice(store.cap)}, in US dollars, paid in cash`
              }
              keyboardType="decimal-pad"
            />
          ) : null}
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
