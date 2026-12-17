import { useAuthStateListener } from "@/auth/useAuthStateListener";
import { AlertHost } from "@/common/Alert";
import { OfflineBanner } from "@/common/OfflineBanner";
import { usePendingPlanCheck } from "@/features/training/hooks/usePendingPlanCheck";
import { useOTAService } from "@/services/OTAService";
import { useSyncManager } from "@/services/useSyncManager";
import { useAuthStore } from "@/store/authStore";
import {
  type ConsentStatus,
  useUserSettingsHydrated,
  useUserSettingsStore,
} from "@/store/userSettingsStore";
import {
  useApplyColorSchemeSetting,
  useColorSchemeFromSetting,
} from "@/theme/colorSchemeSetting";
import { createNavigationTheme } from "@/theme/navigationTheme";
import { darkTheme, type Theme, theme } from "@/theme/theme";
import { ThemeProvider } from "@shopify/restyle";
import {
  type Href,
  ThemeProvider as NavigationThemeProvider,
  Stack,
} from "expo-router";
import {
  hide as hideSplashScreen,
  preventAutoHideAsync as preventSplashScreenAutoHide,
} from "expo-splash-screen";
import { StatusBar } from "expo-status-bar";
import { useEffect, useMemo } from "react";
import { ActivityIndicator, Platform, View } from "react-native";
import { KeyboardProvider } from "react-native-keyboard-controller";

// Held until the color scheme setting is loaded, so the wrong scheme never shows.
void preventSplashScreenAutoHide();

function FullscreenSpinner({ activeTheme }: { activeTheme: Theme }) {
  return (
    <ThemeProvider theme={activeTheme}>
      <View
        style={{
          flex: 1,
          justifyContent: "center",
          alignItems: "center",
          backgroundColor: activeTheme.colors.surface,
        }}
      >
        <ActivityIndicator size="large" color={activeTheme.colors.primary} />
      </View>
    </ThemeProvider>
  );
}

// Guarded routes redirect here; the root stack has no anchor to fall back to.
function getAllowedEntry(
  signedIn: boolean,
  consentStatus: ConsentStatus,
): Href {
  if (!signedIn) {
    return "/onboarding";
  }
  return consentStatus === "missing" ? "/consent" : "/";
}

/**
 * Root Layout Component
 *
 * Entry point for the Expo Router navigation hierarchy.
 * Provides global context (theme, keyboard) and initializes auth listener.
 * Protected routes are guarded via Stack.Protected based on auth + consent status.
 */
export default function RootLayout() {
  useAuthStateListener();
  useOTAService();
  useSyncManager();
  usePendingPlanCheck();
  useApplyColorSchemeSetting();

  const { auth, _hasHydrated } = useAuthStore();
  const consentStatus = useUserSettingsStore((state) => state.consentStatus);
  const settingsHydrated = useUserSettingsHydrated();
  const colorScheme = useColorSchemeFromSetting();
  const activeTheme = colorScheme === "dark" ? darkTheme : theme;
  const navigationTheme = useMemo(
    () => createNavigationTheme(activeTheme),
    [activeTheme],
  );

  useEffect(() => {
    if (settingsHydrated) hideSplashScreen();
  }, [settingsHydrated]);

  if (!settingsHydrated) {
    return null;
  }

  if (!_hasHydrated) {
    return <FullscreenSpinner activeTheme={activeTheme} />;
  }

  // Show spinner while consent status is being fetched from Supabase
  if (auth != null && consentStatus === "loading") {
    return <FullscreenSpinner activeTheme={activeTheme} />;
  }

  const allowedEntry = getAllowedEntry(auth != null, consentStatus);

  return (
    <ThemeProvider theme={activeTheme}>
      <StatusBar style={colorScheme === "dark" ? "light" : "dark"} />
      <NavigationThemeProvider value={navigationTheme}>
        <KeyboardProvider statusBarTranslucent navigationBarTranslucent>
          {/* Rotation follows the system; screens that do not hold up in
              landscape mark themselves portrait. */}
          <Stack screenOptions={{ headerShown: false, orientation: "default" }}>
            <Stack.Protected
              guard={auth != null && consentStatus === "accepted"}
              redirectTo={allowedEntry}
            >
              <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
              <Stack.Screen
                name="(anamnesis)"
                options={{ headerShown: false }}
              />
              <Stack.Screen name="training" options={{ headerShown: false }} />
            </Stack.Protected>

            <Stack.Protected
              guard={auth != null && consentStatus === "missing"}
              redirectTo={allowedEntry}
            >
              <Stack.Screen name="consent" options={{ headerShown: false }} />
            </Stack.Protected>

            <Stack.Protected guard={auth == null} redirectTo={allowedEntry}>
              <Stack.Screen
                name="onboarding"
                options={{ headerShown: false }}
              />
            </Stack.Protected>
            <Stack.Screen
              name="webview"
              options={{ headerShown: false, presentation: "fullScreenModal" }}
            />
            <Stack.Screen name="test" options={{ headerShown: false }} />
          </Stack>
          <OfflineBanner />
          {Platform.OS === "web" && <AlertHost />}
        </KeyboardProvider>
      </NavigationThemeProvider>
    </ThemeProvider>
  );
}
