import { fireEvent, render } from "@/utils/testUtils";
import { PowerTest } from "./PowerTest";

// The chart box measures 400 points, as on a phone of 448 points.
const LAYOUT_EVENT = { nativeEvent: { layout: { width: 400 } } };

// Default mock chart data
const mockChartData = {
  dates: ["2024-06-30", "2024-07-06", "2024-09-04"],
  kneeDominant: [0, 80, 85],
  deadlift: [0, 70, 75],
  rowing: [0, 50, 55],
  benchPress: [0, 60, 65],
  shoulderPress: [0, 35, 40],
};

// Mock the data hook
const mockUsePowerTestData = jest.fn();

jest.mock("@/features/statistics/hooks/usePowerTestData", () => ({
  usePowerTestData: () => mockUsePowerTestData(),
}));

// Capture props passed to the chart library
let capturedProps: Record<string, unknown> | null = null;

jest.mock("react-native-gifted-charts", () => ({
  LineChart: (props: Record<string, unknown>) => {
    capturedProps = props;
    const { View } = require("react-native");
    return <View testID="gifted-line-chart" />;
  },
}));

describe("PowerTest LineChart", () => {
  beforeEach(() => {
    capturedProps = null;
    mockUsePowerTestData.mockReturnValue({ chartData: mockChartData });
  });

  describe("data transformation", () => {
    it("passes primary data series with inline labels", async () => {
      const { getByTestId } = await render(<PowerTest />);
      await fireEvent(
        getByTestId("power-test-line-chart"),
        "layout",
        LAYOUT_EVENT,
      );

      const data = capturedProps?.data as {
        value: number;
        label?: string;
        showXAxisIndex?: boolean;
      }[];
      expect(data[0]).toEqual({
        value: 0,
        label: "30.06.",
        showXAxisIndex: false,
      });
      expect(data[1]).toEqual({
        value: 80,
        label: "06.07.",
        showXAxisIndex: false,
      });
      expect(data[2]).toEqual({
        value: 85,
        label: "04.09.",
        showXAxisIndex: false,
      });
    });

    it("does not pass xAxisLabelTexts prop (labels are inline)", async () => {
      const { getByTestId } = await render(<PowerTest />);
      await fireEvent(
        getByTestId("power-test-line-chart"),
        "layout",
        LAYOUT_EVENT,
      );

      expect(capturedProps).not.toBeNull();
      expect(capturedProps?.xAxisLabelTexts).toBeUndefined();
    });

    it("passes secondary series without labels", async () => {
      const { getByTestId } = await render(<PowerTest />);
      await fireEvent(
        getByTestId("power-test-line-chart"),
        "layout",
        LAYOUT_EVENT,
      );

      const data2 = capturedProps?.data2 as { value: number }[];
      expect(data2[1]).toEqual({ value: 70 });
      expect(data2[1]).not.toHaveProperty("label");
    });

    it("passes all five data series with correct colors", async () => {
      const { getByTestId } = await render(<PowerTest />);
      await fireEvent(
        getByTestId("power-test-line-chart"),
        "layout",
        LAYOUT_EVENT,
      );

      expect({
        color: capturedProps?.color,
        color2: capturedProps?.color2,
        color3: capturedProps?.color3,
        color4: capturedProps?.color4,
        color5: capturedProps?.color5,
      }).toEqual({
        color: "#745B00",
        color2: "#80409B",
        color3: "#2A6C00",
        color4: "#005EA2",
        color5: "#A8363B",
      });
    });
  });

  describe("chart configuration", () => {
    it("passes correct Y-axis configuration", async () => {
      const { getByTestId } = await render(<PowerTest />);
      await fireEvent(
        getByTestId("power-test-line-chart"),
        "layout",
        LAYOUT_EVENT,
      );

      expect({
        maxValue: capturedProps?.maxValue,
        noOfSections: capturedProps?.noOfSections,
      }).toEqual({
        maxValue: 120,
        noOfSections: 6,
      });
    });

    it("hides all data points to match design", async () => {
      const { getByTestId } = await render(<PowerTest />);
      await fireEvent(
        getByTestId("power-test-line-chart"),
        "layout",
        LAYOUT_EVENT,
      );

      expect({
        hideDataPoints: capturedProps?.hideDataPoints,
        hideDataPoints2: capturedProps?.hideDataPoints2,
        hideDataPoints3: capturedProps?.hideDataPoints3,
        hideDataPoints4: capturedProps?.hideDataPoints4,
        hideDataPoints5: capturedProps?.hideDataPoints5,
      }).toEqual({
        hideDataPoints: true,
        hideDataPoints2: true,
        hideDataPoints3: true,
        hideDataPoints4: true,
        hideDataPoints5: true,
      });
    });

    it("disables vertical grid lines", async () => {
      const { getByTestId } = await render(<PowerTest />);
      await fireEvent(
        getByTestId("power-test-line-chart"),
        "layout",
        LAYOUT_EVENT,
      );

      expect(capturedProps?.showVerticalLines).toBe(false);
    });
  });

  describe("width", () => {
    it("sizes the chart from its box, leaving room for padding and y axis labels", async () => {
      const { getByTestId } = await render(<PowerTest />);
      await fireEvent(
        getByTestId("power-test-line-chart"),
        "layout",
        LAYOUT_EVENT,
      );

      expect(capturedProps?.width).toBe(348);
    });

    it("renders no chart before its box is measured", async () => {
      await render(<PowerTest />);

      expect(capturedProps).toBeNull();
    });
  });

  describe("before the first result", () => {
    beforeEach(() => {
      mockUsePowerTestData.mockReturnValue({
        chartData: {
          dates: [],
          kneeDominant: [],
          deadlift: [],
          rowing: [],
          benchPress: [],
          shoulderPress: [],
        },
      });
    });

    it("draws the axes up to the default maximum", async () => {
      const { getByTestId } = await render(<PowerTest />);
      await fireEvent(
        getByTestId("power-test-line-chart"),
        "layout",
        LAYOUT_EVENT,
      );

      expect(capturedProps?.maxValue).toBe(120);
    });

    it("writes the weights without decimals", async () => {
      const { getByTestId } = await render(<PowerTest />);
      await fireEvent(
        getByTestId("power-test-line-chart"),
        "layout",
        LAYOUT_EVENT,
      );

      expect(capturedProps?.showFractionalValues).toBe(false);
    });

    it("draws no visible line", async () => {
      const { getByTestId } = await render(<PowerTest />);
      await fireEvent(
        getByTestId("power-test-line-chart"),
        "layout",
        LAYOUT_EVENT,
      );

      expect([
        capturedProps?.color,
        capturedProps?.color2,
        capturedProps?.color3,
        capturedProps?.color4,
        capturedProps?.color5,
      ]).toEqual(Array(5).fill("transparent"));
    });
  });
});
