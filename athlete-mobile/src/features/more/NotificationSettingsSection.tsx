import { SwitchInputField } from "@/form/SwitchInputField";
import { Box } from "@/theme/Box";
import { Button } from "@/theme/Button";
import { Text } from "@/theme/Text";
import { useTheme } from "@/theme/theme";
import { type FC } from "react";
import { useTranslation } from "react-i18next";
import { useNotificationSettings } from "./useNotificationSettings";

type ReminderToggleProps = {
  value: boolean;
  onChange: (enabled: boolean) => void;
};

const ReminderToggle: FC<ReminderToggleProps> = ({ value, onChange }) => {
  const { t } = useTranslation();
  const { colors } = useTheme();

  return (
    <Box flex={1} paddingHorizontal="l">
      <Box
        flexDirection="row"
        justifyContent="space-between"
        alignItems="center"
        minHeight={56}
      >
        <Text variant="sectionTitle" color="onSurface">
          {t("more.notifications.settingsTitle")}
        </Text>
        <SwitchInputField
          value={value}
          descriptionText=""
          accessibilityLabel={t("more.notifications.settingsTitle")}
          onChange={onChange}
          size="small"
          color={colors.success}
          thumbColor={colors.onSuccess}
        />
      </Box>
      <Text variant="body" color="onSurface">
        {t("more.notifications.settingsText")}
      </Text>
    </Box>
  );
};

const SystemNotificationsBlocked: FC<{ onOpenSettings: () => void }> = ({
  onOpenSettings,
}) => {
  const { t } = useTranslation();

  return (
    <Box flex={1} paddingHorizontal="l">
      <Box minHeight={56} justifyContent="center">
        <Text variant="sectionTitle" color="onSurface">
          {t("more.notifications.systemSettingsTitle")}
        </Text>
      </Box>
      <Text variant="body" color="onSurface" marginBottom="l">
        {t("more.notifications.systemSettingsText")}
      </Text>
      <Button variant="primary" onPress={onOpenSettings}>
        <Text variant="button" color="onBrandContainer">
          {t("more.notifications.systemSettingsButtonText")}
        </Text>
      </Button>
    </Box>
  );
};

/** Workout reminder toggle, or a way to the system settings when the device blocks notifications. */
export const NotificationSettingsSection: FC = () => {
  const { allowedInApp, allowedBySystem, toggleReminders, openSystemSettings } =
    useNotificationSettings();

  return allowedBySystem ? (
    <ReminderToggle
      value={allowedInApp}
      onChange={(enabled) => void toggleReminders(enabled)}
    />
  ) : (
    <SystemNotificationsBlocked
      onOpenSettings={() => void openSystemSettings()}
    />
  );
};
