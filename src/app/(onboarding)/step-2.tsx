import { useRouter } from 'expo-router';

import { OnboardingSlideScreen } from '@/screens/onboarding/OnboardingSlideScreen';
import { onboardingStore } from '@/stores/OnboardingStore';

export default function Step2() {
  const router = useRouter();

  return (
    <OnboardingSlideScreen
      image={require('@/assets/images/Onboarding_image_2.png')}
      title="Schedule Your Way"
      subtitle="Schedule your service at your perfect time"
      step={1}
      totalSteps={3}
      nextLabel="Next"
      onNext={() => router.push('/step-3')}
      onSkip={() => {
        onboardingStore.completeOnboarding();
        router.replace('/login');
      }}
    />
  );
}
