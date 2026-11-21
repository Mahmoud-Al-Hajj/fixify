import { Image } from 'expo-image';
import { StyleSheet, View } from 'react-native';

import { Card } from '@/components/ui/Card';
import { IconBadge } from '@/components/ui/IconBadge';
import { Logo } from '@/components/ui/Logo';
import { MetaRow } from '@/components/ui/MetaRow';
import { Notice } from '@/components/ui/Notice';
import type { PhotoSource } from '@/components/ui/PhotoViewer';
import { Skeleton } from '@/components/ui/Skeleton';
import { Typography } from '@/components/ui/Typography';
import type { IntakeDiagnosis } from '@/api/intake';
import { MAX_OBSERVATIONS } from '@/lib/diagnosis';
import { NO_TRADE_LINE, SHARE_DISCLAIMER } from '@/lib/diagnosisText';
import { serviceTypeLabel } from '@/lib/serviceType';
import type { ShareTarget } from '@/lib/share';
import { tradeIcon } from '@/lib/tradeIcons';
import { theme } from '@/theme/theme';

export interface ShareCardPhoto {
  source: PhotoSource;
  // Until then a skeleton covers the frame, and Share waits for it.
  isLoaded: boolean;
  onLoad: () => void;
  onError: () => void;
}

export interface DiagnosisShareCardProps {
  diagnosis: IntakeDiagnosis;
  // Shown when the customer turned their photo on.
  photo: ShareCardPhoto | null;
  // The view captured as the shared image.
  previewRef: ShareTarget;
  // The whole card as one item for TalkBack.
  accessibilityLabel: string;
}

// The diagnosis as the image that is shared: the very view on screen, so what
// the customer sees is what is sent. No design frame; it borrows
// "Tasker's Profile.png"'s summary card.
export function DiagnosisShareCard({
  diagnosis,
  photo,
  previewRef,
  accessibilityLabel,
}: DiagnosisShareCardProps) {
  const { category } = diagnosis;
  return (
    // collapsable: Android would otherwise flatten the view, leaving nothing
    // to capture.
    <View
      ref={previewRef}
      collapsable={false}
      accessible
      accessibilityLabel={accessibilityLabel}
      style={styles.capture}>
      <Card variant="flat" entering="none">
        <View style={styles.body}>
          <Logo />
          <Typography variant="title" color="text.heading">
            {diagnosis.title}
          </Typography>
          <View style={styles.trade}>
            {category !== null ? <IconBadge name={tradeIcon(category)} tone="primary" /> : null}
            <View style={styles.tradeText}>
              <Typography variant="label" color="text.heading">
                {category ?? NO_TRADE_LINE}
              </Typography>
              <Typography variant="bodySmall" color="textMuted.default">
                {serviceTypeLabel(diagnosis.serviceType)}
              </Typography>
            </View>
          </View>
          {/* Where the job screens put it: before what the AI noticed. */}
          {diagnosis.safetyNote !== null ? (
            <Notice message={diagnosis.safetyNote} tone="warning" />
          ) : null}
          {diagnosis.observations.length > 0 ? (
            <View style={styles.observations}>
              {diagnosis.observations.slice(0, MAX_OBSERVATIONS).map((observation, index) => (
                <MetaRow key={`${index}-${observation}`} icon="eye-outline" text={observation} />
              ))}
            </View>
          ) : null}
          {photo !== null ? (
            <View style={styles.photo}>
              <Image
                source={photo.source}
                style={styles.fill}
                contentFit="cover"
                onLoad={photo.onLoad}
                onError={photo.onError}
              />
              {/* Absolute: it lies over the photo while the photo loads. */}
              {!photo.isLoaded ? (
                <View style={styles.fill}>
                  <Skeleton shape="photo" />
                </View>
              ) : null}
            </View>
          ) : null}
          <Typography variant="labelSmall" color="textMuted.default">
            {SHARE_DISCLAIMER}
          </Typography>
        </View>
      </Card>
    </View>
  );
}

const styles = StyleSheet.create({
  // Filled, so the image's corners outside the card's radius are white, not
  // transparent (a chat app turns those black).
  capture: {
    backgroundColor: theme.colors.surface.default,
    padding: theme.spacing.sm,
  },
  body: {
    gap: theme.spacing.md,
  },
  trade: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.sm,
  },
  tradeText: {
    flex: 1,
    gap: theme.spacing.xs,
  },
  observations: {
    gap: theme.spacing.xs,
  },
  photo: {
    aspectRatio: theme.photoCompare.aspectRatio,
    borderRadius: theme.radii.md,
    overflow: 'hidden',
  },
  fill: {
    ...StyleSheet.absoluteFill,
  },
});
