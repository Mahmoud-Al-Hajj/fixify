import { useRouter } from 'expo-router';

import { OnboardingSlideScreen } from '@/screens/onboarding/OnboardingSlideScreen';
import { onboardingStore } from '@/stores/OnboardingStore';

export default function Step1() {
  const router = useRouter();

  return (
    <OnboardingSlideScreen
      image={require('@/assets/images/Onboarding_image_1.png')}
      title="Find Trusted Experts"
      subtitle="Finding the Most Experienced and Trusted People to Help You"
      step={0}
      totalSteps={3}
      nextLabel="Next"
      onNext={() => router.push('/step-2')}
      onSkip={() => {
        onboardingStore.completeOnboarding();
        router.replace('/login');
      }}
    />
  );
}
