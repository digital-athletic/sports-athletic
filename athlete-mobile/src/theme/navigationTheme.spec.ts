import { DefaultTheme } from "expo-router";
import { createNavigationTheme } from "./navigationTheme";
import { darkTheme, theme } from "./theme";

describe("createNavigationTheme: color roles", () => {
  it("maps the color roles of the light theme", () => {
    expect(createNavigationTheme(theme)).toEqual({
      dark: false,
      colors: {
        primary: theme.colors.primary,
        background: theme.colors.surface,
        card: theme.colors.surfaceContainerLow,
        text: theme.colors.onSurface,
        border: theme.colors.outlineVariant,
        notification: theme.colors.error,
      },
      fonts: DefaultTheme.fonts,
    });
  });

  it("marks the dark theme as dark and uses its colors", () => {
    const navigationTheme = createNavigationTheme(darkTheme);

    expect(navigationTheme.dark).toBe(true);
    expect(navigationTheme.colors.background).toBe(darkTheme.colors.surface);
    expect(navigationTheme.colors.card).toBe(
      darkTheme.colors.surfaceContainerLow,
    );
  });
});
