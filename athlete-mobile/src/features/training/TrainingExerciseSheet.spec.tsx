import { generateChecklistRow } from "@test/factories/checklistRow";
import { type ReactNode } from "react";
import { type TestInstance } from "test-renderer";
import { theme } from "../../theme/theme";
import { act, fireEvent, render, within } from "../../utils/testUtils";
import {
  TrainingExerciseSheet,
  type TrainingExerciseSheetProps,
} from "./TrainingExerciseSheet";
import { type SheetRest, type SheetRestControl } from "./utils/checklistRest";

// Native layout and text map to their React Native counterparts, which keep
// the color props readable.
jest.mock("@expo/ui", () => {
  const { createElement } = jest.requireActual("react");
  const { Text, View } = jest.requireActual("react-native");
  const Layout = ({
    children,
    testID,
    colorScheme,
  }: {
    children?: ReactNode;
    testID?: string;
    colorScheme?: string;
  }) => createElement(View, { testID, colorScheme }, children);
  return {
    RNHostView: ({ children }: { children: ReactNode }) => children,
    Host: Layout,
    Row: Layout,
    Text: ({ children }: { children?: string }) =>
      createElement(Text, null, children),
  };
});

// A real sheet keeps its children while it animates closed, so the mock
// renders them regardless of isPresented. The iOS sheet maps to plain Views,
// and its Group keeps the modifiers readable.
jest.mock("@expo/ui/swift-ui", () => {
  const { createElement } = jest.requireActual("react");
  const { View } = jest.requireActual("react-native");
  return {
    Host: ({
      children,
      colorScheme,
    }: {
      children?: ReactNode;
      colorScheme?: string;
    }) =>
      createElement(
        View,
        { testID: "native-sheet-host", colorScheme },
        children,
      ),
    BottomSheet: ({
      children,
      testID,
    }: {
      children?: ReactNode;
      testID?: string;
    }) => createElement(View, { testID }, children),
    Group: ({
      children,
      modifiers,
    }: {
      children?: ReactNode;
      modifiers?: object[];
    }) =>
      createElement(
        View,
        { testID: "native-sheet-group", modifiers },
        children,
      ),
    RNHostView: ({ children }: { children: ReactNode }) => children,
  };
});

// Modifiers become plain objects, e.g. presentationBackground("#FFF") is
// { presentationBackground: "#FFF" }.
jest.mock("@expo/ui/swift-ui/modifiers", () => ({
  frame: (params: object) => ({ frame: params }),
  presentationBackground: (color: string) => ({
    presentationBackground: color,
  }),
  presentationDetents: (detents: unknown[], options: object) => ({
    presentationDetents: { detents, ...options },
  }),
  presentationDragIndicator: (visibility: string) => ({
    presentationDragIndicator: visibility,
  }),
}));

// Renders each icon as a host node named after it, so the tests read which
// icon a component draws and the props it gets.
jest.mock("@tabler/icons-react-native/IconClock", () => ({
  __esModule: true,
  default: (props: object) =>
    jest.requireActual("react").createElement("IconClock", props),
}));
jest.mock("@tabler/icons-react-native/IconHeartbeat", () => ({
  __esModule: true,
  default: (props: object) =>
    jest.requireActual("react").createElement("IconHeartbeat", props),
}));
jest.mock("@tabler/icons-react-native/IconCircleArrowDown", () => ({
  __esModule: true,
  default: (props: object) =>
    jest.requireActual("react").createElement("IconCircleArrowDown", props),
}));
jest.mock("@tabler/icons-react-native/IconCircleCheck", () => ({
  __esModule: true,
  default: (props: object) =>
    jest.requireActual("react").createElement("IconCircleCheck", props),
}));
jest.mock("@tabler/icons-react-native/IconCircleArrowUp", () => ({
  __esModule: true,
  default: (props: object) =>
    jest.requireActual("react").createElement("IconCircleArrowUp", props),
}));

// Props of an open sheet on an open ended squat set, e.g.
// generateSheetProps({ duration: 30 }) shows a 30 second countdown.
const generateSheetProps = (
  overrides: Partial<TrainingExerciseSheetProps> = {},
): TrainingExerciseSheetProps => ({
  row: generateChecklistRow({ displayName: "Squat" }),
  isPresented: true,
  sessionKey: 1,
  duration: undefined,
  startElapsedMs: 0,
  isScreenFocused: true,
  repsValue: 0,
  onChangeReps: jest.fn(),
  onSubmitReps: jest.fn(),
  onComplete: jest.fn(),
  onSkip: jest.fn(),
  onPause: jest.fn(),
  onResume: jest.fn(),
  onNext: jest.fn(),
  onDismiss: jest.fn(),
  onTimerStop: jest.fn(),
  ...overrides,
});

beforeEach(() => {
  jest.useFakeTimers();
});

afterEach(() => {
  jest.useRealTimers();
});

