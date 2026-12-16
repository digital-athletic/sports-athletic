import { Text } from "@/theme/Text";
import { act, renderRouter, screen } from "expo-router/testing-library";
import { Dimensions } from "react-native";
import ProfileStackLayout from "../../../app/(tabs)/(more)/_layout";
import { RootProvider } from "../../utils/testUtils";

jest.mock("@/auth/useAuthActions", () => ({
  useLogout: () => ({ logout: jest.fn(), isLoading: false }),
}));

const setWindow = (width: number, height: number) => {
  const size = { width, height, scale: 2, fontScale: 1 };
  Dimensions.set({ window: size, screen: size });
};

const renderProfileStack = () =>
  renderRouter(
    {
      "(tabs)/(more)/_layout": ProfileStackLayout,
      "(tabs)/(more)/more": () => <Text>Menu route</Text>,
      "(tabs)/(more)/equipment": () => <Text>Equipment route</Text>,
    },
    { initialUrl: "/equipment", wrapper: RootProvider },
  );

describe("ProfileStackLayout: sidebar", () => {
  afterEach(async () => {
    await act(() => setWindow(750, 1334));
  });

  it("shows the sidebar next to the open screen on a tall landscape window", async () => {
    setWindow(1280, 800);
    await renderProfileStack();
    expect(screen.getByTestId("profile-sidebar")).toBeOnTheScreen();
  });

  it("marks the menu entry of the open screen as selected", async () => {
    setWindow(1280, 800);
    await renderProfileStack();
    expect(
      screen.getByRole("button", { name: "My Equipment", selected: true }),
    ).toBeOnTheScreen();
  });

  it("hides the sidebar on a portrait window", async () => {
    await renderProfileStack();
    expect(screen.queryByTestId("profile-sidebar")).toBeNull();
  });
});
