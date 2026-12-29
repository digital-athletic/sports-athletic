import i18n from "@/i18n";
import { DEFAULT_MAX_VALUES } from "@/features/training/models/MaxValues";
import type { UserExerciseDataType } from "@/schemas/sync.schema";
import { useAuthStore } from "@/store/authStore";
import { useCompletedWorkoutsStore } from "@/store/completedWorkoutsStore";
import { useExerciseProgressStore } from "@/store/exerciseProgressStore";
import { useUserProfileStore } from "@/store/userProfileStore";
import { act, fireEvent, render, within } from "@/utils/testUtils";
import { Dimensions, Platform } from "react-native";
import { StatisticsScreen } from "./StatisticsScreen";

const NO_INSETS = { top: 0, bottom: 0, left: 0, right: 0 };
let mockInsets = NO_INSETS;

jest.mock("react-native-safe-area-context", () => ({
  useSafeAreaInsets: () => mockInsets,
}));

const mockShareCsv = jest.fn();

jest.mock("@/services/shareFile", () => ({
  shareCsv: (...args: unknown[]) => mockShareCsv(...args),
}));

const DEFAULT_WINDOW = { width: 750, height: 1334, scale: 2, fontScale: 1 };
const PORTRAIT_PHONE = { width: 390, height: 844, scale: 3, fontScale: 1 };
// The width an iPhone in landscape leaves between its insets.
const LANDSCAPE_PHONE = { width: 734, height: 390, scale: 3, fontScale: 1 };
// Wide enough side by side without insets, too narrow with them.
const WIDE_LANDSCAPE_PHONE = { ...LANDSCAPE_PHONE, width: 800 };
// The inset on each side of an iPhone with a Dynamic Island in landscape.
const LANDSCAPE_SIDE_INSET = 59;
// The iPhone Duo folded in portrait and unfolded in landscape, measured on the simulator.
const FOLDED_DUO = { width: 466, height: 678, scale: 3, fontScale: 1 };
const UNFOLDED_DUO = { width: 951, height: 669, scale: 3, fontScale: 1 };
// The right inset of the Duo in both, where it shows the time and network icons.
const DUO_STATUS_ICONS_INSET = 84;
// The three button navigation bar of an Android phone in landscape.
const ANDROID_NAVIGATION_BAR_INSET = 48;
// Birthdays of athletes who turn 30 and 10 this year, e.g. "1996-01-01" and "2016-01-01".
const AGE_30_BIRTHDAY = `${new Date().getFullYear() - 30}-01-01`;
const AGE_10_BIRTHDAY = `${new Date().getFullYear() - 10}-01-01`;

const setWindow = (window: typeof DEFAULT_WINDOW): void => {
  Dimensions.set({ window, screen: window });
};

beforeEach(async () => {
  setWindow(PORTRAIT_PHONE);
  await act(() => {
    useUserProfileStore.getState().setPersonalData({
      birthday: AGE_30_BIRTHDAY,
    });
    useUserProfileStore.getState().setAnamnesisCompleted(true);
  });
});

afterEach(() => {
  setWindow(DEFAULT_WINDOW);
  mockInsets = NO_INSETS;
});

jest.mock("expo-router", () => ({
  useRouter: () => ({ push: jest.fn(), replace: jest.fn() }),
}));

jest.mock("@/charts/PowerTest", () => ({ PowerTest: () => null }));
jest.mock("@/charts/RadarChart", () => ({ RadarChart: () => null }));

const DAY = 1000 * 60 * 60 * 24;
const SCALES = ["week", "month", "year", "total"] as const;
const scaleLabel = (scale: (typeof SCALES)[number]): string =>
  i18n.t(`statistics.workouts.scales.${scale}`);

const PERFORMED_SET: UserExerciseDataType = {
  exerciseId: "342",
  skill: "SWR1",
  set: [1, 1],
  repetition: 8,
  completed: true,
};

