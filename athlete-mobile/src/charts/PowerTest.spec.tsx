import type { PowerTestChartData } from "@/features/statistics/models/ChartData";
import { fireEvent, render, screen } from "@/utils/testUtils";
import { type ComponentProps } from "react";
import { Dimensions } from "react-native";
import { PowerTest } from "./PowerTest";
import { collectPropNames, collectTexts } from "./svgTreeTestUtils";

const DEFAULT_WINDOW = Dimensions.get("window");

const setFontScale = (fontScale: number): void => {
  const window = { ...DEFAULT_WINDOW, fontScale };
  Dimensions.set({ window, screen: window });
};

const SERIES_KEYS = [
  "squad",
  "deadlift",
  "benchPress",
  "rowing",
  "shoulderPress",
];

// Chart data with three dates, e.g. squat [0, 80, 85] on 2024-06-30, 2024-07-06, 2024-09-04
const generatePowerTestChartData = (
  overrides: Partial<PowerTestChartData> = {},
): PowerTestChartData => ({
  dates: ["2024-06-30", "2024-07-06", "2024-09-04"],
  kneeDominant: [0, 80, 85],
  deadlift: [0, 70, 75],
  rowing: [0, 50, 55],
  benchPress: [0, 60, 65],
  shoulderPress: [0, 35, 40],
  ...overrides,
});

const generateEmptyPowerTestChartData = (): PowerTestChartData => ({
  dates: [],
  kneeDominant: [],
  deadlift: [],
  rowing: [],
  benchPress: [],
  shoulderPress: [],
});

const mockUsePowerTestData = jest.fn();

jest.mock("@/features/statistics/hooks/usePowerTestData", () => ({
  usePowerTestData: () => mockUsePowerTestData(),
}));

// The chart box measures 400 × 253 points, as on a phone of 448 points: the 200 point plot plus the axis room.
async function renderMeasured(
  props: ComponentProps<typeof PowerTest> = {},
  layout = { width: 400, height: 253 },
) {
  await render(<PowerTest {...props} />);
  await fireEvent(screen.getByTestId("power-test-line-chart"), "layout", {
    nativeEvent: { layout },
  });
}

// Parses the native path of a line: "M0 200 L150 66" becomes [[0, 200], [150, 66]]
// (react-native-svg turns the web "points" prop into a path "d" when rendering natively)
function linePoints(key: string): number[][] {
  const path: string = screen.getByTestId(`power-test-line-${key}`).props.d;
  const numbers = (path.match(/-?\d+(?:\.\d+)?(?:e-?\d+)?/g) ?? []).map(Number);
  return Array.from({ length: numbers.length / 2 }, (_, index) => [
    numbers[2 * index],
    numbers[2 * index + 1],
  ]);
}

const texts = () => collectTexts(screen.toJSON());

beforeEach(() => {
  setFontScale(1);
  mockUsePowerTestData.mockReturnValue({
    chartData: generatePowerTestChartData(),
  });
});

describe("PowerTest: labels and lines", () => {
  it("renders y axis labels in steps of 20 with a kg suffix", async () => {
    await renderMeasured();

    expect(texts().filter((text) => text.endsWith(" kg"))).toEqual([
      "0 kg",
      "20 kg",
      "40 kg",
      "60 kg",
      "80 kg",
      "100 kg",
      "120 kg",
    ]);
  });

  it("renders the formatted date for every x axis label", async () => {
    await renderMeasured();

    expect(texts().filter((text) => text.endsWith("."))).toEqual([
      "30.06.",
      "06.07.",
      "04.09.",
    ]);
  });

  it("draws the five series in their theme colors", async () => {
    await renderMeasured();

    // react-native-svg passes colors on as ARGB numbers.
    expect(
      SERIES_KEYS.map((key) => {
        const { payload } = screen.getByTestId(`power-test-line-${key}`).props
          .stroke as { payload: number };
        return (payload & 0xffffff).toString(16).padStart(6, "0").toUpperCase();
      }),
    ).toEqual(["745B00", "80409B", "2A6C00", "005EA2", "A8363B"]);
  });

  it("passes no translateX, translateY or collapsable props to any element", async () => {
    await renderMeasured();

    const forbiddenProps = collectPropNames(screen.toJSON()).filter((name) =>
      ["translateX", "translateY", "collapsable"].includes(name),
    );

    expect(forbiddenProps).toEqual([]);
  });
});

describe("PowerTest: size", () => {
  it("draws nothing before its box is measured", async () => {
    await render(<PowerTest />);

    expect(texts()).toEqual([]);
  });

  it("sizes the lines from the measured box, leaving room for the axis labels", async () => {
    await renderMeasured();

    // 400 - 12 inset - 46 y axis labels - 5 before the first and 35 after the last point
    expect(linePoints("squad").map(([x]) => x)).toEqual([0, 151, 302]);
  });

  it("gives longer y axis labels more room", async () => {
    mockUsePowerTestData.mockReturnValue({
      chartData: generatePowerTestChartData({ deadlift: [0, 70, 1000] }),
    });
    await renderMeasured();

    // "1200 kg" needs 53 points instead of 46
    expect(linePoints("squad").at(-1)?.[0]).toBe(295);
  });

  // The first result is 0 kg, so its y position is the height of the plot.
  it.each([
    ["keeps the default height on a phone", false, 253, 200],
    ["fills the offered height", true, 400, 347],
    ["keeps the smaller minimum when little is offered", true, 100, 140],
  ])("%s", async (_, fillHeight, boxHeight, plotHeight) => {
    await renderMeasured({ fillHeight }, { width: 400, height: boxHeight });

    expect(linePoints("squad")[0][1]).toBe(plotHeight);
  });
});

describe("PowerTest: large text", () => {
  it.each([2, 3])(
    "doubles the plot at %i times the text size",
    async (fontScale) => {
      setFontScale(fontScale);
      await renderMeasured();

      expect(linePoints("squad")[0][1]).toBe(400);
    },
  );

  // A box of 272 points is the width on a phone of 320 points.
  it.each([
    { fontScale: 1, width: 272, count: 6 },
    { fontScale: 2, width: 400, count: 3 },
  ])(
    "shows $count of 6 dates at $fontScale times the text size, so they do not overlap",
    async ({ fontScale, width, count }) => {
      setFontScale(fontScale);
      mockUsePowerTestData.mockReturnValue({
        chartData: {
          dates: Array.from({ length: 6 }, (_, i) => `2024-0${i + 1}-01`),
          kneeDominant: Array(6).fill(80),
          deadlift: Array(6).fill(70),
          rowing: Array(6).fill(50),
          benchPress: Array(6).fill(60),
          shoulderPress: Array(6).fill(35),
        },
      });
      await renderMeasured({}, { width, height: 253 });

      expect(texts().filter((text) => text.endsWith("."))).toHaveLength(count);
    },
  );
});

describe("PowerTest: before the first result", () => {
  it("shows only the axes up to the default maximum", async () => {
    mockUsePowerTestData.mockReturnValue({
      chartData: generateEmptyPowerTestChartData(),
    });
    await renderMeasured();

    expect(texts()).toEqual([
      "0 kg",
      "20 kg",
      "40 kg",
      "60 kg",
      "80 kg",
      "100 kg",
      "120 kg",
    ]);
    expect(
      SERIES_KEYS.filter((key) =>
        screen.queryByTestId(`power-test-line-${key}`),
      ),
    ).toEqual([]);
  });
});
