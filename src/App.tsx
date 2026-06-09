import React, { useCallback, useMemo, useRef, useState } from "react";
import {
  Activity,
  Moon,
  Clock,
  AlertOctagon,
  BarChart3,
  Lamp,
  AlertTriangle,
} from "lucide-react";

import CSVUploader from "./visualization/CSVUploader";
import WarningBanner from "./visualization/WarningBanner";
import MetricCard from "./visualization/MetricCard";
import HeatmapMatrixComp, {
  type HeatmapMatrixHandle,
} from "./visualization/HeatmapMatrix";
import SelectionPanel from "./visualization/SelectionPanel";
import DismissedWarningsPanel from "./visualization/DismissedWarningsPanel";

import type {
  FaultRecord,
  RoadTypeMatrices,
  SelectionRange,
  SelectionResult,
  WarningItem,
  RoadType,
} from "./data/types";
import { ROAD_TYPES } from "./data/types";
import { generateSampleRecords } from "./data/sampleData";

import { aggregateByWeekHour, findMaxCount } from "./aggregation/timeMatrix";
import { calcNightStats } from "./aggregation/nightStats";
import {
  calcRepairStats,
  OVERLONG_THRESHOLD_HOURS,
} from "./aggregation/repairTime";
import { detectWarnings } from "./aggregation/warnings";
import {
  filterBySelection,
  findSmartSelection,
} from "./aggregation/selection";

