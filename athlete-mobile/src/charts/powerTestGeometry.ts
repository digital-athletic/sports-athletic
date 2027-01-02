import type { PowerTestChartData } from "@/features/statistics/models/ChartData";
import { formatDateTick } from "@/features/statistics/models/ChartData";
import { calculateLabelStep, shouldShowLabel } from "./lineChartUtils";
import { type ChartPoint } from "./svgChart";

export type PowerTestSeriesKey =
  "squad" | "deadlift" | "benchPress" | "rowing" | "shoulderPress";

export interface PowerTestSeries {
  key: PowerTestSeriesKey;
  points: ChartPoint[];
}

export interface PowerTestYTick {
  value: number;
  y: number;
}

export interface PowerTestXLabel {
  label: string;
  x: number;
}

export interface PowerTestGeometry {
  series: PowerTestSeries[];
  yTicks: PowerTestYTick[];
  xLabels: PowerTestXLabel[];
}

export interface BuildPowerTestGeometryInput {
  chartData: PowerTestChartData;
  yAxis: { max: number; step: number };
  plot: { width: number; height: number };
  /** Width of a drawn date label, so that neighbouring dates do not overlap. */
  labelWidth: number;
}

/** Spreads the points evenly from 0 to the plot width; a single point is at the plot width. */
const xOfIndex = (index: number, count: number, plotWidth: number): number => {
  if (count <= 1) {
    return plotWidth;
  }
  return (index / (count - 1)) * plotWidth;
};

const yOfValue = (
  value: number,
  yAxisMax: number,
  plotHeight: number,
): number => plotHeight - (value * plotHeight) / yAxisMax;

/** Shows every nth date, e.g. 3 for every third, so at most 6 show and none overlap. */
const labelStepFor = (
  count: number,
  plotWidth: number,
  labelWidth: number,
): number => {
  const spacing = plotWidth / Math.max(count - 1, 1);
  const fittingStep = spacing > 0 ? Math.ceil(labelWidth / spacing) : count;
  return Math.max(calculateLabelStep(count), fittingStep, 1);
};

const buildYTicks = (
  { max, step }: BuildPowerTestGeometryInput["yAxis"],
  plotHeight: number,
): PowerTestYTick[] => {
  const ticks: PowerTestYTick[] = [];
  for (let value = 0; value <= max; value += step) {
    ticks.push({ value, y: yOfValue(value, max, plotHeight) });
  }
  return ticks;
};

export const buildPowerTestGeometry = ({
  chartData,
  yAxis,
  plot,
  labelWidth,
}: BuildPowerTestGeometryInput): PowerTestGeometry => {
  const { dates } = chartData;
  // The squat line shows the knee dominant test results.
  const valuesInDrawingOrder: [PowerTestSeriesKey, number[]][] = [
    ["squad", chartData.kneeDominant],
    ["deadlift", chartData.deadlift],
    ["benchPress", chartData.benchPress],
    ["rowing", chartData.rowing],
    ["shoulderPress", chartData.shoulderPress],
  ];

  const series = valuesInDrawingOrder.map(([key, values]) => ({
    key,
    points: values.map((value, index) => ({
      x: xOfIndex(index, values.length, plot.width),
      y: yOfValue(value, yAxis.max, plot.height),
    })),
  }));

  const labelStep = labelStepFor(dates.length, plot.width, labelWidth);
  const xLabels = dates.flatMap((date, index) =>
    shouldShowLabel(index, dates.length, labelStep)
      ? [
          {
            label: formatDateTick(date),
            x: xOfIndex(index, dates.length, plot.width),
          },
        ]
      : [],
  );

  return { series, yTicks: buildYTicks(yAxis, plot.height), xLabels };
};
