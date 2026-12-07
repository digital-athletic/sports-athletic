import {
  buildRangeLineGeometry,
  type ChartSize,
  labelColumnWidth,
  type RangeBand,
  type RangeLinePoint,
} from "./rangeLineChartUtils";

const chartSize: ChartSize = { width: 300, height: 200 };

/**
 * A point with a value of 8.1, e.g. generateRangeLinePoint({ date: "2026-03-11", value: 10.2 })
 * returns { date: "2026-03-11", value: 10.2 }
 */
const generateRangeLinePoint = (
  overrides: Partial<RangeLinePoint> = {},
): RangeLinePoint => ({
  date: "2026-03-01",
  value: 8.1,
  ...overrides,
});

/**
 * A band with the range 9.87 to 6.54 for March 2026, e.g. generateRangeBand({ to: "2026-03-08" })
 * returns { from: "2026-03-01", to: "2026-03-08", range: { rangeStart: 9.87, rangeEnd: 6.54 } }
 */
const generateRangeBand = (overrides: Partial<RangeBand> = {}): RangeBand => ({
  from: "2026-03-01",
  to: "2026-03-21",
  range: { rangeStart: 9.87, rangeEnd: 6.54 },
  ...overrides,
});

describe("buildRangeLineGeometry: line", () => {
  it("moves right when the date is later", () => {
    const geometry = buildRangeLineGeometry(
      [
        generateRangeLinePoint({ date: "2026-03-01" }),
        generateRangeLinePoint({ date: "2026-03-05" }),
        generateRangeLinePoint({ date: "2026-03-21" }),
      ],
      [],
      chartSize,
    );

    expect(geometry.line[0].x).toBeLessThan(geometry.line[1].x);
    expect(geometry.line[1].x).toBeLessThan(geometry.line[2].x);
  });

  it("places a larger value higher up with a smaller y", () => {
    const geometry = buildRangeLineGeometry(
      [
        generateRangeLinePoint({ date: "2026-03-01", value: 6.1 }),
        generateRangeLinePoint({ date: "2026-03-11", value: 10.2 }),
      ],
      [],
      chartSize,
    );

    expect(geometry.line[1].y).toBeLessThan(geometry.line[0].y);
  });

  it("centres a single point horizontally", () => {
    const geometry = buildRangeLineGeometry(
      [generateRangeLinePoint()],
      [],
      chartSize,
    );

    expect(geometry.line).toHaveLength(1);
    expect(geometry.line[0].x).toBe(chartSize.width / 2);
  });

  it("spreads points with equal dates from left to right", () => {
    const geometry = buildRangeLineGeometry(
      [generateRangeLinePoint(), generateRangeLinePoint({ value: 7 })],
      [],
      chartSize,
    );

    expect(geometry.line[0].x).toBeLessThan(geometry.line[1].x);
  });

  it("keeps every point inside the chart", () => {
    const geometry = buildRangeLineGeometry(
      [
        generateRangeLinePoint({ date: "2026-03-01", value: 6.1 }),
        generateRangeLinePoint({ date: "2026-03-11", value: 10.2 }),
      ],
      [],
      chartSize,
    );

    for (const { x, y } of geometry.line) {
      expect(x).toBeGreaterThanOrEqual(0);
      expect(x).toBeLessThanOrEqual(chartSize.width);
      expect(y).toBeGreaterThanOrEqual(0);
      expect(y).toBeLessThanOrEqual(chartSize.height);
    }
  });
});