const App: React.FC = () => {
  const [records, setRecords] = useState<FaultRecord[] | null>(null);
  const [warningsDismissed, setWarningsDismissed] = useState(false);
  const [selectionRange, setSelectionRange] = useState<SelectionRange | null>(null);
  const [activeWarning, setActiveWarning] = useState<WarningItem | null>(null);
  const [showDismissedPanel, setShowDismissedPanel] = useState(false);

  const heatmapRefs = useRef<
    Record<RoadType, React.RefObject<HeatmapMatrixHandle>>
  >({
    主干道: React.createRef<HeatmapMatrixHandle>(),
    背街: React.createRef<HeatmapMatrixHandle>(),
    小区内部: React.createRef<HeatmapMatrixHandle>(),
  });

  const handleRecordsLoaded = (r: FaultRecord[]) => {
    setRecords(r);
    setSelectionRange(null);
    setWarningsDismissed(false);
    setActiveWarning(null);
    setShowDismissedPanel(false);
  };

  const handleLoadSample = () => {
    const sample = generateSampleRecords(1500);
    handleRecordsLoaded(sample);
  };

  const matrices: RoadTypeMatrices | null = useMemo(() => {
    if (!records) return null;
    return aggregateByWeekHour(records);
  }, [records]);

  const maxCount = useMemo(() => {
    if (!matrices) return 1;
    return findMaxCount(matrices);
  }, [matrices]);

  const warnings: WarningItem[] = useMemo(() => {
    if (!matrices) return [];
    return detectWarnings(matrices);
  }, [matrices]);

  const metrics = useMemo(() => {
    if (!records) return null;
    const night = calcNightStats(records);
    const repair = calcRepairStats(records);
    return {
      totalFaults: night.totalFaults,
      nightRatio: night.nightRatio,
      nightFaults: night.nightFaults,
      avgRepairHours: repair.avgRepairHours,
      overlongCount: repair.overlongCount,
      overlongRatio: repair.overlongRatio,
      validRecords: repair.totalValidRecords,
    };
  }, [records]);

  const handleWarningClick = useCallback(
    (warning: WarningItem) => {
      if (!matrices) return;
      setActiveWarning(warning);
      const mat = matrices[warning.roadType];
      const smart = findSmartSelection(
        mat,
        warning.roadType,
        warning.dayOfWeek,
        warning.hour,
      );
      if (smart) {
        setSelectionRange(smart);
      } else {
        setSelectionRange(null);
      }
      const ref = heatmapRefs.current[warning.roadType];
      if (ref?.current) {
        setTimeout(() => {
          ref.current?.scrollIntoView();
        }, 60);
      }
    },
    [matrices],
  );

  const handleManualSelection = useCallback(() => {
    setActiveWarning(null);
  }, []);

  const handleRestoreBanner = useCallback(() => {
    setWarningsDismissed(false);
    setShowDismissedPanel(false);
  }, []);

  const handleDismissAll = useCallback(() => {
    setWarningsDismissed(true);
  }, []);

  const selectionResult: SelectionResult | null = useMemo(() => {
    if (!selectionRange || !matrices) return null;
    const mat = matrices[selectionRange.roadType];
    return filterBySelection(mat, selectionRange);
  }, [selectionRange, matrices]);

  const showWarnings = warnings.length > 0 && !warningsDismissed;
  const showDismissedEntry = warnings.length > 0 && warningsDismissed;

  return (
    <div className="relative min-h-screen w-full">
      {showDismissedPanel && warnings.length > 0 && (
        <DismissedWarningsPanel
          warnings={warnings}
          activeWarning={activeWarning}
          onWarningClick={handleWarningClick}
          onRestoreBanner={handleRestoreBanner}
          onClose={() => setShowDismissedPanel(false)}
        />
      )}

      <div className="relative z-10">
        {showWarnings && (
          <WarningBanner
            warnings={warnings}
            activeWarning={activeWarning}
            onWarningClick={handleWarningClick}
            onDismiss={handleDismissAll}
          />
        )}

        <header className="w-full border-b border-night-800/70 backdrop-blur-md bg-night-950/40 sticky top-0 z-20">
          <div className="container py-4 md:py-5 flex items-center justify-between gap-4 flex-wrap">
            <div className="flex items-center gap-3 min-w-0">
              <div className="shrink-0 w-11 h-11 md:w-12 md:h-12 rounded-2xl bg-gradient-to-br from-amber-550 to-amber-450 text-night-950 flex items-center justify-center shadow-glow">
                <Lamp className="w-6 h-6 md:w-7 md:h-7" strokeWidth={2} />
              </div>
              <div className="min-w-0">
                <h1 className="text-lg md:text-xl font-black text-white tracking-tight flex items-center gap-2">
                  路灯养护故障热力分析平台
                  <span className="hidden sm:inline-block px-2 py-0.5 rounded-full bg-night-800 text-lamp-warm text-xs font-medium border border-night-700">
                    班组版
                  </span>
                </h1>
                <p className="text-xs md:text-sm text-night-500 mt-0.5 truncate">
                  夜间窗口分析 · 超长工单识别 · 高亮时段路灯导出
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2 text-xs text-night-500 flex-wrap">
              {showDismissedEntry && (
                <button
                  onClick={() => setShowDismissedPanel(true)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-amber-550/15 hover:bg-amber-550/25 text-amber-450 border border-amber-550/30 transition-all hover:-translate-y-0.5 font-medium"
                  title="查看已忽略的高峰故障预警"
                >
                  <AlertTriangle className="w-3.5 h-3.5" />
                  已忽略预警
                  <span className="ml-0.5 px-1.5 py-0.5 rounded-full bg-amber-550/30 text-amber-400 text-[10px] font-bold">
                    {warnings.length}
                  </span>
                </button>
              )}
              <div className="inline-flex items-center gap-1.5">
                <BarChart3 className="w-4 h-4" />
                <span>
                  {records ? `已加载 ${records.length} 条工单` : "等待上传 CSV"}
                </span>
              </div>
              {records && (
                <button
                  onClick={() => {
                    setRecords(null);
                    setSelectionRange(null);
                    setWarningsDismissed(false);
                    setActiveWarning(null);
                    setShowDismissedPanel(false);
                  }}
                  className="ml-2 px-3 py-1.5 rounded-lg bg-night-800 hover:bg-night-700 text-night-500 hover:text-white transition-colors border border-night-700"
                >
                  重置数据
                </button>
              )}
            </div>
          </div>
        </header>

        <main className="container py-6 md:py-8 space-y-6 md:space-y-8">
          <CSVUploader
            onRecordsLoaded={handleRecordsLoaded}
            onLoadSample={handleLoadSample}
          />

          {records && metrics && matrices && (
            <>
              <section>
                <div className="flex items-center gap-2 mb-4">
                  <Activity className="w-4 h-4 md:w-5 md:h-5 text-lamp-warm" />
                  <h2 className="text-base md:text-lg font-bold text-white">
                    核心运维指标
                  </h2>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                  <MetricCard
                    title="故障工单总数"
                    value={metrics.totalFaults.toLocaleString("zh-CN")}
                    subLabel={`已载入 CSV 工单 ${records.length} 条，含主干道 / 背街 / 小区内部三类路段`}
                    icon={Activity}
                    tone="night"
                    delayMs={0}
                  />
                  <MetricCard
                    title="夜间窗口故障占比"
                    value={`${(metrics.nightRatio * 100).toFixed(1)}%`}
                    subLabel={`20:00 — 次日 06:00 共 ${metrics.nightFaults} 起，占全时段近 ${(metrics.nightRatio * 100).toFixed(0)}%`}
                    icon={Moon}
                    tone="lamp"
                    delayMs={60}
                  />
                  <MetricCard
                    title="平均修复耗时"
                    value={
                      metrics.avgRepairHours >= 1
                        ? `${metrics.avgRepairHours.toFixed(1)} 小时`
                        : `${(metrics.avgRepairHours * 60).toFixed(0)} 分钟`
                    }
                    subLabel={`基于 ${metrics.validRecords} 条时间有效的工单统计，中位数未展示`}
                    icon={Clock}
                    tone="safe"
                    delayMs={120}
                  />
                  <MetricCard
                    title="超长工单数量"
                    value={`${metrics.overlongCount} 单`}
                    subLabel={`修复耗时 > ${OVERLONG_THRESHOLD_HOURS}h，占比 ${(metrics.overlongRatio * 100).toFixed(1)}%，建议跟进原因`}
                    icon={AlertOctagon}
                    tone={metrics.overlongCount > 0 ? "danger" : "amber"}
                    delayMs={180}
                  />
                </div>
              </section>

              <section>
                <div className="flex items-center gap-2 mb-4 flex-wrap justify-between">
                  <div className="flex items-center gap-2">
                    <BarChart3 className="w-4 h-4 md:w-5 md:h-5 text-amber-450" />
                    <h2 className="text-base md:text-lg font-bold text-white">
                      星期 × 小时故障热力矩阵
                    </h2>
                    {activeWarning && (
                      <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-amber-550/15 text-amber-400 text-xs font-medium border border-amber-550/30 animate-pulse-soft">
                        <AlertTriangle className="w-3 h-3" />
                        预警下钻联动中 · 手动拖拽框选可取消
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-night-500">
                    按路段类型分别展示 · 鼠标拖拽框选高亮时段 · 点击顶部预警自动下钻
                  </p>
                </div>
                <div className="grid grid-cols-1 xl:grid-cols-2 gap-5">
                  {ROAD_TYPES.map((roadType, idx) => (
                    <HeatmapMatrixComp
                      key={roadType}
                      ref={heatmapRefs.current[roadType]}
                      matrix={matrices[roadType]}
                      roadType={roadType}
                      maxCount={maxCount}
                      activeSelection={selectionRange}
                      activeWarning={activeWarning}
                      onSelectionChange={setSelectionRange}
                      onManualSelection={handleManualSelection}
                      delayMs={idx * 80}
                    />
                  ))}
                </div>
              </section>

              <section>
                <SelectionPanel
                  result={selectionResult}
                  onClear={() => {
                    setSelectionRange(null);
                    setActiveWarning(null);
                  }}
                />
              </section>
            </>
          )}

          {!records && (
            <section className="rounded-2xl border border-night-700/60 bg-night-900/30 backdrop-blur-sm p-6 md:p-10 text-center">
              <div className="inline-flex w-16 h-16 md:w-20 md:h-20 rounded-3xl bg-night-800/60 text-lamp-warm/80 items-center justify-center mb-4 md:mb-5 shadow-card">
                <Lamp className="w-8 h-8 md:w-10 md:h-10" strokeWidth={1.5} />
              </div>
              <h2 className="text-xl md:text-2xl font-bold text-white mb-2">
                欢迎使用路灯养护故障分析
              </h2>
              <p className="text-sm md:text-base text-night-500 max-w-xl mx-auto leading-relaxed mb-5">
                上传您的 CSV 故障工单数据，或点击上方的「载入示例数据」即可一键体验全功能。
                分析结果包含夜间故障占比、修复效率、超长工单、热力图框选导出等核心模块。
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 max-w-3xl mx-auto text-left">
                {[
                  { t: "夜间窗口占比", d: "20:00 — 06:00 故障分布" },
                  {
                    t: "超长工单识别",
                    d: `> ${OVERLONG_THRESHOLD_HOURS}h 自动标记`,
                  },
                  { t: "高亮时段导出", d: "框选 ≥ 3h 可导路灯编号" },
                ].map((it, i) => (
                  <div
                    key={i}
                    className="rounded-xl border border-night-700/50 bg-night-950/40 p-4"
                  >
                    <p className="text-sm font-bold text-lamp-warm mb-1">
                      {it.t}
                    </p>
                    <p className="text-xs text-night-500 leading-relaxed">
                      {it.d}
                    </p>
                  </div>
                ))}
              </div>
            </section>
          )}
        </main>

        <footer className="container py-6 md:py-8 text-xs text-night-500 flex flex-col sm:flex-row items-center justify-between gap-3">
          <p>© 路灯养护班组分析工具 · 纯前端处理，数据不上传服务器</p>
          <p className="flex items-center gap-2">
            <span className="inline-block w-1.5 h-1.5 rounded-full bg-safe-500 animate-pulse-soft" />
            支持 UTF-8 / GBK 编码 CSV · 表头别名自动识别
          </p>
        </footer>
      </div>
    </div>
  );
};

export default App;
