import {
  HEADER_ICON_BUTTON_SIZE,
  HeaderIconButton,
} from "@/common/HeaderIconButton";
import { Box } from "@/theme/Box";
import { Text } from "@/theme/Text";
import { type FC } from "react";
import { useTranslation } from "react-i18next";
import IconChevronDown from "@tabler/icons-react-native/IconChevronDown";
import IconInfoCircleFilled from "@tabler/icons-react-native/IconInfoCircleFilled";

export type InfoControl = { isExpanded: boolean; onToggle: () => void };

const InfoToggle: FC<InfoControl> = ({ isExpanded, onToggle }) => {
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

/** A centered title with the info button beside it, when info is given. */
export const InfoTitle: FC<{ title: string; info?: InfoControl }> = ({
  title,
  info,
}) => (
  <Box
    flexDirection="row"
    alignItems="center"
    justifyContent="center"
    gap="s"
    marginBottom="s"
  >
    {/* As wide as the info button, so the title stays centered. */}
    {info && <Box width={HEADER_ICON_BUTTON_SIZE} />}
    <Text variant="title" textAlign="center" flexShrink={1} marginBottom="none">
      {title}
    </Text>
    {info && <InfoToggle {...info} />}
  </Box>
);
