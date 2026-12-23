import { LinearGradient } from "expo-linear-gradient";
import { type FC, useState } from "react";
import { useTranslation } from "react-i18next";
import {
  Image,
  type ImageSourcePropType,
  Pressable,
  StyleSheet,
} from "react-native";

import { AppIcon } from "@/common/AppIcon";
import { useTileWidth } from "@/common/TileGrid";
import { WorkoutConstants } from "@/constants/workoutConstants";
import { Box } from "@/theme/Box";
import { Text } from "@/theme/Text";
import { useTheme } from "@/theme/theme";
import IconCheck from "@tabler/icons-react-native/IconCheck";

const SPORT_IMAGES: Partial<
  Record<keyof typeof WorkoutConstants.SPORTS, ImageSourcePropType>
> = {
  SPORT_HANDBALL: require("../../../assets/img/sportSelection/Handball.png"),
  SPORT_FOOTBALL: require("../../../assets/img/sportSelection/soccer.jpg"),
  SPORT_VOLLEYBALL: require("../../../assets/img/sportSelection/volleyball.jpg"),
  SPORT_BASKETBALL: require("../../../assets/img/sportSelection/basketball.jpg"),
  SPORT_ICE_HOCKEY: require("../../../assets/img/sportSelection/icehockey.jpg"),
  SPORT_HOCKEY: require("../../../assets/img/sportSelection/Hockey.jpg"),
  SPORT_AMERICAN_FOOTBALL: require("../../../assets/img/sportSelection/american-football.jpg"),
  SPORT_RUGBY: require("../../../assets/img/sportSelection/Rugby.jpg"),
  SPORT_OTHER: require("../../../assets/img/sportSelection/generel-athletic.jpg"),
};

const SHADE = ["transparent", "rgba(0, 0, 0, 0.75)"] as const;
const SHADE_PER_TEXT_HEIGHT = 1.5;
const ASPECT_RATIO = 1.15;

interface SportTileProps {
  sportKey: keyof typeof WorkoutConstants.SPORTS;
  isSelected: boolean;
  onPress: () => void;
}

/** Check mark in the top right corner of the selected sport. */
const SelectedBadge: FC = () => {
  const { colors } = useTheme();

  return (
    <Box
      position="absolute"
      top={8}
      right={8}
      width={28}
      height={28}
      borderRadius="round"
      backgroundColor="brandContainer"
      alignItems="center"
      justifyContent="center"
    >
      <AppIcon
        icon={IconCheck}
        size={18}
        color={colors.onBrandContainer}
        decorative
      />
    </Box>
  );
};

/**
 * Photo tile of one sport. The name sits on a dark shade to stay readable, and
 * the tile grows with the name at large text.
 */
export const SportTile: FC<SportTileProps> = ({
  sportKey,
  isSelected,
  onPress,
}) => {
  const { t } = useTranslation();
  const { colors } = useTheme();
  const sportName = t(`sports.${sportKey}`);
  const sportImage = SPORT_IMAGES[sportKey];
  const tileWidth = useTileWidth();
  const [nameHeight, setNameHeight] = useState(0);

  return (
    <Pressable
      onPress={onPress}
      style={[
        styles.tile,
        tileWidth !== null && {
          minHeight: Math.round(tileWidth / ASPECT_RATIO),
        },
        {
          borderColor: isSelected ? colors.brandContainer : colors.transparent,
        },
      ]}
      accessibilityLabel={sportName}
      accessibilityRole="button"
      // react-native-web 0.21 maps only the aria props, not accessibilityState.
      aria-selected={isSelected}
    >
      <Box
        flex={1}
        borderRadius="l"
        overflow="hidden"
        backgroundColor="onSurfaceVariant"
      >
        {sportImage && (
          <Image
            source={sportImage}
            style={styles.image}
            resizeMode="cover"
            accessibilityIgnoresInvertColors
          />
        )}
        <LinearGradient
          colors={SHADE}
          style={[
            styles.shade,
            { minHeight: nameHeight * SHADE_PER_TEXT_HEIGHT },
          ]}
        />
        <Box flex={1} justifyContent="flex-end" padding="s">
          <Text
            variant="body"
            fontWeight="700"
            color="white"
            onLayout={(event) => setNameHeight(event.nativeEvent.layout.height)}
          >
            {sportName}
          </Text>
        </Box>
        {isSelected && <SelectedBadge />}
      </Box>
    </Pressable>
  );
};

const styles = StyleSheet.create({
  tile: {
    width: "100%",
    padding: 3,
    borderRadius: 18,
    borderWidth: 2.5,
  },
  // Explicit size: on web a bundled image keeps its pixel size otherwise.
  image: {
    position: "absolute",
    width: "100%",
    height: "100%",
  },
  shade: {
    position: "absolute",
    left: 0,
    right: 0,
    bottom: 0,
    height: "60%",
  },
});
