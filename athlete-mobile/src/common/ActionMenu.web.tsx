import { type FC } from "react";
import { Box } from "@/theme/Box";
import type { ActionMenuProps } from "./ActionMenu";

/** Web menu: MenuView fires no actions on web, so the browser's own select lies invisible over the trigger. */
export const ActionMenu: FC<ActionMenuProps> = ({
  actions,
  accessibilityLabel,
  disabled = false,
  testID,
  children,
}) => (
  <Box testID={testID}>
    {children}
    <select
      aria-label={accessibilityLabel}
      value=""
      disabled={disabled}
      onChange={(event) =>
        actions.find((action) => action.id === event.target.value)?.onSelect()
      }
      style={{
        position: "absolute",
        inset: 0,
        opacity: 0,
        cursor: disabled ? "default" : "pointer",
      }}
    >
      <option value="" label={accessibilityLabel} disabled hidden />
      {actions.map((action) => (
        <option
          key={action.id}
          value={action.id}
          label={action.label}
          disabled={action.disabled}
        />
      ))}
    </select>
  </Box>
);
