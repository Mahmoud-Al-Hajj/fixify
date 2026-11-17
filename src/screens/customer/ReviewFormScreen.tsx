import { router, useFocusEffect } from 'expo-router';
import { observer } from 'mobx-react-lite';
import { useCallback } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';

import { Button } from '@/components/ui/Button';
import { EmptyState } from '@/components/ui/EmptyState';
import { FormScrollView } from '@/components/ui/FormScrollView';
import { LoadState } from '@/components/ui/LoadState';
import { Notice } from '@/components/ui/Notice';
import { ProfileHeader } from '@/components/ui/ProfileHeader';
import { Screen } from '@/components/ui/Screen';
import { Spinner } from '@/components/ui/Spinner';
import { StarInput } from '@/components/ui/StarInput';
import { Stars } from '@/components/ui/Stars';
import { SuccessMark } from '@/components/ui/SuccessMark';
import { TextInput } from '@/components/ui/TextInput';
import { Typography } from '@/components/ui/Typography';
import { JOB_NOT_FOUND_MESSAGE, jobStore } from '@/stores/JobStore';
import { reviewFormStore } from '@/stores/ReviewFormStore';
import { theme } from '@/theme/theme';

export interface ReviewFormScreenProps {
  // Null when the route's id isn't a request id.
  jobId: string | null;
}

// Once the server took the review, the screen thanks the customer in place;
// back on the job, it refetches on focus and shows it was reviewed.
function send(): void {
  void reviewFormStore.submit();
}

interface ReviewSentProps {
  rating: number;
  providerName: string | undefined;
}

// The review arrived (approved 2026-11-14, step 5b): the mark, the stars that
// were sent, and where the review now shows.
function ReviewSent({ rating, providerName }: ReviewSentProps) {
  const profile = providerName ? `${providerName}'s profile` : "the provider's profile";
  return (
    <Screen edges={['right', 'bottom', 'left']}>
      {/* Scrolls only when a large font makes it taller than the screen. */}
      <ScrollView contentContainerStyle={styles.sent}>
        <SuccessMark announcement="Review sent" />
        <Typography variant="title" color="text.heading" align="center">
          Thanks for your review
        </Typography>
        <View style={styles.stars}>
          <Stars value={rating} size="lg" />
        </View>
        <Typography variant="body" color="textMuted.default" align="center">
          It&apos;s on {profile} now, where other customers can see it.
        </Typography>
        <Button label="Back to the job" fullWidth onPress={() => router.back()} />
      </ScrollView>
    </Screen>
  );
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
        <LoadState>
          <EmptyState message={JOB_NOT_FOUND_MESSAGE} />
        </LoadState>
      </Screen>
    );
  }

  // Until open() runs, the store may still hold another job's review.
  if (store.jobId !== jobId) {
    return (
      <Screen edges={['right', 'bottom', 'left']}>
        <LoadState>
          <Spinner accessibilityLabel="Opening the review" />
        </LoadState>
      </Screen>
    );
  }

  // The job screen this was opened from has already loaded the job; the form
  // works without it.
  const job = jobStore.jobFor(jobId);
  const providerName = job?.otherPartyName;

  if (store.sentRating !== null) {
    return <ReviewSent rating={store.sentRating} providerName={providerName} />;
  }

  return (
    <Screen edges={['right', 'bottom', 'left']}>
      <FormScrollView align="top">
        {/* Who is being reviewed, as on their profile. */}
        {job !== null ? (
          <ProfileHeader name={job.otherPartyName} subtitle={job.categoryName} stats={[]} />
        ) : null}
        <View style={styles.section}>
          <Typography variant="title" color="text.heading">
            We greatly value your feedback
          </Typography>
          <Typography variant="labelSmall" color="text.heading">
            {job !== null ? 'How was the job?' : 'How do you rate this job?'}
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
        <Button label="Send review" fullWidth loading={store.isSubmitting} onPress={send} />
      </FormScrollView>
    </Screen>
  );
});

const styles = StyleSheet.create({
  section: {
    gap: theme.spacing.sm,
  },
  // As the booking's "Request sent".
  sent: {
    flexGrow: 1,
    justifyContent: 'center',
    gap: theme.spacing.md,
    padding: theme.spacing.lg,
  },
  stars: {
    alignItems: 'center',
  },
});
