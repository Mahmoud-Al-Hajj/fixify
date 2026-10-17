import { useRouter } from "expo-router";
import { observer } from "mobx-react-lite";
import { StyleSheet, View } from "react-native";

import { Button } from "@/components/ui/Button";
import { Logo } from "@/components/ui/Logo";
import { Screen } from "@/components/ui/Screen";
import { Typography } from "@/components/ui/Typography";
import { authStore } from "@/stores/AuthStore";
import { theme } from "@/theme/theme";

// Matching Figma node 24:8323 ("Sign up" / Welcome screen, file Lh6ZmllxF1t4Sxi8aC1Prm).
// Target values: heading 24/600/28 `text.secondary`, subtitle 14/400/20 `textMuted.default`,
// button radius `radii.md`(12) + padding `spacing.lg`x`spacing.sm`, row gaps `spacing.md`(16).
export const LoginScreen = observer(function LoginScreen() {
  const router = useRouter();

  return (
    <Screen>
      <View style={styles.container}>
        <View style={styles.header}>
          <Logo size="md" />

          <Typography variant="heading2" color="text.secondary" align="center">
            Welcome
          </Typography>
          <Typography variant="bodyM" color="textMuted.default" align="center">
            Create an account or login to your existing account
          </Typography>
          {authStore.signedOutNotice ? (
            <Typography variant="captionS" color="status.error" align="center">
              {authStore.signedOutNotice}
            </Typography>
          ) : null}
        </View>

        <View style={styles.actions}>
          <Button label="Continue with Email" onPress={() => router.push('/signup')} fullWidth />

          <View style={styles.divider}>
            <View style={styles.dividerLine} />
            <Typography variant="captionS" color="textMuted.subtle">
              or
            </Typography>
            <View style={styles.dividerLine} />
          </View>

          <Button label="Continue with Google" onPress={() => {}} variant="outline" fullWidth />
        </View>
      </View>
    </Screen>
  );
});

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: "center",
    paddingHorizontal: theme.spacing.lg,
    gap: theme.spacing.xl, // approximate — Figma's actual gap (~20px) has no clean token match
  },
  header: {
    alignItems: "center",
    gap: theme.spacing.md,
  },
  actions: {
    gap: theme.spacing.md,
  },
  divider: {
    flexDirection: "row",
    alignItems: "center",
    gap: theme.spacing.sm,
  },
  dividerLine: {
    flex: 1,
    height: 1,
    backgroundColor: theme.colors.textMuted.disabled,
  },
});
