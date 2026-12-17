import {
  type ColorSchemeSetting,
  useUserSettingsStore,
} from "@/store/userSettingsStore";
import { useEffect } from "react";
import {
  Appearance,
  type ColorSchemeName,
  Platform,
  useColorScheme,
} from "react-native";
import { type AppColorScheme } from "./theme";

type AppearanceOverride = Parameters<typeof Appearance.setColorScheme>[0];

/** "auto" removes the override; React Native 0.88 no longer accepts null. */
export const toAppearanceOverride = (
  setting: ColorSchemeSetting,
): AppearanceOverride => (setting === "system" ? "auto" : setting);

export const resolveColorScheme = (
  setting: ColorSchemeSetting,
  deviceScheme: ColorSchemeName | null | undefined,
): AppColorScheme => {
  if (setting !== "system") return setting;
  return deviceScheme === "dark" ? "dark" : "light";
};

/**
 * Light or dark, from the user's setting and the device.
 * For the root layout, which sits above the theme; components use useAppColorScheme.
 */
export const useColorSchemeFromSetting = (): AppColorScheme => {
  const setting = useUserSettingsStore((state) => state.colorSchemeSetting);
  return resolveColorScheme(setting, useColorScheme());
};

/** Keeps the native appearance, and so system UI, in step with the setting. */
export const useApplyColorSchemeSetting = (): void => {
  useEffect(() => {
    // react-native-web's Appearance has no setColorScheme.
    if (Platform.OS === "web") return;

    const apply = (setting: ColorSchemeSetting) =>
      Appearance.setColorScheme(toAppearanceOverride(setting));

    apply(useUserSettingsStore.getState().colorSchemeSetting);
    // Subscribers run on set, before React renders the new theme.
    return useUserSettingsStore.subscribe((state, previous) => {
      if (state.colorSchemeSetting !== previous.colorSchemeSetting) {
        apply(state.colorSchemeSetting);
      }
    });
  }, []);
};