describe("TrainingExerciseSheet: heading", () => {
  it("renders nothing when no row is active", async () => {
    const { queryByTestId } = await render(
      <TrainingExerciseSheet
        {...generateSheetProps({ row: null, isPresented: false })}
      />,
    );

    expect(queryByTestId("training-list-sheet-next")).toBeNull();
  });

  it("keeps showing the last row while the sheet animates closed", async () => {
    const { getByText } = await render(
      <TrainingExerciseSheet {...generateSheetProps({ isPresented: false })} />,
    );

    expect(getByText("Squat")).toBeTruthy();
  });

  it("shows the label of the set under the exercise name", async () => {
    const { getByText } = await render(
      <TrainingExerciseSheet
        {...generateSheetProps({
          row: generateChecklistRow({ setLabel: "2 of 3" }),
        })}
      />,
    );

    expect(getByText("2 of 3")).toBeTruthy();
  });

  it("shows the target reps and weight as tiles", async () => {
    const { getByTestId, getByText } = await render(
      <TrainingExerciseSheet
        {...generateSheetProps({
          row: generateChecklistRow({
            targetReps: 10,
            targetWeight: { kilos: 20, isPerHand: false },
          }),
        })}
      />,
    );

    expect(getByTestId("training-list-sheet-reps")).toBeTruthy();
    expect(getByText("10")).toBeTruthy();
    expect(getByTestId("training-list-sheet-weight")).toBeTruthy();
    expect(getByText("20.00")).toBeTruthy();
    expect(getByText("kg")).toBeTruthy();
  });

  it("marks a dumbbell weight as per hand", async () => {
    const { getByText } = await render(
      <TrainingExerciseSheet
        {...generateSheetProps({
          row: generateChecklistRow({
            targetWeight: { kilos: 12.5, isPerHand: true },
          }),
        })}
      />,
    );

    expect(getByText("each 12.50")).toBeTruthy();
  });

  it("shows the planned duration and the heart rate band of a steady run as tiles", async () => {
    const { getByTestId, container } = await render(
      <TrainingExerciseSheet
        {...generateSheetProps({
          row: generateChecklistRow({
            targetDuration: 1800,
            heartRateBand: { low: 125, high: 144 },
          }),
        })}
      />,
    );

    const durationTile = getByTestId("training-list-sheet-duration");
    expect(within(durationTile).getByText("30")).toBeTruthy();
    expect(within(durationTile).getByText("min")).toBeTruthy();
    const heartRateTile = getByTestId("training-list-sheet-heart-rate");
    expect(within(heartRateTile).getByText("125 - 144")).toBeTruthy();
    expect(within(heartRateTile).getByText("bpm")).toBeTruthy();
    expect(
      container.queryAll((node) => node.type === "IconClock"),
    ).toHaveLength(1);
    expect(
      container.queryAll((node) => node.type === "IconHeartbeat"),
    ).toHaveLength(1);
  });

  it("shows a planned duration with a remainder of seconds as minutes and seconds", async () => {
    const { getByTestId } = await render(
      <TrainingExerciseSheet
        {...generateSheetProps({
          row: generateChecklistRow({ targetDuration: 630 }),
        })}
      />,
    );

    expect(
      within(getByTestId("training-list-sheet-duration")).getByText("10:30"),
    ).toBeTruthy();
  });

  it("shows no tiles for a row without reps or weight", async () => {
    const { queryByTestId } = await render(
      <TrainingExerciseSheet {...generateSheetProps()} />,
    );

    expect(queryByTestId("training-list-sheet-reps")).toBeNull();
    expect(queryByTestId("training-list-sheet-weight")).toBeNull();
    expect(queryByTestId("training-list-sheet-duration")).toBeNull();
    expect(queryByTestId("training-list-sheet-heart-rate")).toBeNull();
  });

  it("shows a large timer for a timed row and a small one for an open ended row", async () => {
    const { getByTestId, rerender } = await render(
      <TrainingExerciseSheet {...generateSheetProps({ duration: 30 })} />,
    );

    expect(getByTestId("training-list-sheet-timer")).toHaveStyle({
      fontSize: 32,
    });

    await rerender(
      <TrainingExerciseSheet {...generateSheetProps({ sessionKey: 2 })} />,
    );

    expect(getByTestId("training-list-sheet-timer")).toHaveStyle({
      fontSize: 16,
    });
  });
});

describe("TrainingExerciseSheet: light design on a device in dark mode", () => {
  it("paints the sheet in the surface color of the app theme", async () => {
    const { getByTestId } = await render(
      <TrainingExerciseSheet {...generateSheetProps()} />,
    );

    expect(getByTestId("native-sheet-group").props.modifiers).toContainEqual({
      presentationBackground: theme.colors.surface,
    });
  });

  it("gives the native sheet the app color scheme", async () => {
    const { getByTestId } = await render(
      <TrainingExerciseSheet {...generateSheetProps()} />,
    );

    expect(getByTestId("native-sheet-host").props.colorScheme).toBe(
      theme.colorScheme,
    );
  });

  it("gives the native target tiles the app color scheme", async () => {
    const { getByTestId } = await render(
      <TrainingExerciseSheet
        {...generateSheetProps({
          row: generateChecklistRow({ targetReps: 10 }),
        })}
      />,
    );

    expect(getByTestId("training-list-sheet-stats").props.colorScheme).toBe(
      theme.colorScheme,
    );
  });
});

