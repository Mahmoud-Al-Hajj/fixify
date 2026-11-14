import { StyleSheet } from 'react-native';

import { STACK_ANIMATION } from '@/lib/motion';
import { resolveColor, resolveFontFamily, theme } from '@/theme/theme';

// The Stack options of both signed-in groups: no header on the tabs; a pushed
// screen turns it on and gets a back button and a centred title.
export function pushedScreenOptions() {
  return {
    headerShown: false,
    animation: STACK_ANIMATION,
    headerTitleAlign: 'center' as const,
    headerShadowVisible: false,
    headerTintColor: resolveColor('text.primary'),
    headerStyle: styles.header,
    headerTitleStyle: styles.title,
  };
}

const styles = StyleSheet.create({
  header: {
    backgroundColor: theme.colors.surface.default,
  },
  title: {
    fontFamily: resolveFontFamily('titleSmall'),
    fontSize: theme.fontSizes.titleSmall,
  },
});
