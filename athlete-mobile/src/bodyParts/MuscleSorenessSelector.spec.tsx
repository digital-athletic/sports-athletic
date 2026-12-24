import { useUserProfileStore } from "@/store/userProfileStore";
import { fireEvent, render, screen, within } from "@/utils/testUtils";
import { MuscleSorenessSelector } from "./MuscleSorenessSelector";
import { femaleFront } from "./silhouette/paths/femaleFront";
import {
  regionFills,
  regionPathHosts,
  SELECTED_FILL,
  UNSELECTED_FILL,
} from "./silhouette/svgTestUtils";
import { type MuscleType } from "./types";
import { AccessibilityInfo, Dimensions } from "react-native";

const portrait = { width: 750, height: 1334, scale: 2, fontScale: 1 };
const largeText = { ...portrait, fontScale: 2 };

function setGender(gender: "MALE" | "FEMALE") {
  useUserProfileStore.setState({
    personalData: {
      ...useUserProfileStore.getState().personalData,
      gender,
    },
  });
}

describe("MuscleSorenessSelector: region selection", () => {
  beforeEach(() => setGender("MALE"));

  it("emits the lateralized tag when a region is tapped", async () => {
    const onChange = jest.fn();
    await render(<MuscleSorenessSelector tags={[]} onChange={onChange} />);
    await fireEvent.press(
      screen.getByTestId("silhouette-front-region-QUADRICEPS_LEFT"),
    );
    expect(onChange).toHaveBeenCalledWith(["QUADRICEPS_LEFT"]);
  });

  it("removes the tag when the same region is tapped again", async () => {
    const onChange = jest.fn();
    await render(
      <MuscleSorenessSelector tags={["QUADRICEPS_LEFT"]} onChange={onChange} />,
    );
    await fireEvent.press(
      screen.getByTestId("silhouette-front-region-QUADRICEPS_LEFT"),
    );
    expect(onChange).toHaveBeenCalledWith([]);
  });

  it("exposes the selected state to screen readers", async () => {
    await render(<MuscleSorenessSelector tags={["QUADRICEPS_LEFT"]} />);
    const checked = screen
      .getAllByRole("checkbox", { checked: true })
      .map((button) => button.props.accessibilityLabel);
    expect(checked).toEqual(["left front thigh"]);
  });

  it("highlights only the tapped side, not its lateral counterpart", async () => {
    await render(<MuscleSorenessSelector tags={["QUADRICEPS_LEFT"]} />);
    const left = regionFills("silhouette-front-region-QUADRICEPS_LEFT");
    const right = regionFills("silhouette-front-region-QUADRICEPS_RIGHT");
    expect(left.length).toBeGreaterThan(0);
    expect(right.length).toBeGreaterThan(0);
    expect(left[0]).toEqual(SELECTED_FILL);
    expect(right[0]).toEqual(UNSELECTED_FILL);
  });

  it("keeps unknown legacy tags in the emitted array", async () => {
    const onChange = jest.fn();
    await render(
      <MuscleSorenessSelector tags={["SPINE"]} onChange={onChange} />,
    );
    await fireEvent.press(screen.getByTestId("silhouette-front-region-NECK"));
    expect(onChange).toHaveBeenCalledWith(["SPINE", "NECK"]);
  });
});

describe("MuscleSorenessSelector: front and back views", () => {
  beforeEach(() => setGender("MALE"));

  it("shows both views at once, each under its own header", async () => {
    await render(<MuscleSorenessSelector tags={[]} />);
    expect(screen.getByRole("header", { name: "Front" })).toBeTruthy();
    expect(screen.getByRole("header", { name: "Back" })).toBeTruthy();
    expect(screen.getByLabelText("left front thigh")).toBeTruthy();
    expect(screen.getByLabelText("left back thigh")).toBeTruthy();
  });

  it("emits orientation precise shoulder tags per view", async () => {
    const onChange = jest.fn();
    await render(<MuscleSorenessSelector tags={[]} onChange={onChange} />);
    await fireEvent.press(
      screen.getByTestId("silhouette-front-region-SHOULDER_LEFT"),
    );
    expect(onChange).toHaveBeenLastCalledWith(["SHOULDER_FRONT_LEFT"]);
  });

  it("keeps a front shoulder selection off the rear shoulder view", async () => {
    await render(<MuscleSorenessSelector tags={["SHOULDER_FRONT_LEFT"]} />);

    const backLeft = regionFills("silhouette-back-region-SHOULDER_LEFT");
    expect(backLeft.length).toBeGreaterThan(0);
    expect(backLeft[0]).toEqual(UNSELECTED_FILL);
    expect(screen.getByLabelText("left rear shoulder")).toBeTruthy();
  });

  it("shows a cross side selection as selected on the back view too", async () => {
    await render(<MuscleSorenessSelector tags={["ADDUCTORS_LEFT"]} />);

    const backLeft = regionFills("silhouette-back-region-ADDUCTORS_LEFT");
    const backRight = regionFills("silhouette-back-region-ADDUCTORS_RIGHT");
    expect(backLeft.length).toBeGreaterThan(0);
    expect(backLeft[0]).toEqual(SELECTED_FILL);
    expect(backRight[0]).toEqual(UNSELECTED_FILL);
  });
});

