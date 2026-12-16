import IconMail from "@tabler/icons-react-native/IconMail";
import { Alert } from "@/common/Alert";
import { SUPPORT_EMAIL } from "@/constants/AppConstants";
import { Linking } from "react-native";
import IconHeartbeat from "@tabler/icons-react-native/IconHeartbeat";
import { type RoutePath } from "expo-router";
import { fireEvent, render, waitFor } from "../../utils/testUtils";
import { ListItem, ProfileSidebarContext } from "./ListItem";

const mockRouter = {
  navigate: jest.fn(),
  dismissTo: jest.fn(),
  push: jest.fn(),
};

jest.mock("expo-router", () => ({
  useRouter: () => mockRouter,
}));

jest.mock("@/constants/AppConstants", () => ({
  ...jest.requireActual("@/constants/AppConstants"),
  SUPPORT_EMAIL: "support@example.com",
}));

describe("ListItem: external link", () => {
  const renderItem = (externalUrl: string) =>
    render(
      <ListItem
        title="Kontakt"
        externalUrl={externalUrl}
        icon={IconMail}
        iconBackground="primary"
      />,
    );

  beforeEach(() => {
    jest.spyOn(Alert, "alert").mockImplementation(() => {});
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  it("opens the url", async () => {
    const openURL = jest.spyOn(Linking, "openURL").mockResolvedValue(undefined);
    const { getByRole } = await renderItem("https://example.com");
    await fireEvent.press(getByRole("link"));
    expect(openURL).toHaveBeenCalledWith("https://example.com");
    expect(Alert.alert).not.toHaveBeenCalled();
  });

  it("shows an alert when a web link does not open", async () => {
    jest.spyOn(Linking, "openURL").mockRejectedValue(new Error("no browser"));
    const { getByRole } = await renderItem("https://example.com");
    await fireEvent.press(getByRole("link"));
    await waitFor(() => expect(Alert.alert).toHaveBeenCalledTimes(1));
    expect(Alert.alert).toHaveBeenCalledWith(
      expect.any(String),
      expect.not.stringContaining(SUPPORT_EMAIL),
    );
  });

  it("shows the support address when the mail link does not open", async () => {
    jest.spyOn(Linking, "openURL").mockRejectedValue(new Error("no mail app"));
    const { getByRole } = await renderItem(`mailto:${SUPPORT_EMAIL}`);
    await fireEvent.press(getByRole("link"));
    await waitFor(() => expect(Alert.alert).toHaveBeenCalledTimes(1));
    expect(Alert.alert).toHaveBeenCalledWith(
      expect.any(String),
      expect.stringContaining(SUPPORT_EMAIL),
    );
  });
});

describe("ListItem: sidebar", () => {
  const renderInSidebar = (navPath: RoutePath, detailScreenName?: string) =>
    render(
      <ProfileSidebarContext value={{ detailScreenName }}>
        <ListItem
          title="Equipment"
          navPath={navPath}
          icon={IconHeartbeat}
          iconBackground="primary"
        />
      </ProfileSidebarContext>,
    );

  afterEach(() => {
    jest.clearAllMocks();
  });

  it("marks the entry open beside the sidebar as selected", async () => {
    const { getByRole } = await renderInSidebar(
      "/(tabs)/(more)/equipment",
      "equipment",
    );
    expect(getByRole("button", { selected: true })).toBeOnTheScreen();
  });

  it("replaces the open screen beside the sidebar with the entry", async () => {
    const { getByRole } = await renderInSidebar("/(tabs)/(more)/equipment");
    await fireEvent.press(getByRole("button"));
    expect(mockRouter.dismissTo).toHaveBeenCalledWith("/(tabs)/(more)/more");
    expect(mockRouter.push).toHaveBeenCalledWith(
      expect.objectContaining({ pathname: "/(tabs)/(more)/equipment" }),
    );
  });

  it("keeps the open entry when it is tapped again", async () => {
    const { getByRole } = await renderInSidebar(
      "/(tabs)/(more)/equipment",
      "equipment",
    );
    await fireEvent.press(getByRole("button"));
    expect(mockRouter.push).not.toHaveBeenCalled();
  });

  it("opens an entry outside the profile stack over the sidebar", async () => {
    const { getByRole } = await renderInSidebar("/(more)/anamnesis/sport");
    await fireEvent.press(getByRole("button"));
    expect(mockRouter.navigate).toHaveBeenCalledWith(
      expect.objectContaining({ pathname: "/(more)/anamnesis/sport" }),
    );
  });
});
