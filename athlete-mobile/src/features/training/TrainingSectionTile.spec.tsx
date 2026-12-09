import { render } from "@/utils/testUtils";
import { Dimensions } from "react-native";
import { type TrainingSectionType } from "./models/TrainingSection";
import { TrainingSectionTile } from "./TrainingSectionTile";

describe("TrainingSectionTile: accessible name", () => {
  it("reads the weeks and the focus of a section as one sentence", async () => {
    const { getByRole } = await render(
      <TrainingSectionTile
        section={{
          start: "2026-01-05",
          numOfWeeks: 3,
          type: "SWR1",
          cardioType: "CARDIO_1",
          trainings: [],
        }}
        sectionIndex={0}
        weekCount={1}
        isActive={false}
        onPress={jest.fn()}
      />,
    );

    expect(
      getByRole("button", { name: "Week 1, 2, 3: Muscle development" }),
    ).toBeTruthy();
  });
});

describe("TrainingSectionTile: system text size", () => {
  it.each([
    { name: "the default text size", fontScale: 1, width: 132, height: 140 },
    { name: "twice the text size", fontScale: 2, width: 264, height: 280 },
    { name: "a smaller text size", fontScale: 0.8, width: 132, height: 140 },
  ])("sizes the tile for $name", async ({ fontScale, width, height }) => {
    const size = { width: 375, height: 667, scale: 2, fontScale };
    Dimensions.set({ window: size, screen: size });
    const section: TrainingSectionType = {
      start: "2026-10-05",
      numOfWeeks: 4,
      type: "SWR1",
      cardioType: "CARDIO_1",
      trainings: [],
    };

    const { getByTestId } = await render(
      <TrainingSectionTile
        section={section}
        sectionIndex={0}
        weekCount={1}
        isActive={false}
        onPress={jest.fn()}
      />,
    );

    expect(getByTestId("training-section-tile")).toHaveStyle({
      width,
      height,
    });
  });
});
