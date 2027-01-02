import { type Theme } from "@/theme/theme";
import { withOpacity } from "@/theme/withOpacity";

/** Chart sizing configuration */
export const RADAR_CHART_SIZING = {
  /** Main chart diameter */
  chartSize: 220,
  /** Share of the chart size that the outer grid circle takes, the rest is for the labels */
  gridShare: 0.8,
  /** Center logo diameter */
  logoSize: 40,
  /** Hexagon border around logo */
  logoBorderSize: 55,
  /** Smallest width of the chart card when Training and Power test show side by side */
  containerWidth: 330,
  /** Container height */
  containerHeight: 270,
  /** Width the chart and its labels cover */
  contentWidth: 264,
} as const;

/** Chart data configuration */
export const RADAR_CHART_DATA = {
  /** Offset added to values so polygon doesn't collapse to center */
  centerOffset: 10,
  /** Maximum value for chart scale */
  maxValue: 50,
  /** Number of grid sections */
  sections: 2,
  /** Label offset from chart edge */
  labelsPositionOffset: 15,
} as const;

/** Chart colors for the active theme */
export const radarChartColors = (colors: Theme["colors"]) => ({
  /** Primary stroke color */
  primary: colors.primary,
  /** Polygon fill with transparency; the polygon's opacity prop would dim its stroke too */
  polygonFill: withOpacity(colors.primary, 0.3),
  /** Grid line color */
  grid: colors.outline,
  /** Label text color */
  labelText: colors.onSurface,
  /** White in both themes, so the dark logo stays visible in dark mode */
  logoBackground: colors.white,
});

/** Static label configuration for all 6 skills */
export const RADAR_CHART_LABEL_CONFIG = {
  fontSize: 11,
  textAnchor: "middle" as const,
} as const;
