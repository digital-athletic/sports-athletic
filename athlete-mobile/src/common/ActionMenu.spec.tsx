import { fireEvent, render, screen } from "@/utils/testUtils";
import { Text } from "react-native";
import { ActionMenu } from "./ActionMenu";

describe("ActionMenu: native menu", () => {
  it("runs the action of the picked entry", async () => {
    const enterResults = jest.fn();
    await render(
      <ActionMenu
        accessibilityLabel="Add a strength test"
        testID="menu"
        actions={[
          { id: "start", label: "Start", onSelect: jest.fn() },
          { id: "enter", label: "Enter results", onSelect: enterResults },
        ]}
      >
        <Text>Add</Text>
      </ActionMenu>,
    );

    await fireEvent.press(screen.getByRole("radio", { name: "Enter results" }));

    expect(enterResults).toHaveBeenCalledTimes(1);
  });

  it("offers no action while disabled", async () => {
    await render(
      <ActionMenu
        accessibilityLabel="Download CSV"
        testID="menu"
        disabled
        actions={[{ id: "workouts", label: "Training", onSelect: jest.fn() }]}
      >
        <Text>CSV</Text>
      </ActionMenu>,
    );

    expect(screen.queryByRole("radio", { name: "Training" })).toBeNull();
  });
});
