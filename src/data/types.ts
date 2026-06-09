export type RoadType = "主干道" | "背街" | "小区内部";

export interface FaultRecord {
  lampId: string;
  faultTime: Date;
  repairTime: Date;
  roadType: RoadType;
}

export interface RawFaultRecord {
  lampId: string;
  faultTime: string;
  repairTime: string;
  roadType: string;
}

export interface HeatmapCell {
  dayOfWeek: number;
  hour: number;
  roadType: RoadType;
  faultCount: number;
  lampIds: string[];
}

export type HeatmapMatrix = HeatmapCell[][];

export interface RoadTypeMatrices {
  主干道: HeatmapMatrix;
  背街: HeatmapMatrix;
  小区内部: HeatmapMatrix;
}

export interface WarningItem {
  roadType: RoadType;
  dayOfWeek: number;
  hour: number;
  faultCount: number;
}

export interface NightStats {
  totalFaults: number;
  nightFaults: number;
  nightRatio: number;
}

export interface RepairStats {
  avgRepairHours: number;
  overlongCount: number;
  overlongRatio: number;
  totalValidRecords: number;
}

export interface CoreMetrics {
  totalFaults: number;
  nightRatio: number;
  avgRepairHours: number;
  overlongCount: number;
}

export interface SelectionRange {
  startDay: number;
  startHour: number;
  endDay: number;
  endHour: number;
  roadType: RoadType;
}

export interface SelectionResult {
  startDay: number;
  endDay: number;
  startHour: number;
  endHour: number;
  durationHours: number;
  roadType: RoadType;
  lampIds: string[];
  faultCount: number;
}

export interface ParseResult {
  records: FaultRecord[];
  errors: string[];
  preview: RawFaultRecord[];
}

export const WEEKDAY_LABELS: string[] = [
  "周日",
  "周一",
  "周二",
  "周三",
  "周四",
  "周五",
  "周六",
];

export const HOUR_LABELS: string[] = Array.from(
  { length: 24 },
  (_, i) => `${i.toString().padStart(2, "0")}:00`,
);

export const ROAD_TYPES: RoadType[] = ["主干道", "背街", "小区内部"];
