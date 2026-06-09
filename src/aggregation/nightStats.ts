import type { FaultRecord, NightStats } from "../data/types";

const NIGHT_START_HOUR = 20;
const NIGHT_END_HOUR = 6;

export function isNightHour(hour: number): boolean {
  return hour >= NIGHT_START_HOUR || hour < NIGHT_END_HOUR;
}

export function calcNightStats(records: FaultRecord[]): NightStats {
  const totalFaults = records.length;
  if (totalFaults === 0) {
    return { totalFaults: 0, nightFaults: 0, nightRatio: 0 };
  }
  let nightFaults = 0;
  for (const r of records) {
    const hour = r.faultTime.getHours();
    if (isNightHour(hour)) nightFaults++;
  }
  const nightRatio = nightFaults / totalFaults;
  return { totalFaults, nightFaults, nightRatio };
}
