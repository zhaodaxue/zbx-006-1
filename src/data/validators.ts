import type { RawFaultRecord, RoadType } from "./types";

const LAMP_ID_ALIASES = [
  "路灯编号",
  "灯杆编号",
  "lampId",
  "lamp_id",
  "LampID",
  "LampId",
  "lamp",
  "编号",
];

const FAULT_TIME_ALIASES = [
  "故障发生时间",
  "报修时间",
  "faultTime",
  "发生时间",
  "fault_time",
  "FaultTime",
  "故障时间",
  "上报时间",
];

const REPAIR_TIME_ALIASES = [
  "修复时间",
  "完成时间",
  "repairTime",
  "处理时间",
  "repair_time",
  "RepairTime",
  "完工时间",
  "解除时间",
];

const ROAD_TYPE_ALIASES = [
  "路段类型",
  "道路类型",
  "roadType",
  "区域类型",
  "road_type",
  "RoadType",
  "类型",
];

const VALID_ROAD_TYPES: Set<string> = new Set(["主干道", "背街", "小区内部"]);

export interface HeaderMap {
  lampIdKey: string;
  faultTimeKey: string;
  repairTimeKey: string;
  roadTypeKey: string;
}

export function detectHeaders(row: Record<string, unknown>): HeaderMap | null {
  const keys = Object.keys(row);
  const lowerMap = new Map<string, string>();
  keys.forEach((k) => lowerMap.set(k.trim().toLowerCase(), k));

  const findKey = (aliases: string[]): string | undefined => {
    for (const alias of aliases) {
      const lower = alias.toLowerCase();
      if (lowerMap.has(lower)) return lowerMap.get(lower);
      const exact = keys.find((k) => k.trim() === alias);
      if (exact) return exact;
    }
    return undefined;
  };

  const lampIdKey = findKey(LAMP_ID_ALIASES);
  const faultTimeKey = findKey(FAULT_TIME_ALIASES);
  const repairTimeKey = findKey(REPAIR_TIME_ALIASES);
  const roadTypeKey = findKey(ROAD_TYPE_ALIASES);

  if (!lampIdKey || !faultTimeKey || !repairTimeKey || !roadTypeKey) {
    return null;
  }

  return { lampIdKey, faultTimeKey, repairTimeKey, roadTypeKey };
}

export function normalizeRoadType(raw: string): RoadType | null {
  if (!raw) return null;
  const trimmed = raw.trim();
  if (VALID_ROAD_TYPES.has(trimmed)) return trimmed as RoadType;
  const lower = trimmed.toLowerCase();
  if (lower.includes("主干") || lower.includes("main") || lower.includes("大道"))
    return "主干道";
  if (lower.includes("背街") || lower.includes("小巷") || lower.includes("胡同"))
    return "背街";
  if (
    lower.includes("小区") ||
    lower.includes("社区") ||
    lower.includes("内部") ||
    lower.includes("community")
  )
    return "小区内部";
  return null;
}

export function parseDateTime(raw: string): Date | null {
  if (!raw) return null;
  const trimmed = raw.trim();
  if (!trimmed) return null;
  let normalized = trimmed;
  normalized = normalized.replace(/年|月/g, "-").replace(/日/g, " ");
  normalized = normalized.replace(/\//g, "-");
  normalized = normalized.replace(/\./g, "-");
  const d = new Date(normalized);
  if (Number.isNaN(d.getTime())) {
    const cnMatch = trimmed.match(
      /(\d{4})[-/.年](\d{1,2})[-/.月](\d{1,2})[日\s]*(\d{1,2})?[:：时]?(\d{1,2})?[:：分]?(\d{1,2})?/,
    );
    if (cnMatch) {
      const [, y, mo, da, h = "0", mi = "0", se = "0"] = cnMatch;
      const d2 = new Date(
        Number(y),
        Number(mo) - 1,
        Number(da),
        Number(h),
        Number(mi),
        Number(se),
      );
      if (!Number.isNaN(d2.getTime())) return d2;
    }
    return null;
  }
  return d;
}

export function validateRecord(
  raw: RawFaultRecord,
  lineNo: number,
): { record: RawFaultRecord | null; errors: string[] } {
  const errors: string[] = [];
  if (!raw.lampId || !raw.lampId.trim()) {
    errors.push(`第 ${lineNo} 行：路灯编号为空`);
  }
  const ft = parseDateTime(raw.faultTime);
  if (!ft) {
    errors.push(`第 ${lineNo} 行：故障时间格式无法解析 - "${raw.faultTime}"`);
  }
  const rt = parseDateTime(raw.repairTime);
  if (!rt) {
    errors.push(`第 ${lineNo} 行：修复时间格式无法解析 - "${raw.repairTime}"`);
  }
  if (ft && rt && rt.getTime() < ft.getTime()) {
    errors.push(`第 ${lineNo} 行：修复时间早于故障时间`);
  }
  const rtype = normalizeRoadType(raw.roadType);
  if (!rtype) {
    errors.push(
      `第 ${lineNo} 行：路段类型无效 - "${raw.roadType}"（应为：主干道/背街/小区内部）`,
    );
  }
  if (errors.length > 0) return { record: null, errors };
  return { record: raw, errors };
}
