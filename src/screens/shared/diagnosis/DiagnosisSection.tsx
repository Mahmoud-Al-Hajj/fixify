import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated from 'react-native-reanimated';

import type { IntakeDiagnosis } from '@/api/intake';
import { IconBadge } from '@/components/ui/IconBadge';
import { MetaRow } from '@/components/ui/MetaRow';
import { Notice } from '@/components/ui/Notice';
import { ObservationRow } from '@/components/ui/ObservationRow';
import type { PhotoSource } from '@/components/ui/PhotoViewer';
import { Section } from '@/components/ui/Section';
import { Typography } from '@/components/ui/Typography';
import { confidenceLabel } from '@/lib/confidence';
import type { ObservationView } from '@/lib/diagnosis';
import { formatDuration } from '@/lib/dateTime';
import { revealEntering } from '@/lib/motion';
import { serviceTypeLabel } from '@/lib/serviceType';
import { tradeIcon } from '@/lib/tradeIcons';
import { DetailRow } from '@/screens/shared/pieces/DetailRow';
import { DiagnosisFacts } from '@/screens/shared/diagnosis/DiagnosisFacts';
import { theme } from '@/theme/theme';

// Over the photo an observation opens: the box is the AI's guess.
const SPOT_CAPTION = 'Where the AI looked. A suggestion, not a finding.';

export interface DiagnosisSectionProps {
  diagnosis: IntakeDiagnosis;
  // What it noticed, each with where in a photo when it was seen in one.
  observations: readonly ObservationView[];
  // A photo's image source, from the store that holds the photos.
  photoSource: (url: string) => PhotoSource;
  // Read by TalkBack after an observation seen in a photo, worded for the
  // side looking.
  spotHint: string;
  // Above the title: that it is the AI's read, worded for the side looking.
  note: string;
  // Under the title: how sure it is, in words (intake), in place of the
  // Confidence row.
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
  observations,
  photoSource,
  spotHint,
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
        {observations.length > 0 ? (
          <View style={styles.observations}>
            <Typography variant="labelSmall" color="textMuted.default">
              What it noticed
            </Typography>
            {observations.map(({ text, spot }, index) => (
              <Animated.View
                key={`${index}-${text}`}
                entering={reveal ? revealEntering(index) : undefined}>
                <ObservationRow
                  icon="eye-outline"
                  text={text}
                  spot={
                    spot !== null
                      ? {
                          source: photoSource(spot.photo.url),
                          box: spot.box,
                          captionLabel: SPOT_CAPTION,
                          hint: spotHint,
                        }
                      : undefined
                  }
                />
              </Animated.View>
            ))}
          </View>
        ) : null}
        <DiagnosisFacts
          items={[
            {
              icon:
                diagnosis.category !== null ? tradeIcon(diagnosis.category) : 'construct-outline',
              text: diagnosis.category ?? 'No trade fits',
              accessibilityLabel: `Suggested trade: ${diagnosis.category ?? 'none fits'}`,
            },
            {
              icon: 'construct-outline',
              text: serviceTypeLabel(diagnosis.serviceType),
              accessibilityLabel: `Kind of job: ${serviceTypeLabel(diagnosis.serviceType)}`,
            },
            {
              icon: 'time-outline',
              text: `${formatDuration(diagnosis.durationMinutes)} on site`,
              accessibilityLabel: `Time on site: ${formatDuration(diagnosis.durationMinutes)}`,
            },
          ]}
        />
        {/* The intake says it under the title instead. */}
        {guidance === undefined ? (
          <DetailRow label="Confidence" value={confidenceLabel(diagnosis.confidence)} />
        ) : null}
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
    gap: theme.spacing.lg,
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
    gap: theme.spacing.sm,
  },
});