describe("TrainingExerciseSheet: Next", () => {
  it("names the button Next", async () => {
    const { getByText } = await render(
      <TrainingExerciseSheet {...generateSheetProps()} />,
    );

    expect(getByText("Next")).toBeTruthy();
  });

  it("completes the set, then moves to the next one without dismissing", async () => {
    const onComplete = jest.fn();
    const onNext = jest.fn();
    const onDismiss = jest.fn();
    const { getByTestId } = await render(
      <TrainingExerciseSheet
        {...generateSheetProps({ onComplete, onNext, onDismiss })}
      />,
    );

    await fireEvent.press(getByTestId("training-list-sheet-next"));

    expect(onComplete).toHaveBeenCalledWith();
    expect(onNext).toHaveBeenCalledTimes(1);
    expect(onComplete.mock.invocationCallOrder[0]).toBeLessThan(
      onNext.mock.invocationCallOrder[0],
    );
    expect(onDismiss).not.toHaveBeenCalled();
  });

  it("disables Next until a timed row's countdown finishes", async () => {
    const onComplete = jest.fn();
    const { getByTestId } = await render(
      <TrainingExerciseSheet
        {...generateSheetProps({ duration: 2, onComplete })}
      />,
    );

    await fireEvent.press(getByTestId("training-list-sheet-next"));
    expect(onComplete).not.toHaveBeenCalled();

    await act(() => {
      jest.advanceTimersByTime(2000);
    });
    await fireEvent.press(getByTestId("training-list-sheet-next"));

    expect(onComplete).toHaveBeenCalledWith();
  });

  it("shows the reps input for a strength test row and saves through onSubmitReps", async () => {
    const onSubmitReps = jest.fn();
    const onDismiss = jest.fn();
    const onNext = jest.fn();
    const { getByTestId, queryByTestId } = await render(
      <TrainingExerciseSheet
        {...generateSheetProps({
          row: generateChecklistRow({ isTest: true }),
          repsValue: 8,
          onSubmitReps,
          onNext,
          onDismiss,
        })}
      />,
    );

    expect(queryByTestId("training-list-sheet-next")).toBeNull();

    await fireEvent.press(getByTestId("training-list-sheet-reps-save"));

    expect(onSubmitReps).toHaveBeenCalled();
    expect(onDismiss).toHaveBeenCalled();
    expect(onNext).not.toHaveBeenCalled();
  });
});

describe("TrainingExerciseSheet: feedback", () => {
  it("shows the too easy, succeeded and too hard choice after Next on the last set", async () => {
    const onComplete = jest.fn();
    const { getByTestId, queryByTestId } = await render(
      <TrainingExerciseSheet
        {...generateSheetProps({
          row: generateChecklistRow({ isFeedbackSkill: true }),
          onComplete,
        })}
      />,
    );

    await fireEvent.press(getByTestId("training-list-sheet-next"));

    expect(queryByTestId("training-list-sheet-next")).toBeNull();
    expect(getByTestId("training-list-sheet-too-hard")).toBeTruthy();
    expect(onComplete).not.toHaveBeenCalled();
  });

  it("completes an earlier set of a feedback exercise without asking feedback", async () => {
    const onComplete = jest.fn();
    const onNext = jest.fn();
    const { getByTestId, queryByTestId } = await render(
      <TrainingExerciseSheet
        {...generateSheetProps({
          row: generateChecklistRow({
            isFeedbackSkill: true,
            isLastInSet: false,
          }),
          onComplete,
          onNext,
        })}
      />,
    );

    await fireEvent.press(getByTestId("training-list-sheet-next"));

    expect(queryByTestId("training-list-sheet-too-hard")).toBeNull();
    expect(onComplete).toHaveBeenCalledWith();
    expect(onNext).toHaveBeenCalledTimes(1);
  });

  it("completes with the chosen feedback and then moves to the next set", async () => {
    const onComplete = jest.fn();
    const onNext = jest.fn();
    const { getByTestId } = await render(
      <TrainingExerciseSheet
        {...generateSheetProps({
          row: generateChecklistRow({ isFeedbackSkill: true }),
          onComplete,
          onNext,
        })}
      />,
    );

    await fireEvent.press(getByTestId("training-list-sheet-next"));
    await fireEvent.press(getByTestId("training-list-sheet-too-hard"));

    expect(onComplete).toHaveBeenCalledWith("TOO_HARD");
    expect(onComplete.mock.invocationCallOrder[0]).toBeLessThan(
      onNext.mock.invocationCallOrder[0],
    );
  });
});

