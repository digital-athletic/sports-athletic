import { render, screen } from "@/utils/testUtils";
import { StyleSheet, Text } from "react-native";
import { ColumnScrollBox } from "./ColumnScrollBox";
import { CONTENT_MAX_WIDTH } from "./ContentColumn";

describe("ColumnScrollBox: content width", () => {
  it("caps and centers the content and keeps the given content style", async () => {
    await render(
      <ColumnScrollBox testID="scroll" contentContainerStyle={{ padding: 20 }}>
        <Text>content</Text>
      </ColumnScrollBox>,
    );

    const contentStyle = StyleSheet.flatten(
      screen.getByTestId("scroll").props.contentContainerStyle,
    );
    expect(contentStyle).toMatchObject({
      padding: 20,
      maxWidth: CONTENT_MAX_WIDTH,
      alignSelf: "center",
    });
  });
});
