import { useRouter } from 'expo-router';

import { OnboardingSlideScreen } from '@/screens/onboarding/OnboardingSlideScreen';
import { onboardingStore } from '@/stores/OnboardingStore';

export default function Step3() {
  const router = useRouter();

  return (
    <OnboardingSlideScreen
      image={require('@/assets/images/Onboarding_image_3.png')}
      title="Stay Connected"
      subtitle="Chat or call your tasker to fine-tune every detail"
      step={2}
      totalSteps={3}
      nextLabel="Get Started"
      onNext={() => {
        onboardingStore.completeOnboarding();
        router.replace('/login');
      }}
    />
  );
}