describe("TrainingExerciseSheet: feedback buttons", () => {
  // Opens the feedback step of the last set of a feedback exercise.
  const renderFeedbackChoice = async (onComplete = jest.fn()) => {
    const view = await render(
      <TrainingExerciseSheet
        {...generateSheetProps({
          row: generateChecklistRow({ isFeedbackSkill: true }),
          onComplete,
        })}
      />,
    );
    await fireEvent.press(view.getByTestId("training-list-sheet-next"));
    return view;
  };

  const FEEDBACK_ICONS = [
    "IconCircleArrowDown",
    "IconCircleCheck",
    "IconCircleArrowUp",
  ];

  // The icons drawn inside one feedback button.
  const feedbackIcons = (button: TestInstance) =>
    button.queryAll((node) => FEEDBACK_ICONS.includes(String(node.type)));

  it("shows too hard on the left, succeeded in the middle and too easy on the right", async () => {
    const { getAllByRole } = await renderFeedbackChoice();

    const feedbackNames = getAllByRole("button")
      .map((button) => button.props.accessibilityLabel)
      .filter((name) => ["Too hard", "Succeeded", "Too easy"].includes(name));
    expect(feedbackNames).toEqual(["Too hard", "Succeeded", "Too easy"]);
  });

  it.each([
    ["Too hard", "training-list-sheet-too-hard"],
    ["Succeeded", "training-list-sheet-checkmark"],
    ["Too easy", "training-list-sheet-too-easy"],
  ])(
    "shows the label %s on its button and names the button the same for screen readers",
    async (label, testId) => {
      const { getByTestId, getByRole } = await renderFeedbackChoice();

      const button = getByTestId(testId);
      expect(within(button).getByText(label)).toBeTruthy();
      expect(getByRole("button", { name: label })).toBe(button);
    },
  );

  it.each([
    ["Too hard", "TOO_HARD"],
    ["Succeeded", "SUCCEEDED"],
    ["Too easy", "TOO_EASY"],
  ])("saves %s when the athlete taps that button", async (label, feedback) => {
    const onComplete = jest.fn();
    const { getByRole } = await renderFeedbackChoice(onComplete);

    await fireEvent.press(getByRole("button", { name: label }));

    expect(onComplete).toHaveBeenCalledWith(feedback);
  });

  it.each([
    ["Too hard", "IconCircleArrowDown", "error"],
    ["Succeeded", "IconCircleCheck", "onSurfaceVariant"],
    ["Too easy", "IconCircleArrowUp", "info"],
  ] as const)(
    "draws the %s button with its arrow or checkmark in its color",
    async (label, iconName, color) => {
      const { getByRole } = await renderFeedbackChoice();

      const [icon] = feedbackIcons(getByRole("button", { name: label }));
      expect(icon.type).toBe(iconName);
      expect(icon.props.color).toBe(theme.colors[color]);
    },
  );

  it("draws the feedback icons larger than the icons of the list rows", async () => {
    const { getByTestId } = await renderFeedbackChoice();

    const [icon] = feedbackIcons(getByTestId("training-list-sheet-too-easy"));
    expect(icon.props.size).toBeGreaterThan(32);
  });
});

// A 60 second rest before the second of three bench press sets, e.g.
// { duration: 60, nextSet: { displayName: "Bench Press", label: "2 of 3 · each 20.00 kg" } }.
const generateSheetRest = (overrides: Partial<SheetRest> = {}): SheetRest => ({
  duration: 60,
  nextSet: {
    exerciseId: "bench",
    displayName: "Bench Press",
    label: "2 of 3 · each 20.00 kg",
  },
  ...overrides,
});

// The rest control the props hook hands to the sheet, e.g.
// { plan: generateSheetRest(), onStart: jest.fn(), onEnd: jest.fn() }.
const generateRestControl = (
  overrides: Partial<SheetRestControl> = {},
): SheetRestControl => ({
  plan: generateSheetRest(),
  onStart: jest.fn(),
  onEnd: jest.fn(),
  ...overrides,
});

