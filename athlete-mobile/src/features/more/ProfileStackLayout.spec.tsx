import { Text } from "@/theme/Text";
import {
  act,
  fireEvent,
  renderRouter,
  screen,
} from "expo-router/testing-library";
import { Dimensions } from "react-native";
import ProfileStackLayout from "../../../app/(tabs)/(more)/_layout";
import { RootProvider } from "../../utils/testUtils";

jest.mock("@/auth/useAuthActions", () => ({
  useLogout: () => ({ logout: jest.fn(), isLoading: false }),
}));

const setWindow = (width: number, height: number) =>
  act(() => {
    const size = { width, height, scale: 2, fontScale: 1 };
    Dimensions.set({ window: size, screen: size });
  });

const renderProfileStack = () =>
  renderRouter(
    {
      "(tabs)/(more)/_layout": ProfileStackLayout,
      "(tabs)/(more)/more": () => <Text>Menu route</Text>,
      "(tabs)/(more)/equipment": () => <Text>Equipment route</Text>,
      "(tabs)/(more)/glossary": () => <Text>Glossary route</Text>,
    },
    { initialUrl: "/equipment", wrapper: RootProvider },
  );

describe("ProfileStackLayout: back button", () => {
  it("lets the back arrow of a screen replace the system back button", async () => {
    await renderProfileStack();
    const headers = screen.container.queryAll(
      (element) => element.type === "RNSScreenStackHeaderConfig",
    );
    expect(
      headers.map((header) => header.props.backButtonInCustomView),
    ).toEqual([false, false]);
  });
});

describe("ProfileStackLayout: sidebar", () => {
  afterEach(async () => {
    await setWindow(750, 1334);
  });

  it("shows the sidebar next to the open screen on a tall landscape window", async () => {
    await setWindow(1280, 800);
    await renderProfileStack();
    expect(screen.getByTestId("profile-sidebar")).toBeOnTheScreen();
  });

  it("marks the menu entry of the open screen as selected", async () => {
    await setWindow(1280, 800);
    await renderProfileStack();
    expect(
      screen.getByRole("button", { name: "My Equipment", selected: true }),
    ).toBeOnTheScreen();
  });

  it("opens another menu entry in place of the open screen", async () => {
    await setWindow(1280, 800);
    await renderProfileStack();
    await fireEvent.press(screen.getByRole("button", { name: "Glossary" }));
    expect(screen.getByText("Glossary route")).toBeOnTheScreen();
    expect(screen.queryByText("Equipment route")).toBeNull();
  });

  it("hides the sidebar on a portrait window", async () => {
    await renderProfileStack();
    expect(screen.queryByTestId("profile-sidebar")).toBeNull();
  });
});
