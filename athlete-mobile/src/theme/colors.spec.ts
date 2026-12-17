import { colors, darkColors } from "./colors";

// Light role values that replaced the old color names
const lightRoleValues = {
  primary: "#C71B1B",
  onPrimaryContainer: "#8F1010",
  primaryContainer: "#FDF1F1",
  secondary: "#2ebcb8",
  surface: "#FFF",
  surfaceContainerLow: "#FAFAFA",
  surfaceContainer: "#F2F2F2",
  surfaceContainerHigh: "#E8E8E8",
  outlineVariant: "#E8E8E8",
  outline: "#AAAAAA",
  onSurfaceVariant: "#555555",
  onSurface: "#333333",
  error: "#D70015",
  mutedRedContainer: "#E38D8D",
};

describe("colors: light scheme", () => {
  it("keeps the values the old color names had", () => {
    expect(colors).toMatchObject(lightRoleValues);
  });
});

describe("colors: dark scheme", () => {
  it("defines exactly the same keys as the light scheme", () => {
    expect(Object.keys(darkColors).sort()).toEqual(Object.keys(colors).sort());
  });
});

// WCAG relative luminance of a 6 digit hex color, e.g. "#745B00"
const relativeLuminance = (hex: string): number => {
  const [r, g, b] = [1, 3, 5].map((start) => {
    const channel = parseInt(hex.slice(start, start + 2), 16) / 255;
    return channel <= 0.03928
      ? channel / 12.92
      : ((channel + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};

const contrastRatio = (a: string, b: string): number => {
  const [darker, lighter] = [relativeLuminance(a), relativeLuminance(b)].sort(
    (x, y) => x - y,
  );
  return (lighter + 0.05) / (darker + 0.05);
};

const chartSeries = ["chart1", "chart2", "chart3", "chart4", "chart5"] as const;

describe("colors: chart series", () => {
  it.each([
    ["light", colors],
    ["dark", darkColors],
  ])(
    "reach text contrast on the card background in the %s scheme",
    (_scheme, scheme) => {
      // The light card background is the short form "#FFF"
      const background =
        scheme.surfaceContainerLowest === "#FFF"
          ? "#FFFFFF"
          : scheme.surfaceContainerLowest;
      chartSeries.forEach((role) => {
        expect(contrastRatio(scheme[role], background)).toBeGreaterThanOrEqual(
          4.5,
        );
      });
    },
  );
});
