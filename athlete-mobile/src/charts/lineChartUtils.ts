import type { PowerTestChartData } from "@/features/statistics/models/ChartData";
import {
  LINE_CHART_DATA,
  LINE_CHART_LABELS,
  LINE_CHART_SIZING,
} from "./lineChartConfig";

/**
 * Calculates the step interval for showing x-axis labels.
 * Shows every Nth label to avoid crowding while keeping first and last visible.
 *
 * @returns Step value (1 = show all, 2 = show every 2nd, etc.)
 */
export const calculateLabelStep = (totalPoints: number): number => {
  const { maxVisibleLabels } = LINE_CHART_LABELS;

  if (totalPoints <= maxVisibleLabels) {
    return 1; // Show all labels
  }

  // Calculate step to show approximately maxVisibleLabels
  return Math.ceil(totalPoints / maxVisibleLabels);
};

/**
 * Determines if a label at the given index should be visible.
 * Shows labels at evenly spaced step intervals.
 */
export const shouldShowLabel = (
  index: number,
  totalPoints: number,
  step: number,
): boolean => {
  // Show if index falls on step interval
  return index % step === 0;
};

/**
 * Calculates the Y-axis maximum with padding above the highest value, and the
 * smallest label step whose labels fit the chart height without overlapping.
 */
export const calculateYAxis = (
  chartData: PowerTestChartData,
  chartHeight: number,
): { max: number; step: number } => {
  const { defaultMaxValue, maxValuePadding, stepValues } = LINE_CHART_DATA;
  const highestValue = Math.max(
    0,
    ...chartData.kneeDominant,
    ...chartData.deadlift,
    ...chartData.rowing,
    ...chartData.benchPress,
    ...chartData.shoulderPress,
  );
  const paddedMax = Math.max(highestValue * maxValuePadding, defaultMaxValue);
  const maxSections = chartHeight / LINE_CHART_SIZING.minSectionHeight;
  const step =
    stepValues.find((value) => Math.ceil(paddedMax / value) <= maxSections) ??
    Math.max(...stepValues);

  return { max: Math.ceil(paddedMax / step) * step, step };
};
