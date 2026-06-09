import type { RoadTypeMatrices, WarningItem } from "../data/types";
import { ROAD_TYPES, WEEKDAY_LABELS } from "../data/types";

const WARNING_THRESHOLD = 5;

export function detectWarnings(matrices: RoadTypeMatrices): WarningItem[] {
  const warnings: WarningItem[] = [];
  for (const roadType of ROAD_TYPES) {
    const mat = matrices[roadType];
    for (let d = 0; d < 7; d++) {
      for (let h = 0; h < 24; h++) {
        const cell = mat[d][h];
        if (cell.faultCount >= WARNING_THRESHOLD) {
          warnings.push({
            roadType,
            dayOfWeek: d,
            hour: h,
            faultCount: cell.faultCount,
          });
        }
      }
    }
  }
  warnings.sort((a, b) => b.faultCount - a.faultCount);
  return warnings;
}

export function formatWarningText(w: WarningItem): string {
  const hh = w.hour.toString().padStart(2, "0");
  return `${w.roadType} · ${WEEKDAY_LABELS[w.dayOfWeek]} ${hh}:00-${hh}:59 故障 ${w.faultCount} 起`;
}

export { WARNING_THRESHOLD };