const seedData = async (): Promise<void> => {
  await act(() => {
    useAuthStore.setState({ auth: { userId: "u1" } });
    const workouts = useCompletedWorkoutsStore.getState();
    workouts.clearWorkoutHistory();
    workouts.addCompletedWorkout({
      id: "old",
      timestamp: Date.now() - 60 * DAY,
      exercises: [PERFORMED_SET],
      duration: 600,
      exerciseCount: 3,
    });
    workouts.addCompletedWorkout({
      id: "recent",
      timestamp: Date.now() - DAY,
      exercises: [PERFORMED_SET],
      duration: 600,
      exerciseCount: 5,
    });
    useExerciseProgressStore.setState({
      testHistory: [
        { ...DEFAULT_MAX_VALUES, testAt: Date.now() - 60 * DAY },
        { ...DEFAULT_MAX_VALUES, testAt: Date.now() - DAY },
      ],
    });
  });
};

describe("StatisticsScreen: range selector", () => {
  beforeEach(seedData);

  afterEach(async () => {
    await act(() => {
      useAuthStore.setState({ auth: null });
      useCompletedWorkoutsStore.getState().clearWorkoutHistory();
      useExerciseProgressStore.setState({ testHistory: [] });
    });
  });

  it("shows the range buttons on both sub tabs", async () => {
    const { getByLabelText, getByRole } = await render(<StatisticsScreen />);

    for (const scale of SCALES) {
      expect(getByLabelText(scaleLabel(scale))).toBeTruthy();
    }

    await fireEvent.press(getByRole("tab", { name: "Power test" }));

    for (const scale of SCALES) {
      expect(getByLabelText(scaleLabel(scale))).toBeTruthy();
    }
  });

  it("filters the workout summary by the selected range", async () => {
    const { getByLabelText, getByTestId } = await render(<StatisticsScreen />);
    const summary = () => within(getByTestId("overall-summary"));

    expect(summary().queryByText("8")).not.toBeNull();

    await fireEvent.press(getByLabelText(scaleLabel("week")));

    expect(summary().queryByText("5")).not.toBeNull();
    expect(summary().queryByText("8")).toBeNull();
  });

  it("keeps the selected range across sub tab switches and filters strength tests", async () => {
    const { getByLabelText, getByRole, getByTestId, queryByTestId } =
      await render(<StatisticsScreen />);

    await fireEvent.press(getByLabelText(scaleLabel("week")));
    await fireEvent.press(getByRole("tab", { name: "Power test" }));

    expect(queryByTestId("power-test-entry-0")).not.toBeNull();
    expect(queryByTestId("power-test-entry-1")).toBeNull();

    await fireEvent.press(getByRole("tab", { name: "Training" }));

    expect(
      within(getByTestId("overall-summary")).queryByText("5"),
    ).not.toBeNull();

    await fireEvent.press(getByLabelText(scaleLabel("total")));
    await fireEvent.press(getByRole("tab", { name: "Power test" }));

    expect(queryByTestId("power-test-entry-1")).not.toBeNull();
  });
});

describe("StatisticsScreen: header", () => {
  afterEach(async () => {
    await act(() => i18n.changeLanguage("en"));
  });

  it("shows the headline as a header", async () => {
    const { getByRole } = await render(<StatisticsScreen />);

    expect(getByRole("header", { name: "Statistics" })).toBeTruthy();
  });

  it("marks the active side of the toggle", async () => {
    const { getByRole } = await render(<StatisticsScreen />);

    expect(getByRole("tab", { name: "Training" })).toBeSelected();
    expect(getByRole("tab", { name: "Power test" })).not.toBeSelected();

    await fireEvent.press(getByRole("tab", { name: "Power test" }));

    expect(getByRole("tab", { name: "Power test" })).toBeSelected();
    expect(getByRole("tab", { name: "Training" })).not.toBeSelected();
  });

  it("shows short range chips that read the full range", async () => {
    const { getByRole, queryByText } = await render(<StatisticsScreen />);

    const week = getByRole("radio", { name: "Last week" });
    expect(within(week).getByText("Week")).toBeTruthy();
    expect(queryByText("Last week")).toBeNull();
    expect(getByRole("radio", { name: "Total" })).toBeChecked();

    await fireEvent.press(week);

    expect(getByRole("radio", { name: "Last week" })).toBeChecked();
  });

  it("shows the german texts in german", async () => {
    await act(() => i18n.changeLanguage("de"));
    const { getByRole } = await render(<StatisticsScreen />);

    expect(getByRole("header", { name: "Auswertung" })).toBeTruthy();
    expect(getByRole("tab", { name: "Krafttest" })).toBeTruthy();
    const week = getByRole("radio", { name: "Letzte Woche" });
    expect(within(week).getByText("Woche")).toBeTruthy();
  });
});

