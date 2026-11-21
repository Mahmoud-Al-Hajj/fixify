import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated from 'react-native-reanimated';

import type { IntakeDiagnosis } from '@/api/intake';
import { IconBadge } from '@/components/ui/IconBadge';
import { MetaRow } from '@/components/ui/MetaRow';
import { Notice } from '@/components/ui/Notice';
import { Section } from '@/components/ui/Section';
import { Typography } from '@/components/ui/Typography';
import { confidenceLabel } from '@/lib/confidence';
import { formatDuration } from '@/lib/dateTime';
import { revealEntering } from '@/lib/motion';
import { serviceTypeLabel } from '@/lib/serviceType';
import { tradeIcon } from '@/lib/tradeIcons';
import { DetailRow } from '@/screens/shared/DetailRow';
import { theme } from '@/theme/theme';

export interface DiagnosisSectionProps {
  diagnosis: IntakeDiagnosis;
  // Above the title: that it is the AI's read, worded for the side looking.
  note: string;
  // Under the title: what the customer can do about the confidence (intake).
  guidance?: string;
  // False where the AI's own message already says it (the intake's bubble).
  showsExplanation?: boolean;
  // A result that just arrived: what it noticed enters one item at a time.
  reveal?: boolean;
  // After the facts, inside the card: the intake's parts and actions.
  children?: ReactNode;
}

// The AI's diagnosis, on both job screens and in the intake: labelled a
// suggestion, urgent under the title, the safety note first when there is
// one, then what it noticed, its confidence, the trade it suggests, the kind
// of job, the time on site and why.
export function DiagnosisSection({
  diagnosis,
  note,
  guidance,
  showsExplanation = true,
  reveal = false,
  children,
}: DiagnosisSectionProps) {
  return (
    <Section title="AI diagnosis" variant="card">
      {/* Each part its own group, a wider gap between them than inside. */}
      <View style={styles.groups}>
        <View style={styles.lead}>
          {diagnosis.category !== null ? (
            <IconBadge name={tradeIcon(diagnosis.category)} tone="primary" />
          ) : null}
          {/* Read out when it arrives. */}
          <View accessibilityLiveRegion="polite" style={styles.heading}>
            <Typography variant="labelSmall" color="secondary.ink">
              {note}
            </Typography>
            <Typography variant="titleSmall" color="text.heading">
              {diagnosis.title}
            </Typography>
            {/* Under the title, so it is seen first. */}
            {diagnosis.isUrgent ? (
              <MetaRow icon="alert-circle-outline" text="Urgent" color="urgent" />
            ) : null}
            {guidance !== undefined ? (
              <Typography variant="body" color="textMuted.default">
                {guidance}
              </Typography>
            ) : null}
          </View>
        </View>
        {diagnosis.safetyNote !== null ? (
          <Notice message={diagnosis.safetyNote} tone="warning" />
        ) : null}
        {/* What the AI saw in the messages and photos; none before prompt v5. */}
        {diagnosis.observations.length > 0 ? (
          <View style={styles.observations}>
            <Typography variant="labelSmall" color="textMuted.default">
              What it noticed
            </Typography>
            {diagnosis.observations.map((observation, index) => (
              <Animated.View
                key={`${index}-${observation}`}
                entering={reveal ? revealEntering(index) : undefined}>
                <MetaRow icon="eye-outline" text={observation} />
              </Animated.View>
            ))}
          </View>
        ) : null}
        <View style={styles.facts}>
          <DetailRow label="Confidence" value={confidenceLabel(diagnosis.confidence)} />
          <DetailRow label="Suggested trade" value={diagnosis.category ?? 'None fits'} />
          <DetailRow label="Kind of job" value={serviceTypeLabel(diagnosis.serviceType)} />
          <DetailRow label="Time on site" value={formatDuration(diagnosis.durationMinutes)} />
        </View>
        {showsExplanation ? (
          <Typography variant="body" color="text.heading">
            {diagnosis.explanation}
          </Typography>
        ) : null}
        {children}
      </View>
    </Section>
  );
}

const styles = StyleSheet.create({
  groups: {
    gap: theme.spacing.md,
  },
  facts: {
    gap: theme.spacing.sm,
  },
  lead: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: theme.spacing.sm,
  },
  heading: {
    flex: 1,
    gap: theme.spacing.xs,
  },
  observations: {
    gap: theme.spacing.xs,
  },
});