describe("buildRangeLineGeometry: bands", () => {
  it("keeps a band fully inside the chart height when the range is wider than the values", () => {
    const geometry = buildRangeLineGeometry(
      [generateRangeLinePoint({ value: 8.1 })],
      [generateRangeBand({ to: "2026-03-01" })],
      chartSize,
    );

    expect(geometry.bands).toHaveLength(1);
    expect(geometry.bands[0].height).toBeGreaterThan(0);
    expect(geometry.bands[0].y).toBeGreaterThanOrEqual(0);
    expect(geometry.bands[0].y + geometry.bands[0].height).toBeLessThanOrEqual(
      chartSize.height,
    );
  });

  it("draws the band wider than the values when the line is far outside the range", () => {
    const geometry = buildRangeLineGeometry(
      [generateRangeLinePoint({ value: 14.3 })],
      [generateRangeBand({ to: "2026-03-01" })],
      chartSize,
    );

    expect(geometry.bands[0].y).toBeGreaterThanOrEqual(0);
    expect(geometry.bands[0].y + geometry.bands[0].height).toBeLessThanOrEqual(
      chartSize.height,
    );
  });

  it("changes the band at the x of the date the next range starts on", () => {
    const geometry = buildRangeLineGeometry(
      [
        generateRangeLinePoint({ date: "2026-03-01" }),
        generateRangeLinePoint({ date: "2026-03-11" }),
        generateRangeLinePoint({ date: "2026-03-21" }),
      ],
      [
        generateRangeBand({ to: "2026-03-08" }),
        generateRangeBand({
          from: "2026-03-08",
          range: { rangeStart: 9.12, rangeEnd: 6.01 },
        }),
      ],
      chartSize,
    );

    // The next range starts 7 of the 20 days after the first point.
    const birthdayX = (chartSize.width * 7) / 20;
    expect(geometry.bands[0].x).toBe(0);
    expect(geometry.bands[0].x + geometry.bands[0].width).toBeCloseTo(
      birthdayX,
    );
    expect(geometry.bands[1].x).toBeCloseTo(birthdayX);
    expect(geometry.bands[1].x + geometry.bands[1].width).toBe(chartSize.width);
  });

  it("covers the whole width with the band of points on one date", () => {
    const geometry = buildRangeLineGeometry(
      [generateRangeLinePoint(), generateRangeLinePoint({ value: 7 })],
      [generateRangeBand({ to: "2026-03-01" })],
      chartSize,
    );

    expect(geometry.bands[0].x).toBe(0);
    expect(geometry.bands[0].width).toBe(chartSize.width);
  });

  it("widens the y axis to a range below every value", () => {
    const geometry = buildRangeLineGeometry(
      [
        generateRangeLinePoint({ date: "2026-03-01", value: 10 }),
        generateRangeLinePoint({ date: "2026-03-21", value: 12 }),
      ],
      [generateRangeBand({ range: { rangeStart: 5, rangeEnd: 6 } })],
      chartSize,
    );

    const values = geometry.yTicks.map((tick) => tick.value);
    expect(values[values.length - 1]).toBe(5);
  });
});

describe("buildRangeLineGeometry: empty and ticks", () => {
  it("returns an empty line and no bands for no points", () => {
    const geometry = buildRangeLineGeometry([], [], chartSize);

    expect(geometry.line).toEqual([]);
    expect(geometry.bands).toEqual([]);
  });

  it("returns 4 y ticks", () => {
    const geometry = buildRangeLineGeometry(
      [
        generateRangeLinePoint({ date: "2026-03-01", value: 6.1 }),
        generateRangeLinePoint({ date: "2026-03-11", value: 10.2 }),
      ],
      [],
      chartSize,
    );

    expect(geometry.yTicks).toHaveLength(4);
  });

  it("orders the y ticks from the highest value at the top to the lowest at the bottom", () => {
    const geometry = buildRangeLineGeometry(
      [generateRangeLinePoint({ value: 10.2 })],
      [generateRangeBand({ to: "2026-03-01" })],
      chartSize,
    );

    const values = geometry.yTicks.map((tick) => tick.value);
    const ys = geometry.yTicks.map((tick) => tick.y);
    expect([...values].sort((a, b) => b - a)).toEqual(values);
    expect([...ys].sort((a, b) => a - b)).toEqual(ys);
  });

  it("widens a single value without a range by 10 percent", () => {
    const geometry = buildRangeLineGeometry(
      [generateRangeLinePoint({ value: 0.05 })],
      [],
      chartSize,
    );

    const values = geometry.yTicks.map((tick) => tick.value);
    expect(values[values.length - 1]).toBeCloseTo(0.045);
    expect(values[0]).toBeCloseTo(0.055);
  });

  it("starts the y ticks at exactly 0 when the lowest value is 0", () => {
    const geometry = buildRangeLineGeometry(
      [
        generateRangeLinePoint({ date: "2026-03-01", value: 0.05 }),
        generateRangeLinePoint({ date: "2026-03-11", value: 0 }),
      ],
      [],
      chartSize,
    );

    const values = geometry.yTicks.map((tick) => tick.value);
    expect(values[values.length - 1]).toBe(0);
  });

  it("spans the y ticks from 0 to 1 when every value is 0", () => {
    const geometry = buildRangeLineGeometry(
      [generateRangeLinePoint({ value: 0 })],
      [],
      chartSize,
    );

    const values = geometry.yTicks.map((tick) => tick.value);
    expect(values[values.length - 1]).toBe(0);
    expect(values[0]).toBe(1);
  });
});

describe("labelColumnWidth: room for the y tick labels", () => {
  it("is wider for a long unit than for a short one", () => {
    expect(labelColumnWidth(["12 Wiederholungen"], 11)).toBeGreaterThan(
      labelColumnWidth(["12 s"], 11),
    );
  });

  it("fits the longest of the labels", () => {
    expect(labelColumnWidth(["1 s", "50.83 ml/kg/min", "5 s"], 11)).toBe(
      labelColumnWidth(["50.83 ml/kg/min"], 11),
    );
  });
});