describe("TrainingExerciseSheet: rest after a set", () => {
  it("shows the planned rest after Next and keeps the sheet on the set", async () => {
    const onComplete = jest.fn();
    const onNext = jest.fn();
    const onStart = jest.fn();
    const { getByTestId, getByText } = await render(
      <TrainingExerciseSheet
        {...generateSheetProps({
          rest: generateRestControl({ onStart }),
          onComplete,
          onNext,
        })}
      />,
    );

    await fireEvent.press(getByTestId("training-list-sheet-next"));

    expect(onComplete).toHaveBeenCalledWith();
    expect(onStart).toHaveBeenCalledTimes(1);
    expect(onNext).not.toHaveBeenCalled();
    expect(getByTestId("training-list-sheet-rest")).toBeTruthy();
    expect(getByText("01:00")).toBeTruthy();
  });

  it("counts the rest down", async () => {
    const { getByTestId } = await render(
      <TrainingExerciseSheet
        {...generateSheetProps({ rest: generateRestControl() })}
      />,
    );

    await fireEvent.press(getByTestId("training-list-sheet-next"));
    await act(() => {
      jest.advanceTimersByTime(10000);
    });

    expect(getByTestId("training-list-sheet-rest-timer")).toHaveTextContent(
      "00:50",
    );
  });

  it("ends the rest as skipped and opens the next set on skip", async () => {
    const onRestEnd = jest.fn();
    const onNext = jest.fn();
    const onDismiss = jest.fn();
    const { getByTestId } = await render(
      <TrainingExerciseSheet
        {...generateSheetProps({
          rest: generateRestControl({ onEnd: onRestEnd }),
          onNext,
          onDismiss,
        })}
      />,
    );

    await fireEvent.press(getByTestId("training-list-sheet-next"));
    await fireEvent.press(getByTestId("training-list-sheet-rest-skip"));

    expect(onRestEnd).toHaveBeenCalledWith(true);
    expect(onNext).toHaveBeenCalledTimes(1);
    expect(onDismiss).not.toHaveBeenCalled();
  });

  it("ends the rest as completed and opens the next set when the countdown runs out", async () => {
    const onRestEnd = jest.fn();
    const onNext = jest.fn();
    const { getByTestId } = await render(
      <TrainingExerciseSheet
        {...generateSheetProps({
          rest: generateRestControl({ onEnd: onRestEnd }),
          onNext,
        })}
      />,
    );

    await fireEvent.press(getByTestId("training-list-sheet-next"));
    await act(() => {
      jest.advanceTimersByTime(60000);
    });

    expect(onRestEnd).toHaveBeenCalledWith(false);
    expect(onNext).toHaveBeenCalledTimes(1);
  });

  it("previews the next set with its name and set details", async () => {
    const { getByTestId } = await render(
      <TrainingExerciseSheet
        {...generateSheetProps({ rest: generateRestControl() })}
      />,
    );

    await fireEvent.press(getByTestId("training-list-sheet-next"));

    const preview = getByTestId("training-list-sheet-next-set");
    expect(preview).toHaveTextContent(/Bench Press/);
    expect(preview).toHaveTextContent(/2 of 3 · each 20\.00 kg/);
  });

  it("shows the rest without a preview after the last set of the session", async () => {
    const { getByTestId, queryByTestId } = await render(
      <TrainingExerciseSheet
        {...generateSheetProps({
          rest: generateRestControl({
            plan: generateSheetRest({ nextSet: undefined }),
          }),
        })}
      />,
    );

    await fireEvent.press(getByTestId("training-list-sheet-next"));

    expect(getByTestId("training-list-sheet-rest")).toBeTruthy();
    expect(queryByTestId("training-list-sheet-next-set")).toBeNull();
  });

  it("shows the rest after the athlete picks a feedback", async () => {
    const onNext = jest.fn();
    const { getByTestId } = await render(
      <TrainingExerciseSheet
        {...generateSheetProps({
          row: generateChecklistRow({ isFeedbackSkill: true }),
          rest: generateRestControl(),
          onNext,
        })}
      />,
    );

    await fireEvent.press(getByTestId("training-list-sheet-next"));
    await fireEvent.press(getByTestId("training-list-sheet-checkmark"));

    expect(onNext).not.toHaveBeenCalled();
    expect(getByTestId("training-list-sheet-rest")).toBeTruthy();
  });

  it("shows the rest after the athlete saves the reps of a strength test set", async () => {
    const onDismiss = jest.fn();
    const { getByTestId } = await render(
      <TrainingExerciseSheet
        {...generateSheetProps({
          row: generateChecklistRow({ isTest: true }),
          repsValue: 8,
          rest: generateRestControl(),
          onDismiss,
        })}
      />,
    );

    await fireEvent.press(getByTestId("training-list-sheet-reps-save"));

    expect(onDismiss).not.toHaveBeenCalled();
    expect(getByTestId("training-list-sheet-rest")).toBeTruthy();
  });

  it("moves on without starting the rest when the athlete skips the set", async () => {
    const onStart = jest.fn();
    const onSkip = jest.fn();
    const onNext = jest.fn();
    const { getByLabelText, queryByTestId } = await render(
      <TrainingExerciseSheet
        {...generateSheetProps({
          rest: generateRestControl({ onStart }),
          onSkip,
          onNext,
        })}
      />,
    );

    await fireEvent.press(getByLabelText("Skip exercise"));

    expect(onSkip).toHaveBeenCalled();
    expect(onNext).toHaveBeenCalledTimes(1);
    expect(onStart).not.toHaveBeenCalled();
    expect(queryByTestId("training-list-sheet-rest")).toBeNull();
  });
});

