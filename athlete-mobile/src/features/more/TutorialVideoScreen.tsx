import { useTutorials } from "@/features/more/useTutorials";
import { Box } from "@/theme/Box";
import { ScrollBox } from "@/theme/ScrollBox";
import { VideoPlayer } from "@/video/VideoPlayer";
import { Stack, useLocalSearchParams } from "expo-router";
import { useHeaderHeight } from "expo-router/react-navigation";
import { useBottomTabBarHeight } from "expo-router/tabs";
import { useTranslation } from "react-i18next";
import { useWindowDimensions } from "react-native";

const VIDEO_ASPECT_RATIO = 16 / 9;

/**
 * The widest a 16:9 video may be so that it fits between the header and the
 * tab bar. On a portrait window this is wider than the window and changes
 * nothing. On a landscape phone it keeps the whole video and its controls on
 * screen.
 */
const useMaxVideoWidth = (): number => {
  const { height } = useWindowDimensions();
  const visibleHeight = height - useHeaderHeight() - useBottomTabBarHeight();
  return Math.max(visibleHeight, 0) * VIDEO_ASPECT_RATIO;
};

/** Plays one technique video; opened from a row of the introduction videos list. */
export default function TutorialVideoScreen() {
  const { t } = useTranslation();
  const { tutorialId } = useLocalSearchParams<{ tutorialId: string }>();
  const tutorial = useTutorials().find((entry) => entry.id === tutorialId);
  const maxVideoWidth = useMaxVideoWidth();

  return (
    <>
      <Stack.Screen
        options={{ title: tutorial?.title ?? t("more.introductionVideos") }}
      />
      {/* iOS draws the header over the screen. The automatic inset moves the
          video below it, so the player buttons stay clear of the header. */}
      <ScrollBox
        flex={1}
        backgroundColor="surfaceContainerLowest"
        contentInsetAdjustmentBehavior="automatic"
      >
        {tutorial && (
          <Box
            testID="tutorial-video"
            width="100%"
            maxWidth={maxVideoWidth}
            alignSelf="center"
          >
            <VideoPlayer source={tutorial.video} isTutorial />
          </Box>
        )}
      </ScrollBox>
    </>
  );
}
