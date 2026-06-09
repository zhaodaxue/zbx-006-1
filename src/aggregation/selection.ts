import type {
  HeatmapMatrix,
  SelectionRange,
  SelectionResult,
} from "../data/types";
import { WEEKDAY_LABELS } from "../data/types";

const MIN_SELECTION_HOURS = 3;

function normalizeRange(range: SelectionRange): SelectionRange {
  const startKey = range.startDay * 24 + range.startHour;
  const endKey = range.endDay * 24 + range.endHour;
  if (startKey <= endKey) return range;
  return {
    ...range,
    startDay: range.endDay,
    startHour: range.endHour,
    endDay: range.startDay,
    endHour: range.startHour,
  };
}

export function calcSelectionDuration(range: SelectionRange): number {
  const r = normalizeRange(range);
  const startKey = r.startDay * 24 + r.startHour;
  const endKey = r.endDay * 24 + r.endHour;
  return endKey - startKey + 1;
}

export function isValidSelection(range: SelectionRange): boolean {
  return calcSelectionDuration(range) >= MIN_SELECTION_HOURS;
}

export function filterBySelection(
  matrix: HeatmapMatrix,
  range: SelectionRange,
): SelectionResult | null {
  if (!isValidSelection(range)) return null;
  const r = normalizeRange(range);
  const startKey = r.startDay * 24 + r.startHour;
  const endKey = r.endDay * 24 + r.endHour;

  const lampIds: string[] = [];
  let faultCount = 0;

  for (let d = 0; d < 7; d++) {
    for (let h = 0; h < 24; h++) {
      const key = d * 24 + h;
      if (key >= startKey && key <= endKey) {
        const cell = matrix[d][h];
        faultCount += cell.faultCount;
        lampIds.push(...cell.lampIds);
      }
    }
  }

  const uniqueLampIds = Array.from(new Set(lampIds));

  return {
    startDay: r.startDay,
    endDay: r.endDay,
    startHour: r.startHour,
    endHour: r.endHour,
    durationHours: endKey - startKey + 1,
    roadType: r.roadType,
    lampIds: uniqueLampIds,
    faultCount,
  };
}

export function formatSelectionLabel(result: SelectionResult): string {
  const sh = result.startHour.toString().padStart(2, "0");
  const eh = (result.endHour + 1).toString().padStart(2, "0");
  if (result.startDay === result.endDay) {
    return `${WEEKDAY_LABELS[result.startDay]} ${sh}:00 - ${eh}:00（共 ${result.durationHours} 小时）`;
  }
  return `${WEEKDAY_LABELS[result.startDay]} ${sh}:00 - ${WEEKDAY_LABELS[result.endDay]} ${eh}:00（共 ${result.durationHours} 小时）`;
}

export function buildSelectionFilename(result: SelectionResult): string {
  const sh = result.startHour.toString().padStart(2, "0");
  const eh = result.endHour.toString().padStart(2, "0");
  return `${result.roadType}_${WEEKDAY_LABELS[result.startDay]}${sh}-${WEEKDAY_LABELS[result.endDay]}${eh}_路灯编号.csv`;
}

export { MIN_SELECTION_HOURS };
