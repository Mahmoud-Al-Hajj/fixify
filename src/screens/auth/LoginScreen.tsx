import { SymbolView } from "expo-symbols";
import { StyleSheet, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { Button } from "@/components/ui/Button";
import { Typography } from "@/components/ui/Typography";
import { resolveColor, theme } from "@/theme/theme";

// Matching Figma node 24:8323 ("Sign up" / Welcome screen, file Lh6ZmllxF1t4Sxi8aC1Prm).
// Target values: heading 24/600/28 `text.secondary`, subtitle 14/400/20 `textMuted.default`,
// button radius `radii.md`(12) + padding `spacing.lg`x`spacing.sm`, row gaps `spacing.md`(16).
export function LoginScreen() {
  return (
    <SafeAreaView style={styles.safeArea}>
      <View style={styles.container}>
        <View style={styles.header}>
          <Typography variant="heading3" align="center">
            FIXIFY
          </Typography>

          <Typography variant="heading2" color="text.secondary" align="center">
            Welcome
          </Typography>
          <Typography variant="bodyM" color="textMuted.default" align="center">
            Create an account or login to your existing account
          </Typography>
        </View>

        <View style={styles.actions}>
          <Button label="Email or Phone number" onPress={() => {}} fullWidth />

          <View style={styles.divider}>
            <View style={styles.dividerLine} />
            <Typography variant="captionS" color="textMuted.subtle">
              or
            </Typography>
            <View style={styles.dividerLine} />
          </View>

          {/* TEMP: placeholder icons — real Google/Apple assets not available yet */}
          <Button
            label="Continue with Google"
            onPress={() => {}}
            variant="outline"
            fullWidth
            leftIcon={
              <Typography variant="captionL" color="primary.default">
                G
              </Typography>
            }
          />
          <Button
            label="Continue with Apple"
            onPress={() => {}}
            variant="inverse"
            fullWidth
            leftIcon={
              <SymbolView
                name={{ ios: "applelogo" }}
                size={18}
                tintColor={resolveColor("text.inverse")}
              />
            }
          />
        </View>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: theme.colors.surface.default,
  },
  container: {
    flex: 1,
    justifyContent: "center",
    paddingHorizontal: theme.spacing.lg,
    gap: theme.spacing.xl, // approximate — Figma's actual gap (~20px) has no clean token match
  },
  header: {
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
