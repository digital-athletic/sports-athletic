import { ThemeProvider } from "@shopify/restyle";
import { renderHook } from "@testing-library/react-native";
import { type FC, type PropsWithChildren } from "react";
import { darkTheme, theme } from "./theme";
import { useAppColorScheme } from "./useAppColorScheme";

describe("useAppColorScheme: active app theme", () => {
  it("returns light for the light theme", async () => {
    const LightTheme: FC<PropsWithChildren> = ({ children }) => (
      <ThemeProvider theme={theme}>{children}</ThemeProvider>
    );

    const { result } = await renderHook(() => useAppColorScheme(), {
      wrapper: LightTheme,
    });

    expect(result.current).toBe("light");
  });

  it("returns dark for the dark theme", async () => {
    const DarkTheme: FC<PropsWithChildren> = ({ children }) => (
      <ThemeProvider theme={darkTheme}>{children}</ThemeProvider>
    );

    const { result } = await renderHook(() => useAppColorScheme(), {
      wrapper: DarkTheme,
    });

    expect(result.current).toBe("dark");
  });
});
