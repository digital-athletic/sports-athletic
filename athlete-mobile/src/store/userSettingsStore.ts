import { useSyncExternalStore } from "react";
import { create } from "zustand";
import { persist } from "zustand/middleware";
import { immer } from "zustand/middleware/immer";
import { asyncStorage } from "./middleware";
import { createMigrate } from "./migrations/createMigrate";
import { userSettingsStoreMigrations } from "./migrations/userSettingsStoreMigrations";
import { STORE_VERSIONS } from "./storeVersions";

export interface ReviewStatusType {
  hasReviewed: boolean;
  lastPromptDate?: string;
  promptCount?: number;
}

export type ConsentStatus = "loading" | "accepted" | "missing";

/** Light or dark chosen by the user, or "system" to follow the device. */
export type ColorSchemeSetting = "light" | "dark" | "system";

export type State = {
  reviewStatus: ReviewStatusType;
  anonymisedDataUse: boolean;
  consentStatus: ConsentStatus;
  colorSchemeSetting: ColorSchemeSetting;
};

const createInitialReviewStatus = (): ReviewStatusType => ({
  hasReviewed: false,
  promptCount: 0,
});

const createInitialState = (): State => ({
  reviewStatus: createInitialReviewStatus(),
  anonymisedDataUse: false,
  consentStatus: "loading",
  colorSchemeSetting: "system",
});

type Actions = {
  setSettings: (
    settings: Partial<
      Omit<
        UserSettingsState,
        | "setSettings"
        | "setReviewStatus"
        | "setAnonymisedDataUse"
        | "setConsentStatus"
        | "setColorSchemeSetting"
        | "acceptConsent"
        | "resetSettings"
        | "consentStatus"
      >
    >,
  ) => void;
  setReviewStatus: (status: ReviewStatusType) => void;
  setAnonymisedDataUse: (enabled: boolean) => void;
  setColorSchemeSetting: (setting: ColorSchemeSetting) => void;
  setConsentStatus: (status: ConsentStatus) => void;
  acceptConsent: () => void;
  resetSettings: () => void;
};

export type UserSettingsState = State & Actions;

/**
 * User Settings Store
 *
 * Manages app preferences, review state, and consent status.
 * Independent from profile and workout data.
 *
 * @example
 * ```tsx
 * const { consentStatus, setConsentStatus } = useUserSettingsStore();
 * setConsentStatus('accepted');
 * ```
 */
export const useUserSettingsStore = create<UserSettingsState>()(
  persist(
    immer((set) => ({
      ...createInitialState(),

      setSettings: (settings) =>
        set((state) => {
          state.reviewStatus = settings.reviewStatus ?? state.reviewStatus;
          state.anonymisedDataUse =
            settings.anonymisedDataUse ?? state.anonymisedDataUse;
          state.colorSchemeSetting =
            settings.colorSchemeSetting ?? state.colorSchemeSetting;
        }),

      setReviewStatus: (status) =>
        set((state) => {
          state.reviewStatus = status;
        }),

      setAnonymisedDataUse: (enabled) =>
        set((state) => {
          state.anonymisedDataUse = enabled;
        }),

      setColorSchemeSetting: (setting) =>
        set((state) => {
          state.colorSchemeSetting = setting;
        }),

      setConsentStatus: (status) =>
        set((state) => {
          state.consentStatus = status;
        }),

      acceptConsent: () =>
        set((state) => {
          if (state.consentStatus !== "accepted") {
            state.consentStatus = "accepted";
          }
        }),

      resetSettings: () => {
        set((state) => {
          const initialState = createInitialState();
          state.reviewStatus = initialState.reviewStatus;
          state.anonymisedDataUse = initialState.anonymisedDataUse;
          state.consentStatus = initialState.consentStatus;
          state.colorSchemeSetting = initialState.colorSchemeSetting;
        });
      },
    })),
    {
      name: "user-settings-storage",
      storage: asyncStorage,
      version: STORE_VERSIONS.USER_SETTINGS,
      migrate: createMigrate(
        STORE_VERSIONS.USER_SETTINGS,
        userSettingsStoreMigrations,
        createInitialState,
        "user-settings",
      ),
    },
  ),
);

/** True once the persisted settings have been read from storage. */
export const useUserSettingsHydrated = (): boolean =>
  useSyncExternalStore(
    useUserSettingsStore.persist.onFinishHydration,
    useUserSettingsStore.persist.hasHydrated,
  );