describe("TrainingExerciseSheet: skip button", () => {
  it("shows the skip button below the Next button", async () => {
    const { getAllByRole } = await render(
      <TrainingExerciseSheet {...generateSheetProps()} />,
    );

    const buttonIds = getAllByRole("button").map(
      (button) => button.props.testID,
    );

    expect(buttonIds).toEqual([
      "training-list-sheet-info",
      "training-list-sheet-pause",
      "training-list-sheet-next",
      "training-list-sheet-skip",
    ]);
  });

  it("skips the set and moves on while the countdown still runs", async () => {
    const onSkip = jest.fn();
    const onComplete = jest.fn();
    const onNext = jest.fn();
    const onDismiss = jest.fn();
    const { getByTestId, getByLabelText } = await render(
      <TrainingExerciseSheet
        {...generateSheetProps({
          duration: 30,
          onSkip,
          onComplete,
          onNext,
          onDismiss,
        })}
      />,
    );

    expect(getByTestId("training-list-sheet-next")).toBeDisabled();

    await fireEvent.press(getByLabelText("Skip exercise"));

    expect(onSkip).toHaveBeenCalled();
    expect(onSkip.mock.invocationCallOrder[0]).toBeLessThan(
      onNext.mock.invocationCallOrder[0],
    );
    expect(onComplete).not.toHaveBeenCalled();
    expect(onDismiss).not.toHaveBeenCalled();
  });

  it("shows no skip button on the feedback step", async () => {
    const { getByTestId, queryByLabelText } = await render(
      <TrainingExerciseSheet
        {...generateSheetProps({
          row: generateChecklistRow({ isFeedbackSkill: true }),
        })}
      />,
    );

    await fireEvent.press(getByTestId("training-list-sheet-next"));

    expect(queryByLabelText("Skip exercise")).toBeNull();
  });

  it("shows no skip button for a strength test row", async () => {
    const { queryByLabelText } = await render(
      <TrainingExerciseSheet
        {...generateSheetProps({ row: generateChecklistRow({ isTest: true }) })}
      />,
    );

    expect(queryByLabelText("Skip exercise")).toBeNull();
  });
});

describe("TrainingExerciseSheet: pause", () => {
  it("freezes the countdown of a timed set and continues it on resume", async () => {
    const onPause = jest.fn();
    const onResume = jest.fn();
    const { getByTestId, getByLabelText } = await render(
      <TrainingExerciseSheet
        {...generateSheetProps({ duration: 30, onPause, onResume })}
      />,
    );
    const timer = getByTestId("training-list-sheet-timer");

    await act(() => {
      jest.advanceTimersByTime(5000);
    });
    await fireEvent.press(getByLabelText("Hold"));
    await act(() => {
      jest.advanceTimersByTime(10000);
    });

    expect(timer).toHaveTextContent("00:25");
    expect(onPause).toHaveBeenCalledTimes(1);

    await fireEvent.press(getByLabelText("Resume"));
    await act(() => {
      jest.advanceTimersByTime(5000);
    });

    expect(timer).toHaveTextContent("00:20");
    expect(onResume).toHaveBeenCalledTimes(1);
  });

  it("freezes the stopwatch of a set of repetitions and continues it on resume", async () => {
    const { getByTestId, getByLabelText } = await render(
      <TrainingExerciseSheet {...generateSheetProps()} />,
    );
    const timer = getByTestId("training-list-sheet-timer");

    await act(() => {
      jest.advanceTimersByTime(5000);
    });
    await fireEvent.press(getByLabelText("Hold"));
    await act(() => {
      jest.advanceTimersByTime(10000);
    });

    expect(timer).toHaveTextContent("00:05");

    await fireEvent.press(getByLabelText("Resume"));
    await act(() => {
      jest.advanceTimersByTime(3000);
    });

    expect(timer).toHaveTextContent("00:08");
  });

  it("keeps Next disabled while a paused countdown has time left", async () => {
    const onComplete = jest.fn();
    const { getByTestId, getByLabelText } = await render(
      <TrainingExerciseSheet
        {...generateSheetProps({ duration: 2, onComplete })}
      />,
    );

    await fireEvent.press(getByLabelText("Hold"));
    await act(() => {
      jest.advanceTimersByTime(5000);
    });
    await fireEvent.press(getByTestId("training-list-sheet-next"));

    expect(getByTestId("training-list-sheet-next")).toBeDisabled();
    expect(onComplete).not.toHaveBeenCalled();
  });

  it("starts the timer unpaused from the beginning when the sheet opens again", async () => {
    const { getByTestId, getByLabelText, rerender } = await render(
      <TrainingExerciseSheet {...generateSheetProps({ duration: 30 })} />,
    );
    await act(() => {
      jest.advanceTimersByTime(5000);
    });
    await fireEvent.press(getByLabelText("Hold"));

    await rerender(
      <TrainingExerciseSheet
        {...generateSheetProps({ duration: 30, sessionKey: 2 })}
      />,
    );

    expect(getByTestId("training-list-sheet-timer")).toHaveTextContent("00:30");
    expect(getByLabelText("Hold")).toBeTruthy();
  });

  it("continues a resumed countdown unpaused from its saved running time", async () => {
    const { getByTestId, getByLabelText, rerender } = await render(
      <TrainingExerciseSheet {...generateSheetProps({ duration: 30 })} />,
    );
    await fireEvent.press(getByLabelText("Hold"));

    await rerender(
      <TrainingExerciseSheet
        {...generateSheetProps({
          duration: 30,
          sessionKey: 2,
          startElapsedMs: 12000,
        })}
      />,
    );
    const timer = getByTestId("training-list-sheet-timer");
    expect(timer).toHaveTextContent("00:18");

    await act(() => {
      jest.advanceTimersByTime(3000);
    });

    expect(timer).toHaveTextContent("00:15");
    expect(getByLabelText("Hold")).toBeTruthy();
  });

  it("reports the running time of the set when the sheet closes", async () => {
    const onTimerStop = jest.fn();
    const { rerender } = await render(
      <TrainingExerciseSheet
        {...generateSheetProps({ duration: 30, onTimerStop })}
      />,
    );
    await act(() => {
      jest.advanceTimersByTime(12000);
    });

    await rerender(
      <TrainingExerciseSheet
        {...generateSheetProps({
          duration: 30,
          onTimerStop,
          isPresented: false,
        })}
      />,
    );

    expect(onTimerStop).toHaveBeenLastCalledWith(0, 12000);
  });

  it("reports the running time when the sheet closes and drops its content in one render", async () => {
    const onTimerStop = jest.fn();
    const { rerender } = await render(
      <TrainingExerciseSheet
        {...generateSheetProps({ duration: 30, onTimerStop })}
      />,
    );
    await act(() => {
      jest.advanceTimersByTime(12000);
    });

    await rerender(
      <TrainingExerciseSheet
        {...generateSheetProps({
          duration: 30,
          onTimerStop,
          row: null,
          isPresented: false,
        })}
      />,
    );

    expect(onTimerStop).toHaveBeenCalledTimes(1);
    expect(onTimerStop).toHaveBeenCalledWith(0, 12000);
  });

  it("shows no pause button for a strength test row", async () => {
    const { queryByTestId } = await render(
      <TrainingExerciseSheet
        {...generateSheetProps({ row: generateChecklistRow({ isTest: true }) })}
      />,
    );

    expect(queryByTestId("training-list-sheet-pause")).toBeNull();
  });

  it("shows no pause button during the rest", async () => {
    const { getByTestId, queryByTestId } = await render(
      <TrainingExerciseSheet
        {...generateSheetProps({ rest: generateRestControl() })}
      />,
    );

    await fireEvent.press(getByTestId("training-list-sheet-next"));

    expect(getByTestId("training-list-sheet-rest")).toBeTruthy();
    expect(queryByTestId("training-list-sheet-pause")).toBeNull();
  });
});

