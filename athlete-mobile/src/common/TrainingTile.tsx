import { LinearGradient } from "expo-linear-gradient";
import { type FC, useState } from "react";
import {
  Image,
  type ImageSourcePropType,
  type LayoutChangeEvent,
  Pressable,
  StyleSheet,
} from "react-native";

import { type AppIconSource } from "@/common/AppIcon";
import { useTileWidth } from "@/common/TileGrid";
import { TileIcon } from "@/common/TileIcon";
import { Box } from "@/theme/Box";
import { Text } from "@/theme/Text";

const SHADE = ["transparent", "rgba(0, 0, 0, 0.75)"] as const;
const SHADE_PER_TEXT_HEIGHT = 1.5;
const ASPECT_RATIO = 1.1;

interface TrainingTileProps {
  title: string;
  description?: string;
  /** Photo of the tile. Without it the tile shows the icon on a grey card. */
  image?: ImageSourcePropType;
  icon?: AppIconSource;
  onPress: () => void;
  testID?: string;
}

/** The photo under a dark shade. */
const TilePhoto: FC<{ image: ImageSourcePropType; textHeight: number }> = ({
  image,
  textHeight,
}) => (
  <>
    <Image
      source={image}
      style={styles.fill}
      resizeMode="cover"
      accessibilityIgnoresInvertColors
    />
    <LinearGradient
      colors={SHADE}
      style={[styles.shade, { minHeight: textHeight * SHADE_PER_TEXT_HEIGHT }]}
    />
  </>
);

type TileTextProps = Pick<TrainingTileProps, "title" | "description"> & {
  onPhoto: boolean;
  onLayout: (event: LayoutChangeEvent) => void;
};

/** Title and description, white on a photo and grey on a card. */
const TileText: FC<TileTextProps> = ({
  title,
  description,
  onPhoto,
  onLayout,
}) => (
  <Box onLayout={onLayout}>
    {/* Long German compounds carry soft hyphens in the translation, so
        they break between syllables in a narrow tile. */}
    <Text
      variant="body"
      fontSize={17}
      fontWeight="700"
      color={onPhoto ? "white" : "onSurface"}
      android_hyphenationFrequency="normal"
    >
      {title}
    </Text>
    {description && (
      <Text
        variant="small"
        fontSize={13}
        color={onPhoto ? "white" : "onSurfaceVariant"}
      >
        {description}
      </Text>
    )}
  </Box>
);

/**
 * Tile that opens a training, with its title on a photo or below a large icon.
 * The tile keeps the photo proportions at least and grows with its text, so a
 * long German title or large text stays inside it.
 */
export const TrainingTile: FC<TrainingTileProps> = ({
  title,
  description,
  image,
  icon,
  onPress,
  testID,
}) => {
  const tileWidth = useTileWidth();
  const [textHeight, setTextHeight] = useState(0);
  const accessibilityLabel = description ? `${title}, ${description}` : title;

  return (
    <Pressable
      onPress={onPress}
      style={[
        styles.tile,
        tileWidth !== null && {
          minHeight: Math.round(tileWidth / ASPECT_RATIO),
        },
      ]}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      testID={testID}
    >
      <Box
        flex={1}
        borderRadius="xl"
        overflow="hidden"
        backgroundColor={image ? undefined : "surfaceContainerLow"}
        borderColor="outlineVariant"
        borderWidth={image ? 0 : 1.5}
      >
        {image && <TilePhoto image={image} textHeight={textHeight} />}
        <Box flexGrow={1} justifyContent="flex-end" padding="m" gap="s">
          {!image && icon && (
            <Box flexGrow={1} alignItems="center" justifyContent="center">
              <TileIcon icon={icon} testID={testID && `${testID}-icon`} />
            </Box>
          )}
          <TileText
            title={title}
            description={description}
            onPhoto={image !== undefined}
            onLayout={(event) => setTextHeight(event.nativeEvent.layout.height)}
          />
        </Box>
      </Box>
    </Pressable>
  );
};

const styles = StyleSheet.create({
  // Fills the row height, so tiles next to each other end level.
  tile: {
    width: "100%",
    flexGrow: 1,
  },
  // Explicit size: on web a bundled image renders at its pixel size otherwise.
  fill: {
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
