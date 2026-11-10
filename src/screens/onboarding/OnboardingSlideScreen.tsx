import { Image, ScrollView, StyleSheet, View, type ImageSourcePropType } from 'react-native';

import { Button } from '@/components/ui/Button';
import { Link } from '@/components/ui/Link';
import { ProgressSteps } from '@/components/ui/ProgressSteps';
import { Screen } from '@/components/ui/Screen';
import { Typography } from '@/components/ui/Typography';
import { theme } from '@/theme/theme';

export interface OnboardingSlideScreenProps {
  image: ImageSourcePropType;
  title: string;
  subtitle: string;
  step: number; // 0-indexed
  totalSteps: number;
  nextLabel: string;
  onNext: () => void;
  onSkip?: () => void;
}

export function OnboardingSlideScreen({
  image,
  title,
  subtitle,
  step,
  totalSteps,
  nextLabel,
  onNext,
  onSkip,
}: OnboardingSlideScreenProps) {
  return (
    <Screen>
      {/* Scrolls only when a small screen or large text can't fit it all,
          so Next always stays reachable. */}
      <ScrollView contentContainerStyle={styles.container}>
        <View style={styles.skipRow}>
          {onSkip ? <Link label="Skip" onPress={onSkip} variant="muted" /> : null}
        </View>

        <View style={styles.content}>
          {/* Decorative: the title and subtitle carry the step. */}
          <Image source={image} accessible={false} importantForAccessibility="no" />

          <ProgressSteps total={totalSteps} current={step} />

          <View style={styles.text}>
            <Typography variant="heading3" align="center">
              {title}
            </Typography>
            <Typography variant="bodyM" color="textMuted.default" align="center">
              {subtitle}
            </Typography>
          </View>
        </View>

        <Button label={nextLabel} onPress={onNext} fullWidth />
      </ScrollView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  container: {
    flexGrow: 1,
    justifyContent: 'space-between',
    paddingHorizontal: theme.spacing.lg,
    paddingVertical: theme.spacing.lg,
  },
  skipRow: {
    minHeight: theme.touchTarget, // reserves the row even when there's no Skip link, keeps layout stable
    alignItems: 'flex-end',
    justifyContent: 'center',
  },
  content: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    gap: theme.spacing.xl,
  },
  text: {
    gap: theme.spacing.sm,
  },
});
