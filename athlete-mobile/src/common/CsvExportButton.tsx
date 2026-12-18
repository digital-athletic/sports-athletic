import IconDownload from "@tabler/icons-react-native/IconDownload";
import { type FC } from "react";
import { useTranslation } from "react-i18next";
import { SectionActionButton } from "@/common/SectionActionButton";

type CsvExportButtonProps = {
  onPress: () => void;
  disabled: boolean;
  accessibilityLabel: string;
  testID: string;
};

/** Download icon with the text "CSV": in the Performance tests header and after the Statistics range chips. */
export const CsvExportButton: FC<CsvExportButtonProps> = (props) => {
  const { t } = useTranslation();

  return (
    <SectionActionButton
      icon={IconDownload}
      label={t("common.csv")}
      {...props}
    />
  );
};
