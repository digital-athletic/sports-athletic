import { daysBetweenISODates, type ISODateString } from "@/utils/date";
import { type ChartPoint } from "./svgChart";

export type RangeLinePoint = {
  date: ISODateString;
  value: number;
};

export type ChartSize = { width: number; height: number };

export type RangeLineGeometry = {
  line: ChartPoint[];
  bands: { x: number; width: number; y: number; height: number }[];
  yTicks: { y: number; value: number }[];
};

type Range = { rangeStart: number; rangeEnd: number };

/** A reference range between two dates, e.g. from a birthday to the date of the last value. */
export type RangeBand = {
  from: ISODateString;
  to: ISODateString;
  range: Range;
};

const Y_TICK_COUNT = 4;
const Y_PADDING_SHARE = 0.1;
// SVG text cannot be measured before it is drawn, so the label width is estimated with a
// character width that is generous for the digits and lower case letters of the system font.
const CHAR_WIDTH_SHARE = 0.6;

/** Lowest and highest value shown. Equal values are widened by 10 percent, and values of 0 show 0 to 1. */
function valueExtent(
  points: RangeLinePoint[],
  bands: RangeBand[],
): { min: number; max: number } {
  const shown = [
    ...points.map(({ value }) => value),
    ...bands.flatMap(({ range }) => [range.rangeStart, range.rangeEnd]),
  ];
  const min = Math.min(...shown);
  const max = Math.max(...shown);
  if (min !== max) return { min, max };
  if (min === 0) return { min: 0, max: 1 };
  return { min: min - Math.abs(min) / 10, max: max + Math.abs(max) / 10 };
}

/** Horizontal positions by date, or by index when all points share one date. */
function xPositions(points: RangeLinePoint[], width: number): number[] {
  if (points.length === 1) return [width / 2];

  const firstDate = points[0].date;
  const spanDays = daysBetweenISODates(
    firstDate,
    points[points.length - 1].date,
  );
  return points.map((point, index) => {
    if (spanDays === 0) return (width * index) / (points.length - 1);
    return (width * daysBetweenISODates(firstDate, point.date)) / spanDays;
  });
}

/**
 * Positions in a chart of the given size for points ordered oldest first and bands between their dates.
 * The y axis covers every value and range bound plus 10 percent, a larger value is higher up.
 */
export function buildRangeLineGeometry(
  points: RangeLinePoint[],
  bands: RangeBand[],
  size: ChartSize,
): RangeLineGeometry {
  if (points.length === 0) return { line: [], bands: [], yTicks: [] };

  const { min, max } = valueExtent(points, bands);
  const padding = (max - min) * Y_PADDING_SHARE;
  const domainMin = min - padding;
  const domainSpan = max + padding - domainMin;
  const toY = (value: number): number =>
    size.height * (1 - (value - domainMin) / domainSpan);

  const xs = xPositions(points, size.width);
  const line = points.map((point, index) => ({
    x: xs[index],
    y: toY(point.value),
  }));

  const firstDate = points[0].date;
  const spanDays = daysBetweenISODates(
    firstDate,
    points[points.length - 1].date,
  );
  const toX = (date: ISODateString): number =>
    (size.width * daysBetweenISODates(firstDate, date)) / spanDays;

  const bandRects = bands.map(({ from, to, range }) => {
    // Points on one date have no time span, so their band covers the whole width.
    const x = spanDays === 0 ? 0 : toX(from);
    const right = spanDays === 0 ? size.width : toX(to);
    const top = toY(Math.max(range.rangeStart, range.rangeEnd));
    const bottom = toY(Math.min(range.rangeStart, range.rangeEnd));
    return { x, width: right - x, y: top, height: bottom - top };
  });

  const yTicks = yTickValues(points, bands).map((value) => ({
    y: toY(value),
    value,
  }));

  return { line, bands: bandRects, yTicks };
}

/** The y tick values from the highest to the lowest, for points that are not empty. */
export function yTickValues(
  points: RangeLinePoint[],
  bands: RangeBand[],
): number[] {
  const { min, max } = valueExtent(points, bands);
  // Counting up from min keeps the lowest tick exactly at min, so it never rounds to "-0".
  return Array.from(
    { length: Y_TICK_COUNT },
    (_, index) =>
      min + ((max - min) * (Y_TICK_COUNT - 1 - index)) / (Y_TICK_COUNT - 1),
  );
}

export function labelColumnWidth(labels: string[], fontSize: number): number {
  const longest = Math.max(...labels.map((label) => label.length));
  return Math.ceil(longest * fontSize * CHAR_WIDTH_SHARE);
}
