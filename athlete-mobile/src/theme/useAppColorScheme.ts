import { type AppColorScheme, useTheme } from "./theme";

/** Light or dark, from the active app theme, not the device. */
export const useAppColorScheme = (): AppColorScheme => useTheme().colorScheme;
