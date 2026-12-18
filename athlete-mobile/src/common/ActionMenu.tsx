import { MenuView } from "@expo/ui/community/menu";
import { type FC, type ReactNode } from "react";
import { Box } from "@/theme/Box";
import { useAppColorScheme } from "@/theme/useAppColorScheme";

interface ActionMenuItem {
  id: string;
  label: string;
  disabled?: boolean;
  onSelect: () => void;
}

export interface ActionMenuProps {
  actions: ActionMenuItem[];
  accessibilityLabel: string;
  disabled?: boolean;
  testID: string;
  children: ReactNode;
}

/** Opens the phone's own small menu of actions on tap, such as "+ Add" next to "Your test results". */
export const ActionMenu: FC<ActionMenuProps> = ({
  actions,
  accessibilityLabel,
  disabled = false,
  testID,
  children,
}) => {
  const colorScheme = useAppColorScheme();
  const trigger = (
    <Box
      accessible
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      accessibilityState={{ disabled }}
      testID={testID}
    >
      {children}
    </Box>
  );

  // MenuView opens on press whatever the trigger's state.
  if (disabled) {
    return trigger;
  }

  return (
    <MenuView
      actions={actions.map((action) => ({
        id: action.id,
        title: action.label,
        attributes: { disabled: action.disabled ?? false },
      }))}
      // Android only: @expo/ui has no scheme prop for the iOS menu, which follows the device.
      colorScheme={colorScheme}
      onPressAction={({ nativeEvent }) =>
        actions.find((action) => action.id === nativeEvent.event)?.onSelect()
      }
    >
      {trigger}
    </MenuView>
  );
};
