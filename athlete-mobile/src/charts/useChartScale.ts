import { useTextScale } from "@/theme/useTextScale";

const MAX_CHART_SCALE = 2;

/** Charts grow with the text size, up to double their size, so they still fit the screen. */
export const useChartScale = (): number =>
  Math.min(MAX_CHART_SCALE, useTextScale());
