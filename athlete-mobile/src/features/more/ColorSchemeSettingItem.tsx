import { SegmentedControl } from "@/form/SegmentedControl";
import {
  type ColorSchemeSetting,
  useUserSettingsStore,
} from "@/store/userSettingsStore";
import { Box } from "@/theme/Box";
import { Text } from "@/theme/Text";
import { type FC } from "react";
import { useTranslation } from "react-i18next";

/** Light, dark or system color scheme picker for the More tab. */
export const ColorSchemeSettingItem: FC = () => {
  const { t } = useTranslation();
  const setting = useUserSettingsStore((state) => state.colorSchemeSetting);
  const setSetting = useUserSettingsStore(
    (state) => state.setColorSchemeSetting,
  );

  return (
    <Box paddingHorizontal="l" paddingVertical="m" gap="s">
      <Text variant="body">{t("more.appearance.label")}</Text>
      <SegmentedControl<ColorSchemeSetting>
        accessibilityLabel={t("more.appearance.label")}
        value={setting}
        onChange={setSetting}
        options={[
          { value: "light", label: t("more.appearance.light") },
          { value: "dark", label: t("more.appearance.dark") },
          { value: "system", label: t("more.appearance.system") },
        ]}
      />
    </Box>
  );
};
