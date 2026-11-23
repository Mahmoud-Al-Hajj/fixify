import { StyleSheet, View } from 'react-native';

import { Chip } from '@/components/ui/Chip';
import { ChipRow } from '@/components/ui/ChipRow';
import { IconBadge } from '@/components/ui/IconBadge';
import { MetaRow } from '@/components/ui/MetaRow';
import { Typography } from '@/components/ui/Typography';
import { INTAKE_STARTERS } from '@/lib/intakeText';
import { theme } from '@/theme/theme';

export interface IntakeGuideProps {
  // False once the customer has started a draft.
  showsStarters: boolean;
  // Puts the line in the composer; never sends it.
  onPickStarter: (line: string) => void;
}

// The empty conversation: what to write, the two photos that help most (wide,
// then close), and opening lines to start from (docs/ui-research-3-2026-11-17.md).
export function IntakeGuide({ showsStarters, onPickStarter }: IntakeGuideProps) {
  return (
    <View style={styles.guide}>
      <View style={styles.intro}>
        <IconBadge name="sparkles" tone="primary" />
        <Typography variant="title" color="text.heading">
          Tell us what&apos;s wrong
        </Typography>
        <Typography variant="body" color="textMuted.default">
          Say where it is, since when, and what you see or hear. Fixify AI suggests the trade.
        </Typography>
      </View>
      <View style={styles.tips}>
        <MetaRow icon="camera-outline" text="One photo of the whole area" />
        <MetaRow icon="search-outline" text="One close-up of the problem" />
      </View>
      {showsStarters ? (
        <View style={styles.tips}>
          <Typography variant="labelSmall" color="textMuted.default">
            Or start with
          </Typography>
          <ChipRow accessibilityLabel="Start with">
            {INTAKE_STARTERS.map((line) => (
              <Chip
                key={line}
                label={line}
                selected={false}
                selection="action"
                onPress={() => onPickStarter(line)}
              />
            ))}
          </ChipRow>
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  guide: {
    gap: theme.spacing.lg,
  },
  intro: {
    gap: theme.spacing.sm,
  },
  tips: {
    gap: theme.spacing.sm,
  },
});
