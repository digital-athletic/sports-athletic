import { useUserSettingsHydrated } from "@/store/userSettingsStore";
import { hide as hideSplashScreen } from "expo-splash-screen";
import { useEffect, useMemo } from "react";
import {
  useApplyColorSchemeSetting,
  useColorSchemeFromSetting,
} from "./colorSchemeSetting";
import { createNavigationTheme } from "./navigationTheme";
import { darkTheme, theme } from "./theme";

/**
 * App and navigation theme for the root layout, from the color scheme setting.
 * Hides the splash screen, held in app/_layout.tsx, once the setting has loaded.
 */
export const useRootTheme = () => {
  useApplyColorSchemeSetting();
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

  return { settingsHydrated, colorScheme, activeTheme, navigationTheme };
};
