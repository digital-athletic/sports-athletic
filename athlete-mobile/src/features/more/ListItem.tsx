import { AppIcon, type AppIconSource } from "@/common/AppIcon";
import { useOpenExternalUrl } from "@/features/more/useOpenExternalUrl";
import { Box } from "@/theme/Box";
import { Text } from "@/theme/Text";
import { type ThemeColor, useTheme } from "@/theme/theme";
import { useResponsiveProp } from "@shopify/restyle";
import { type Href, type RoutePath, useRouter } from "expo-router";
import { createContext, type FC, use } from "react";
import { TouchableOpacity } from "react-native";
import { ListDivider } from "../../common/ListDivider";

const PROFILE_STACK_PATH = "/(tabs)/(more)/";

type RouteParams = Record<string, string>;

export type ProfileSidebarState = {
  detailScreenName: string | undefined;
  openDetailScreen: (screenName: string, params: RouteParams) => void;
};

export const ProfileSidebarContext = createContext<ProfileSidebarState | null>(
  null,
);

// Icon color per circle background, so the icon stays readable in both schemes.
const ICON_COLORS = {
  brandContainer: "onBrandContainer",
  onSurfaceVariant: "surface",
} as const satisfies Record<string, ThemeColor>;

type ListItemIconBackground = keyof typeof ICON_COLORS;

export type ListItemProps = {
  title: string;
  navPath?: RoutePath;
  externalUrl?: string;
  icon: AppIconSource;
  iconBackground: ListItemIconBackground;
  backPath?: string;
  isLast?: boolean;
  navParams?: Record<string, string>;
  /** Runs an action instead of opening a screen or a link. */
  onPress?: () => void;
  disabled?: boolean;
};

const ListItemIcon: FC<{
  icon: AppIconSource;
  background: ListItemIconBackground;
}> = ({ icon, background }) => {
  const { colors } = useTheme();
  const iconContainerSize = useResponsiveProp({ phone: 30, tablet: 38 });
  const iconSize = useResponsiveProp({ phone: 16, tablet: 28 });

  return (
    <Box flex={1}>
      <Box
        width={iconContainerSize}
        height={iconContainerSize}
        borderRadius="round"
        justifyContent="center"
        alignItems="center"
        backgroundColor={background}
      >
        <AppIcon
          icon={icon}
          size={iconSize}
          color={colors[ICON_COLORS[background]]}
          decorative
        />
      </Box>
    </Box>
  );
};

const useMenuEntryNavigation = (navPath: RoutePath | undefined) => {
  const router = useRouter();
  const sidebar = use(ProfileSidebarContext);

  const screenName = navPath?.startsWith(PROFILE_STACK_PATH)
    ? navPath.slice(PROFILE_STACK_PATH.length)
    : undefined;
  const isOpen =
    sidebar != null &&
    screenName != null &&
    screenName === sidebar.detailScreenName;

  const open = (params: RouteParams) => {
    if (!navPath) return;
    if (sidebar != null && screenName != null) {
      if (!isOpen) sidebar.openDetailScreen(screenName, params);
      return;
    }
    // Typed routes reject a dynamic `pathname` in the object form, so assert
    // the correlated pathname/params object as Href. navPath is a valid RoutePath.
    router.navigate({ pathname: navPath, params } as Href);
  };

  return { isOpen, open };
};

/**
 * Menu row with an icon. On press, it opens a screen or an external link,
 * or runs an action.
 */
export const ListItem: FC<ListItemProps> = ({
  title,
  navPath,
  externalUrl,
  icon,
  iconBackground,
  isLast = false,
  navParams,
  onPress,
  disabled = false,
}) => {
  const openExternalUrl = useOpenExternalUrl();
  const { isOpen, open } = useMenuEntryNavigation(navPath);

  const listItemHeight = useResponsiveProp({ phone: 40, tablet: 65 });
  const listItemMarginBottom = useResponsiveProp({ phone: 6, tablet: 16 });

  const handlePress = () => {
    if (onPress) {
      onPress();
      return;
    }

    if (externalUrl) {
      openExternalUrl(externalUrl);
      return;
    }

    open({ originPath: "/(tabs)/more", ...navParams });
  };

  return (
    <Box>
      <TouchableOpacity
        onPress={handlePress}
        disabled={disabled}
        accessibilityRole={externalUrl ? "link" : "button"}
        accessibilityState={{ disabled, selected: isOpen }}
      >
        <Box
          backgroundColor={isOpen ? "surfaceContainerHigh" : undefined}
          justifyContent="center"
          alignSelf="stretch"
          paddingHorizontal="l"
          flexDirection="row"
          alignItems="center"
          style={{
            minHeight: listItemHeight,
            marginBottom: listItemMarginBottom,
          }}
        >
          <ListItemIcon icon={icon} background={iconBackground} />
          <Text flex={5} variant="body">
            {title}
          </Text>
        </Box>
      </TouchableOpacity>
      {!isLast && <ListDivider />}
    </Box>
  );
};
