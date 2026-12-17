import { HeaderIconButton } from "@/common/HeaderIconButton";
import { type FC } from "react";
import { useTranslation } from "react-i18next";
import IconChevronDown from "@tabler/icons-react-native/IconChevronDown";
import IconInfoCircleFilled from "@tabler/icons-react-native/IconInfoCircleFilled";

export type InfoControl = { isExpanded: boolean; onToggle: () => void };

export const InfoToggle: FC<InfoControl> = ({ isExpanded, onToggle }) => {
  const { t } = useTranslation();

  return (
    <HeaderIconButton
      icon={isExpanded ? IconChevronDown : IconInfoCircleFilled}
      onPress={onToggle}
      accessibilityLabel={
        isExpanded
          ? t("training.list.hideExerciseInfo")
          : t("training.active.a11y.showExerciseInfo")
      }
      testID="training-list-sheet-info"
    />
  );
};
