import { resolveColorScheme, toAppearanceOverride } from "./colorSchemeSetting";

describe("resolveColorScheme: active scheme", () => {
  it("uses the chosen scheme over the device scheme", () => {
    expect(resolveColorScheme("dark", "light")).toBe("dark");
    expect(resolveColorScheme("light", "dark")).toBe("light");
  });

  it("follows the device when set to system", () => {
    expect(resolveColorScheme("system", "dark")).toBe("dark");
    expect(resolveColorScheme("system", "light")).toBe("light");
  });

  it("falls back to light when the device reports no scheme", () => {
    expect(resolveColorScheme("system", null)).toBe("light");
  });
});

describe("toAppearanceOverride: native appearance", () => {
  it("removes the override for system", () => {
    expect(toAppearanceOverride("system")).toBe("auto");
  });

  it("forces the chosen scheme", () => {
    expect(toAppearanceOverride("dark")).toBe("dark");
    expect(toAppearanceOverride("light")).toBe("light");
  });
});
