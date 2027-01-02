import {
  createRestyleComponent,
  createVariant,
  opacity,
  OpacityProps,
  spacing,
  SpacingProps,
  VariantProps,
} from "@shopify/restyle";
import { FC, PropsWithChildren } from "react";
import { Pressable, PressableProps } from "react-native";
import { Text } from "./Text";
import { Theme } from "./theme";

const ButtonContainer = createRestyleComponent<
  VariantProps<Theme, "buttonVariants"> &
    SpacingProps<Theme> &
    OpacityProps<Theme> &
    React.ComponentProps<typeof Pressable>,
  Theme
>([createVariant({ themeKey: "buttonVariants" }), spacing, opacity], Pressable);

export type ButtonProps = PropsWithChildren<{
  variant?:
    "primary" | "secondary" | "success" | "quickAction" | "cta" | "ctaOutline";
}> &
  SpacingProps<Theme> &
  Omit<PressableProps, "children">;

/**
 * Button Component
 *
 * A themed button component using Restyle variants.
 * Supports primary, secondary, success, quickAction, cta and ctaOutline variants.
 *
 * @example
 * <Button>Primary Action</Button>
 * <Button variant="secondary">Secondary Action</Button>
 * <Button variant="success">Success Action</Button>
 * <Button variant="quickAction">Quick</Button>
 */
export const Button: FC<ButtonProps> = ({
  children,
  variant = "primary",
  ...props
}) => {
  const textVariant =
    variant === "secondary" || variant === "ctaOutline"
      ? "buttonSecondary"
      : variant === "success"
        ? "buttonSuccess"
        : "button";

  return (
    <ButtonContainer
      variant={variant}
      role="button"
      opacity={props.disabled ? 0.5 : 1}
      {...props}
    >
      <Text variant={textVariant} textAlign="center">
        {children}
      </Text>
    </ButtonContainer>
  );
};
