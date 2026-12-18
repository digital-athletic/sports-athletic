import { fireEvent, render, screen } from "@/utils/testUtils";
import { Text } from "react-native";
import { ActionMenu } from "./ActionMenu.web";

describe("ActionMenu: web select over the trigger", () => {
  it("runs the action of the picked option", async () => {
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

    await fireEvent(screen.getByLabelText("Add a strength test"), "change", {
      target: { value: "enter" },
    });

    expect(enterResults).toHaveBeenCalledTimes(1);
  });

  it("runs the same option again when it is picked a second time", async () => {
    const startTest = jest.fn();
    await render(
      <ActionMenu
        accessibilityLabel="Add a strength test"
        testID="menu"
        actions={[{ id: "start", label: "Start", onSelect: startTest }]}
      >
        <Text>Add</Text>
      </ActionMenu>,
    );
    const select = screen.getByLabelText("Add a strength test");

    await fireEvent(select, "change", { target: { value: "start" } });
    await fireEvent(select, "change", { target: { value: "start" } });

    expect(startTest).toHaveBeenCalledTimes(2);
  });

  it("shows the placeholder again after a pick", async () => {
    await render(
      <ActionMenu
        accessibilityLabel="Add a strength test"
        testID="menu"
        actions={[{ id: "start", label: "Start", onSelect: jest.fn() }]}
      >
        <Text>Add</Text>
      </ActionMenu>,
    );
    const select = screen.getByLabelText("Add a strength test");

    await fireEvent(select, "change", { target: { value: "start" } });

    expect(select).toHaveProp("value", "");
  });

  it("disables the select while the menu is disabled", async () => {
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

    expect(screen.getByLabelText("Download CSV")).toHaveProp("disabled", true);
  });
});
