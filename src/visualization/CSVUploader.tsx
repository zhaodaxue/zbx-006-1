import React, { useCallback, useRef, useState } from "react";
import { Upload, FileText, AlertTriangle, CheckCircle2, Sparkles } from "lucide-react";
import { parseCSVFile } from "../data/CSVParser";
import type { FaultRecord, RawFaultRecord } from "../data/types";

interface CSVUploaderProps {
  onRecordsLoaded: (records: FaultRecord[]) => void;
  onLoadSample: () => void;
}

const CSVUploader: React.FC<CSVUploaderProps> = ({ onRecordsLoaded, onLoadSample }) => {
  const [isDragging, setIsDragging] = useState(false);
  const [errors, setErrors] = useState<string[]>([]);
  const [preview, setPreview] = useState<RawFaultRecord[]>([]);
  const [success, setSuccess] = useState<{ count: number; fileName: string } | null>(null);
  const [loading, setLoading] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  const handleFile = useCallback(
    async (file: File) => {
      setLoading(true);
      setErrors([]);
      setPreview([]);
      setSuccess(null);
      try {
        const result = await parseCSVFile(file);
        setPreview(result.preview);
        setErrors(result.errors);
        if (result.records.length > 0) {
          setSuccess({ count: result.records.length, fileName: file.name });
          onRecordsLoaded(result.records);
        }
      } catch (e) {
        setErrors([`处理文件时出错：${e instanceof Error ? e.message : String(e)}`]);
      } finally {
        setLoading(false);
      }
    },
    [onRecordsLoaded],
  );

  const onDrop = useCallback(
    (e: React.DragEvent) => {
      e.preventDefault();
      setIsDragging(false);
      const file = e.dataTransfer.files?.[0];
      if (file) handleFile(file);
    },
    [handleFile],
  );

  const onChange = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      const file = e.target.files?.[0];
      if (file) handleFile(file);
      if (inputRef.current) inputRef.current.value = "";
    },
    [handleFile],
  );

  return (
    <section className="w-full animate-fadeInUp">
      <div
        className={`relative rounded-2xl border-2 border-dashed transition-all duration-300 overflow-hidden ${
          isDragging
            ? "border-amber-550 bg-night-800/60 shadow-amber-glow scale-[1.01]"
            : "border-night-600/60 bg-night-900/40 hover:border-night-500 hover:bg-night-800/30"
        }`}
        onDragOver={(e) => {
          e.preventDefault();
          setIsDragging(true);
        }}
        onDragLeave={() => setIsDragging(false)}
        onDrop={onDrop}
      >
        <div className="absolute inset-0 pointer-events-none opacity-20">
          <div className="absolute -top-24 -left-24 w-72 h-72 rounded-full bg-lamp-warm/30 blur-3xl" />
          <div className="absolute -bottom-24 -right-24 w-72 h-72 rounded-full bg-amber-550/20 blur-3xl" />
        </div>
        <div className="relative p-8 md:p-10">
          <div className="flex flex-col md:flex-row items-center gap-6 md:gap-10">
            <div
              className={`shrink-0 w-20 h-20 md:w-24 md:h-24 rounded-2xl flex items-center justify-center transition-all ${
                isDragging
                  ? "bg-amber-550/20 text-amber-450 scale-110"
                  : "bg-night-800 text-lamp-warm"
              }`}
            >
              <Upload className="w-10 h-10 md:w-12 md:h-12" strokeWidth={1.5} />
            </div>
            <div className="flex-1 text-center md:text-left min-w-0">
              <h2 className="text-xl md:text-2xl font-bold text-white mb-2 tracking-tight">
                上传路灯故障工单 CSV
              </h2>
              <p className="text-sm md:text-base text-night-500 leading-relaxed mb-4">
                拖拽文件到此处，或
                <button
                  onClick={() => inputRef.current?.click()}
                  className="mx-1 px-3 py-1 rounded-md bg-night-700 hover:bg-night-600 text-lamp-warm hover:text-lamp-glow transition-colors font-medium"
                >
                  选择文件
                </button>
                。UTF-8 / GBK 编码均可识别。
              </p>
              <div className="flex flex-wrap gap-2 justify-center md:justify-start text-xs">
                <span className="px-2.5 py-1 rounded-full bg-night-800 text-night-500 border border-night-700">
                  表头：路灯编号 · 故障发生时间 · 修复时间 · 路段类型
                </span>
                <button
                  onClick={onLoadSample}
                  className="px-2.5 py-1 rounded-full bg-amber-550/15 text-amber-450 border border-amber-550/30 hover:bg-amber-550/25 transition-colors inline-flex items-center gap-1"
                >
                  <Sparkles className="w-3 h-3" />
                  载入示例数据体验
                </button>
              </div>
            </div>
          </div>

          <input
            ref={inputRef}
            type="file"
            accept=".csv,text/csv"
            onChange={onChange}
            className="hidden"
          />

          {loading && (
            <div className="mt-6 p-4 rounded-xl bg-night-800/60 border border-night-700 text-night-500 text-sm flex items-center gap-3">
              <div className="w-4 h-4 rounded-full border-2 border-lamp-warm border-t-transparent animate-spin" />
              正在解析 CSV…
            </div>
          )}

          {success && (
            <div className="mt-6 p-4 rounded-xl bg-safe-500/10 border border-safe-500/30 flex items-start gap-3">
              <CheckCircle2 className="w-5 h-5 text-safe-500 shrink-0 mt-0.5" />
              <div className="text-sm">
                <p className="text-safe-400 font-semibold">
                  已成功载入 {success.count} 条有效工单 —— {success.fileName}
                </p>
                <p className="text-night-500 mt-1">下方已生成热力分析，请查看。</p>
              </div>
            </div>
          )}

          {errors.length > 0 && (
            <div className="mt-6 p-4 rounded-xl bg-danger-500/10 border border-danger-500/30 flex items-start gap-3">
              <AlertTriangle className="w-5 h-5 text-danger-500 shrink-0 mt-0.5" />
              <div className="flex-1 min-w-0">
                <p className="text-danger-400 font-semibold mb-2">
                  发现 {errors.length} 条校验问题
                </p>
                <ul className="text-sm text-night-500 space-y-1 max-h-40 overflow-y-auto list-disc list-inside">
                  {errors.slice(0, 12).map((e, i) => (
                    <li key={i} className="whitespace-pre-wrap break-all">
                      {e}
                    </li>
                  ))}
                  {errors.length > 12 && <li>…其余错误省略</li>}
                </ul>
              </div>
            </div>
          )}

          {preview.length > 0 && (
            <div className="mt-6">
              <p className="text-xs text-night-500 mb-2 inline-flex items-center gap-1.5">
                <FileText className="w-3.5 h-3.5" />
                数据预览（前 {preview.length} 行，表头已自动映射）
              </p>
              <div className="rounded-xl border border-night-700 overflow-hidden bg-night-950/60">
                <div className="overflow-x-auto">
                  <table className="w-full text-xs">
                    <thead className="bg-night-800/70 text-night-500">
                      <tr>
                        <th className="px-3 py-2 text-left font-medium">路灯编号</th>
                        <th className="px-3 py-2 text-left font-medium">故障发生时间</th>
                        <th className="px-3 py-2 text-left font-medium">修复时间</th>
                        <th className="px-3 py-2 text-left font-medium">路段类型</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-night-800/50 text-night-500">
                      {preview.map((r, i) => (
                        <tr key={i} className="hover:bg-night-800/30">
                          <td className="px-3 py-2 font-mono text-lamp-warm">{r.lampId || "—"}</td>
                          <td className="px-3 py-2 font-mono">{r.faultTime || "—"}</td>
                          <td className="px-3 py-2 font-mono">{r.repairTime || "—"}</td>
                          <td className="px-3 py-2">{r.roadType || "—"}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </section>
  );
};

export default CSVUploader;
