import { Button } from "../theme/Button";
import { render } from "../utils/testUtils";

describe("<Button />", () => {
  it("renders children as text", async () => {
    const { getByText } = await render(<Button>{"Click Me"}</Button>);
    const buttonText = getByText("Click Me");
    expect(buttonText).toBeTruthy();
  });

  it.each([
    ["paler while disabled", true, 0.5],
    ["in full color while enabled", false, 1],
  ])("shows the button %s", async (_, disabled, opacity) => {
    const { getByRole } = await render(
      <Button disabled={disabled}>Save</Button>,
    );

    expect(getByRole("button")).toHaveStyle({ opacity });
  });
});
