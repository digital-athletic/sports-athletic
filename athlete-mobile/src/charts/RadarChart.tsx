import type { UserSkills } from "@/features/statistics/models/WorkoutsData";
import type { FocusArea } from "@/schemas/sync.schema";
import { Box } from "@/theme/Box";
import { useTheme } from "@/theme/theme";
import { getHexagonPoints } from "@/utils/geometry";
import { Image } from "expo-image";
import { type FC, useState } from "react";
import { useTranslation } from "react-i18next";
import { StyleSheet, useWindowDimensions, View } from "react-native";
import { RadarChart as GiftedRadarChart } from "react-native-gifted-charts";
import Svg, { Polygon } from "react-native-svg";
import {
  radarChartColors,
  RADAR_CHART_DATA,
  RADAR_CHART_LABEL_CONFIG,
  RADAR_CHART_SIZING,
} from "./radarChartConfig";
import { calculatePercentages, SKILL_ORDER } from "./radarChartUtils";
import { useChartScale } from "./useChartScale";

type RadarChartProps = {
  userSkills: UserSkills;
};

/**
 * RadarChart component displays user skill distribution in a circular radar chart.
 * Shows 6 skill axes: Mobility, Prevention, Cardio, Stability, Warmup, and SWR (Strength).
 * It grows with the text size as far as its labels fit the width.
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
  const chartSize = RADAR_CHART_SIZING.chartSize * scale;
  const containerHeight = RADAR_CHART_SIZING.containerHeight * scale;
  const logoBorderSize = RADAR_CHART_SIZING.logoBorderSize * scale;
  const logoSize = RADAR_CHART_SIZING.logoSize * scale;

  const percentages = calculatePercentages(userSkills);

  // Transform percentages to data array in SKILL_ORDER
  // Add centerOffset so polygon doesn't collapse to center, cap at maxValue
  const chartData = SKILL_ORDER.map((skill) =>
    Math.min(
      percentages[skill] + RADAR_CHART_DATA.centerOffset,
      RADAR_CHART_DATA.maxValue,
    ),
  );

  // Create labels with skill name and percentage on separate lines
  const labels = SKILL_ORDER.map((skill: FocusArea) => {
    const skillName = t(`statistics.workouts.radarChart.${skill}`) as string;
    const percentage = `${Math.round(percentages[skill])}%`;
    return `${skillName}\n${percentage}`;
  });

  // Label config - all centered at their positions with dark text
  const labelConfigArray = SKILL_ORDER.map(() => ({
    fontSize: RADAR_CHART_LABEL_CONFIG.fontSize * scale,
    stroke: chartColors.labelText,
    textAnchor: RADAR_CHART_LABEL_CONFIG.textAnchor,
  }));

  const summary = t("statistics.workouts.radarChart.summary", {
    values: labels.map((label) => label.replace("\n", " ")).join(", "),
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
        <GiftedRadarChart
          data={chartData}
          maxValue={RADAR_CHART_DATA.maxValue}
          chartSize={chartSize}
          noOfSections={RADAR_CHART_DATA.sections}
          labels={labels}
          labelConfigArray={labelConfigArray}
          labelsPositionOffset={RADAR_CHART_DATA.labelsPositionOffset}
          circular={true}
          polygonConfig={{
            stroke: chartColors.primary,
            strokeWidth: 3,
            fill: chartColors.polygonFill,
          }}
          gridConfig={{
            stroke: chartColors.grid,
            strokeWidth: 1,
            strokeDashArray: [4, 4],
            fill: "transparent",
            showGradient: false,
          }}
          asterLinesConfig={{
            stroke: chartColors.grid,
            strokeWidth: 1,
            strokeDashArray: [4, 4],
          }}
          hideGrid={false}
          hideLabels={false}
          hideAsterLines={false}
          startAngle={90}
          isClockWise={true}
          chartContainerProps={{
            width,
            height: containerHeight,
            shiftX: (width - chartSize) / 2,
            shiftY: (containerHeight - chartSize) / 2,
          }}
        />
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
