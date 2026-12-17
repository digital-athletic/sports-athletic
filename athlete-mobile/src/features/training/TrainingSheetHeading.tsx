import { HeaderIconButton } from "@/common/HeaderIconButton";
import { Box } from "@/theme/Box";
import { Text } from "@/theme/Text";
import { secondsToMMSS } from "@/utils/date";
import { type FC, type PropsWithChildren } from "react";
import { useTranslation } from "react-i18next";
import IconCirclePause from "@tabler/icons-react-native/IconCirclePause";
import IconCirclePlay from "@tabler/icons-react-native/IconCirclePlay";
import { type InfoControl, InfoToggle } from "./TrainingSheetInfoToggle";

export type PauseControl = { isPaused: boolean; onToggle: () => void };
type Props = PropsWithChildren<{
  title: string;
  subtitle?: string;
  seconds: number;
  isTimed: boolean;
  timerTestID: string;
  pause?: PauseControl;
  /** Info button in the top right corner; the title keeps clear of it. */
  info?: InfoControl;
}>;

// alignSelf keeps the stretched column from widening the tap area.
const PauseToggle: FC<PauseControl> = ({ isPaused, onToggle }) => {
  const { t } = useTranslation();

  return (
    <Box alignSelf="center">
      <HeaderIconButton
        icon={isPaused ? IconCirclePlay : IconCirclePause}
        onPress={onToggle}
        accessibilityLabel={
          isPaused
            ? t("training.list.timer.resume")
            : t("training.list.timer.hold")
        }
        testID="training-list-sheet-pause"
      />
    </Box>
  );
};

// An open-ended exercise's stopwatch is secondary info, so it stays small.
// Children render between the subtitle and the timer.
export const TrainingSheetHeading: FC<Props> = ({
  title,
  subtitle,
  seconds,
  isTimed,
  timerTestID,
  pause,
  info,
  children,
}) => (
  <>
    {info && (
      <Box position="absolute" top={0} right={0} padding="m" zIndex={1}>
        <InfoToggle {...info} />
      </Box>
    )}
    <Box paddingHorizontal={info ? "xxl" : undefined}>
      <Text variant="title" textAlign="center">
        {title}
      </Text>
      {subtitle && (
        <Text variant="small" color="onSurfaceVariant" textAlign="center">
          {subtitle}
        </Text>
      )}
    </Box>
    {children}
    <Text
      fontSize={isTimed ? 32 : 16}
      fontWeight="300"
      color={isTimed ? "onSurface" : "onSurfaceVariant"}
      textAlign="center"
      testID={timerTestID}
    >
      {secondsToMMSS(seconds)}
    </Text>
    {pause && <PauseToggle {...pause} />}
  </>
);
