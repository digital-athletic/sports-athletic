import i18n from "@/i18n";
import { act, fireEvent, render, within } from "@/utils/testUtils";
import FocusTrainingListScreen from "./FocusTrainingListScreen";

const mockPush = jest.fn();
const mockStackScreen = jest.fn();
jest.mock("expo-router", () => ({
  router: { push: (...args: unknown[]) => mockPush(...args) },
  useRouter: () => ({ back: jest.fn() }),
  Stack: {
    Screen: (props: { options: { title?: string } }) => {
      mockStackScreen(props);
      return null;
    },
  },
}));

jest.mock("react-native-safe-area-context", () => ({
  useSafeAreaInsets: () => ({ top: 0, bottom: 0, left: 0, right: 0 }),
}));

const FOCUS_LABEL = "Focus-Trainings, 10-20 minutes topic specific training";
const ATHLETIC_WARMUP_LABEL =
  "Athletic Warm-up, 10-25 min mobility, activation & explosiveness";
const PREVENTION_LABEL = "Imminent Pains, Specifically improve imminent pains";

beforeEach(() => {
  jest.clearAllMocks();
});

afterEach(async () => {
  await act(() => i18n.changeLanguage("en"));
});

describe("FocusTrainingListScreen: headline", () => {
  it("sets the focus and prevention screen title", async () => {
    await render(<FocusTrainingListScreen />);

    expect(mockStackScreen).toHaveBeenCalledWith(
      expect.objectContaining({
        options: expect.objectContaining({ title: "Focus & Prevention" }),
      }),
    );
  });

  it("shows the headline as a header", async () => {
    const { getByRole } = await render(<FocusTrainingListScreen />);

    expect(getByRole("header", { name: "Focus & Prevention" })).toBeTruthy();
  });

  it("shows the subtitle in English", async () => {
    const { getByText } = await render(<FocusTrainingListScreen />);

    expect(
      getByText(
        "Choose your training: targeted focus areas, prevention or a structured warm-up.",
      ),
    ).toBeTruthy();
  });

  it("shows the subtitle in German", async () => {
    await act(() => i18n.changeLanguage("de"));
    const { getByText } = await render(<FocusTrainingListScreen />);

    expect(
      getByText(
        "Wähle dein Training: gezielte Schwerpunkte, Prävention oder ein strukturiertes Warm-up.",
      ),
    ).toBeTruthy();
  });
});

describe("FocusTrainingListScreen: tiles", () => {
  it("shows the focus tile with its title and description", async () => {
    const { getByRole } = await render(<FocusTrainingListScreen />);

    expect(getByRole("button", { name: FOCUS_LABEL })).toBeTruthy();
  });

  it("shows the prevention tile with its title and description", async () => {
    const { getByRole } = await render(<FocusTrainingListScreen />);

    expect(getByRole("button", { name: PREVENTION_LABEL })).toBeTruthy();
  });

  it("shows the athletic warm-up tile first, then focus and prevention", async () => {
    const { getAllByRole } = await render(<FocusTrainingListScreen />);

    expect(
      getAllByRole("button").map((tile) => tile.props.accessibilityLabel),
    ).toEqual([ATHLETIC_WARMUP_LABEL, FOCUS_LABEL, PREVENTION_LABEL]);
  });

  it("shows the athletic warm-up tile in German", async () => {
    await act(() => i18n.changeLanguage("de"));
    const { getByRole } = await render(<FocusTrainingListScreen />);

    expect(
      getByRole("button", {
        name: "Athletik-Warm-up, 10-25 Min. Mobilität, Aktivierung & Explosivität",
      }),
    ).toBeTruthy();
  });

  it("shows the rocket icon on the athletic warm-up tile", async () => {
    const { getByTestId } = await render(<FocusTrainingListScreen />);

    expect(
      getByTestId("athletic-warmup-tile-icon", { includeHiddenElements: true }),
    ).toBeTruthy();
  });

  it("places all three tiles in the tile grid", async () => {
    const { getByTestId } = await render(<FocusTrainingListScreen />);

    const grid = getByTestId("focus-prevention-grid");
    expect(
      within(grid).getByRole("button", { name: FOCUS_LABEL }),
    ).toBeTruthy();
    expect(
      within(grid).getByRole("button", { name: ATHLETIC_WARMUP_LABEL }),
    ).toBeTruthy();
    expect(
      within(grid).getByRole("button", { name: PREVENTION_LABEL }),
    ).toBeTruthy();
  });
});

describe("FocusTrainingListScreen: starting a training", () => {
  it("opens the focus selection through the route category", async () => {
    const { getByRole } = await render(<FocusTrainingListScreen />);

    await fireEvent.press(getByRole("button", { name: FOCUS_LABEL }));

    expect(mockPush).toHaveBeenCalledWith({
      pathname: "/training/new",
      params: { category: "focus" },
    });
  });

  it("opens the athletic warm-up selection through the route category", async () => {
    const { getByRole } = await render(<FocusTrainingListScreen />);

    await fireEvent.press(getByRole("button", { name: ATHLETIC_WARMUP_LABEL }));

    expect(mockPush).toHaveBeenCalledWith({
      pathname: "/training/new",
      params: { category: "athleticWarmup" },
    });
  });

  it("opens the prevention selection through the route category", async () => {
    const { getByRole } = await render(<FocusTrainingListScreen />);

    await fireEvent.press(getByRole("button", { name: PREVENTION_LABEL }));

    expect(mockPush).toHaveBeenCalledWith({
      pathname: "/training/new",
      params: { category: "prevention" },
    });
  });
});
