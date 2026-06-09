import React from "react";
import type { LucideIcon } from "lucide-react";

interface MetricCardProps {
  title: string;
  value: string;
  subLabel?: string;
  icon: LucideIcon;
  tone: "amber" | "lamp" | "safe" | "danger" | "night";
  delayMs?: number;
}

const toneMap: Record<
  MetricCardProps["tone"],
  { iconBg: string; iconColor: string; valueColor: string; border: string; dot: string }
> = {
  amber: {
    iconBg: "bg-amber-550/15",
    iconColor: "text-amber-450",
    valueColor: "text-amber-450",
    border: "border-amber-550/20",
    dot: "bg-amber-550",
  },
  lamp: {
    iconBg: "bg-lamp-warm/15",
    iconColor: "text-lamp-warm",
    valueColor: "text-lamp-glow",
    border: "border-lamp-warm/20",
    dot: "bg-lamp-warm",
  },
  safe: {
    iconBg: "bg-safe-500/15",
    iconColor: "text-safe-400",
    valueColor: "text-safe-400",
    border: "border-safe-500/20",
    dot: "bg-safe-500",
  },
  danger: {
    iconBg: "bg-danger-500/15",
    iconColor: "text-danger-400",
    valueColor: "text-danger-400",
    border: "border-danger-500/20",
    dot: "bg-danger-500",
  },
  night: {
    iconBg: "bg-night-600/50",
    iconColor: "text-night-500",
    valueColor: "text-white",
    border: "border-night-700",
    dot: "bg-night-500",
  },
};

const MetricCard: React.FC<MetricCardProps> = ({
  title,
  value,
  subLabel,
  icon: Icon,
  tone,
  delayMs = 0,
}) => {
  const t = toneMap[tone];
  return (
    <div
      className={`relative rounded-2xl bg-night-900/60 backdrop-blur-sm border ${t.border} p-5 md:p-6 shadow-card overflow-hidden group hover:shadow-lg hover:-translate-y-0.5 transition-all duration-300 animate-fadeInUp`}
      style={{ animationDelay: `${delayMs}ms` }}
    >
      <div className="absolute -top-16 -right-16 w-40 h-40 rounded-full opacity-[0.08] pointer-events-none blur-2xl transition-opacity group-hover:opacity-15">
        <div className={`w-full h-full rounded-full ${t.iconBg.replace("/15", "")}`} />
      </div>
      <div className="relative flex items-start justify-between gap-3">
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2 mb-3">
            <span className={`w-1.5 h-1.5 rounded-full ${t.dot} animate-pulse-soft`} />
            <h3 className="text-xs md:text-sm font-medium text-night-500 tracking-wide">
              {title}
            </h3>
          </div>
          <div
            className={`text-3xl md:text-4xl font-extrabold tracking-tight leading-none mb-2 ${t.valueColor}`}
          >
            {value}
          </div>
          {subLabel && (
            <p className="text-xs text-night-500 leading-relaxed">{subLabel}</p>
          )}
        </div>
        <div
          className={`shrink-0 w-11 h-11 md:w-12 md:h-12 rounded-xl ${t.iconBg} ${t.iconColor} flex items-center justify-center`}
        >
          <Icon className="w-5 h-5 md:w-6 md:h-6" strokeWidth={1.8} />
        </div>
      </div>
    </div>
  );
};

export default MetricCard;
