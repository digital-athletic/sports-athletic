import { render, screen } from "@/utils/testUtils";
import { Text } from "react-native";
import { CONTENT_MAX_WIDTH, ContentColumn } from "./ContentColumn";

describe("ContentColumn: width", () => {
  it("caps the content width and centers it", async () => {
    await render(
      <ContentColumn testID="column">
        <Text>content</Text>
      </ContentColumn>,
    );

    expect(screen.getByTestId("column")).toHaveStyle({
      width: "100%",
      maxWidth: CONTENT_MAX_WIDTH,
      alignSelf: "center",
    });
  });

  it("keeps the spacing props of a Box", async () => {
    await render(
      <ContentColumn testID="column" padding="l">
        <Text>content</Text>
      </ContentColumn>,
    );

    expect(screen.getByTestId("column")).toHaveStyle({ padding: 20 });
  });
});
