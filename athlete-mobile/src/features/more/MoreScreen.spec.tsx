import MoreScreen from "../../../app/(tabs)/(more)/more";
import { render } from "../../utils/testUtils";

jest.mock("expo-router", () => ({
  Stack: { Screen: () => null },
  useRouter: () => ({ navigate: jest.fn() }),
}));

jest.mock("@/auth/useAuthActions", () => ({
  useLogout: () => ({ logout: jest.fn(), isLoading: false }),
  useDeleteAccount: () => ({ deleteAccount: jest.fn(), isLoading: false }),
}));

describe("MoreScreen: menu", () => {
  afterEach(() => {
    delete process.env.EXPO_PUBLIC_PERFORMANCE_TESTS_ENABLED;
  });

  it("lists the performance tests entry", async () => {
    const { getByText } = await render(<MoreScreen />);

    expect(getByText("Performance tests")).toBeTruthy();
  });

  it("hides the performance tests entry when the feature flag is off", async () => {
    process.env.EXPO_PUBLIC_PERFORMANCE_TESTS_ENABLED = "false";

    const { queryByText } = await render(<MoreScreen />);

    expect(queryByText("Performance tests")).toBeNull();
  });
});

describe("MoreScreen: appearance", () => {
  it("offers the color scheme setting", async () => {
    const { getByRole } = await render(<MoreScreen />);

    expect(getByRole("tablist", { name: "Appearance" })).toBeTruthy();
  });
});

describe("MoreScreen: account", () => {
  it("lists the account entry", async () => {
    const { getByText } = await render(<MoreScreen />);

    expect(getByText("Account")).toBeTruthy();
  });

  it("no longer offers delete account", async () => {
    const { queryByText } = await render(<MoreScreen />);

    expect(queryByText("Delete account")).toBeNull();
  });
});
