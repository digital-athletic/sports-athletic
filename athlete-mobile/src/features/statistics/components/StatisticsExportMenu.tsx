import { ActionMenu } from "@/common/ActionMenu";
import { SectionActionLabel } from "@/common/SectionActionButton";
import { useStatisticsExports } from "@/features/statistics/hooks/useStatisticsExport";
import type { ScaleType } from "@/features/statistics/models/WorkoutsData";
import IconDownload from "@tabler/icons-react-native/IconDownload";
import { type FC } from "react";
import { useTranslation } from "react-i18next";

/** "CSV" after the range chips side by side; opens a menu with Training and Power test. */
export const StatisticsExportMenu: FC<{ scale: ScaleType }> = ({ scale }) => {
  const { t } = useTranslation();
  const options = useStatisticsExports(scale);
  const disabled = options.every((option) => !option.canExport);

  return (
    <ActionMenu
      accessibilityLabel={t("statistics.export.label")}
      disabled={disabled}
      testID="statistics-export-menu"
      actions={options.map((option) => ({
        id: option.kind,
        label: option.label,
        disabled: !option.canExport,
        onSelect: () => void option.exportCsv(),
      }))}
    >
      <SectionActionLabel
        icon={IconDownload}
        label={t("common.csv")}
        disabled={disabled}
      />
    </ActionMenu>
  );
};