describe("TrainingExerciseSheet: exercise information", () => {
  // The iOS sheet's detents, e.g. { detents: ["medium", "large"], selection: "large" }.
  const sheetDetentsOf = (sheetGroup: TestInstance) =>
    sheetGroup.props.modifiers.find(
      (modifier: object) => "presentationDetents" in modifier,
    ).presentationDetents;

  it("expands the sheet to full height when the info button is pressed", async () => {
    const { getByTestId, getByLabelText } = await render(
      <TrainingExerciseSheet {...generateSheetProps()} />,
    );

    await fireEvent.press(getByLabelText("Show exercise information"));

    expect(sheetDetentsOf(getByTestId("native-sheet-group")).selection).toBe(
      "large",
    );
  });

  it("collapses the sheet when the info button is pressed again", async () => {
    const { getByTestId, getByLabelText } = await render(
      <TrainingExerciseSheet {...generateSheetProps()} />,
    );

    await fireEvent.press(getByLabelText("Show exercise information"));
    await fireEvent.press(getByLabelText("Hide exercise information"));

    expect(
      sheetDetentsOf(getByTestId("native-sheet-group")).selection,
    ).not.toBe("large");
  });

  it("offers to hide the information after a drag up expanded the sheet", async () => {
    const { getByTestId, getByLabelText } = await render(
      <TrainingExerciseSheet {...generateSheetProps()} />,
    );

    await act(() => {
      sheetDetentsOf(getByTestId("native-sheet-group")).onSelectionChange(
        "large",
      );
    });

    expect(getByLabelText("Hide exercise information")).toBeTruthy();
  });

  it("holds the countdown while the information shows", async () => {
    const onPause = jest.fn();
    const { getByTestId, getByLabelText } = await render(
      <TrainingExerciseSheet
        {...generateSheetProps({ duration: 30, onPause })}
      />,
    );

    await act(() => {
      jest.advanceTimersByTime(5000);
    });
    await fireEvent.press(getByLabelText("Show exercise information"));
    await act(() => {
      jest.advanceTimersByTime(10000);
    });

    expect(getByTestId("training-list-sheet-timer")).toHaveTextContent("00:25");
    expect(onPause).toHaveBeenCalledTimes(1);
  });

  it("offers to resume the timer while the information shows", async () => {
    const { getByLabelText } = await render(
      <TrainingExerciseSheet {...generateSheetProps()} />,
    );

    await fireEvent.press(getByLabelText("Show exercise information"));

    expect(getByLabelText("Resume")).toBeTruthy();
  });

  it("runs the countdown when the athlete resumes it while the information shows", async () => {
    const { getByTestId, getByLabelText } = await render(
      <TrainingExerciseSheet {...generateSheetProps({ duration: 30 })} />,
    );

    await fireEvent.press(getByLabelText("Show exercise information"));
    await fireEvent.press(getByLabelText("Resume"));
    await act(() => {
      jest.advanceTimersByTime(5000);
    });

    expect(getByTestId("training-list-sheet-timer")).toHaveTextContent("00:25");
  });

  it("continues the countdown once the sheet collapses", async () => {
    const onResume = jest.fn();
    const { getByTestId, getByLabelText } = await render(
      <TrainingExerciseSheet
        {...generateSheetProps({ duration: 30, onResume })}
      />,
    );

    await fireEvent.press(getByLabelText("Show exercise information"));
    await fireEvent.press(getByLabelText("Hide exercise information"));
    await act(() => {
      jest.advanceTimersByTime(5000);
    });

    expect(getByTestId("training-list-sheet-timer")).toHaveTextContent("00:25");
    expect(onResume).toHaveBeenCalledTimes(1);
  });

  it("keeps a set paused by the athlete paused after the information closes", async () => {
    const onResume = jest.fn();
    const { getByTestId, getByLabelText } = await render(
      <TrainingExerciseSheet
        {...generateSheetProps({ duration: 30, onResume })}
      />,
    );

    await fireEvent.press(getByLabelText("Hold"));
    await fireEvent.press(getByLabelText("Show exercise information"));
    await fireEvent.press(getByLabelText("Hide exercise information"));
    await act(() => {
      jest.advanceTimersByTime(5000);
    });

    expect(getByTestId("training-list-sheet-timer")).toHaveTextContent("00:30");
    expect(onResume).not.toHaveBeenCalled();
  });

  it("opens the next set collapsed", async () => {
    const { getByLabelText, rerender } = await render(
      <TrainingExerciseSheet {...generateSheetProps()} />,
    );

    await fireEvent.press(getByLabelText("Show exercise information"));
    await rerender(
      <TrainingExerciseSheet {...generateSheetProps({ sessionKey: 2 })} />,
    );

    expect(getByLabelText("Show exercise information")).toBeTruthy();
  });

  it("collapses the sheet when the rest after a strength test set starts", async () => {
    const { getByTestId, getByLabelText } = await render(
      <TrainingExerciseSheet
        {...generateSheetProps({
          row: generateChecklistRow({ isTest: true }),
          repsValue: 8,
          rest: generateRestControl(),
        })}
      />,
    );

    await fireEvent.press(getByLabelText("Show exercise information"));
    await fireEvent.press(getByTestId("training-list-sheet-reps-save"));

    expect(
      sheetDetentsOf(getByTestId("native-sheet-group")).selection,
    ).not.toBe("large");
  });

  it("shows the info button next to the upcoming exercise during a rest", async () => {
    const rest = generateRestControl({
      plan: generateSheetRest({
        nextSet: { exerciseId: "10", displayName: "Bench Press", label: "" },
      }),
    });
    const { getByTestId } = await render(
      <TrainingExerciseSheet {...generateSheetProps({ rest })} />,
    );

    await fireEvent.press(getByTestId("training-list-sheet-next"));

    expect(
      within(getByTestId("training-list-sheet-next-set")).getByLabelText(
        "Show exercise information",
      ),
    ).toBeTruthy();
  });

  it("offers the information of the upcoming exercise during a rest", async () => {
    // Exercise 10 of the bundled data is a bench press with its own hints.
    const rest = generateRestControl({
      plan: generateSheetRest({
        nextSet: { exerciseId: "10", displayName: "Bench Press", label: "" },
      }),
    });
    const { getByTestId } = await render(
      <TrainingExerciseSheet {...generateSheetProps({ rest })} />,
    );

    await fireEvent.press(getByTestId("training-list-sheet-next"));

    expect(
      within(getByTestId("training-list-sheet-information")).getByText(
        /Beine breit mit nach vorn zeigenden Zehen/,
      ),
    ).toBeTruthy();
  });

  it("shows no info button during a rest without an upcoming set", async () => {
    const rest = generateRestControl({
      plan: generateSheetRest({ nextSet: undefined }),
    });
    const { getByTestId, queryByLabelText } = await render(
      <TrainingExerciseSheet {...generateSheetProps({ rest })} />,
    );

    await fireEvent.press(getByTestId("training-list-sheet-next"));

    expect(queryByLabelText("Show exercise information")).toBeNull();
  });

  it("shows no info button for an exercise without information", async () => {
    const row = generateChecklistRow({ exerciseId: "unknown" });
    const { queryByLabelText } = await render(
      <TrainingExerciseSheet {...generateSheetProps({ row })} />,
    );

    expect(queryByLabelText("Show exercise information")).toBeNull();
  });

  it("keeps the sheet at the height of the controls for an exercise without information", async () => {
    const row = generateChecklistRow({ exerciseId: "unknown" });
    const { getByTestId } = await render(
      <TrainingExerciseSheet {...generateSheetProps({ row })} />,
    );

    expect(
      sheetDetentsOf(getByTestId("native-sheet-group")).detents,
    ).toHaveLength(1);
  });
});
