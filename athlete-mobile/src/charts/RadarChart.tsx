import type { UserSkills } from "@/features/statistics/models/WorkoutsData";
import type { FocusArea } from "@/schemas/sync.schema";
import { Box } from "@/theme/Box";
import { useTheme } from "@/theme/theme";
import { getHexagonPoints } from "@/utils/geometry";
import { Image } from "expo-image";
import { type FC, useState } from "react";
import { useTranslation } from "react-i18next";
import { StyleSheet, useWindowDimensions, View } from "react-native";
import Svg, { Circle, G, Line, Polygon, Text, TSpan } from "react-native-svg";
import {
  radarChartColors,
  RADAR_CHART_DATA,
  RADAR_CHART_LABEL_CONFIG,
  RADAR_CHART_SIZING,
} from "./radarChartConfig";
import { buildRadarGeometry } from "./radarChartGeometry";
import { calculatePercentages, SKILL_ORDER } from "./radarChartUtils";
import { SVG_FONT_FAMILY, toSvgPoints } from "./svgChart";
import { useChartScale } from "./useChartScale";

type RadarChartProps = {
  userSkills: UserSkills;
};

/**
 * The athlete's skill distribution on 6 axes: Mobility, Prevention, Cardio,
 * Stability, Warmup and SWR (strength). It grows with the text size as far as its
 * labels fit the width.
 */
export const RadarChart: FC<RadarChartProps> = ({ userSkills }) => {
  const { t } = useTranslation();
  const { colors, spacing } = useTheme();
  const chartColors = radarChartColors(colors);
  const window = useWindowDimensions();
  const [width, setWidth] = useState(window.width - 2 * spacing.m);
  const scale = Math.min(
    useChartScale(),
    width / RADAR_CHART_SIZING.contentWidth,
  );
  const gridSize =
    RADAR_CHART_SIZING.chartSize * RADAR_CHART_SIZING.gridShare * scale;
  const containerHeight = RADAR_CHART_SIZING.containerHeight * scale;
  const logoBorderSize = RADAR_CHART_SIZING.logoBorderSize * scale;
  const logoSize = RADAR_CHART_SIZING.logoSize * scale;
  const fontSize = RADAR_CHART_LABEL_CONFIG.fontSize * scale;

  const percentages = calculatePercentages(userSkills);

  // The center offset moves a zero skill away from the center point.
  const chartData = SKILL_ORDER.map((skill) =>
    Math.min(
      percentages[skill] + RADAR_CHART_DATA.centerOffset,
      RADAR_CHART_DATA.maxValue,
    ),
  );

  const geometry = buildRadarGeometry({
    values: chartData,
    maxValue: RADAR_CHART_DATA.maxValue,
    sections: RADAR_CHART_DATA.sections,
    size: gridSize,
    // labelsPositionOffset is in chart values: the labels are 15 of 50 beyond the grid.
    labelOffset:
      (gridSize / 2) *
      (RADAR_CHART_DATA.labelsPositionOffset / RADAR_CHART_DATA.maxValue),
  });

  const labels = SKILL_ORDER.map((skill: FocusArea) => ({
    name: t(`statistics.workouts.radarChart.${skill}`) as string,
    percentage: `${Math.round(percentages[skill])}%`,
  }));

  const summary = t("statistics.workouts.radarChart.summary", {
    values: labels
      .map((label) => `${label.name} ${label.percentage}`)
      .join(", "),
  });

  return (
    <Box
      testID="radar-chart-container"
      alignItems="center"
      width="100%"
      onLayout={(event) => setWidth(event.nativeEvent.layout.width)}
      accessible
      accessibilityRole="image"
      accessibilityLabel={summary}
    >
      <View style={styles.chartWrapper}>
        <Svg width={width} height={containerHeight}>
          <G
            transform={`translate(${(width - gridSize) / 2}, ${(containerHeight - gridSize) / 2})`}
          >
            {geometry.gridRadii.map((radius) => (
              <Circle
                key={radius}
                cx={geometry.center.x}
                cy={geometry.center.y}
                r={radius}
                stroke={chartColors.grid}
                strokeWidth={1}
                strokeDasharray="4 4"
                fill="transparent"
              />
            ))}
            {geometry.axisEnds.map((end, index) => (
              <Line
                key={SKILL_ORDER[index]}
                x1={geometry.center.x}
                y1={geometry.center.y}
                x2={end.x}
                y2={end.y}
                stroke={chartColors.grid}
                strokeWidth={1}
                strokeDasharray="4 4"
              />
            ))}
            <Polygon
              testID="radar-chart-polygon"
              points={toSvgPoints(geometry.polygon)}
              stroke={chartColors.primary}
              strokeWidth={3}
              fill={chartColors.polygonFill}
            />
            {geometry.labelAnchors.map((anchor, index) => (
              <Text
                key={SKILL_ORDER[index]}
                x={anchor.x}
                y={anchor.y}
                fontSize={fontSize}
                fontFamily={SVG_FONT_FAMILY}
                fill={chartColors.labelText}
                textAnchor={RADAR_CHART_LABEL_CONFIG.textAnchor}
              >
                <TSpan x={anchor.x}>{labels[index].name}</TSpan>
                <TSpan x={anchor.x} dy={fontSize * 1.2}>
                  {labels[index].percentage}
                </TSpan>
              </Text>
            ))}
          </G>
        </Svg>
        <View style={styles.logoContainer}>
          <Svg width={logoBorderSize} height={logoBorderSize}>
            <Polygon
              points={getHexagonPoints(logoBorderSize)}
              fill={chartColors.logoBackground}
              stroke={chartColors.primary}
              strokeWidth={2}
            />
          </Svg>
          <Image
            source={require("../../assets/img/logos/SA_dark.png")}
            style={{ position: "absolute", width: logoSize, height: logoSize }}
            contentFit="contain"
            accessible={false}
          />
        </View>
      </View>
    </Box>
  );
};

const styles = StyleSheet.create({
  chartWrapper: {
    position: "relative",
  },
  // The chart is centered in its container, so the logo is too.
  logoContainer: {
    ...StyleSheet.absoluteFill,
    alignItems: "center",
    justifyContent: "center",
  },
});
