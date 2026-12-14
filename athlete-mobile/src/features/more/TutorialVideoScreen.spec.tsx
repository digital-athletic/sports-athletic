import { Dimensions } from "react-native";
import { render } from "../../utils/testUtils";
import TutorialVideoScreen from "./TutorialVideoScreen";

let mockTutorialId = "0";
jest.mock("expo-router", () => {
  const { Text } = jest.requireActual("react-native");
  return {
    Stack: {
      Screen: ({ options }: { options: { title: string } }) => (
        <Text>{`header: ${options.title}`}</Text>
      ),
    },
    useLocalSearchParams: () => ({ tutorialId: mockTutorialId }),
  };
});

jest.mock("expo-router/react-navigation", () => ({
  useHeaderHeight: () => 60,
}));
jest.mock("expo-router/tabs", () => ({
  useBottomTabBarHeight: () => 50,
}));

jest.mock("@/video/VideoPlayer", () => {
  const { Text } = jest.requireActual("react-native");
  return {
    VideoPlayer: ({ source }: { source: string }) => (
      <Text>{`player: ${source}`}</Text>
    ),
  };
});

describe("TutorialVideoScreen: one technique video", () => {
  it("shows the player of the video with its title in the header", async () => {
    mockTutorialId = "0";

    const { getByText } = await render(<TutorialVideoScreen />);

    expect(getByText("header: Push Up")).toBeTruthy();
    expect(getByText("player: tutorialVideos/Liegestuetz.mp4")).toBeTruthy();
  });

  it("keeps the whole video between header and tab bar on a landscape phone", async () => {
    mockTutorialId = "0";
    const phoneLandscape = { width: 844, height: 390, scale: 3, fontScale: 1 };
    Dimensions.set({ window: phoneLandscape, screen: phoneLandscape });

    const { getByTestId } = await render(<TutorialVideoScreen />);

    // 390 high window - 60 header - 50 tab bar = 280 high video, 16:9 wide.
    expect(getByTestId("tutorial-video")).toHaveStyle({
      maxWidth: (280 * 16) / 9,
      alignSelf: "center",
    });
  });

  it("shows no player for an unknown video", async () => {
    mockTutorialId = "unknown";

    const { queryByText } = await render(<TutorialVideoScreen />);

    expect(queryByText(/^player:/)).toBeNull();
  });
});
