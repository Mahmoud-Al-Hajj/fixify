import { memo } from 'react';
import { StyleSheet, View } from 'react-native';

import type { ProviderSearchResult } from '@/api/providers';
import { Avatar } from '@/components/ui/Avatar';
import { Card } from '@/components/ui/Card';
import { MetaRow } from '@/components/ui/MetaRow';
import { Rating } from '@/components/ui/Rating';
import { StatusStamp } from '@/components/ui/StatusStamp';
import { Typography } from '@/components/ui/Typography';
import { formatSlotStart } from '@/lib/dateTime';
import { formatPrice } from '@/lib/price';
import { isAvailableToday, providerDetails } from '@/lib/providerText';
import { formatRating, ratedAverage } from '@/lib/stars';
import { theme } from '@/theme/theme';

export interface ProviderCardProps {
  provider: ProviderSearchResult;
  onPress: (providerId: string) => void;
}

// What TalkBack reads for the card: everything a sighted customer compares.
function cardLabel({ fullName, baseRate, rating, earliestSlot }: ProviderSearchResult): string {
  const parts = [fullName];
  if (baseRate !== null) parts.push(`from ${formatPrice(baseRate)}`);
  const average = ratedAverage(rating);
  parts.push(
    average !== null
      ? `rated ${formatRating(average)} from ${rating.count} ${rating.count === 1 ? 'review' : 'reviews'}`
      : 'no reviews yet',
  );
  if (isAvailableToday(earliestSlot)) parts.push('available today');
  parts.push(
    earliestSlot !== null
      ? `next available ${formatSlotStart(earliestSlot)}`
      : 'no free time in the next 7 days',
  );
  return `${parts.join(', ')}. View profile`;
}

// One search result; pressing it opens the profile. Layout from
// "Tasker list.png" (node 24:3300), reduced to what the server sends: initials
// in place of a photo (never set), no languages or badges.
export const ProviderCard = memo(function ProviderCard({ provider, onPress }: ProviderCardProps) {
  const { id, fullName, baseRate, rating, earliestSlot } = provider;
  const subtitle = providerDetails(provider);

  return (
    <Card
      variant="flat"
      entering="none"
      onPress={() => onPress(id)}
      accessibilityLabel={cardLabel(provider)}>
      <View style={styles.body}>
        <View style={styles.top}>
          <Avatar name={fullName} size="md" />
          <View style={styles.identity}>
            <Typography variant="heading7Bold" color="text.heading">
              {fullName}
            </Typography>
            {subtitle ? (
              <Typography variant="caption" color="textMuted.default">
                {subtitle}
              </Typography>
            ) : null}
          </View>
          {baseRate !== null ? (
            <View style={styles.price}>
              <Typography variant="caption" color="textMuted.default" align="right">
                from
              </Typography>
              <Typography variant="heading6Semibold" color="text.heading" align="right">
                {formatPrice(baseRate)}
              </Typography>
            </View>
          ) : null}
        </View>

        <View style={styles.ratingRow}>
          <Rating average={rating.average} count={rating.count} />
          {isAvailableToday(earliestSlot) ? (
            <StatusStamp tone="open" label="Available today" />
          ) : null}
        </View>

        <MetaRow
          icon="time-outline"
          text={
            earliestSlot !== null
              ? `Next available ${formatSlotStart(earliestSlot)}`
              : 'No free time in the next 7 days'
          }
        />
      </View>
    </Card>
  );
});

const styles = StyleSheet.create({
  body: {
    gap: theme.spacing.sm,
  },
  top: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.sm,
  },
  identity: {
    flex: 1,
    gap: theme.spacing.xs,
  },
  price: {
    alignItems: 'flex-end',
  },
  ratingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: theme.spacing.sm,
  },
});
