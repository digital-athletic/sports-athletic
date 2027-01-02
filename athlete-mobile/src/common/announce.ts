import { useEffect } from "react";
import { AccessibilityInfo, Platform } from "react-native";

/**
 * Speaks a message on iOS. Android speaks the same text through
 * `accessibilityLiveRegion` on the visible element, so this does nothing there
 * and the message is never announced twice.
 */
export const announce = (message: string): void => {
  if (Platform.OS !== "ios" || !message) return;
  AccessibilityInfo.announceForAccessibility(message);
};

/**
 * Speaks on iOS and Android that an element is gone, since no live region is
 * left to do it. High priority, or VoiceOver's jump to the next element cuts it off.
 */
export const announceRemoval = (message: string): void => {
  if (Platform.OS === "web") return;
  AccessibilityInfo.announceForAccessibilityWithOptions(message, {
    priority: "high",
  });
};

/** Announces `message` each time it changes to a non-empty text. */
export const useAnnounce = (message: string | null | undefined): void => {
  useEffect(() => {
    if (message) announce(message);
  }, [message]);
};

/** Live region props for a status text that appears on screen (Android). */
export const liveRegionProps = {
  accessibilityLiveRegion: "polite",
} as const;
