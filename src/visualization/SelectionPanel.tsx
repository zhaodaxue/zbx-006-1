import React from "react";
import { Download, X, LocateFixed, MapPin, FileDown } from "lucide-react";
import type { SelectionResult } from "../data/types";
import { formatSelectionLabel, buildSelectionFilename } from "../aggregation/selection";
import { exportLampIdsCSV } from "../data/CSVParser";

interface SelectionPanelProps {
  result: SelectionResult | null;
  onClear: () => void;
}

const SelectionPanel: React.FC<SelectionPanelProps> = ({ result, onClear }) => {
  if (!result) return null;

  const sortedLampIds = [...result.lampIds].sort((a, b) =>
    a.localeCompare(b, "zh-Hans-CN", { numeric: true }),
  );

  const handleExport = () => {
    exportLampIdsCSV(result.lampIds, buildSelectionFilename(result));
  };

  return (
    <div className="w-full rounded-2xl bg-gradient-to-br from-night-900/80 to-night-800/50 backdrop-blur-sm border border-lamp-warm/30 shadow-glow overflow-hidden animate-fadeInUp">
      <div className="px-5 md:px-6 py-4 bg-lamp-warm/5 border-b border-lamp-warm/20 flex items-center justify-between gap-3 flex-wrap">
        <div className="flex items-center gap-3 min-w-0">
          <div className="w-10 h-10 rounded-xl bg-lamp-warm/15 text-lamp-warm flex items-center justify-center shrink-0">
            <LocateFixed className="w-5 h-5" strokeWidth={1.8} />
          </div>
          <div className="min-w-0">
            <h3 className="text-base md:text-lg font-bold text-white flex items-center gap-2">
              <MapPin className="w-4 h-4 text-lamp-warm" />
              {result.roadType} · 高亮时段路灯清单
            </h3>
            <p className="text-xs md:text-sm text-night-500 mt-0.5 truncate">
              {formatSelectionLabel(result)}
            </p>
          </div>
        </div>
        <button
          onClick={onClear}
          className="shrink-0 w-8 h-8 rounded-lg bg-night-800/70 hover:bg-night-700 text-night-500 hover:text-white transition-colors flex items-center justify-center"
          aria-label="取消选中"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      <div className="p-5 md:p-6">
        <div className="grid grid-cols-2 md:grid-cols-3 gap-3 mb-5">
          <div className="rounded-xl bg-night-900/60 border border-night-700 p-4">
            <p className="text-xs text-night-500 mb-1.5">覆盖时长</p>
            <p className="text-2xl font-bold text-white">
              {result.durationHours}
              <span className="text-sm text-night-500 font-normal ml-1">小时</span>
            </p>
          </div>
          <div className="rounded-xl bg-night-900/60 border border-night-700 p-4">
            <p className="text-xs text-night-500 mb-1.5">涉及故障数</p>
            <p className="text-2xl font-bold text-amber-450">
              {result.faultCount}
              <span className="text-sm text-night-500 font-normal ml-1">起</span>
            </p>
          </div>
          <div className="rounded-xl bg-night-900/60 border border-night-700 p-4 col-span-2 md:col-span-1">
            <p className="text-xs text-night-500 mb-1.5">不重复路灯</p>
            <p className="text-2xl font-bold text-lamp-warm">
              {result.lampIds.length}
              <span className="text-sm text-night-500 font-normal ml-1">盏</span>
            </p>
          </div>
        </div>

        <div className="mb-4 flex items-center justify-between gap-3 flex-wrap">
          <p className="text-xs text-night-500">路灯编号列表（按编号排序）</p>
          <button
            onClick={handleExport}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-gradient-to-r from-amber-550 to-amber-450 hover:from-amber-450 hover:to-amber-550 text-night-950 text-sm font-bold transition-all shadow-amber-glow hover:-translate-y-0.5"
          >
            <FileDown className="w-4 h-4" />
            导出 CSV
          </button>
        </div>

        <div className="rounded-xl border border-night-700 bg-night-950/60 overflow-hidden max-h-64 overflow-y-auto">
          <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-6 lg:grid-cols-8 gap-px bg-night-800/60">
            {sortedLampIds.map((id) => (
              <div
                key={id}
                className="bg-night-900/70 hover:bg-night-800 px-3 py-2 text-center text-xs font-mono text-lamp-warm transition-colors"
                title={id}
              >
                {id}
              </div>
            ))}
          </div>
        </div>

        <div className="mt-4 text-xs text-night-500 flex items-start gap-2">
          <Download className="w-3.5 h-3.5 mt-0.5 shrink-0" />
          <p>
            导出的 CSV 文件包含单列「路灯编号」，已自动去重，可直接导入巡检工单系统或派单平台使用。
          </p>
        </div>
      </div>
    </div>
  );
};

export default SelectionPanel;
