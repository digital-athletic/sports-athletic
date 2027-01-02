import { render, screen } from "@/utils/testUtils";
import { RegionButtons } from "./RegionButtons";

describe("RegionButtons: placement", () => {
  it("places the checkbox over the region bounds relative to the viewBox origin", async () => {
    await render(
      <RegionButtons
        data={{
          viewBox: "100 200 400 800",
          bodyPaths: [],
          regions: [{ id: "CHEST", bounds: [200, 400, 40, 160], paths: [] }],
        }}
        isChecked={() => false}
        getRegionLabel={(region) => region}
        onRegionPress={jest.fn()}
      />,
    );

    expect(screen.getByRole("checkbox").props.style).toEqual({
      position: "absolute",
      left: "25%",
      top: "25%",
      width: "10%",
      height: "20%",
    });
  });

  it("renders smaller regions on top of larger ones", async () => {
    await render(
      <RegionButtons
        data={{
          viewBox: "0 0 100 100",
          bodyPaths: [],
          regions: [
            { id: "RECTUS_ABDOMINIS", bounds: [40, 40, 20, 20], paths: [] },
            { id: "OBLIQUES", bounds: [20, 20, 60, 60], paths: [] },
          ],
        }}
        isChecked={() => false}
        getRegionLabel={(region) => region}
        onRegionPress={jest.fn()}
      />,
    );

    const labels = screen
      .getAllByRole("checkbox")
      .map((checkbox) => checkbox.props.accessibilityLabel);
    expect(labels).toEqual(["OBLIQUES", "RECTUS_ABDOMINIS"]);
  });
});
