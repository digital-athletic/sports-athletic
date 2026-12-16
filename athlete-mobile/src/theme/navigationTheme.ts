import { DefaultTheme, type Theme as NavigationTheme } from "expo-router";
import type { Theme } from "./theme";

/** React Navigation theme for headers, tab bars and screen backgrounds. */
export const createNavigationTheme = ({
  colors,
  colorScheme,
}: Theme): NavigationTheme => ({
  ...DefaultTheme,
  dark: colorScheme === "dark",
  colors: {
    primary: colors.primary,
    background: colors.surface,
    card: colors.surfaceContainerLow,
    text: colors.onSurface,
    border: colors.outlineVariant,
    notification: colors.error,
  },
});
