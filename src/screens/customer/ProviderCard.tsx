import { memo } from 'react';
import { StyleSheet, View } from 'react-native';

import type { ProviderSearchResult } from '@/api/providers';
import { Card } from '@/components/ui/Card';
import { Icon } from '@/components/ui/Icon';
import { Typography } from '@/components/ui/Typography';
import { formatSlotStart } from '@/lib/dateTime';
import { formatPrice } from '@/lib/price';
import { theme } from '@/theme/theme';

export interface ProviderCardProps {
  provider: ProviderSearchResult;
}

function experience(years: number): string {
  if (years === 0) return 'Less than 1 year experience';
  return `${years} ${years === 1 ? 'year' : 'years'} experience`;
}

// "Metn · 8 years experience", leaving out what the provider hasn't set.
function details({ area, yearsExperience }: ProviderSearchResult): string | null {
  const parts = [area, yearsExperience === null ? null : experience(yearsExperience)];
  const set = parts.filter((part): part is string => part !== null);
  return set.length > 0 ? set.join(' · ') : null;
}

// One search result. Layout from "Tasker list.png", reduced to what the server
// sends: no avatar (never set), languages or badges.
export const ProviderCard = memo(function ProviderCard({ provider }: ProviderCardProps) {
  const { fullName, baseRate, rating, earliestSlot } = provider;
  const subtitle = details(provider);

  return (
    <Card>
      <View style={styles.body}>
        <View style={styles.top}>
          <View style={styles.identity}>
            <Typography variant="heading7Bold" color="text.heading">
              {fullName}
            </Typography>
            {subtitle ? (
              <Typography variant="caption" color="textMuted.subtle">
                {subtitle}
              </Typography>
            ) : null}
          </View>
          {baseRate !== null ? (
            <View style={styles.price}>
              <Typography variant="caption" color="textMuted.subtle" align="right">
                from
              </Typography>
              <Typography variant="heading7Bold" color="text.heading" align="right">
                {formatPrice(baseRate)}
              </Typography>
            </View>
          ) : null}
        </View>

        <View style={styles.row}>
          {/* No star without reviews, so it never reads as a rating. */}
          {rating.count > 0 && rating.average !== null ? (
            <>
              <Icon name="star" size="sm" color="secondary.default" />
              <Typography variant="captionL">{rating.average.toFixed(1)}</Typography>
              <Typography variant="caption" color="textMuted.subtle">
                ({rating.count} {rating.count === 1 ? 'review' : 'reviews'})
              </Typography>
            </>
          ) : (
            <Typography variant="caption" color="textMuted.subtle">
              No reviews yet
            </Typography>
          )}
        </View>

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
    justifyContent: 'space-between',
    gap: theme.spacing.md,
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
