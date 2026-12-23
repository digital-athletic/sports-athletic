import { useUserSettingsStore } from "@/store/userSettingsStore";
import { act, fireEvent, render, screen } from "@/utils/testUtils";
import { ColorSchemeSettingItem } from "./ColorSchemeSettingItem";

describe("ColorSchemeSettingItem: color scheme picker", () => {
  beforeEach(async () => {
    await act(() => {
      useUserSettingsStore.getState().resetSettings();
    });
  });

  it("selects the stored setting", async () => {
    await act(() => {
      useUserSettingsStore.getState().setColorSchemeSetting("light");
    });

    await render(<ColorSchemeSettingItem />);

    expect(screen.getByRole("tab", { name: "Light" })).toBeSelected();
    expect(screen.getByRole("tab", { name: "System" })).not.toBeSelected();
  });

  it("stores the pressed scheme", async () => {
    await render(<ColorSchemeSettingItem />);

    await fireEvent.press(screen.getByRole("tab", { name: "Dark" }));

    expect(useUserSettingsStore.getState().colorSchemeSetting).toBe("dark");
    expect(screen.getByRole("tab", { name: "Dark" })).toBeSelected();
  });
});
