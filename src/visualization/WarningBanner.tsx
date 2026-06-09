import React from "react";
import { AlertTriangle, X } from "lucide-react";
import type { WarningItem } from "../data/types";
import { formatWarningText } from "../aggregation/warnings";

interface WarningBannerProps {
  warnings: WarningItem[];
  onDismiss?: () => void;
}

const WarningBanner: React.FC<WarningBannerProps> = ({ warnings, onDismiss }) => {
  if (warnings.length === 0) return null;

  const marqueeText = warnings.map(formatWarningText).join("    ⚡    ");

  return (
    <div className="w-full relative overflow-hidden bg-amber-alert shadow-amber-glow animate-fadeInUp">
      <div className="absolute inset-0 bg-black/10" />
      <div className="relative">
        <div className="flex items-stretch">
          <div className="px-4 md:px-5 py-3 bg-black/25 flex items-center gap-2 shrink-0">
            <AlertTriangle className="w-5 h-5 md:w-6 md:h-6 text-white animate-pulse-soft" />
            <span className="text-white font-bold text-sm md:text-base tracking-wide whitespace-nowrap">
              高峰故障预警
            </span>
            <span className="px-2 py-0.5 rounded-full bg-white/25 text-white text-xs font-bold">
              {warnings.length} 条
            </span>
          </div>
          <div className="flex-1 overflow-hidden relative">
            <div className="absolute inset-y-0 left-0 w-10 bg-gradient-to-r from-black/20 to-transparent z-10 pointer-events-none" />
            <div className="absolute inset-y-0 right-0 w-10 bg-gradient-to-l from-black/10 to-transparent z-10 pointer-events-none" />
            <div className="py-3 flex items-center whitespace-nowrap animate-alert-scroll">
              <span className="text-white/95 font-medium text-sm md:text-base px-3 tracking-wide">
                {marqueeText}
                <span className="mx-6 text-white/50">◆ ◆ ◆</span>
                {marqueeText}
              </span>
            </div>
          </div>
          {onDismiss && (
            <button
              onClick={onDismiss}
              className="px-3 md:px-4 py-3 bg-black/20 hover:bg-black/35 text-white/90 transition-colors shrink-0"
              aria-label="关闭预警"
            >
              <X className="w-4 h-4 md:w-5 md:h-5" />
            </button>
          )}
        </div>
      </div>
    </div>
  );
};

export default WarningBanner;
