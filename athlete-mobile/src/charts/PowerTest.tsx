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
  type LineDataItem,
  type TransformedLineData,
  transformToLineData,
} from "./lineChartUtils";

// Room for the padding and the y axis labels inside the measured box.
const CHART_INSET = 52;

// Before the first result the chart draws only its axes and grid, over two invisible points.
const EMPTY_SERIES: LineDataItem[] = [{ value: 0 }, { value: 0 }];
const EMPTY_LINES: TransformedLineData = {
  squad: EMPTY_SERIES,
  deadlift: EMPTY_SERIES,
  benchPress: EMPTY_SERIES,
  rowing: EMPTY_SERIES,
  shoulderPress: EMPTY_SERIES,
};
const EMPTY_COLORS = Array<string>(5).fill("transparent");

interface PowerTestChartProps {
  /** Undefined shows the whole history. */
  scale?: ScaleType;
}

/**
 * LineChart component for Power Test statistics.
 * Displays 5 exercise metrics (Squat, Deadlift, Bench Press, Rowing, Shoulder Press) over time.
 */
export const PowerTest: FC<PowerTestChartProps> = ({ scale }) => {
  const { chartData } = usePowerTestData({ scale });
  const chartColors = lineChartColors(useTheme().colors);
  const [boxWidth, setBoxWidth] = useState(0);

  const chartWidth = Math.max(boxWidth - CHART_INSET, 0);

  const hasData = chartData.dates.length > 0;
  // Transform data for LineChart (labels embedded in primary series, max 6 visible)
  const lineData = hasData ? transformToLineData(chartData) : EMPTY_LINES;
  const lineColors = hasData ? chartColors.series : EMPTY_COLORS;

  // Calculate Y-axis maximum
  const yAxisMax = calculateYAxisMax(chartData);

  // Calculate spacing to fill the chart width
  const spacing = calculateSpacing(
    lineData.squad.length,
    chartWidth,
    LINE_CHART_SIZING.yAxisOffset,
    LINE_CHART_LABELS.endSpacing,
  );

  return (
    <Box
      testID="power-test-line-chart"
      alignSelf="stretch"
      paddingHorizontal="m"
      marginTop="m"
      marginRight={"m"}
      onLayout={(event: LayoutChangeEvent) =>
        setBoxWidth(event.nativeEvent.layout.width)
      }
    >
      {boxWidth > 0 && (
        <LineChart
          // Data series
          data={lineData.squad}
          data2={lineData.deadlift}
          data3={lineData.benchPress}
          data4={lineData.rowing}
          data5={lineData.shoulderPress}
          // Sizing
          height={LINE_CHART_SIZING.chartHeight}
          width={chartWidth}
          initialSpacing={LINE_CHART_SIZING.yAxisOffset}
          spacing={spacing}
          endSpacing={0}
          // Line colors
          color={lineColors[0]}
          color2={lineColors[1]}
          color3={lineColors[2]}
          color4={lineColors[3]}
          color5={lineColors[4]}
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
          // Without this, the empty chart writes "120.0 kg", which gets cut off.
          showFractionalValues={false}
          yAxisOffset={0}
          yAxisLabelWidth={LINE_CHART_SIZING.yAxisLabelWidth}
          // X-axis labels are embedded in data items via label and showXAxisIndex
          xAxisLabelTextStyle={{
            color: chartColors.axisText,
            fontSize: LINE_CHART_AXIS.fontSize,
            marginLeft: 10,
          }}
          labelsExtraHeight={30}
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
      )}
    </Box>
  );
};
