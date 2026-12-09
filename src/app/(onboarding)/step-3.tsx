import { OnboardingSlideScreen } from '@/screens/onboarding/OnboardingSlideScreen';
import { onboardingStore } from '@/stores/auth/OnboardingStore';

export default function Step3() {
  return (
    <OnboardingSlideScreen
      image={require('@/assets/images/Onboarding_image_3.png')}
      title="Stay connected"
      subtitle="Call your provider to fine-tune every detail"
      step={2}
      totalSteps={3}
      nextLabel="Get started"
      onNext={() => onboardingStore.completeOnboarding()}
    />
  );
}