describe("MuscleSorenessSelector: chips summary", () => {
  beforeEach(() => setGender("MALE"));

  it("lists selected tags as chips and removes a tag on chip press", async () => {
    const onChange = jest.fn();
    const tags: MuscleType[] = ["NECK", "GLUTES_LEFT"];
    await render(<MuscleSorenessSelector tags={tags} onChange={onChange} />);

    const chips = within(screen.getByTestId("selected-muscles"));
    expect(chips.getByText("left buttock")).toBeTruthy();

    await fireEvent.press(chips.getByLabelText("neck"));
    expect(onChange).toHaveBeenCalledWith(["GLUTES_LEFT"]);
  });

  it("tells screen readers which muscle a chip press deselected", async () => {
    const speak = jest
      .spyOn(AccessibilityInfo, "announceForAccessibilityWithOptions")
      .mockImplementation(() => {});
    await render(<MuscleSorenessSelector tags={["NECK"]} />);

    const chips = within(screen.getByTestId("selected-muscles"));
    await fireEvent.press(chips.getByLabelText("neck"));

    expect(speak).toHaveBeenCalledWith("neck deselected", { priority: "high" });
    speak.mockRestore();
  });
});

describe("MuscleSorenessSelector: gender awareness", () => {
  it("renders the female artwork for a female profile", async () => {
    setGender("FEMALE");
    await render(<MuscleSorenessSelector tags={[]} />);
    const neck = femaleFront.regions.find((region) => region.id === "NECK");
    const renderedNeckPaths = regionPathHosts("silhouette-front-region-NECK");
    expect(renderedNeckPaths.map((node) => node.props.d)).toEqual(neck?.paths);
  });
});

describe("MuscleSorenessSelector: silhouette size", () => {
  // Not the portrait size turned: a different number proves the window changed.
  const landscape = { width: 1000, height: 600, scale: 2, fontScale: 1 };

  beforeEach(() => setGender("MALE"));

  afterEach(() => {
    Dimensions.set({ window: portrait, screen: portrait });
  });

  it("sizes the silhouettes by the longer screen side in both orientations", async () => {
    Dimensions.set({ window: portrait, screen: portrait });
    const first = await render(<MuscleSorenessSelector tags={[]} />);
    // Half of 1334, minus the card padding of 20 on top and bottom.
    expect(first.getByTestId("muscle-silhouette-front")).toHaveProp(
      "height",
      627,
    );
    await first.unmount();

    Dimensions.set({ window: landscape, screen: landscape });
    const second = await render(<MuscleSorenessSelector tags={[]} />);
    expect(second.getByTestId("muscle-silhouette-front")).toHaveProp(
      "height",
      460,
    );
    await second.unmount();
  });

  it("asks for four fifths of the card width to place the chips beside it", async () => {
    Dimensions.set({ window: portrait, screen: portrait });
    const first = await render(<MuscleSorenessSelector tags={[]} />);
    // Silhouettes of 216 and 223, the figure gap of 30 and the card insets of 43.
    expect(first.getByTestId("selected-muscles")).toHaveStyle({
      flexBasis: 410,
    });
    await first.unmount();

    Dimensions.set({ window: landscape, screen: landscape });
    const second = await render(<MuscleSorenessSelector tags={[]} />);
    // Silhouettes of 158 and 164 make a card of 395.
    expect(second.getByTestId("selected-muscles")).toHaveStyle({
      flexBasis: 316,
    });
    await second.unmount();
  });

  it("grows the silhouettes with the text size", async () => {
    Dimensions.set({ window: largeText, screen: largeText });

    await render(<MuscleSorenessSelector tags={[]} />);

    expect(screen.getByTestId("muscle-silhouette-front")).toHaveProp(
      "height",
      1294,
    );
    await screen.unmount();
  });

  it("keeps the front silhouette within the row width at large text", async () => {
    Dimensions.set({ window: largeText, screen: largeText });
    await render(<MuscleSorenessSelector tags={[]} />);

    // A row of 300 inside the card padding of 20 and the border of 1.5.
    await fireEvent(screen.getByTestId("soreness-selector"), "layout", {
      nativeEvent: { layout: { width: 343, height: 0, x: 0, y: 0 } },
    });

    expect(screen.getByTestId("muscle-silhouette-front")).toHaveProp(
      "width",
      290,
    );
    await screen.unmount();
  });
});

describe("MuscleSorenessSelector: side toggle", () => {
  beforeEach(() => setGender("MALE"));

  afterEach(async () => {
    await screen.unmount();
    Dimensions.set({ window: portrait, screen: portrait });
  });

  it("shows no toggle when both views fit side by side", async () => {
    await render(<MuscleSorenessSelector tags={[]} />);
    expect(screen.queryByRole("tab")).toBeNull();
  });

  it("shows the front view behind a toggle when both views do not fit", async () => {
    Dimensions.set({ window: largeText, screen: largeText });
    await render(<MuscleSorenessSelector tags={[]} />);

    expect(
      screen.getByRole("tab", { name: "Front", selected: true }),
    ).toBeTruthy();
    expect(screen.queryByTestId("muscle-silhouette-back")).toBeNull();
  });

  it("hides body side titles when toggle present", async () => {
    Dimensions.set({ window: largeText, screen: largeText });
    await render(<MuscleSorenessSelector tags={[]} />);
    expect(screen.queryByRole("header")).toBeNull();
  });

  it("fills the row with the back silhouette after the back tab is pressed", async () => {
    Dimensions.set({ window: largeText, screen: largeText });
    await render(<MuscleSorenessSelector tags={[]} />);
    // A row of 300 inside the card padding of 20 and the border of 1.5.
    await fireEvent(screen.getByTestId("soreness-selector"), "layout", {
      nativeEvent: { layout: { width: 343, height: 0, x: 0, y: 0 } },
    });

    await fireEvent.press(screen.getByRole("tab", { name: "Back" }));

    expect(screen.getByTestId("muscle-silhouette-back")).toHaveProp(
      "width",
      300,
    );
  });
});
