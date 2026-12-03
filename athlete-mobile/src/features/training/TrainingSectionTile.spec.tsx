import { render } from "../../utils/testUtils";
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
