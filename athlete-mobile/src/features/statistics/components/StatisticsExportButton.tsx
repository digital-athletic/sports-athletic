import { CsvExportButton } from "@/common/CsvExportButton";
import { useStatisticsExport } from "@/features/statistics/hooks/useStatisticsExport";
import type { ExportKind } from "@/features/statistics/models/statisticsCsv";
import type { ScaleType } from "@/features/statistics/models/WorkoutsData";
import type { FC } from "react";
import { useTranslation } from "react-i18next";

interface StatisticsExportButtonProps {
  kind: ExportKind;
  scale: ScaleType;
}

/** "CSV" in the title of "Recent workouts" or "Your test results": downloads that list for the chosen range. */
export const StatisticsExportButton: FC<StatisticsExportButtonProps> = ({
  kind,
  scale,
}) => {
  const { t } = useTranslation();
  const { canExport, exportCsv } = useStatisticsExport({ kind, scale });

  return (
    <CsvExportButton
      onPress={exportCsv}
      disabled={!canExport}
      accessibilityLabel={t(`statistics.export.label.${kind}`)}
      testID={`statistics-export-button-${kind}`}
    />
  );
};
