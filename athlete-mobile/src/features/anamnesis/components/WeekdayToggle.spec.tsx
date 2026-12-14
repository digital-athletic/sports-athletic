import { theme } from "@/theme/theme";
import { fireEvent, render, screen } from "@/utils/testUtils";
import { Dimensions } from "react-native";
import { WeekdayRow } from "./WeekdayToggle";

describe("WeekdayRow: day width", () => {
  it.each([
    { name: "the default text size", fontScale: 1, columns: 7 },
    { name: "large text", fontScale: 2.643, columns: 4 },
  ])(
    "gives every day the same width at $name",
    async ({ fontScale, columns }) => {
      const size = { width: 375, height: 667, scale: 2, fontScale };
      Dimensions.set({ window: size, screen: size });
      const labels = ["Mo", "Tu", "We", "Th", "Fr", "Sa", "Su"];

      await render(
        <WeekdayRow
          days={labels.map((label) => ({
            label,
            active: false,
            onPress: jest.fn(),
          }))}
        />,
      );
      await fireEvent(screen.getByTestId("weekday-row"), "layout", {
        nativeEvent: { layout: { x: 0, y: 0, width: 343, height: 56 } },
      });

      const width = Math.floor(
        (343 - theme.spacing.xs * (columns - 1)) / columns,
      );
      for (const day of screen.getAllByRole("button")) {
        expect(day).toHaveStyle({ width });
      }
    },
  );
});
