import { useTrainingScheduleStore } from "@/store/trainingScheduleStore";
import { DEFAULT_STATE, useUserProfileStore } from "@/store/userProfileStore";
import { fireEvent, render } from "@/utils/testUtils";
import { Platform } from "react-native";
import UserProfileScreen from "../../../app/(anamnesis,more)/anamnesis/userprofile";

jest.mock("expo-router", () => ({
  Stack: { Screen: () => null },
  router: { push: jest.fn() },
  useLocalSearchParams: () => ({}),
}));

jest.mock("react-native-safe-area-context", () => ({
  useSafeAreaInsets: () => ({ top: 0, bottom: 0, left: 0, right: 0 }),
}));

beforeEach(() => {
  jest.useFakeTimers({ now: new Date("2026-01-01") });
  jest
    .spyOn(Platform, "select")
    .mockImplementation((spec) => ("web" in spec ? spec.web : undefined));
  useTrainingScheduleStore.getState().resetTrainingSchedule();
});

afterEach(() => {
  jest.useRealTimers();
  jest.restoreAllMocks();
});

describe("UserProfileScreen: required birthday", () => {
  beforeEach(() => {
    useUserProfileStore.setState(DEFAULT_STATE);
  });

  it("shows an empty birthday and blocks Go On until the athlete picks one", async () => {
    const { getByLabelText, getByRole } = await render(<UserProfileScreen />);

    expect(getByLabelText("Date of birth").props.value).toBe("");
    expect(getByRole("button", { name: "Go On" })).toBeDisabled();
  });

  it("shows the picked birthday and allows Go On", async () => {
    const { getByLabelText, getByRole } = await render(<UserProfileScreen />);

    await fireEvent(getByLabelText("Date of birth"), "change", {
      target: { value: "1990-01-01" },
    });

    expect(getByLabelText("Date of birth").props.value).toBe("1990-01-01");
    expect(getByRole("button", { name: "Go On" })).toBeEnabled();
  });
});

describe("UserProfileScreen: birthday change", () => {
  it("keeps the training days when the age group stays the same", async () => {
    useUserProfileStore.setState({
      personalData: { ...DEFAULT_STATE.personalData, birthday: "1990-01-01" },
    });
    useTrainingScheduleStore.getState().toggleDay(1);
    const { getByLabelText } = await render(<UserProfileScreen />);

    await fireEvent(getByLabelText("Date of birth"), "change", {
      target: { value: "1990-01-02" },
    });

    expect(
      useTrainingScheduleStore
        .getState()
        .getActiveTrainingDays()
        .map((day) => day.weekday),
    ).toEqual([1]);
  });

  it("resets the training days when the age group changes", async () => {
    useUserProfileStore.setState({
      personalData: { ...DEFAULT_STATE.personalData, birthday: "1990-01-01" },
    });
    useTrainingScheduleStore.getState().toggleDay(1);
    const { getByLabelText } = await render(<UserProfileScreen />);

    await fireEvent(getByLabelText("Date of birth"), "change", {
      target: { value: "2017-05-17" },
    });

    expect(useTrainingScheduleStore.getState().getActiveTrainingDays()).toEqual(
      [],
    );
  });
});
