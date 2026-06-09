import type {
  HeatmapMatrix,
  RoadType,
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

export function findSmartSelection(
  matrix: HeatmapMatrix,
  roadType: RoadType,
  centerDay: number,
  centerHour: number,
  minHours: number = MIN_SELECTION_HOURS,
  maxHours: number = 24,
): SelectionRange | null {
  const centerKey = centerDay * 24 + centerHour;
  if (centerKey < 0 || centerKey > 167) return null;

  const values: number[] = new Array(168).fill(0);
  for (let d = 0; d < 7; d++) {
    for (let h = 0; h < 24; h++) {
      values[d * 24 + h] = matrix[d][h].faultCount;
    }
  }

  const preSum: number[] = new Array(169).fill(0);
  for (let i = 0; i < 168; i++) {
    preSum[i + 1] = preSum[i] + values[i];
  }

  let bestS = -1;
  let bestE = -1;
  let bestSum = -1;
  let bestLen = -1;

  const maxW = Math.min(maxHours, 168);

  for (let s = 0; s <= centerKey; s++) {
    const minEForS = Math.max(centerKey, s + minHours - 1);
    const maxEForS = Math.min(167, s + maxW - 1);
    for (let e = minEForS; e <= maxEForS; e++) {
      const windowLen = e - s + 1;
      if (windowLen < minHours) continue;
      const sum = preSum[e + 1] - preSum[s];
      if (
        sum > bestSum ||
        (sum === bestSum && (bestLen === -1 || windowLen < bestLen))
      ) {
        bestSum = sum;
        bestS = s;
        bestE = e;
        bestLen = windowLen;
      }
    }
  }

  if (bestS < 0 || bestE < 0) return null;

  const startDay = Math.floor(bestS / 24);
  const startHour = bestS % 24;
  const endDay = Math.floor(bestE / 24);
  const endHour = bestE % 24;

  return {
    startDay,
    startHour,
    endDay,
    endHour,
    roadType,
  };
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
