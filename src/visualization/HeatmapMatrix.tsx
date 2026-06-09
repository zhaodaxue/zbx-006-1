import React, {
  forwardRef,
  useCallback,
  useEffect,
  useImperativeHandle,
  useMemo,
  useRef,
  useState,
} from "react";
import type {
  HeatmapMatrix,
  RoadType,
  SelectionRange,
  WarningItem,
} from "../data/types";
import { HOUR_LABELS, WEEKDAY_LABELS } from "../data/types";
import { isNightHour } from "../aggregation/nightStats";
import {
  calcSelectionDuration,
  MIN_SELECTION_HOURS,
} from "../aggregation/selection";

interface HeatmapMatrixProps {
  matrix: HeatmapMatrix;
  roadType: RoadType;
  maxCount: number;
  activeSelection: SelectionRange | null;
  activeWarning?: WarningItem | null;
  onSelectionChange: (range: SelectionRange | null) => void;
  onManualSelection?: () => void;
  delayMs?: number;
}

export interface HeatmapMatrixHandle {
  scrollIntoView: () => void;
}

interface CellPos {
  day: number;
  hour: number;
}

function lerpColor(t: number): string {
  const clamped = Math.max(0, Math.min(1, t));
  const stops = [
    { at: 0.0, r: 0x12, g: 0x2a, b: 0x52 },
    { at: 0.25, r: 0x1a, g: 0x43, b: 0x7e },
    { at: 0.5, r: 0xff, g: 0xd1, b: 0x66 },
    { at: 0.8, r: 0xff, g: 0x8c, b: 0x1a },
    { at: 1.0, r: 0xef, g: 0x47, b: 0x6f },
  ];
  let i = 0;
  while (i < stops.length - 2 && clamped > stops[i + 1].at) i++;
  const a = stops[i];
  const b = stops[i + 1];
  const local = (clamped - a.at) / (b.at - a.at || 1);
  const r = Math.round(a.r + (b.r - a.r) * local);
  const g = Math.round(a.g + (b.g - a.g) * local);
  const bl = Math.round(a.b + (b.b - a.b) * local);
  return `rgb(${r}, ${g}, ${bl})`;
}

const CELL_W = 30;
const CELL_H = 28;
const GAP = 2;
const Y_LABEL_W = 56;
const X_LABEL_H = 26;
const PAD = 8;

