import { Dimensions } from "react-native";
import MoreScreen from "../../../app/(tabs)/(more)/more";
import { act, render } from "../../utils/testUtils";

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

describe("MoreScreen: sidebar", () => {
  afterEach(async () => {
    const phone = { width: 750, height: 1334, scale: 2, fontScale: 1 };
    await act(() => Dimensions.set({ window: phone, screen: phone }));
  });

  it("asks for a menu entry while the sidebar shows the menu", async () => {
    const tablet = { width: 1280, height: 800, scale: 2, fontScale: 1 };
    await act(() => Dimensions.set({ window: tablet, screen: tablet }));

    const { getByText } = await render(<MoreScreen />);

    expect(getByText("Choose an entry from the list.")).toBeOnTheScreen();
  });
});

describe("MoreScreen: app settings", () => {
  it("lists the app settings entry", async () => {
    const { getByText } = await render(<MoreScreen />);

    expect(getByText("App settings")).toBeTruthy();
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
