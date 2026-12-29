import { type Theme } from "@/theme/theme";

/** Chart sizing configuration */
export const LINE_CHART_SIZING = {
  /** Default chart height */
  chartHeight: 200,
  /** Smallest chart height when the chart fills the height its parent offers */
  minFillHeight: 140,
  /** Gap between the y axis labels and the axis */
  yAxisLabelGap: 6,
  /** Smallest distance between two y axis labels */
  minSectionHeight: 20,
  /** Y-axis offset from left edge (initial spacing for first data point) */
  yAxisOffset: 5,
  /** Room above the plot for the top y axis label */
  yAxisExtraHeight: 10,
  /** Room below the plot for the x axis labels, added to the library's own band */
  labelsExtraHeight: 30,
} as const;

/** Chart data configuration */
export const LINE_CHART_DATA = {
  /** Default maximum Y value */
  defaultMaxValue: 120,
  /** Padding added above highest value (percentage) */
  maxValuePadding: 1.1,
  /** Step sizes for Y-axis labels, the chart takes the smallest that fits its height */
  stepValues: [20, 50, 100, 200, 500, 1000],
} as const;

/** Chart colors for the active theme */
export const lineChartColors = (colors: Theme["colors"]) => ({
  /** Line colors, one per series in order */
  series: [
    colors.chart1,
    colors.chart2,
    colors.chart3,
    colors.chart4,
    colors.chart5,
  ] as const,
  /** Grid/rules line color */
  grid: colors.outlineVariant,
  /** Axis label text color */
  axisText: colors.onSurfaceVariant,
  /** Axis line color */
  axisLine: colors.onSurface,
});

/** Line styling configuration */
export const LINE_CHART_STYLE = {
  /** Line thickness */
  thickness: 2,
  /** Data point radius (0 = no visible points, matching design) */
  dataPointRadius: 0,
  /** Whether to curve the lines */
  curved: false,
  /** Whether to show area fill under lines */
  areaChart: false,
} as const;

/** Axis styling configuration */
export const LINE_CHART_AXIS = {
  /** Font size for axis labels */
  fontSize: 11,
  /** Y-axis label suffix (unit displayed after each Y-axis value) */
  yAxisSuffix: " kg",
  /** Whether to show vertical grid lines */
  showVerticalLines: false,
  /** Whether to show horizontal grid lines (rules) */
  showRules: true,
  /** Rules line dash array [dashLength, gapLength] */
  rulesDashArray: [0, 0],
  /** Rules line thickness */
  rulesThickness: 1,
} as const;

/** X-axis label configuration for handling crowded labels */
export const LINE_CHART_LABELS = {
  /** Maximum number of x-axis labels to display (prevents crowding) */
  maxVisibleLabels: 6,
  /** Vertical shift to position labels below the x-axis line (positive = down) */
  verticalShift: 10,
  /** Height of x-axis labels container */
  labelsHeight: 50,
  /** Horizontal shift for x-axis labels (negative = left, aligns label start with data point) */
  labelShiftX: 0,
  /** End spacing to prevent last label from being cut off (accounts for label width) */
  endSpacing: 35,
  /** Width of a date label such as "30.06." */
  labelWidth: 33,
} as const;
