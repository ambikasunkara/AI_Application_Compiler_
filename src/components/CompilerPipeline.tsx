import { Terminal, AlertTriangle, CheckCircle2, Loader2, Sparkles, AlertCircle, RefreshCw } from "lucide-react";
import { PipelineState } from "../types";

interface CompilerPipelineProps {
  pipeline: PipelineState;
}

export default function CompilerPipeline({ pipeline }: CompilerPipelineProps) {
  const stages = [
    {
      id: "intent_extraction",
      num: "1",
      label: "Intent Extraction",
      desc: "Extracts intents, entities, tasks, and handles failure warnings.",
      activeStages: ["intent_extraction"]
    },
    {
      id: "system_design",
      num: "2",
      label: "System Design",
      desc: "Architects pages, entity relations, permitted scopes, flows.",
      activeStages: ["system_design"]
    },
    {
      id: "schema_generation",
      num: "3",
      label: "Schema Generation",
      desc: "Compiles Database schemas, UI wiring, REST gateways, Auth security.",
      activeStages: ["schema_generation"]
    },
    {
      id: "validation",
      num: "4",
      label: "Validation Checking",
      desc: "Ensures UI matches API routes, foreign integrity maps, and entity matching.",
      activeStages: ["validation"]
    },
    {
      id: "repair",
      num: "5",
      label: "Selective Repair",
      desc: "Auto-heals broken properties in isolated layers dynamically.",
      activeStages: ["repair"]
    },
    {
      id: "runtime_simulation",
      num: "6",
      label: "Runtime Simulation",
      desc: "Simulates HTTP routing triggers, DB transaction queries, security hooks.",
      activeStages: ["runtime_simulation"]
    }
  ];

  const getStageStatus = (stageId: string) => {
    const stageIndex = stages.findIndex(s => s.id === stageId);
    let activeIndex = -1;
    
    if (pipeline.stage === "intent_extraction") activeIndex = 0;
    else if (pipeline.stage === "system_design") activeIndex = 1;
    else if (pipeline.stage === "schema_generation") activeIndex = 2;
    else if (pipeline.stage === "validation") activeIndex = 3;
    else if (pipeline.stage === "repair") activeIndex = 4;
    else if (pipeline.stage === "runtime_simulation") activeIndex = 5;
    else if (pipeline.stage === "completed") activeIndex = 6;
    else if (pipeline.stage === "failed") activeIndex = -1;

    if (pipeline.stage === "failed" && activeIndex === -1) {
      return "failed";
    }

    if (activeIndex === -1) return "idle";
    if (activeIndex === stageIndex) return "running";
    if (activeIndex > stageIndex) return "success";
    return "idle";
  };

  return (
    <div id="compiler_pipeline_root" className="space-y-6">
      {/* Visual Pipeline Bar */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-4 relative">
        {stages.map((stg, index) => {
          const status = getStageStatus(stg.id);
          
          return (
            <div 
              key={stg.id}
              className={`p-4 border transition-all duration-300 relative rounded-xl backdrop-blur-sm ${
                status === "running" 
                  ? "bg-violet-950/40 border-violet-500 shadow-lg shadow-violet-500/10" 
                  : status === "success"
                  ? "bg-emerald-950/20 border-emerald-500/50 text-slate-100"
                  : status === "failed"
                  ? "bg-rose-950/20 border-rose-500/50"
                  : "bg-slate-900/40 border-slate-800/80 opacity-60 text-slate-300"
              }`}
            >
              {/* Progress Indicator */}
              <div className="flex items-center justify-between mb-3">
                <span className={`w-6 h-6 flex items-center justify-center font-mono text-[10px] font-bold border rounded-lg ${
                  status === "running"
                    ? "bg-violet-600 text-white border-violet-400 animate-pulse"
                    : status === "success"
                    ? "bg-emerald-600 text-white border-emerald-400"
                    : "bg-slate-800 text-slate-400 border-slate-700"
                }`}>
                  {stg.num}
                </span>

                {status === "running" && (
                  <Loader2 className="w-4 h-4 text-violet-400 animate-spin" />
                )}
                {status === "success" && (
                  <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                )}
                {status === "idle" && (
                  <div className="w-1.5 h-1.5 rounded-full bg-slate-750" />
                )}
              </div>

              <h4 className="text-xs font-bold font-mono tracking-tight text-slate-100">
                {stg.label}
              </h4>
              <p className="text-[10px] text-slate-400 mt-1 font-mono leading-tight">
                {stg.desc}
              </p>
            </div>
          );
        })}
      </div>

      {/* Failure Flag Reports Card */}
      {pipeline.vaguenessWarning && (
        <div id="vague_warning_box" className="p-4 bg-amber-950/25 border border-amber-500/50 rounded-xl flex items-start gap-3">
          <AlertTriangle className="w-5 h-5 text-amber-400 shrink-0 mt-0.5" />
          <div className="font-mono text-slate-200">
            <h4 className="text-xs font-bold uppercase tracking-wider text-amber-300">
              Compiler Abort: Requirement Clarification Needed
            </h4>
            <p className="text-xs mt-1 leading-relaxed text-slate-300">
              {pipeline.vaguenessWarning}
            </p>
          </div>
        </div>
      )}

      {pipeline.conflictReport && pipeline.conflictReport.length > 0 && (
        <div id="conflict_error_box" className="p-4 bg-rose-950/25 border border-rose-500/50 rounded-xl flex items-start gap-3">
          <AlertCircle className="w-5 h-5 text-rose-400 shrink-0 mt-0.5" />
          <div className="font-mono text-slate-200">
            <h4 className="text-xs font-bold uppercase tracking-wider text-rose-300">
              Compiler Block: Design Conflict Warning
            </h4>
            <ul className="list-disc pl-4 space-y-1 mt-1.5 text-xs text-slate-350">
              {pipeline.conflictReport.map((conf, index) => (
                <li key={index}>{conf}</li>
              ))}
            </ul>
          </div>
        </div>
      )}

      {pipeline.assumptionReport && pipeline.assumptionReport.length > 0 && (
        <div id="assumption_warning_box" className="p-4 bg-slate-900 border border-slate-800 rounded-xl flex items-start gap-3">
          <Sparkles className="w-5 h-5 text-violet-400 shrink-0 mt-0.5 animate-pulse" />
          <div className="font-mono text-slate-200">
            <h4 className="text-xs font-bold uppercase tracking-wider text-violet-300">
              Adaptive Synthesis: Assumption Inject Report
            </h4>
            <p className="text-xs text-slate-400 mt-1 leading-relaxed">
              Your prompt left out architecture designations. The AI Compiler synthesized standard SaaS templates:
            </p>
            <ul className="list-disc pl-4 space-y-1 mt-1.5 text-xs text-slate-300">
              {pipeline.assumptionReport.map((item, index) => (
                <li key={index}>{item}</li>
              ))}
            </ul>
          </div>
        </div>
      )}

      {/* Compiler Action Logs Terminal */}
      <div id="terminal_logs_window" className="bg-[#0f172a]/80 border border-slate-800 rounded-xl overflow-hidden shadow-2xl backdrop-blur-md">
        <div className="bg-[#1e293b]/60 border-b border-slate-800 px-4 py-2 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Terminal className="w-4 h-4 text-violet-400 shrink-0" />
            <h4 className="text-xs font-bold font-mono tracking-widest uppercase text-slate-200">
              Application Compiler Terminal Out
            </h4>
          </div>
          <span className="text-[10px] text-slate-400 font-mono uppercase bg-slate-800 px-2 py-0.5 rounded-md border border-slate-750">
            {pipeline.stage.replace("_", " ")}
          </span>
        </div>

        <div className="p-4 bg-slate-950/50 font-mono text-xs text-slate-300 space-y-1.5 pr-2 max-h-[300px] overflow-auto leading-normal">
          {pipeline.logs.length === 0 ? (
            <p className="text-slate-500 italic">Console is idle. Initiate compiling sequence...</p>
          ) : (
            pipeline.logs.map((log, idx) => (
              <div key={idx} className="flex gap-2.5 items-start select-text border-b border-slate-900/40 pb-0.5 last:border-0">
                <span className="text-slate-500 text-[10px] shrink-0 mt-0.5 select-none font-bold">
                  [{new Date().toTimeString().split(' ')[0]}]
                </span>
                <span className={
                  log.includes("[ABORT]") || log.includes("[CRITICAL ERROR]") || log.includes("Error") 
                    ? "text-rose-400 font-semibold" 
                    : log.includes("[WARN]") || log.includes("[CONFLICT]") || log.includes("warning")
                    ? "text-amber-400 font-semibold"
                    : log.includes("[SUCCESS]")
                    ? "text-emerald-400 font-semibold"
                    : "text-slate-300"
                }>
                  {log}
                </span>
              </div>
            ))
          )}
        </div>
      </div>

      {/* Repair Reports Comparison Block */}
      {pipeline.currentArtifact?.repair_report && pipeline.currentArtifact.repair_report.repairsPerformed.length > 0 && (
        <div id="repair_comparisons_grid" className="bg-[#0f172a]/60 border border-slate-800 rounded-xl p-5 space-y-4">
          <div className="flex items-center gap-2 border-b border-slate-800 pb-3">
            <RefreshCw className="w-4 h-4 text-violet-400 animate-spin-slow" />
            <h4 className="text-xs font-bold tracking-wider font-mono text-slate-200 uppercase">
              Repair Report & Before/After Diff Log
            </h4>
          </div>

          <div className="space-y-4">
            {pipeline.currentArtifact.repair_report.repairsPerformed.map((rep, idx) => (
              <div key={idx} className="bg-slate-900/60 rounded-xl p-4 border border-slate-800 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 pb-1.5">
                  <span className="text-[10px] bg-violet-600/30 text-violet-300 border border-violet-500/30 px-2 py-0.5 rounded-md font-mono font-bold">
                    LAYER: {rep.layer.toUpperCase()}
                  </span>
                  <p className="text-[10px] text-slate-400 font-mono italic">
                    Action: {rep.action}
                  </p>
                </div>

                <div className="p-3 bg-rose-950/20 border border-rose-500/30 rounded-lg text-[11px] text-rose-300 font-mono">
                  <span className="font-bold block text-rose-200 text-xs mb-1">Detected Failure:</span>
                  {rep.issue}
                </div>

                {rep.before !== "n/a" && (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs font-mono">
                    <div className="space-y-1.5">
                      <span className="text-[10px] text-slate-400 uppercase font-bold">Broken State (Before):</span>
                      <pre className="p-3 bg-slate-950 border border-slate-800 text-[10px] text-rose-400 overflow-auto max-h-[140px] rounded-lg">
                        {rep.before}
                      </pre>
                    </div>

                    <div className="space-y-1.5">
                      <span className="text-[10px] text-slate-400 uppercase font-bold">Healed State (After):</span>
                      <pre className="p-3 bg-slate-950 border border-slate-800 text-[10px] text-emerald-400 overflow-auto max-h-[140px] rounded-lg font-bold">
                        {rep.after}
                      </pre>
                    </div>
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