const HeatmapMatrixComp = forwardRef<HeatmapMatrixHandle, HeatmapMatrixProps>(
  function HeatmapMatrixComp(
    {
      matrix,
      roadType,
      maxCount,
      activeSelection,
      activeWarning,
      onSelectionChange,
      onManualSelection,
      delayMs = 0,
    },
    ref,
  ) {
    const outerRef = useRef<HTMLDivElement>(null);
    const svgRef = useRef<SVGSVGElement>(null);
    const [dragStart, setDragStart] = useState<CellPos | null>(null);
    const [dragCurrent, setDragCurrent] = useState<CellPos | null>(null);
    const [hoverCell, setHoverCell] = useState<CellPos | null>(null);
    const [flashingCell, setFlashingCell] = useState<string | null>(null);

    useImperativeHandle(
      ref,
      () => ({
        scrollIntoView: () => {
          outerRef.current?.scrollIntoView({
            behavior: "smooth",
            block: "center",
          });
        },
      }),
      [],
    );

    const totalW = Y_LABEL_W + PAD * 2 + 24 * (CELL_W + GAP) - GAP;
    const totalH = X_LABEL_H + PAD * 2 + 7 * (CELL_H + GAP) - GAP + 36;

    const cellToXY = useCallback(
      (day: number, hour: number) => ({
        x: Y_LABEL_W + PAD + hour * (CELL_W + GAP),
        y: X_LABEL_H + PAD + day * (CELL_H + GAP),
      }),
      [],
    );

    const clientToCell = useCallback(
      (clientX: number, clientY: number): CellPos | null => {
        const svg = svgRef.current;
        if (!svg) return null;
        const rect = svg.getBoundingClientRect();
        const scaleX = totalW / rect.width;
        const scaleY = totalH / rect.height;
        const px = (clientX - rect.left) * scaleX - (Y_LABEL_W + PAD);
        const py = (clientY - rect.top) * scaleY - (X_LABEL_H + PAD);
        const hour = Math.floor(px / (CELL_W + GAP));
        const day = Math.floor(py / (CELL_H + GAP));
        if (hour < 0 || hour > 23 || day < 0 || day > 6) return null;
        const ix = px - hour * (CELL_W + GAP);
        const iy = py - day * (CELL_H + GAP);
        if (ix > CELL_W || iy > CELL_H) return null;
        return { day, hour };
      },
      [totalW, totalH],
    );

    const normalizeRange = useCallback(
      (a: CellPos, b: CellPos): SelectionRange => {
        const ka = a.day * 24 + a.hour;
        const kb = b.day * 24 + b.hour;
        if (ka <= kb) {
          return {
            startDay: a.day,
            startHour: a.hour,
            endDay: b.day,
            endHour: b.hour,
            roadType,
          };
        }
        return {
          startDay: b.day,
          startHour: b.hour,
          endDay: a.day,
          endHour: a.hour,
          roadType,
        };
      },
      [roadType],
    );

    useEffect(() => {
      if (activeWarning && activeWarning.roadType === roadType) {
        const key = `${activeWarning.dayOfWeek}-${activeWarning.hour}`;
        setFlashingCell(key);
        const t = setTimeout(() => setFlashingCell(null), 2400);
        return () => clearTimeout(t);
      }
    }, [activeWarning, roadType]);

    useEffect(() => {
      if (!dragStart) return;
      const onMove = (e: MouseEvent) => {
        const cell = clientToCell(e.clientX, e.clientY);
        setDragCurrent(cell);
      };
      const onUp = () => {
        if (dragStart && dragCurrent) {
          const range = normalizeRange(dragStart, dragCurrent);
          if (calcSelectionDuration(range) >= MIN_SELECTION_HOURS) {
            onManualSelection?.();
            onSelectionChange(range);
          } else {
            onManualSelection?.();
            onSelectionChange(null);
          }
        } else if (!dragCurrent) {
          onManualSelection?.();
          onSelectionChange(null);
        }
        setDragStart(null);
        setDragCurrent(null);
      };
      window.addEventListener("mousemove", onMove);
      window.addEventListener("mouseup", onUp);
      return () => {
        window.removeEventListener("mousemove", onMove);
        window.removeEventListener("mouseup", onUp);
      };
    }, [
      dragStart,
      dragCurrent,
      clientToCell,
      normalizeRange,
      onSelectionChange,
      onManualSelection,
    ]);

    const displayRange = useMemo<SelectionRange | null>(() => {
      if (dragStart && dragCurrent) return normalizeRange(dragStart, dragCurrent);
      if (activeSelection && activeSelection.roadType === roadType)
        return activeSelection;
      return null;
    }, [dragStart, dragCurrent, activeSelection, normalizeRange, roadType]);

    const rangeInvalid = useMemo(() => {
      if (!dragStart || !dragCurrent) return false;
      const r = normalizeRange(dragStart, dragCurrent);
      return calcSelectionDuration(r) < MIN_SELECTION_HOURS;
    }, [dragStart, dragCurrent, normalizeRange]);

    const isInRange = useCallback(
      (day: number, hour: number) => {
        if (!displayRange) return false;
        const key = day * 24 + hour;
        const s = displayRange.startDay * 24 + displayRange.startHour;
        const e = displayRange.endDay * 24 + displayRange.endHour;
        return key >= s && key <= e;
      },
      [displayRange],
    );

    const isWarningCell = useCallback(
      (day: number, hour: number) => {
        if (!activeWarning) return false;
        if (activeWarning.roadType !== roadType) return false;
        return activeWarning.dayOfWeek === day && activeWarning.hour === hour;
      },
      [activeWarning, roadType],
    );

    const totalFaults = useMemo(() => {
      let s = 0;
      for (let d = 0; d < 7; d++)
        for (let h = 0; h < 24; h++) s += matrix[d][h].faultCount;
      return s;
    }, [matrix]);

    return (
      <div
        ref={outerRef}
        className="relative rounded-2xl bg-night-900/60 backdrop-blur-sm border border-night-700 shadow-card overflow-hidden animate-fadeInUp"
        style={{ animationDelay: `${delayMs}ms` }}
        id={`heatmap-${roadType}`}
      >
        <div className="px-5 md:px-6 py-4 md:py-5 border-b border-night-800 flex items-center justify-between gap-3 flex-wrap">
          <div>
            <h3 className="text-base md:text-lg font-bold text-white flex items-center gap-2">
              <span
                className={`inline-block w-2.5 h-2.5 rounded-full ${
                  roadType === "主干道"
                    ? "bg-amber-550"
                    : roadType === "背街"
                      ? "bg-lamp-warm"
                      : "bg-safe-500"
                }`}
              />
              {roadType} · 星期 × 小时故障热力
            </h3>
            <p className="text-xs text-night-500 mt-1">
              共 {totalFaults} 条工单 · 拖拽框选 ≥{MIN_SELECTION_HOURS} 小时可导出涉及路灯
            </p>
          </div>
          <div className="flex items-center gap-2 text-xs">
            <span className="text-night-500">低</span>
            <div className="flex gap-0.5">
              {[0, 0.2, 0.4, 0.6, 0.8, 1].map((t, i) => (
                <div
                  key={i}
                  className="w-6 h-4 rounded-sm"
                  style={{ backgroundColor: lerpColor(t) }}
                />
              ))}
            </div>
            <span className="text-night-500">高</span>
            <span className="ml-2 px-2 py-0.5 rounded bg-night-800 text-night-500">
              峰值 {maxCount}
            </span>
          </div>
        </div>

        <div className="p-3 md:p-5 overflow-x-auto">
          <svg
            ref={svgRef}
            viewBox={`0 0 ${totalW} ${totalH}`}
            className="w-full min-w-[900px] h-auto select-none touch-none cursor-crosshair"
            onMouseDown={(e) => {
              const cell = clientToCell(e.clientX, e.clientY);
              if (cell) {
                setDragStart(cell);
                setDragCurrent(cell);
              }
            }}
            onMouseMove={(e) => {
              if (!dragStart) {
                const cell = clientToCell(e.clientX, e.clientY);
                setHoverCell(cell);
              }
            }}
            onMouseLeave={() => setHoverCell(null)}
          >
            <defs>
              <pattern
                id={`nightstrip-${roadType}`}
                x="0"
                y="0"
                width="2"
                height="1"
                patternUnits="userSpaceOnUse"
              >
                <rect width="1" height="1" fill="rgba(255,209,102,0.05)" />
              </pattern>
            </defs>

            {HOUR_LABELS.map((label, h) => {
              const { x } = cellToXY(0, h);
              const showLabel = h % 3 === 0;
              return showLabel ? (
                <text
                  key={`hl-${h}`}
                  x={x + CELL_W / 2}
                  y={X_LABEL_H + PAD - 8}
                  fill="#64748b"
                  fontSize="10"
                  textAnchor="middle"
                  className="pointer-events-none"
                >
                  {label.slice(0, 2)}
                </text>
              ) : null;
            })}

            {WEEKDAY_LABELS.map((label, d) => {
              const { y } = cellToXY(d, 0);
              return (
                <text
                  key={`dl-${d}`}
                  x={Y_LABEL_W + PAD - 10}
                  y={y + CELL_H / 2 + 4}
                  fill="#94a3b8"
                  fontSize="11"
                  fontWeight={d === 0 || d === 6 ? 700 : 500}
                  textAnchor="end"
                  className="pointer-events-none"
                >
                  {label}
                </text>
              );
            })}

            {Array.from({ length: 7 }).map((_, d) =>
              Array.from({ length: 24 }).map((__, h) => {
                const cell = matrix[d][h];
                const { x, y } = cellToXY(d, h);
                const intensity = Math.pow(
                  cell.faultCount / Math.max(maxCount, 1),
                  0.72,
                );
                const fill =
                  cell.faultCount === 0 ? "#0e2346" : lerpColor(intensity);
                const isNight = isNightHour(h);
                const inRange = isInRange(d, h);
                const isHover = hoverCell?.day === d && hoverCell?.hour === h;
                const warnCell = isWarningCell(d, h);
                const flashKey = `${d}-${h}`;
                const isFlashing = flashingCell === flashKey;
                return (
                  <g key={`c-${d}-${h}`}>
                    {isNight && (
                      <rect
                        x={x - 1}
                        y={y - 1}
                        width={CELL_W + 2}
                        height={CELL_H + 2}
                        fill={`url(#nightstrip-${roadType})`}
                        rx="2"
                      />
                    )}
                    <rect
                      x={x}
                      y={y}
                      width={CELL_W}
                      height={CELL_H}
                      rx="3"
                      fill={fill}
                      stroke={
                        inRange
                          ? rangeInvalid
                            ? "#ef4444"
                            : "#ffd166"
                          : warnCell
                            ? isFlashing
                              ? "#ffffff"
                              : "#ff8c1a"
                            : isHover
                              ? "#ffffff"
                              : "transparent"
                      }
                      strokeWidth={
                        inRange ? 2 : warnCell ? 2.5 : isHover ? 1.5 : 0
                      }
                      opacity={
                        inRange
                          ? 1
                          : isFlashing
                            ? 1
                            : isHover
                              ? 1
                              : cell.faultCount === 0
                                ? 0.7
                                : 0.95
                      }
                      style={{
                        transition: "opacity 120ms ease",
                        filter: inRange
                          ? !rangeInvalid
                            ? "drop-shadow(0 0 6px rgba(255,209,102,0.5))"
                            : undefined
                          : warnCell
                            ? isFlashing
                              ? "drop-shadow(0 0 10px rgba(255,255,255,0.8))"
                              : "drop-shadow(0 0 6px rgba(255,140,26,0.6))"
                            : undefined,
                        animation: isFlashing
                          ? "warn-pulse 0.5s ease-in-out 3"
                          : undefined,
                      }}
                    />
                    {cell.faultCount > 0 && (
                      <text
                        x={x + CELL_W / 2}
                        y={y + CELL_H / 2 + 4}
                        fontSize={cell.faultCount >= 10 ? "10" : "11"}
                        fontWeight="700"
                        fill={intensity > 0.45 ? "#0b1d3a" : "#ffffff"}
                        textAnchor="middle"
                        className="pointer-events-none"
                      >
                        {cell.faultCount}
                      </text>
                    )}
                  </g>
                );
              }),
            )}

            {displayRange && (() => {
              const s =
                displayRange.startDay * 24 + displayRange.startHour;
              const e = displayRange.endDay * 24 + displayRange.endHour;
              const duration = e - s + 1;
              const invalid =
                rangeInvalid || duration < MIN_SELECTION_HOURS;
              const startDayOff = displayRange.startDay;
              const startHourOff = displayRange.startHour;
              const endDayOff = displayRange.endDay;
              const endHourOff = displayRange.endHour;
              return (
                <g pointerEvents="none">
                  {Array.from({ length: 7 }).map((_, d) =>
                    Array.from({ length: 24 }).map((__, h) => {
                      const key = d * 24 + h;
                      if (key < s || key > e) return null;
                      const { x, y } = cellToXY(d, h);
                      const isEdge =
                        (d === startDayOff && h === startHourOff) ||
                        (d === endDayOff && h === endHourOff);
                      if (!isEdge) return null;
                      return (
                        <rect
                          key={`hl-${d}-${h}`}
                          x={x - 1.5}
                          y={y - 1.5}
                          width={CELL_W + 3}
                          height={CELL_H + 3}
                          rx="4"
                          fill="none"
                          stroke={invalid ? "#ef4444" : "#ffd166"}
                          strokeWidth="2"
                          strokeDasharray={invalid ? "4 3" : undefined}
                          opacity="0.95"
                        />
                      );
                    }),
                  )}
                </g>
              );
            })()}
          </svg>
        </div>

        <div className="px-5 md:px-6 py-3 border-t border-night-800 flex items-center justify-between gap-3 text-xs text-night-500 flex-wrap">
          <div className="flex items-center gap-4">
            <span className="inline-flex items-center gap-1.5">
              <span className="w-3 h-3 rounded-sm bg-lamp-warm/10 border border-lamp-warm/20" />
              底色条纹：夜间窗口（20:00-06:00）
            </span>
            {activeWarning && activeWarning.roadType === roadType && (
              <span className="inline-flex items-center gap-1.5 text-amber-400">
                <span className="w-3 h-3 rounded-sm border-2 border-amber-500 animate-pulse" />
                预警下钻联动高亮
              </span>
            )}
          </div>
          {displayRange && (
            <span
              className={`px-2.5 py-1 rounded-full font-medium ${
                rangeInvalid ||
                calcSelectionDuration(displayRange) < MIN_SELECTION_HOURS
                  ? "bg-danger-500/15 text-danger-400 border border-danger-500/30"
                  : "bg-lamp-warm/15 text-lamp-warm border border-lamp-warm/30"
              }`}
            >
              {rangeInvalid ||
              calcSelectionDuration(displayRange) < MIN_SELECTION_HOURS
                ? `仅 ${calcSelectionDuration(displayRange)} 小时，请框选 ≥${MIN_SELECTION_HOURS} 小时`
                : `已框选 ${calcSelectionDuration(displayRange)} 小时（${WEEKDAY_LABELS[displayRange.startDay]} ${displayRange.startHour.toString().padStart(2, "0")} — ${WEEKDAY_LABELS[displayRange.endDay]} ${(displayRange.endHour + 1).toString().padStart(2, "0")}）`}
            </span>
          )}
        </div>
      </div>
    );
  },
);

export default HeatmapMatrixComp;
