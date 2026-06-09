import Papa from "papaparse";
import type { FaultRecord, ParseResult, RawFaultRecord } from "./types";
import {
  detectHeaders,
  normalizeRoadType,
  parseDateTime,
  validateRecord,
  type HeaderMap,
} from "./validators";

const MS_PER_HOUR = 3600_000;
const GBK_HINT_BYTES = [0xB1, 0xBE, 0xA3, 0xAC];

function detectGbkLikely(buffer: ArrayBuffer): boolean {
  const bytes = new Uint8Array(buffer.slice(0, Math.min(2048, buffer.byteLength)));
  let nonAscii = 0;
  for (let i = 0; i < bytes.length; i++) {
    if (bytes[i] > 127) nonAscii++;
  }
  if (nonAscii === 0) return false;
  for (let i = 0; i < GBK_HINT_BYTES.length - 1; i++) {
    for (let j = 0; j < bytes.length - 1; j++) {
      if (bytes[j] === GBK_HINT_BYTES[i] && bytes[j + 1] === GBK_HINT_BYTES[i + 1])
        return true;
    }
  }
  return (nonAscii / bytes.length) > 0.12;
}

async function decodeText(file: File): Promise<string> {
  const buffer = await file.arrayBuffer();
  const bytes = new Uint8Array(buffer);
  const utf8Decoder = new TextDecoder("utf-8", { fatal: false });
  const utf8Text = utf8Decoder.decode(bytes);
  if (utf8Text.includes("\uFFFD") && detectGbkLikely(buffer)) {
    try {
      const gbkDecoder = new TextDecoder("gbk", { fatal: false });
      return gbkDecoder.decode(bytes);
    } catch {
      return utf8Text;
    }
  }
  return utf8Text;
}

function mapRow(
  row: Record<string, unknown>,
  headerMap: HeaderMap,
): RawFaultRecord {
  return {
    lampId: String(row[headerMap.lampIdKey] ?? "").trim(),
    faultTime: String(row[headerMap.faultTimeKey] ?? "").trim(),
    repairTime: String(row[headerMap.repairTimeKey] ?? "").trim(),
    roadType: String(row[headerMap.roadTypeKey] ?? "").trim(),
  };
}

export async function parseCSVFile(file: File): Promise<ParseResult> {
  const errors: string[] = [];
  const records: FaultRecord[] = [];
  const preview: RawFaultRecord[] = [];

  if (!file.name.toLowerCase().endsWith(".csv")) {
    errors.push("文件后缀名不是 .csv，请确认文件格式");
    return { records, errors, preview };
  }
  if (file.size === 0) {
    errors.push("CSV 文件为空");
    return { records, errors, preview };
  }

  const text = await decodeText(file);

  return new Promise<ParseResult>((resolve) => {
    let headerMap: HeaderMap | null = null;
    let lineCounter = 1;
    let previewCount = 0;

    Papa.parse<Record<string, unknown>>(text, {
      header: true,
      skipEmptyLines: true,
      transformHeader: (h) => h.trim(),
      step: (results, parser) => {
        lineCounter++;
        const row = results.data as Record<string, unknown>;
        if (!headerMap) {
          headerMap = detectHeaders(row);
          if (!headerMap) {
            parser.abort();
            const headerKeys = results.meta.fields ?? Object.keys(row);
            errors.push(
              `无法识别表头，当前表头为：${headerKeys.join(" / ")}。\n` +
                `需要包含四列：路灯编号、故障发生时间、修复时间、路段类型`,
            );
            return;
          }
        }
        const raw = mapRow(row, headerMap);
        if (previewCount < 5) {
          preview.push(raw);
          previewCount++;
        }
        const { record: validRaw, errors: rowErrors } = validateRecord(
          raw,
          lineCounter,
        );
        if (rowErrors.length > 0) {
          errors.push(...rowErrors);
        }
        if (validRaw) {
          const ft = parseDateTime(validRaw.faultTime)!;
          const rt = parseDateTime(validRaw.repairTime)!;
          const roadType = normalizeRoadType(validRaw.roadType)!;
          records.push({
            lampId: validRaw.lampId.trim(),
            faultTime: ft,
            repairTime: rt,
            roadType,
          });
        }
        if (errors.length > 200) {
          errors.push(`…其他错误已省略（超过 200 条）`);
          parser.abort();
        }
      },
      complete: () => {
        if (records.length === 0 && errors.length === 0 && headerMap) {
          errors.push("CSV 文件中没有有效数据行");
        }
        resolve({ records, errors, preview });
      },
      error: (err) => {
        errors.push(`解析错误：${err.message}`);
        resolve({ records, errors, preview });
      },
    });
  });
}

export function exportLampIdsCSV(
  lampIds: string[],
  filename: string = "高亮时段路灯编号.csv",
): void {
  const header = "路灯编号\n";
  const body = Array.from(new Set(lampIds))
    .sort((a, b) => a.localeCompare(b, "zh-Hans-CN", { numeric: true }))
    .map((id) => `"${id.replace(/"/g, '""')}"`)
    .join("\n");
  const csv = header + body + "\n";
  const BOM = "\uFEFF";
  const blob = new Blob([BOM + csv], {
    type: "text/csv;charset=utf-8;",
  });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export { MS_PER_HOUR };
