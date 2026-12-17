import type { StoreState } from "../types";

export type ConsentStatus = "loading" | "accepted" | "missing";

export type ColorSchemeSetting = "light" | "dark" | "system";

export interface UserSettingsState {
  reviewStatus: { hasReviewed: boolean; promptCount: number };
  anonymisedDataUse: boolean;
  consentStatus: ConsentStatus;
  colorSchemeSetting: ColorSchemeSetting;
}

export interface UserSettingsStoreOptions {
  consentStatus?: ConsentStatus;
  anonymisedDataUse?: boolean;
  colorSchemeSetting?: ColorSchemeSetting;
}

export function createUserSettingsStore(
  options: UserSettingsStoreOptions = {},
): StoreState<UserSettingsState> {
  const {
    consentStatus = "accepted",
    anonymisedDataUse = false,
    colorSchemeSetting = "system",
  } = options;

  return {
    version: 16,
    state: {
      reviewStatus: { hasReviewed: false, promptCount: 0 },
      anonymisedDataUse,
      consentStatus,
      colorSchemeSetting,
    },
  };
}
