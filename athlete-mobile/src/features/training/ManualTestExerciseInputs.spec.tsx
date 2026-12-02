import { fireEvent, render, screen } from "@/utils/testUtils";
import { ManualTestExerciseInputs } from "./ManualTestExerciseInputs";

describe("ManualTestExerciseInputs: fields", () => {
  it("names both fields after the exercise and shows the typed values", async () => {
    await render(
      <ManualTestExerciseInputs
        exerciseKey="squat"
        label="Squat"
        color="#000000"
        input={{ weight: "80", reps: "5" }}
        onChange={jest.fn()}
      />,
    );

    expect(screen.getByLabelText("Squat, weight in kg").props.value).toBe(
      "80",
    );
    expect(screen.getByLabelText("Squat, repetitions").props.value).toBe("5");
  });

  it("reports which field changed", async () => {
    const onChange = jest.fn();
    await render(
      <ManualTestExerciseInputs
        exerciseKey="squat"
        label="Squat"
        color="#000000"
        input={{ weight: "", reps: "" }}
        onChange={onChange}
      />,
    );

    await fireEvent.changeText(
      screen.getByLabelText("Squat, weight in kg"),
      "100",
    );
    await fireEvent.changeText(
      screen.getByLabelText("Squat, repetitions"),
      "3",
    );

    expect(onChange).toHaveBeenNthCalledWith(1, "weight", "100");
    expect(onChange).toHaveBeenNthCalledWith(2, "reps", "3");
  });
});
