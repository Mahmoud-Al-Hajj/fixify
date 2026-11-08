import { memo } from 'react';
import { StyleSheet, View } from 'react-native';

import type { ProviderSearchResult, ProviderSummary } from '@/api/providers';
import { Avatar } from '@/components/ui/Avatar';
import { Card } from '@/components/ui/Card';
import { Icon } from '@/components/ui/Icon';
import { Rating } from '@/components/ui/Rating';
import { Typography } from '@/components/ui/Typography';
import { formatSlotStart } from '@/lib/dateTime';
import { formatPrice } from '@/lib/price';
import { formatRating, ratedAverage } from '@/lib/stars';
import { theme } from '@/theme/theme';

export interface ProviderCardProps {
  provider: ProviderSearchResult;
  onPress: (providerId: string) => void;
}

function experience(years: number): string {
  if (years === 0) return 'Less than 1 year experience';
  return `${years} ${years === 1 ? 'year' : 'years'} experience`;
}

// "Metn · 8 years experience", leaving out what the provider hasn't set.
// Also the profile header's subtitle.
export function details({ area, yearsExperience }: ProviderSummary): string | null {
  const parts = [area, yearsExperience === null ? null : experience(yearsExperience)];
  const set = parts.filter((part): part is string => part !== null);
  return set.length > 0 ? set.join(' · ') : null;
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
  const subtitle = details(provider);

  return (
    <Card variant="flat" onPress={() => onPress(id)} accessibilityLabel={cardLabel(provider)}>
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
              <Typography variant="heading7Bold" color="text.heading" align="right">
                {formatPrice(baseRate)}
              </Typography>
            </View>
          ) : null}
        </View>

        <Rating average={rating.average} count={rating.count} />

        <View style={styles.row}>
          <Icon name="time-outline" size="sm" color="textMuted.subtle" />
          <Typography variant="caption" color="textMuted.default">
            {earliestSlot !== null
              ? `Next available ${formatSlotStart(earliestSlot)}`
              : 'No free time in the next 7 days'}
          </Typography>
        </View>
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
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.xs,
  },
});
