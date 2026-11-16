import { usePowerTestData } from "@/features/statistics/hooks/usePowerTestData";
import type { ScaleType } from "@/features/statistics/models/WorkoutsData";
import { Box } from "@/theme/Box";
import { useTheme } from "@/theme/theme";
import { type FC, useState } from "react";
import { type LayoutChangeEvent } from "react-native";
import Svg, { G, Line, Polyline, Text } from "react-native-svg";
import {
  LINE_CHART_AXIS,
  LINE_CHART_LABELS,
  LINE_CHART_SIZING,
  LINE_CHART_STYLE,
  lineChartColors,
} from "./lineChartConfig";
import { calculateYAxis } from "./lineChartUtils";
import {
  buildPowerTestGeometry,
  type PowerTestGeometry,
} from "./powerTestGeometry";
import { labelColumnWidth } from "./rangeLineChartUtils";
import { SVG_FONT_FAMILY, toSvgPoints } from "./svgChart";
import { useChartScale } from "./useChartScale";

// Room for the padding inside the measured box.
const CHART_INSET = 12;
const X_LABEL_OFFSET = 18;
// Room the chart takes in the layout above and below the plot, at the default text size.
const AXIS_ROOM =
  LINE_CHART_SIZING.yAxisExtraHeight + LINE_CHART_SIZING.xAxisHeight;

export interface PowerTestChartProps {
  /** Undefined shows the whole history. */
  scale?: ScaleType;
  /** Takes the height the parent offers, down to a smaller minimum. */
  fillHeight?: boolean;
}

type PartProps = {
  geometry: PowerTestGeometry;
  chartColors: ReturnType<typeof lineChartColors>;
  chartScale: number;
};

/** The grid with the weights on the left, and both axis lines. */
const Axes: FC<PartProps & { width: number; height: number }> = ({
  geometry,
  chartColors,
  chartScale,
  width,
  height,
}) => (
  <>
    {geometry.yTicks.map((tick) => (
      <G key={tick.value}>
        <Line
          x1={0}
          x2={width}
          y1={tick.y}
          y2={tick.y}
          stroke={chartColors.grid}
          strokeWidth={LINE_CHART_AXIS.rulesThickness}
        />
        <Text
          x={-LINE_CHART_SIZING.yAxisLabelGap}
          y={tick.y + (LINE_CHART_AXIS.fontSize * chartScale) / 3}
          fontSize={LINE_CHART_AXIS.fontSize * chartScale}
          fontFamily={SVG_FONT_FAMILY}
          fill={chartColors.axisText}
          textAnchor="end"
        >
          {`${tick.value}${LINE_CHART_AXIS.yAxisSuffix}`}
        </Text>
      </G>
    ))}
    <Line
      x1={0}
      x2={width}
      y1={height}
      y2={height}
      stroke={chartColors.axisLine}
      strokeWidth={1}
    />
    <Line
      x1={0}
      x2={0}
      y1={0}
      y2={height}
      stroke={chartColors.axisLine}
      strokeWidth={1}
    />
  </>
);

/** One line per exercise with the dates below. Draws nothing before the first result. */
const Results: FC<PartProps & { height: number }> = ({
  geometry,
  chartColors,
  chartScale,
  height,
}) => (
  <G transform={`translate(${LINE_CHART_SIZING.yAxisOffset}, 0)`}>
    {geometry.xLabels.map((xLabel) => (
      <Text
        key={`${xLabel.x}-${xLabel.label}`}
        x={xLabel.x}
        y={height + X_LABEL_OFFSET * chartScale}
        fontSize={LINE_CHART_AXIS.fontSize * chartScale}
        fontFamily={SVG_FONT_FAMILY}
        fill={chartColors.axisText}
        textAnchor="middle"
      >
        {xLabel.label}
      </Text>
    ))}
    {geometry.series
      .filter((series) => series.points.length > 0)
      .map((series, index) => (
        <Polyline
          key={series.key}
          testID={`power-test-line-${series.key}`}
          points={toSvgPoints(series.points)}
          fill="none"
          stroke={chartColors.series[index]}
          strokeWidth={LINE_CHART_STYLE.thickness}
        />
      ))}
  </G>
);

/**
 * Power test results over time, one line each for squat, deadlift, bench press,
 * rowing and shoulder press. Before the first result it shows only the axes.
 * It grows with the text size.
 */
export const PowerTest: FC<PowerTestChartProps> = ({
  scale,
  fillHeight = false,
}) => {
  const { chartData } = usePowerTestData({ scale });
  const chartColors = lineChartColors(useTheme().colors);
  const [box, setBox] = useState({ width: 0, height: 0 });

  const chartScale = useChartScale();

  const axisRoom = AXIS_ROOM * chartScale;
  const minChartHeight =
    chartScale *
    (fillHeight
      ? LINE_CHART_SIZING.minFillHeight
      : LINE_CHART_SIZING.chartHeight);
  const chartHeight = Math.max(box.height - axisRoom, minChartHeight);
  const yAxis = calculateYAxis(chartData, chartHeight / chartScale);
  const yAxisLabelWidth =
    labelColumnWidth(
      [`${yAxis.max}${LINE_CHART_AXIS.yAxisSuffix}`],
      LINE_CHART_AXIS.fontSize * chartScale,
    ) + LINE_CHART_SIZING.yAxisLabelGap;
  const chartWidth = Math.max(box.width - CHART_INSET - yAxisLabelWidth, 0);
  const plotWidth =
    chartWidth -
    LINE_CHART_SIZING.yAxisOffset -
    LINE_CHART_LABELS.endSpacing * chartScale;
  const geometry = buildPowerTestGeometry({
    chartData,
    yAxis,
    plot: { width: Math.max(plotWidth, 0), height: chartHeight },
    labelWidth: LINE_CHART_LABELS.labelWidth * chartScale,
  });

  // The box takes its height from the parent, the minimum included, and the
  // chart lies absolute in it, so an earlier chart height never holds it open.
  return (
    <Box
      testID="power-test-line-chart"
      alignSelf="stretch"
      flexGrow={1}
      flexBasis={0}
      minHeight={minChartHeight + axisRoom}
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
          <Svg
            width={yAxisLabelWidth + chartWidth}
            height={chartHeight + axisRoom}
          >
            <G
              transform={`translate(${yAxisLabelWidth}, ${LINE_CHART_SIZING.yAxisExtraHeight * chartScale})`}
            >
              <Axes
                geometry={geometry}
                chartColors={chartColors}
                chartScale={chartScale}
                width={chartWidth}
                height={chartHeight}
              />
              <Results
                geometry={geometry}
                chartColors={chartColors}
                chartScale={chartScale}
                height={chartHeight}
              />
            </G>
          </Svg>
        </Box>
      )}
    </Box>
  );
};
