import { expect } from "@playwright/test";
import { BasePage } from "./BasePage";

type TrainingDay = "Mo" | "Tu" | "We" | "Th" | "Fr" | "Sa" | "Su";

export interface AnamnesisParams {
  name?: string;
  gender?: "Male" | "Female";
  birthday?: string;
  heightCm?: number;
  weightKg?: number;
  position?:
    "Fieldplayer" | "Goalkeeper" | "Backcourt" | "Wing" | "Pivot" | "Referee";
  seasonPhase: "Preparation" | "Competitive" | "Transition";
  trainingDays: TrainingDay[];
}

export class AnamnesisPage extends BasePage {
  private get sportHeading() {
    return this.page.getByRole("heading", { name: "Sport" });
  }

  private get personalDataHeading() {
    return this.page.getByRole("heading", { name: "Personal Data" });
  }

  private get heightWeightHeading() {
    return this.page.getByRole("heading", { name: "Height & Weight" });
  }

  private get positionFitnessHeading() {
    return this.page.getByRole("heading", { name: "Position & Fitness" });
  }

  private get painsHeading() {
    return this.page
      .getByRole("heading", { name: "Pains", exact: true })
      .first();
  }

  private get seasonPhaseHeading() {
    return this.page
      .getByRole("heading", { name: "Season phase", exact: true })
      .first();
  }

  private get trainingDaysHeading() {
    return this.page.getByRole("heading", {
      name: "On what days do you want to workout?",
    });
  }

  private get nameInput() {
    return this.page.getByPlaceholder(/enter your name/i);
  }

  private get birthdayInput() {
    return this.page.getByLabel("Date of birth");
  }

  private get heightInput() {
    return this.page.getByPlaceholder("175");
  }

  private get weightInput() {
    return this.page.getByPlaceholder("75", { exact: true });
  }

  private choice(name: string) {
    return this.page.getByRole("radio", { name, exact: true });
  }

  async selectSport(sportName: string) {
    await expect(this.sportHeading).toBeVisible();
    await this.page.getByRole("button", { name: sportName }).click();
    await this.goOnButton.click();
  }

  async expectBirthdayRequired() {
    await expect(this.birthdayInput).toHaveValue("");
    await expect(this.goOnButton).toBeDisabled();
  }

  async completeAnamnesis(params: AnamnesisParams) {
    await this.fillPersonalData(params);
    await this.fillHeightAndWeight(params);
    await this.fillPositionAndFitness(params);
    await this.skipPainsScreen();
    await this.selectSeasonPhase(params.seasonPhase);
    await this.selectTrainingDays(params.trainingDays);
    await this.expectGeneratingTrainingPlan();
  }

  private async fillPersonalData(params: AnamnesisParams) {
    await expect(this.personalDataHeading).toBeVisible();

    if (params.name) {
      await this.nameInput.fill(params.name);
    }

    if (params.gender) {
      await this.choice(params.gender).click();
    }

    if (params.birthday) {
      await this.birthdayInput.fill(params.birthday);
    }

    await this.goOnButton.click();
  }

  private async fillHeightAndWeight(params: AnamnesisParams) {
    await expect(this.heightWeightHeading).toBeVisible();

    if (params.heightCm) {
      await this.heightInput.fill(`${params.heightCm}`);
    }

    if (params.weightKg) {
      await this.weightInput.fill(`${params.weightKg}`);
    }

    await this.goOnButton.click();
  }

  private async fillPositionAndFitness(params: AnamnesisParams) {
    await expect(this.positionFitnessHeading).toBeVisible();

    if (params.position) {
      await this.choice(params.position).click();
    }

    await this.goOnButton.click();
  }

  private async skipPainsScreen() {
    await expect(this.painsHeading).toBeVisible();
    await this.goOnButton.click();
  }

  private async selectSeasonPhase(
    phase: "Preparation" | "Competitive" | "Transition",
  ) {
    await expect(this.seasonPhaseHeading).toBeVisible();
    await this.choice(phase).click();
    await this.goOnButton.click();
  }

  private async selectTrainingDays(days: TrainingDay[]) {
    await expect(this.trainingDaysHeading).toBeVisible();

    for (const day of days) {
      await this.page.getByRole("button", { name: day }).click();
    }

    await this.goOnButton.click();
  }

  /** Keeps the season phase, end date and training days the app fills in. */
  async acceptSuggestedPlanValues() {
    await expect(this.seasonPhaseHeading).toBeVisible();
    await this.goOnButton.click();
    await expect(this.trainingDaysHeading).toBeVisible();
    await this.goOnButton.click();
    await this.expectGeneratingTrainingPlan();
  }

  private async expectGeneratingTrainingPlan() {
    await expect(this.page.getByText(/thank you for your/i)).toBeVisible();
    await expect(
      this.page.getByText(/generating training plan/i),
    ).toBeVisible();
  }

  /**
   * Gets the stored season phase data from the user-workout-storage.
   * The final season phase is stored in workoutData.seasonPhase in userWorkoutStore,
   * not in the anamnesisStore (which only holds temporary form state).
   */
  async getStoredSeasonPhase(): Promise<{
    type: string | null;
    endDate: string | null;
    numOfWeeks?: number;
  } | null> {
    return await this.page.evaluate(() => {
      const workoutStorage = localStorage.getItem("user-workout-storage");
      if (!workoutStorage) return null;

      const parsed = JSON.parse(workoutStorage);
      // Zustand persist middleware stores state in a 'state' property
      const state = parsed?.state;
      if (!state) return null;

      return state.workoutData?.seasonPhase ?? null;
    });
  }

  /**
   * Debug helper: Returns all localStorage keys and their values.
   * Useful for understanding what data is actually stored.
   */
  async debugLocalStorage(): Promise<Record<string, unknown>> {
    return await this.page.evaluate(() => {
      const result: Record<string, unknown> = {};
      for (let i = 0; i < localStorage.length; i++) {
        const key = localStorage.key(i);
        if (key) {
          try {
            result[key] = JSON.parse(localStorage.getItem(key) || "null");
          } catch {
            result[key] = localStorage.getItem(key);
          }
        }
      }
      return result;
    });
  }
}
