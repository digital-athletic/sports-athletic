import {
  PowerTest as Chart,
  type PowerTestChartProps,
} from "@/charts/PowerTest";
import { LegendPill } from "@/common/LegendPill";
import { POWER_TEST_EXERCISES } from "@/features/statistics/models/powerTestExercises";
import { Box } from "@/theme/Box";
import { Card } from "@/theme/Card";
import { useTheme } from "@/theme/theme";
import { type FC } from "react";
import { useTranslation } from "react-i18next";

const Legend: FC = () => {
  const { t } = useTranslation();
  const { colors } = useTheme();

  return (
    <Box
      flexDirection="row"
      flexWrap="wrap"
      gap="xs"
      paddingHorizontal="m"
      testID="power-test-legend"
    >
      {POWER_TEST_EXERCISES.map((exercise) => (
        <LegendPill
          key={exercise.direction}
          label={t(exercise.legendKey)}
          color={colors[exercise.color]}
        />
      ))}
    </Box>
  );
};

/** The strength test chart and its legend pills in one card, with empty axes before the first result. */
export const PowerTestChartCard: FC<PowerTestChartProps> = (chartProps) => (
  <Card
    variant="outlined"
    flexGrow={1}
    paddingBottom="m"
    overflow="hidden"
    testID="power-test-chart-card"
  >
    <Chart {...chartProps} />
    <Legend />
  </Card>
);
