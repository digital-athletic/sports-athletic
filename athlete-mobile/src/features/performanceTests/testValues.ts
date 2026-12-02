import {
  type RangeBand,
  type RangeLinePoint,
} from "@/charts/rangeLineChartUtils";
import { type Sport } from "@/features/training/models/UserWorkoutData";
import {
  ageOnDate,
  dateOfAge,
  type ISODateString,
  isISODate,
} from "@/utils/date";
import { type PerformanceTestValue } from "./models/PerformanceTestValue";
import { type SportTest } from "./models/SportTest";
import {
  type AthleteProfile,
  formatRangeNumber,
  referenceRangeFor,
  referenceRangeOnDate,
} from "./referenceRange";
import { rateValue, type ValueStatus } from "./valueStatus";

const DECIMAL_INPUT = /^\d+([.,]\d+)?$/;

/** Parses a decimal with comma or point, null for empty, non numeric, negative or non finite input. */
export function parseTestValue(input: string): number | null {
  const trimmed = input.trim();
  if (!DECIMAL_INPUT.test(trimmed)) return null;

  const value = Number(trimmed.replace(",", "."));
  return Number.isFinite(value) ? value : null;
}

/** A value date is allowed when it is not after today. */
export function isAllowedValueDate(
  date: ISODateString,
  today: ISODateString,
): boolean {
  return isISODate(date) && date <= today;
}

/** Sorts by date descending, the later entry first on a tie. */
export function sortNewestFirst(
  values: PerformanceTestValue[],
): PerformanceTestValue[] {
  // The sort is stable, so reversing first puts the later entry ahead on equal dates.
  return [...values].reverse().sort((a, b) => b.date.localeCompare(a.date));
}

/** The values entered for the test with the code in the sport, in stored order. */
export function valuesOfTest(
  values: PerformanceTestValue[],
  sport: Sport,
  testCode: string,
): PerformanceTestValue[] {
  return values.filter(
    (entry) => entry.sport === sport && entry.testCode === testCode,
  );
}

export type LatestResult = {
  value: PerformanceTestValue;
  /** Null when the test has no range for the athlete on the date of the value. */
  status: ValueStatus | null;
};

/** The newest value rated with the range of its own date, null without values. */
export function latestResult(
  test: SportTest,
  athlete: AthleteProfile,
  values: PerformanceTestValue[],
): LatestResult | null {
  const [latest] = sortNewestFirst(values);
  if (latest === undefined) return null;

  const range = referenceRangeOnDate(test, athlete, latest.date);
  return {
    value: latest,
    status: range ? rateValue(latest.value, range) : null,
  };
}

/** Chart points oldest first. */
export function rangeLinePoints(
  values: PerformanceTestValue[],
): RangeLinePoint[] {
  return sortNewestFirst(values)
    .reverse()
    .map(({ date, value }) => ({ date, value }));
}

/**
 * The reference range of every age between the first and the last value, each starting on the
 * birthday of its age, e.g. a new range on the 13th birthday. Ages without a range get no band.
 */
export function rangeBands(
  test: SportTest,
  athlete: AthleteProfile,
  values: PerformanceTestValue[],
): RangeBand[] {
  if (values.length === 0) return [];

  const dates = values.map(({ date }) => date).sort();
  const first = dates[0];
  const last = dates[dates.length - 1];
  const firstAge = ageOnDate(athlete.birthday, first);
  const lastAge = ageOnDate(athlete.birthday, last);
  if (firstAge === null || lastAge === null) return [];

  const bands: RangeBand[] = [];
  for (let age = firstAge; age <= lastAge; age++) {
    const range = referenceRangeFor(test, { ...athlete, age });
    if (range === null) continue;

    const from = age === firstAge ? first : dateOfAge(athlete.birthday, age);
    const to = age === lastAge ? last : dateOfAge(athlete.birthday, age + 1);
    // Neighbouring ages with the same range share one band, so no seam shows between them.
    const previous = bands[bands.length - 1];
    if (previous?.range === range) previous.to = to;
    else bands.push({ from, to, range });
  }
  return bands;
}

/** A value with its unit in the number format of the language, e.g. "8,1 s" in German. */
export function formatValueWithUnit(
  value: number,
  unit: string,
  language: string,
): string {
  return `${formatRangeNumber(value, language)} ${unit}`;
}