describe("StatisticsScreen: export button", () => {
  afterEach(async () => {
    await act(() => {
      useAuthStore.setState({ auth: null });
      useCompletedWorkoutsStore.getState().clearWorkoutHistory();
      useExerciseProgressStore.setState({ testHistory: [] });
    });
  });

  it("is present and disabled with empty stores", async () => {
    await act(() => {
      useAuthStore.setState({ auth: { userId: "u1" } });
      useCompletedWorkoutsStore.getState().clearWorkoutHistory();
      useExerciseProgressStore.setState({ testHistory: [] });
    });
    const { getByTestId } = await render(<StatisticsScreen />);

    const button = getByTestId("statistics-export-button-workouts");
    expect(button.props.accessibilityState).toMatchObject({ disabled: true });
    expect(button.props.accessibilityLabel).toBe(
      i18n.t("statistics.export.label.workouts"),
    );
  });

  it("is enabled when the workouts range holds rows", async () => {
    await seedData();
    const { getByTestId } = await render(<StatisticsScreen />);

    expect(
      getByTestId("statistics-export-button-workouts").props.accessibilityState,
    ).toMatchObject({ disabled: false });
  });

  it("follows the active view and the range", async () => {
    await seedData();
    await act(() => {
      useCompletedWorkoutsStore.getState().clearWorkoutHistory();
    });
    const { getByTestId, getByLabelText, getByRole } = await render(
      <StatisticsScreen />,
    );

    expect(
      getByTestId("statistics-export-button-workouts").props.accessibilityState,
    ).toMatchObject({ disabled: true });

    await fireEvent.press(getByRole("tab", { name: "Power test" }));

    expect(
      getByTestId("statistics-export-button-strength-tests").props
        .accessibilityState,
    ).toMatchObject({ disabled: false });

    await act(() => {
      useExerciseProgressStore.setState({
        testHistory: [{ ...DEFAULT_MAX_VALUES, testAt: Date.now() - 60 * DAY }],
      });
    });
    await fireEvent.press(getByLabelText(scaleLabel("week")));

    expect(
      getByTestId("statistics-export-button-strength-tests").props
        .accessibilityState,
    ).toMatchObject({ disabled: true });
  });
});

describe("StatisticsScreen: side by side", () => {
  beforeEach(async () => {
    setWindow(LANDSCAPE_PHONE);
    await seedData();
  });

  afterEach(async () => {
    mockShareCsv.mockReset();
    await act(() => {
      useAuthStore.setState({ auth: null });
      useCompletedWorkoutsStore.getState().clearWorkoutHistory();
      useExerciseProgressStore.setState({ testHistory: [] });
    });
  });

  it("shows the power test next to the training without the toggle", async () => {
    const { getByRole, queryByRole } = await render(<StatisticsScreen />);

    expect(getByRole("header", { name: "Power test" })).toBeTruthy();
    expect(queryByRole("tab")).toBeNull();
  });

  it("keeps one view behind the toggle when large text needs more room", async () => {
    setWindow({ ...LANDSCAPE_PHONE, fontScale: 2 });
    const { getByRole } = await render(<StatisticsScreen />);

    expect(getByRole("tab", { name: "Training" })).toBeSelected();
  });

  it("stays side by side on the unfolded Duo while larger text still fits", async () => {
    setWindow({ ...UNFOLDED_DUO, fontScale: 1.353 });
    mockInsets = { ...NO_INSETS, right: DUO_STATUS_ICONS_INSET };
    const { queryByRole } = await render(<StatisticsScreen />);

    expect(queryByRole("tab")).toBeNull();
  });

  it("keeps one view behind the toggle when the side insets leave too little room", async () => {
    setWindow(WIDE_LANDSCAPE_PHONE);
    mockInsets = {
      ...NO_INSETS,
      left: LANDSCAPE_SIDE_INSET,
      right: LANDSCAPE_SIDE_INSET,
    };
    const { getByRole } = await render(<StatisticsScreen />);

    expect(getByRole("tab", { name: "Training" })).toBeSelected();
  });

  it("disables only the CSV of the list without rows", async () => {
    await act(() => {
      useCompletedWorkoutsStore.getState().clearWorkoutHistory();
    });
    const { getByRole } = await render(<StatisticsScreen />);

    expect(
      getByRole("button", { name: "Download trainings as CSV" }),
    ).toBeDisabled();
    expect(
      getByRole("button", { name: "Download strength test results as CSV" }),
    ).toBeEnabled();
  });

  it("exports the strength test results from their list title", async () => {
    const { getByRole } = await render(<StatisticsScreen />);

    await fireEvent.press(
      getByRole("button", { name: "Download strength test results as CSV" }),
    );

    expect(mockShareCsv).toHaveBeenCalledWith(
      expect.stringMatching(/^strength-tests_total_/),
      expect.any(String),
    );
  });
});

