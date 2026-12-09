import { useRouter } from 'expo-router';

import { OnboardingSlideScreen } from '@/screens/onboarding/OnboardingSlideScreen';
import { onboardingStore } from '@/stores/auth/OnboardingStore';

export default function Step1() {
  const router = useRouter();

  return (
    <OnboardingSlideScreen
      image={require('@/assets/images/Onboarding_image_1.png')}
      title="Find trusted experts"
      subtitle="Finding the most experienced and trusted people to help you"
      step={0}
      totalSteps={3}
      nextLabel="Next"
      onNext={() => router.push('/step-2')}
      onSkip={() => onboardingStore.completeOnboarding()}
    />
  );
}
