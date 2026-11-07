import { router, useFocusEffect } from 'expo-router';
import { observer } from 'mobx-react-lite';
import { useCallback } from 'react';
import { StyleSheet, View } from 'react-native';

import { Button } from '@/components/ui/Button';
import { EmptyState } from '@/components/ui/EmptyState';
import { FormScrollView } from '@/components/ui/FormScrollView';
import { Notice } from '@/components/ui/Notice';
import { Screen } from '@/components/ui/Screen';
import { Spinner } from '@/components/ui/Spinner';
import { StarInput } from '@/components/ui/StarInput';
import { TextInput } from '@/components/ui/TextInput';
import { Typography } from '@/components/ui/Typography';
import { JOB_NOT_FOUND_MESSAGE, jobStore } from '@/stores/JobStore';
import { reviewFormStore } from '@/stores/ReviewFormStore';
import { theme } from '@/theme/theme';

export interface ReviewFormScreenProps {
  // Null when the route's id isn't a request id.
  jobId: string | null;
}

// Back to the job once the server took the review; the job screen refetches
// on focus and shows it was reviewed.
async function send(): Promise<void> {
  if (await reviewFormStore.submit()) {
    router.back();
  }
}

// The customer's review of a completed job ("Final payment.png", Leave a
// Review): one star rating, as the server takes one, and an optional comment.
export const ReviewFormScreen = observer(function ReviewFormScreen({
  jobId,
}: ReviewFormScreenProps) {
  useFocusEffect(
    useCallback(() => {
      if (jobId !== null) {
        reviewFormStore.open(jobId);
      }
    }, [jobId]),
  );

  const store = reviewFormStore;

  if (jobId === null) {
    return (
      <Screen edges={['right', 'bottom', 'left']}>
        <View style={styles.state}>
          <EmptyState message={JOB_NOT_FOUND_MESSAGE} />
        </View>
      </Screen>
    );
  }

  // Until open() runs, the store may still hold another job's review.
  if (store.jobId !== jobId) {
    return (
      <Screen edges={['right', 'bottom', 'left']}>
        <View style={styles.state}>
          <Spinner accessibilityLabel="Opening the review" />
        </View>
      </Screen>
    );
  }

  // The job screen this was opened from has already loaded the job; the form
  // works without it.
  const providerName = jobStore.jobId === jobId ? jobStore.job?.otherPartyName : undefined;

  return (
    <Screen edges={['right', 'bottom', 'left']}>
      <FormScrollView>
        <View style={styles.section}>
          <Typography variant="heading4" color="text.heading">
            We greatly value your feedback
          </Typography>
          <Typography variant="captionL" color="text.heading">
            {providerName ? `How do you rate ${providerName}?` : 'How do you rate this job?'}
          </Typography>
          <StarInput
            value={store.rating}
            onChange={(rating) => store.setRating(rating)}
            error={store.ratingError}
          />
        </View>
        <TextInput
          label="Please share your experience (optional)"
          value={store.comment}
          onChangeText={(text) => store.setComment(text)}
          error={store.commentError}
          multiline
        />
        {store.error ? <Notice message={store.error} /> : null}
        <Button label="Submit" fullWidth loading={store.isSubmitting} onPress={send} />
      </FormScrollView>
    </Screen>
  );
});

const styles = StyleSheet.create({
  state: {
    flex: 1,
    justifyContent: 'center',
    padding: theme.spacing.lg,
  },
  section: {
    gap: theme.spacing.sm,
  },
});
