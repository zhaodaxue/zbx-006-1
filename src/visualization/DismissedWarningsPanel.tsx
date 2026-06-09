import React from "react";
import { X, AlertTriangle, LocateFixed, Eye } from "lucide-react";
import type { WarningItem } from "../data/types";
import { formatWarningText, WARNING_THRESHOLD } from "../aggregation/warnings";

interface DismissedWarningsPanelProps {
  warnings: WarningItem[];
  activeWarning?: WarningItem | null;
  onWarningClick: (warning: WarningItem) => void;
  onRestoreBanner: () => void;
  onClose: () => void;
}

function roadTypeColor(rt: string) {
  if (rt === "主干道") return "text-amber-450 bg-amber-550/10 border-amber-550/30";
  if (rt === "背街") return "text-lamp-warm bg-lamp-warm/10 border-lamp-warm/30";
  return "text-safe-500 bg-safe-500/10 border-safe-500/30";
}

const DismissedWarningsPanel: React.FC<DismissedWarningsPanelProps> = ({
  warnings,
  activeWarning,
  onWarningClick,
  onRestoreBanner,
  onClose,
}) => {
  if (warnings.length === 0) return null;

  function isSame(a: WarningItem | null | undefined, b: WarningItem) {
    if (!a) return false;
    return (
      a.roadType === b.roadType &&
      a.dayOfWeek === b.dayOfWeek &&
      a.hour === b.hour
    );
  }

  return (
    <div className="fixed inset-0 z-50 flex items-start justify-end p-4 md:p-6 pointer-events-none">
      <div
        className="absolute inset-0 bg-night-950/60 backdrop-blur-sm pointer-events-auto animate-fadeIn"
        onClick={onClose}
      />
      <div className="relative w-full max-w-md pointer-events-auto animate-slideInRight">
        <div className="rounded-2xl border border-night-700 bg-night-900/95 backdrop-blur shadow-2xl overflow-hidden">
          <div className="px-5 md:px-6 py-4 border-b border-night-800 flex items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-10 h-10 rounded-xl bg-amber-550/15 text-amber-450 flex items-center justify-center shrink-0">
                <AlertTriangle className="w-5 h-5" />
              </div>
              <div className="min-w-0">
                <h3 className="text-base md:text-lg font-bold text-white">
                  已忽略预警
                </h3>
                <p className="text-xs text-night-500 mt-0.5 truncate">
                  共 {warnings.length} 条，故障阈值 ≥ {WARNING_THRESHOLD} 起 / 小时
                </p>
              </div>
            </div>
            <div className="flex items-center gap-1 shrink-0">
              <button
                onClick={onRestoreBanner}
                className="px-3 py-1.5 rounded-lg text-xs font-medium bg-amber-550/15 hover:bg-amber-550/25 text-amber-450 border border-amber-550/30 transition-colors"
                title="重新显示顶部预警条"
              >
                恢复预警条
              </button>
              <button
                onClick={onClose}
                className="w-8 h-8 rounded-lg bg-night-800/70 hover:bg-night-700 text-night-500 hover:text-white transition-colors flex items-center justify-center"
                aria-label="关闭"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          <div className="p-3 md:p-4 max-h-[70vh] overflow-y-auto space-y-2">
            {warnings.map((w, i) => {
              const active = isSame(activeWarning, w);
              return (
                <button
                  key={`${w.roadType}-${w.dayOfWeek}-${w.hour}-${i}`}
                  onClick={() => onWarningClick(w)}
                  className={`w-full text-left p-3 md:p-4 rounded-xl border transition-all group ${
                    active
                      ? "bg-amber-550/10 border-amber-550/40 shadow-amber-glow"
                      : "bg-night-950/50 border-night-800 hover:border-night-600 hover:bg-night-800/40"
                  }`}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 mb-2 flex-wrap">
                        <span
                          className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium border ${roadTypeColor(
                            w.roadType,
                          )}`}
                        >
                          {w.roadType}
                        </span>
                        <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-bold bg-danger-500/15 text-danger-400 border border-danger-500/30">
                          故障 {w.faultCount} 起
                        </span>
                      </div>
                      <p
                        className={`text-sm font-medium ${
                          active ? "text-lamp-warm" : "text-white/90"
                        }`}
                      >
                        {formatWarningText(w)}
                      </p>
                      <p className="text-xs text-night-500 mt-1.5">
                        点击下钻：自动滚动至对应热力图并框选连续高故障时段
                      </p>
                    </div>
                    <div
                      className={`shrink-0 w-9 h-9 rounded-lg flex items-center justify-center transition-colors ${
                        active
                          ? "bg-amber-550/20 text-amber-450"
                          : "bg-night-800 text-night-500 group-hover:bg-amber-550/15 group-hover:text-amber-450"
                      }`}
                    >
                      <Eye className="w-4 h-4" />
                    </div>
                  </div>
                </button>
              );
            })}
          </div>

          <div className="px-5 md:px-6 py-3 border-t border-night-800 text-xs text-night-500 flex items-center gap-2">
            <LocateFixed className="w-3.5 h-3.5 shrink-0" />
            <p>点击任意预警项即可在对应热力图中自动框选 ≥ 3 小时高故障时段</p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default DismissedWarningsPanel;
