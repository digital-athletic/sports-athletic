import { colors, darkColors } from "@/theme/colors";
import { radarChartColors } from "./radarChartConfig";

describe("radarChartConfig: logo background", () => {
  it("stays white in the dark theme so the dark logo remains visible", () => {
    expect(radarChartColors(darkColors).logoBackground).toBe("#FFF");
  });

  it("matches between light and dark theme", () => {
    expect(radarChartColors(darkColors).logoBackground).toBe(
      radarChartColors(colors).logoBackground,
    );
  });
});
