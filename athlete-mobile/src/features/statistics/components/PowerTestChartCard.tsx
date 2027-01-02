import { PowerTest as Chart } from "@/charts/PowerTest";
import { LegendPill } from "@/common/LegendPill";
import type { ScaleType } from "@/features/statistics/models/WorkoutsData";
import { POWER_TEST_EXERCISES } from "@/features/statistics/models/powerTestExercises";
import { Box } from "@/theme/Box";
import { Card } from "@/theme/Card";
import { useTheme } from "@/theme/theme";
import { type FC } from "react";
import { useTranslation } from "react-i18next";

interface PowerTestChartCardProps {
  /** Undefined shows the whole history. */
  scale?: ScaleType;
}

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
export const PowerTestChartCard: FC<PowerTestChartCardProps> = ({ scale }) => (
  <Card
    variant="outlined"
    paddingBottom="m"
    overflow="hidden"
    testID="power-test-chart-card"
  >
    <Chart scale={scale} />
    <Legend />
  </Card>
);