describe("StatisticsScreen: athletes under 16", () => {
  beforeEach(async () => {
    await act(() => {
      useUserProfileStore.getState().setPersonalData({
        birthday: AGE_10_BIRTHDAY,
      });
    });
  });

  it("keeps the toggle until the profile is complete", async () => {
    await act(() => {
      useUserProfileStore.getState().setAnamnesisCompleted(false);
    });
    const { getByRole } = await render(<StatisticsScreen />);

    expect(getByRole("tab", { name: "Power test" })).toBeTruthy();
  });

  it("shows Training without the toggle on a phone", async () => {
    const { getByText, queryByRole } = await render(<StatisticsScreen />);

    expect(getByText("Recent workouts")).toBeTruthy();
    expect(queryByRole("tab")).toBeNull();
  });

  it("shows Training alone on a wide screen", async () => {
    setWindow(UNFOLDED_DUO);
    const { getByText, queryByRole } = await render(<StatisticsScreen />);

    expect(getByText("Recent workouts")).toBeTruthy();
    expect(queryByRole("header", { name: "Power test" })).toBeNull();
  });

  it("returns to Training when the birthday changes while Power test shows", async () => {
    await act(() => {
      useUserProfileStore.getState().setBirthday(AGE_30_BIRTHDAY);
    });
    const { getByRole, getByText } = await render(<StatisticsScreen />);
    await fireEvent.press(getByRole("tab", { name: "Power test" }));

    await act(() => {
      useUserProfileStore.getState().setBirthday(AGE_10_BIRTHDAY);
    });

    expect(getByText("Recent workouts")).toBeTruthy();
  });
});

describe("StatisticsScreen: side insets", () => {
  it("keeps the header clear of the status icons beside the camera", async () => {
    setWindow(FOLDED_DUO);
    mockInsets = { ...NO_INSETS, right: DUO_STATUS_ICONS_INSET };
    const { getByTestId } = await render(<StatisticsScreen />);

    expect(getByTestId("statistics-header-area")).toHaveStyle({
      paddingRight: DUO_STATUS_ICONS_INSET,
    });
  });

  it.each([
    ["folded", FOLDED_DUO],
    ["unfolded", UNFOLDED_DUO],
  ])(
    "gives the views the full width below the status icons of the %s Duo",
    async (_fold, window) => {
      setWindow(window);
      mockInsets = { ...NO_INSETS, right: DUO_STATUS_ICONS_INSET };
      const { getByTestId } = await render(<StatisticsScreen />);

      expect(getByTestId("statistics-views")).not.toHaveStyle({
        paddingRight: DUO_STATUS_ICONS_INSET,
      });
    },
  );

  it("keeps the views clear of a navigation bar on one side on Android", async () => {
    const os = jest.replaceProperty(Platform, "OS", "android");
    setWindow(LANDSCAPE_PHONE);
    mockInsets = { ...NO_INSETS, right: ANDROID_NAVIGATION_BAR_INSET };
    const { getByTestId } = await render(<StatisticsScreen />);
    os.restore();

    expect(getByTestId("statistics-views")).toHaveStyle({
      paddingRight: ANDROID_NAVIGATION_BAR_INSET,
    });
  });

  it("keeps the views clear of a camera island on both sides in landscape", async () => {
    setWindow(LANDSCAPE_PHONE);
    mockInsets = {
      ...NO_INSETS,
      left: LANDSCAPE_SIDE_INSET,
      right: LANDSCAPE_SIDE_INSET,
    };
    const { getByTestId } = await render(<StatisticsScreen />);

    expect(getByTestId("statistics-views")).toHaveStyle({
      paddingLeft: LANDSCAPE_SIDE_INSET,
    });
  });
});
