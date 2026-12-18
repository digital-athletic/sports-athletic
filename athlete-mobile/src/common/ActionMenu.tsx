import { MenuView } from "@expo/ui/community/menu";
import { type FC, type ReactNode } from "react";
import { Box } from "@/theme/Box";
import { useAppColorScheme } from "@/theme/useAppColorScheme";

interface ActionMenuItem {
  id: string;
  label: string;
  onSelect: () => void;
}

export interface ActionMenuProps {
  actions: ActionMenuItem[];
  accessibilityLabel: string;
  testID: string;
  children: ReactNode;
}

/** Opens the phone's own small menu of actions on tap, such as "+ Add" next to "Your test results". */
export const ActionMenu: FC<ActionMenuProps> = ({
  actions,
  accessibilityLabel,
  testID,
  children,
}) => {
  const colorScheme = useAppColorScheme();

  return (
    <MenuView
      actions={actions.map((action) => ({
        id: action.id,
        title: action.label,
      }))}
      // Android only: @expo/ui has no scheme prop for the iOS menu, which follows the device.
      colorScheme={colorScheme}
      onPressAction={({ nativeEvent }) =>
        actions.find((action) => action.id === nativeEvent.event)?.onSelect()
      }
    >
      <Box
        accessible
        accessibilityRole="button"
        accessibilityLabel={accessibilityLabel}
        testID={testID}
      >
        {children}
      </Box>
    </MenuView>
  );
};
