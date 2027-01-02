import { androidAccentColor } from "../../app.config";
import { colors, darkColors } from "./colors";

describe("androidAccentColor: native picker accent in app.config.ts", () => {
  it("uses the light scheme primary", () => {
    expect(androidAccentColor.light).toBe(colors.primary);
  });

  it("uses the dark scheme primary", () => {
    expect(androidAccentColor.dark).toBe(darkColors.primary);
  });
});
