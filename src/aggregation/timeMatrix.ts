import type {
  FaultRecord,
  HeatmapCell,
  HeatmapMatrix,
  RoadType,
  RoadTypeMatrices,
} from "../data/types";
import { ROAD_TYPES } from "../data/types";

function emptyMatrix(roadType: RoadType): HeatmapMatrix {
  const matrix: HeatmapMatrix = [];
  for (let day = 0; day < 7; day++) {
    const row: HeatmapCell[] = [];
    for (let hour = 0; hour < 24; hour++) {
      row.push({
        dayOfWeek: day,
        hour,
        roadType,
        faultCount: 0,
        lampIds: [],
      });
    }
    matrix.push(row);
  }
  return matrix;
}

export function buildEmptyRoadMatrices(): RoadTypeMatrices {
  return {
    主干道: emptyMatrix("主干道"),
    背街: emptyMatrix("背街"),
    小区内部: emptyMatrix("小区内部"),
  };
}

export function aggregateByWeekHour(records: FaultRecord[]): RoadTypeMatrices {
  const matrices = buildEmptyRoadMatrices();

  for (const r of records) {
    const day = r.faultTime.getDay();
    const hour = r.faultTime.getHours();
    const mat = matrices[r.roadType];
    if (mat && mat[day] && mat[day][hour]) {
      mat[day][hour].faultCount += 1;
      mat[day][hour].lampIds.push(r.lampId);
    }
  }

  return matrices;
}

export function findMaxCount(matrices: RoadTypeMatrices): number {
  let max = 0;
  for (const roadType of ROAD_TYPES) {
    const mat = matrices[roadType];
    for (let d = 0; d < 7; d++) {
      for (let h = 0; h < 24; h++) {
        if (mat[d][h].faultCount > max) max = mat[d][h].faultCount;
      }
    }
  }
  return Math.max(max, 1);
}
