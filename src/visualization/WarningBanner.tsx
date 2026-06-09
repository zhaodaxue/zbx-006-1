import React, { useEffect, useRef, useState } from "react";
import { AlertTriangle, X, ChevronDown, ChevronUp } from "lucide-react";
import type { WarningItem } from "../data/types";
import { formatWarningText } from "../aggregation/warnings";

interface WarningBannerProps {
  warnings: WarningItem[];
  activeWarning?: WarningItem | null;
  onWarningClick?: (warning: WarningItem) => void;
  onDismiss?: () => void;
}

function warningKey(w: WarningItem): string {
  return `${w.roadType}-${w.dayOfWeek}-${w.hour}`;
}

const WarningBanner: React.FC<WarningBannerProps> = ({
  warnings,
  activeWarning,
  onWarningClick,
  onDismiss,
}) => {
  const [expanded, setExpanded] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);
  const activeKey = activeWarning ? warningKey(activeWarning) : null;

  useEffect(() => {
    if (activeKey && scrollRef.current) {
      const el = scrollRef.current.querySelector<HTMLElement>(
        `[data-wkey="${activeKey}"]`,
      );
      if (el) {
        el.scrollIntoView({
          behavior: "smooth",
          inline: "center",
          block: "nearest",
        });
      }
    }
  }, [activeKey, expanded]);

  if (warnings.length === 0) return null;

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
            <button
              onClick={() => setExpanded((e) => !e)}
              className="ml-1 p-1 rounded-md hover:bg-white/20 text-white transition-colors"
              aria-label={expanded ? "收起预警" : "展开全部预警"}
              title={expanded ? "收起预警" : "展开全部预警"}
            >
              {expanded ? (
                <ChevronUp className="w-4 h-4" />
              ) : (
                <ChevronDown className="w-4 h-4" />
              )}
            </button>
          </div>

          <div className="flex-1 overflow-hidden relative" ref={scrollRef}>
            <div className="absolute inset-y-0 left-0 w-10 bg-gradient-to-r from-black/20 to-transparent z-10 pointer-events-none" />
            <div className="absolute inset-y-0 right-0 w-10 bg-gradient-to-l from-black/10 to-transparent z-10 pointer-events-none" />

            {expanded ? (
              <div className="py-2.5 px-2 max-h-44 overflow-y-auto">
                <div className="flex flex-wrap gap-2">
                  {warnings.map((w) => {
                    const key = warningKey(w);
                    const isActive = key === activeKey;
                    return (
                      <button
                        key={key}
                        data-wkey={key}
                        onClick={() => onWarningClick?.(w)}
                        className={`px-3 py-1.5 rounded-lg text-xs md:text-sm font-medium transition-all whitespace-nowrap border ${
                          isActive
                            ? "bg-white text-night-950 border-white shadow-md scale-[1.02]"
                            : "bg-white/15 text-white/95 border-white/25 hover:bg-white/25 hover:border-white/40"
                        }`}
                      >
                        <span className="font-bold mr-1">●</span>
                        {formatWarningText(w)}
                      </button>
                    );
                  })}
                </div>
              </div>
            ) : (
              <div className="py-3 flex items-center whitespace-nowrap animate-alert-scroll">
                {warnings.map((w, i) => {
                  const key = warningKey(w);
                  const isActive = key === activeKey;
                  return (
                    <React.Fragment key={key}>
                      <button
                        data-wkey={key}
                        onClick={() => onWarningClick?.(w)}
                        className={`inline-block px-3 rounded-md font-medium transition-all border ${
                          isActive
                            ? "bg-white/90 text-night-950 border-white shadow-md"
                            : "bg-transparent text-white/95 border-transparent hover:bg-white/15 hover:border-white/25"
                        }`}
                      >
                        {formatWarningText(w)}
                      </button>
                      {i < warnings.length - 1 && (
                        <span className="mx-3 text-white/50">◆</span>
                      )}
                    </React.Fragment>
                  );
                })}
                <span className="mx-6 text-white/50">◆ ◆ ◆</span>
                {warnings.map((w, i) => {
                  const key = warningKey(w) + "-2";
                  const isActive = key === activeKey;
                  return (
                    <React.Fragment key={key}>
                      <button
                        onClick={() => onWarningClick?.(w)}
                        className={`inline-block px-3 rounded-md font-medium transition-all border ${
                          isActive
                            ? "bg-white/90 text-night-950 border-white shadow-md"
                            : "bg-transparent text-white/95 border-transparent hover:bg-white/15 hover:border-white/25"
                        }`}
                      >
                        {formatWarningText(w)}
                      </button>
                      {i < warnings.length - 1 && (
                        <span className="mx-3 text-white/50">◆</span>
                      )}
                    </React.Fragment>
                  );
                })}
              </div>
            )}
          </div>

          {onDismiss && (
            <button
              onClick={onDismiss}
              className="px-3 md:px-4 py-3 bg-black/20 hover:bg-black/35 text-white/90 transition-colors shrink-0"
              aria-label="关闭预警"
              title="关闭预警（可在右上角「已忽略预警」重新查看）"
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
