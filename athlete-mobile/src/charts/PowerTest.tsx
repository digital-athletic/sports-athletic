import { usePowerTestData } from "@/features/statistics/hooks/usePowerTestData";
import type { ScaleType } from "@/features/statistics/models/WorkoutsData";
import { Box } from "@/theme/Box";
import { useTheme } from "@/theme/theme";
import { type FC, useState } from "react";
import { type LayoutChangeEvent } from "react-native";
import { LineChart } from "react-native-gifted-charts";
import {
  LINE_CHART_AXIS,
  LINE_CHART_DATA,
  LINE_CHART_LABELS,
  LINE_CHART_SIZING,
  LINE_CHART_STYLE,
  lineChartColors,
} from "./lineChartConfig";
import {
  calculateSpacing,
  calculateYAxisMax,
  transformToLineData,
} from "./lineChartUtils";

// Room for the padding and the y axis labels inside the measured box.
const CHART_INSET = 52;
// gifted-charts draws a fixed band of this height below the plot for the x axis labels.
const LIBRARY_X_AXIS_BAND = 50;
// gifted-charts pulls the next element up by 55 pt, less 18 pt for the one line of x axis labels.
const LIBRARY_NEXT_ELEMENT_OVERLAP = 55 - 18;
// Room the chart takes in the layout above and below the plot, as on a fixed height chart.
const AXIS_ROOM =
  LINE_CHART_SIZING.yAxisExtraHeight +
  LINE_CHART_SIZING.labelsExtraHeight +
  LIBRARY_X_AXIS_BAND -
  LIBRARY_NEXT_ELEMENT_OVERLAP;

export interface PowerTestChartProps {
  /** Undefined shows the whole history. */
  scale?: ScaleType;
  /** Takes the height the parent offers, down to a smaller minimum. */
  fillHeight?: boolean;
}

/**
 * LineChart component for Power Test statistics.
 * Displays 5 exercise metrics (Squat, Deadlift, Bench Press, Rowing, Shoulder Press) over time.
 */
export const PowerTest: FC<PowerTestChartProps> = ({
  scale,
  fillHeight = false,
}) => {
  const { chartData } = usePowerTestData({ scale });
  const chartColors = lineChartColors(useTheme().colors);
  const [box, setBox] = useState({ width: 0, height: 0 });

  const minChartHeight = fillHeight
    ? LINE_CHART_SIZING.minFillHeight
    : LINE_CHART_SIZING.chartHeight;
  const chartWidth = Math.max(box.width - CHART_INSET, 0);
  const chartHeight = Math.max(box.height - AXIS_ROOM, minChartHeight);

  // Transform data for LineChart (labels embedded in primary series, max 6 visible)
  const lineData = transformToLineData(chartData);

  // Calculate Y-axis maximum
  const yAxisMax = calculateYAxisMax(chartData);

  // Calculate spacing to fill the chart width
  const spacing = calculateSpacing(
    chartData.dates.length,
    chartWidth,
    LINE_CHART_SIZING.yAxisOffset,
    LINE_CHART_LABELS.endSpacing,
  );

  // Don't render chart if no data (parent component shows Coaching message)
  if (chartData.dates.length === 0) {
    return null;
  }

  // The box takes its height from the parent, the minimum included, and the
  // chart lies absolute in it, so an earlier chart height never holds it open.
  return (
    <Box
      testID="power-test-line-chart"
      alignSelf="stretch"
      flexGrow={1}
      flexBasis={0}
      minHeight={minChartHeight + AXIS_ROOM}
      marginTop="m"
      marginRight={"m"}
      onLayout={(event: LayoutChangeEvent) => setBox(event.nativeEvent.layout)}
    >
      {box.width > 0 && (
        <Box
          position="absolute"
          top={0}
          right={0}
          bottom={0}
          left={0}
          paddingHorizontal="m"
        >
          <LineChart
            // Data series
            data={lineData.squad}
            data2={lineData.deadlift}
            data3={lineData.benchPress}
            data4={lineData.rowing}
            data5={lineData.shoulderPress}
            // Sizing
            height={chartHeight}
            width={chartWidth}
            initialSpacing={LINE_CHART_SIZING.yAxisOffset}
            spacing={spacing}
            endSpacing={0}
            // Line colors
            color={chartColors.series[0]}
            color2={chartColors.series[1]}
            color3={chartColors.series[2]}
            color4={chartColors.series[3]}
            color5={chartColors.series[4]}
            // Line styling
            thickness={LINE_CHART_STYLE.thickness}
            thickness2={LINE_CHART_STYLE.thickness}
            thickness3={LINE_CHART_STYLE.thickness}
            thickness4={LINE_CHART_STYLE.thickness}
            thickness5={LINE_CHART_STYLE.thickness}
            curved={LINE_CHART_STYLE.curved}
            areaChart={LINE_CHART_STYLE.areaChart}
            // Data points (hidden to match design)
            hideDataPoints
            hideDataPoints2
            hideDataPoints3
            hideDataPoints4
            hideDataPoints5
            yAxisTextStyle={{
              color: chartColors.axisText,
              fontSize: LINE_CHART_AXIS.fontSize,
            }}
            yAxisLabelSuffix={LINE_CHART_AXIS.yAxisSuffix}
            yAxisOffset={0}
            yAxisExtraHeight={LINE_CHART_SIZING.yAxisExtraHeight}
            yAxisLabelWidth={LINE_CHART_SIZING.yAxisLabelWidth}
            // X-axis labels are embedded in data items via label and showXAxisIndex
            xAxisLabelTextStyle={{
              color: chartColors.axisText,
              fontSize: LINE_CHART_AXIS.fontSize,
              marginLeft: 10,
            }}
            labelsExtraHeight={LINE_CHART_SIZING.labelsExtraHeight}
            // The axis labels have fixed room, so they keep their size at large
            // text sizes, like the drawn text of the other charts.
            allowFontScaling={false}
            xAxisColor={chartColors.axisLine}
            yAxisColor={chartColors.axisLine}
            // Grid configuration
            showVerticalLines={LINE_CHART_AXIS.showVerticalLines}
            rulesType="solid"
            rulesColor={chartColors.grid}
            rulesThickness={LINE_CHART_AXIS.rulesThickness}
            // Y-axis scale configuration
            maxValue={yAxisMax}
            noOfSections={yAxisMax / LINE_CHART_DATA.stepValue}
            // Scroll behavior (disabled for small datasets)
            scrollToEnd={false}
            isAnimated={false}
          />
        </Box>
      )}
    </Box>
  );
};
