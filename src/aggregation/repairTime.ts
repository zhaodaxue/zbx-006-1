import type { FaultRecord, RepairStats } from "../data/types";

const OVERLONG_THRESHOLD_HOURS = 48;
const MS_PER_HOUR = 3600_000;

export function calcRepairStats(records: FaultRecord[]): RepairStats {
  if (records.length === 0) {
    return {
      avgRepairHours: 0,
      overlongCount: 0,
      overlongRatio: 0,
      totalValidRecords: 0,
    };
  }

  let totalHours = 0;
  let validCount = 0;
  let overlongCount = 0;

  for (const r of records) {
    const diffMs = r.repairTime.getTime() - r.faultTime.getTime();
    if (diffMs < 0) continue;
    const hours = diffMs / MS_PER_HOUR;
    totalHours += hours;
    validCount++;
    if (hours > OVERLONG_THRESHOLD_HOURS) overlongCount++;
  }

  const avgRepairHours = validCount > 0 ? totalHours / validCount : 0;
  const overlongRatio = validCount > 0 ? overlongCount / validCount : 0;

  return {
    avgRepairHours,
    overlongCount,
    overlongRatio,
    totalValidRecords: validCount,
  };
}

export { OVERLONG_THRESHOLD_HOURS };
