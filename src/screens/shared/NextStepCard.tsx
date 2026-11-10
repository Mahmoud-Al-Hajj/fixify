import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';

import { Card } from '@/components/ui/Card';
import { Typography } from '@/components/ui/Typography';
import { theme } from '@/theme/theme';

export interface NextStepCardProps {
  // Where the job stands and what happens next, from the job's store.
  text: string;
  // 'action' while the job waits on the one reading it: solid brand blue, as
  // the status band above it (lib/jobStatus ACTION).
  tone?: 'default' | 'action';
  // An action that goes with it, such as Leave a review.
  children?: ReactNode;
}

// The line under a job's status, on both sides. Keyed by its text, so each
// confirmed change fades in and TalkBack reads it out.
export function NextStepCard({ text, tone = 'default', children }: NextStepCardProps) {
  const isAction = tone === 'action';
  return (
    <View accessibilityLiveRegion="polite">
      <Card key={text} variant={isAction ? 'filled' : 'flat'}>
        <View style={styles.content}>
          <Typography variant="bodyLMedium" color={isAction ? 'text.inverse' : 'text.heading'}>
            {text}
          </Typography>
          {children}
        </View>
      </Card>
    </View>
  );
}

const styles = StyleSheet.create({
  content: {
    gap: theme.spacing.sm,
  },
});
