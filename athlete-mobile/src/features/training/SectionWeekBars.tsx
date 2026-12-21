import { Box } from "@/theme/Box";
import { Text } from "@/theme/Text";
import { ThemeColor } from "@/theme/theme";
import React, { type FC } from "react";

export type SectionWeekBarsProps = {
  sectionWeeksCount: number;
  startWeek: number;
  intensity: number;
  sectionIndex: number;
  activeWeek: number;
};

/**
 * Visual representation of training plan weeks with intensity-based bars.
 * Displays week numbers and progress bars indicating completed/active/future weeks.
 */
export const SectionWeekBars: FC<SectionWeekBarsProps> = ({
  sectionWeeksCount,
  startWeek,
  intensity,
  sectionIndex,
  activeWeek,
}) => {
  // Determines bar background color based on week state.
  const getBarColor = (
    weekIndex: number,
    activeWeek: number,
    sectionIndex: number,
    sectionWeeksCount: number,
  ): ThemeColor => {
    // Active week
    if (weekIndex === activeWeek) {
      return "brandContainer";
    }

    // First week of first section
    if (weekIndex === 0 && sectionIndex === 0) {
      if (activeWeek === -1) {
        // Before first week (new training plan)
        return "brandContainer";
      } else if (activeWeek > -1 && activeWeek < sectionWeeksCount) {
        // Passed week
        return "onSurfaceVariant";
      }
    }

    // Passed week (before active week)
    if (weekIndex < activeWeek) {
      return "onSurfaceVariant";
    }

    // Default: not yet reached
    return "surfaceContainerHigh";
  };

  const weeks = Array.from({ length: sectionWeeksCount });

  return (
    <Box
      flex={1}
      justifyContent="center"
      alignItems="center"
      alignSelf="stretch"
    >
      <Box
        flex={1}
        justifyContent="space-evenly"
        alignItems="center"
        alignSelf="stretch"
        flexDirection="column"
      >
        {/* Week numbers section */}
        <Box
          flex={13 - intensity}
          justifyContent="space-evenly"
          alignItems="center"
          alignSelf="stretch"
          flexDirection="row"
        >
          {weeks.map((_, i) => (
            <React.Fragment key={`week-${i}`}>
              <Box
                flex={intensity}
                justifyContent="flex-start"
                alignItems="center"
                flexDirection="column"
                alignSelf="stretch"
              >
                <Text variant="body" fontSize={12}>
                  {startWeek + i}
                </Text>
              </Box>
              {i < sectionWeeksCount - 1 && (
                <Box key={`week-space-${i}`} flex={2} />
              )}
            </React.Fragment>
          ))}
        </Box>

        {/* Progress bars section */}
        <Box
          flex={intensity}
          justifyContent="space-evenly"
          alignItems="center"
          alignSelf="stretch"
          flexDirection="row"
        >
          {weeks.map((_, i) => {
            const barColor = getBarColor(
              i,
              activeWeek,
              sectionIndex,
              sectionWeeksCount,
            );

            return (
              <React.Fragment key={`bar-${i}`}>
                <Box
                  flex={intensity}
                  justifyContent="center"
                  alignItems="center"
                  flexDirection="column"
                  alignSelf="stretch"
                >
                  <Box flex={sectionWeeksCount - i - 1} alignSelf="stretch" />
                  <Box
                    flex={i + 1}
                    alignSelf="stretch"
                    backgroundColor={barColor}
                  />
                </Box>
                {i < sectionWeeksCount - 1 && (
                  <Box key={`bar-space-${i}`} flex={2} />
                )}
              </React.Fragment>
            );
          })}
        </Box>
      </Box>
    </Box>
  );
};
