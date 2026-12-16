import { useUserProfileStore } from "@/store/userProfileStore";
import { useUserWorkoutStore } from "@/store/userWorkoutStore";
import { useSportTestsStore } from "@/store/sportTestsStore";
import { RootProvider } from "@/utils/testUtils";
import {
  fireEvent,
  renderRouter,
  screen,
  testRouter,
} from "expo-router/testing-library";
import {
  BIRTHDAY_AT_14,
  FROZEN_NOW,
} from "@test/factories/performanceTestClock";
import {
  generateReferenceValue,
  generateSportTest,
} from "@test/factories/sportTest";
import ProfileLayout from "../../../app/(tabs)/(more)/_layout";
import ProfileTests from "../../../app/(tabs)/(more)/performance-tests";
import StatisticsLayout, {
  unstable_settings as statisticsSettings,
} from "../../../app/(tabs)/statistics/_layout";
import StatisticsTests from "../../../app/(tabs)/statistics/performance-tests";

const mockFetchSportTests = jest.fn();
jest.mock("@/services/SportTestService", () => ({
  fetchSportTests: (sport: string) => mockFetchSportTests(sport),
}));

/** Both tabs that open the performance tests, each with its own detail route. */
const ROUTES = {
  "(tabs)/statistics/_layout": {
    default: StatisticsLayout,
    unstable_settings: statisticsSettings,
  },
  "(tabs)/statistics/index": () => null,
  "(tabs)/statistics/performance-tests": StatisticsTests,
  "(tabs)/statistics/performance-test/[testCode]": () => null,
  "(tabs)/(more)/_layout": ProfileLayout,
  "(tabs)/(more)/more": () => null,
  "(tabs)/(more)/performance-tests": ProfileTests,
  "(tabs)/(more)/performance-test/[testCode]": () => null,
};

beforeEach(() => {
  jest.useFakeTimers({ now: FROZEN_NOW });
  mockFetchSportTests.mockResolvedValue([
    generateSportTest("SPRINT_5M", [generateReferenceValue()]),
  ]);
  useSportTestsStore.setState({ testsBySport: {} });
  useUserProfileStore.getState().setPersonalData({
    gender: "FEMALE",
    birthday: BIRTHDAY_AT_14,
  });
  useUserWorkoutStore.getState().setSport("SPORT_HANDBALL");
  useUserWorkoutStore
    .getState()
    .setTags({ POSITION: ["WING"], LEVEL: ["BEGINNER"] });
});

afterEach(() => {
  jest.useRealTimers();
});

describe("PerformanceTestsScreen: detail route per tab", () => {
  it.each([
    [
      "Statistics",
      "/statistics/performance-tests",
      "/statistics/performance-test/SPRINT_5M",
    ],
    ["Profile", "/performance-tests", "/performance-test/SPRINT_5M"],
  ])(
    "opens the detail inside the %s tab",
    async (_tab, initialUrl, detailUrl) => {
      const router = await renderRouter(ROUTES, {
        initialUrl,
        wrapper: RootProvider,
      });

      await fireEvent.press(
        await screen.findByTestId("performance-test-row-SPRINT_5M"),
      );

      expect(router.getPathname()).toBe(detailUrl);
    },
  );

  it("returns to Statistics from a link that opens the performance tests directly", async () => {
    const router = await renderRouter(ROUTES, {
      initialUrl: "/statistics/performance-tests",
      wrapper: RootProvider,
    });

    await testRouter.back();

    expect(router.getPathname()).toBe("/statistics");
  });
});
