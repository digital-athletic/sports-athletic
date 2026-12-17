import SettingsScreen from "../../../app/(tabs)/(more)/settings";
import { render, screen } from "../../utils/testUtils";

jest.mock("expo-router", () => ({
  Stack: { Screen: () => null },
  useRouter: () => ({ back: jest.fn() }),
}));

describe("SettingsScreen: app settings", () => {
  it("offers the color scheme setting", async () => {
    await render(<SettingsScreen />);

    expect(screen.getByRole("tablist", { name: "Appearance" })).toBeTruthy();
  });

  it("offers the notification setting", async () => {
    await render(<SettingsScreen />);

    expect(screen.getByText("Turn on notifications")).toBeTruthy();
  });
});
