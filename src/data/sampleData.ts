import type { FaultRecord, RoadType } from "./types";

const ROAD_WEIGHTS: { type: RoadType; weight: number }[] = [
  { type: "主干道", weight: 0.5 },
  { type: "背街", weight: 0.3 },
  { type: "小区内部", weight: 0.2 },
];

function weightedRoadType(rand: number): RoadType {
  let acc = 0;
  for (const r of ROAD_WEIGHTS) {
    acc += r.weight;
    if (rand < acc) return r.type;
  }
  return "主干道";
}

function mulberry32(seed: number): () => number {
  let t = seed >>> 0;
  return function () {
    t = (t + 0x6d2b79f5) >>> 0;
    let x = t;
    x = Math.imul(x ^ (x >>> 15), x | 1);
    x ^= x + Math.imul(x ^ (x >>> 7), x | 61);
    return ((x ^ (x >>> 14)) >>> 0) / 4294967296;
  };
}

function pad2(n: number): string {
  return n.toString().padStart(2, "0");
}

export function generateSampleRecords(count: number = 1200): FaultRecord[] {
  const rand = mulberry32(20250301);
  const records: FaultRecord[] = [];
  const baseDate = new Date(2025, 1, 1);

  const peakWeekday = [1, 2, 3, 4, 5];
  const peakHoursNight = [20, 21, 22, 23, 0, 1, 2, 3, 4, 5];
  const peakHoursRush = [7, 8, 17, 18, 19];

  for (let i = 0; i < count; i++) {
    const dayOffset = Math.floor(rand() * 60);
    const faultDate = new Date(baseDate.getTime() + dayOffset * 86400_000);
    let dayOfWeek = faultDate.getDay();

    if (rand() < 0.72) {
      dayOfWeek = peakWeekday[Math.floor(rand() * peakWeekday.length)];
      const diff = (dayOfWeek - faultDate.getDay() + 7) % 7;
      faultDate.setDate(faultDate.getDate() + diff);
    }

    let hour: number;
    const p = rand();
    if (p < 0.55) {
      hour = peakHoursNight[Math.floor(rand() * peakHoursNight.length)];
    } else if (p < 0.8) {
      hour = peakHoursRush[Math.floor(rand() * peakHoursRush.length)];
    } else {
      hour = Math.floor(rand() * 24);
    }
    const minute = Math.floor(rand() * 60);
    const second = Math.floor(rand() * 60);
    faultDate.setHours(hour, minute, second, 0);

    let repairHours: number;
    const rp = rand();
    if (rp < 0.05) {
      repairHours = 48 + rand() * 72;
    } else if (rp < 0.3) {
      repairHours = 6 + rand() * 18;
    } else {
      repairHours = 0.5 + rand() * 5;
    }
    const repairDate = new Date(
      faultDate.getTime() + Math.round(repairHours * 3600_000),
    );

    const roadType = weightedRoadType(rand());
    const prefixMap: Record<RoadType, string> = {
      主干道: "LD-Z",
      背街: "LD-B",
      小区内部: "LD-X",
    };
    const lampNo = Math.floor(rand() * 600) + 1;
    const lampId = `${prefixMap[roadType]}${pad2(Math.floor(lampNo / 100))}-${pad2(lampNo % 100)}`;

    records.push({
      lampId,
      faultTime: faultDate,
      repairTime: repairDate,
      roadType,
    });
  }

  for (let s = 0; s < 6; s++) {
    const seedDay = 12 + s * 7;
    const d = new Date(2025, 1, seedDay, 21, 0, 0);
    for (let h = 0; h < 5; h++) {
      const hd = new Date(d.getTime() + h * 3600_000);
      for (let n = 0; n < 2 + Math.floor(rand() * 3); n++) {
        records.push({
          lampId: `LD-Z${pad2(s)}-${pad2(h * 3 + n)}`,
          faultTime: new Date(hd.getTime() + Math.floor(rand() * 60) * 60000),
          repairTime: new Date(hd.getTime() + (1 + Math.floor(rand() * 5)) * 3600_000),
          roadType: "主干道",
        });
      }
    }
  }

  return records;
}

export function sampleCSVText(): string {
  const records = generateSampleRecords(60);
  const fmt = (d: Date) =>
    `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())} ${pad2(d.getHours())}:${pad2(d.getMinutes())}:${pad2(d.getSeconds())}`;
  const header = "路灯编号,故障发生时间,修复时间,路段类型";
  const body = records
    .map(
      (r) =>
        `${r.lampId},${fmt(r.faultTime)},${fmt(r.repairTime)},${r.roadType}`,
    )
    .join("\n");
  return `${header}\n${body}\n`;
}
