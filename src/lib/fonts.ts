import { Inter_400Regular } from '@expo-google-fonts/inter/400Regular';
import { Inter_500Medium } from '@expo-google-fonts/inter/500Medium';
import { Inter_600SemiBold } from '@expo-google-fonts/inter/600SemiBold';
import { Inter_700Bold } from '@expo-google-fonts/inter/700Bold';
import { Inter_800ExtraBold } from '@expo-google-fonts/inter/800ExtraBold';
import { loadAsync } from 'expo-font';

import { theme } from '@/theme/theme';

// The one place the app loads fonts: the five Inter weights the type scale
// uses, under the family names theme.fontFamilies gives them. Imported one
// weight at a time so the other thirteen files stay out of the bundle.
export function loadFonts(): Promise<void> {
  return loadAsync({
    [theme.fontFamilies[400]]: Inter_400Regular,
    [theme.fontFamilies[500]]: Inter_500Medium,
    [theme.fontFamilies[600]]: Inter_600SemiBold,
    [theme.fontFamilies[700]]: Inter_700Bold,
    [theme.fontFamilies[800]]: Inter_800ExtraBold,
  });
}
