import { fireEvent, render } from "@/utils/testUtils";
import { RangeLineChart } from "./RangeLineChart";
import { type RangeBand } from "./rangeLineChartUtils";

/**
 * A band in the first week of March 2026, by default with the range 9.87 to 6.54, e.g.
 * generateRangeBand() returns
 * { from: "2026-03-01", to: "2026-03-08", range: { rangeStart: 9.87, rangeEnd: 6.54 } }
 */
const generateRangeBand = (
  range = { rangeStart: 9.87, rangeEnd: 6.54 },
): RangeBand => ({ from: "2026-03-01", to: "2026-03-08", range });

const LAYOUT_EVENT = { nativeEvent: { layout: { width: 320 } } };

describe("RangeLineChart: rendering", () => {
  it("renders the chart with the given test id", async () => {
    const { getByTestId } = await render(
      <RangeLineChart
        testID="range-line-chart"
        unit="s"
        points={[{ date: "2026-03-01", value: 8.1 }]}
        bands={[]}
      />,
    );

    expect(getByTestId("range-line-chart")).toBeTruthy();
  });

  it("renders nothing for empty points", async () => {
    const { queryByTestId } = await render(
      <RangeLineChart
        testID="range-line-chart"
        unit="s"
        points={[]}
        bands={[]}
      />,
    );

    expect(queryByTestId("range-line-chart")).toBeNull();
  });

  it("describes the chart with the number of values", async () => {
    const { getByLabelText } = await render(
      <RangeLineChart
        testID="range-line-chart"
        unit="s"
        points={[
          { date: "2026-03-01", value: 8.1 },
          { date: "2026-03-08", value: 7.9 },
        ]}
        bands={[]}
      />,
    );

    expect(getByLabelText("Line chart with 2 values over time")).toBeTruthy();
  });
});

describe("RangeLineChart: range band", () => {
  it("renders the band after the layout", async () => {
    const { getByTestId, getAllByTestId } = await render(
      <RangeLineChart
        testID="range-line-chart"
        unit="s"
        points={[
          { date: "2026-03-01", value: 8.1 },
          { date: "2026-03-08", value: 7.9 },
        ]}
        bands={[generateRangeBand()]}
      />,
    );

    await fireEvent(getByTestId("range-line-chart"), "layout", LAYOUT_EVENT);

    expect(getAllByTestId("range-line-chart-band")).toHaveLength(1);
  });

  it("renders no band without bands", async () => {
    const { getByTestId, queryByTestId } = await render(
      <RangeLineChart
        testID="range-line-chart"
        unit="s"
        points={[
          { date: "2026-03-01", value: 8.1 },
          { date: "2026-03-08", value: 7.9 },
        ]}
        bands={[]}
      />,
    );

    await fireEvent(getByTestId("range-line-chart"), "layout", LAYOUT_EVENT);

    expect(queryByTestId("range-line-chart-band")).toBeNull();
  });

  it.each([40, 40.01])(
    "draws the range from 40 to %s cm as a visible line",
    async (rangeEnd) => {
      const { getByTestId } = await render(
        <RangeLineChart
          testID="range-line-chart"
          unit="cm"
          points={[
            { date: "2026-03-01", value: 38 },
            { date: "2026-03-08", value: 43 },
          ]}
          bands={[generateRangeBand({ rangeStart: 40, rangeEnd })]}
        />,
      );

      await fireEvent(getByTestId("range-line-chart"), "layout", LAYOUT_EVENT);

      expect(
        getByTestId("range-line-chart-band").props.strokeWidth,
      ).toBeGreaterThan(0);
    },
  );

  it("renders no band before the layout is known", async () => {
    const { queryByTestId } = await render(
      <RangeLineChart
        testID="range-line-chart"
        unit="s"
        points={[{ date: "2026-03-01", value: 8.1 }]}
        bands={[generateRangeBand()]}
      />,
    );

    expect(queryByTestId("range-line-chart-band")).toBeNull();
  });
});
