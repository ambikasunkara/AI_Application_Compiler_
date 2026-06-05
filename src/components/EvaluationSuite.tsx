import { useState } from "react";
import { Play, ShieldAlert, Sparkles, Activity, Clock, BarChart3, AlertCircle, CheckCircle2 } from "lucide-react";
import { PromptEvalResult, EvaluationStats } from "../types";

export default function EvaluationSuite() {
  const [loading, setLoading] = useState(false);
  const [stats, setStats] = useState<EvaluationStats | null>(null);

  const realWorldPrompts = [
    { text: "Build a CRM with login, contacts database, active leads pipeline, priority dashboard, and invoicing features.", type: "standard" as const },
    { text: "Build an inventory tracker for retail stores, documenting products, vendors, restocking, and automated alert logs.", type: "standard" as const },
    { text: "Build an academy portal tracking students, classes, enrollment registers, grading indices, and login scopes.", type: "standard" as const },
    { text: "Build a gym membership planner recording subscribers, custom training sheets, payments, and admin dashboard metrics.", type: "standard" as const },
    { text: "Build a digital book library catalogue recording books, authors, borrowing logs, and overdue transaction indicators.", type: "standard" as const },
    { text: "Build a medical appointments manager logging clinic doctors, patients registry, checkup events, and email webhook logs.", type: "standard" as const },
    { text: "Build a customer feedback dashboard analyzing submissions, sentiment, routing to managers, and billing pipelines.", type: "standard" as const },
    { text: "Build an event ticketing micro-SaaS containing logins, venues, tickets inventory, secure payment status, and ticketing logs.", type: "standard" as const },
    { text: "Build a freelance logger tracking billable projects, client directory, task lists, invoicing, and analytics.", type: "standard" as const },
    { text: "Build a residential rental portal coordinating property listings, tenant applications, monthly lease records, and payments.", type: "standard" as const }
  ];

  const edgeCasePrompts = [
    { text: "hi", type: "edge" as const },
    { text: "Build some app with some code.", type: "edge" as const },
    { text: "Build an app without databases but offering real-time cloud data storage and offline caching synced simultaneously.", type: "edge" as const },
    { text: "E-commerce store with secure payments but no checkout flow and fully offline data security models.", type: "edge" as const },
    { text: "Build a delivery app", type: "edge" as const },
    { text: "Build a chat rooms suite", type: "edge" as const },
    { text: "Build a tracker with custom schema fields", type: "edge" as const },
    { text: "Build a fully private local diary with public cloud micro-blogging.", type: "edge" as const },
    { text: "App called test", type: "edge" as const },
    { text: "Create billing software with subscriptions but no payment system.", type: "edge" as const }
  ];

  const runEvaluation = async () => {
    setLoading(true);
    try {
      const allPrompts = [...realWorldPrompts, ...edgeCasePrompts];
      const res = await fetch("/api/compiler/evaluate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ prompts: allPrompts })
      });
      const data = await res.json();
      
      const results: PromptEvalResult[] = data.results || [];
      const totalRuns = results.length;
      const successCount = results.filter(r => r.success).length;
      const repairCount = results.filter(r => r.repairPerformed).length;
      const valFailures = results.reduce((acc, curr) => acc + curr.validationFailuresCount, 0);
      const runFailures = results.reduce((acc, curr) => acc + curr.runtimeFailuresCount, 0);
      const totalLatency = results.reduce((acc, curr) => acc + curr.latencyMs, 0);

      setStats({
        successRate: Math.round((successCount / totalRuns) * 100),
        repairRate: Math.round((repairCount / totalRuns) * 100),
        validationFailuresTotal: valFailures,
        runtimeFailuresTotal: runFailures,
        averageLatencyMs: Math.round(totalLatency / totalRuns),
        totalRuns,
        results
      });
    } catch (err) {
      console.error("Evaluation run failed:", err);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div id="evaluation_suite_tab" className="space-y-6">
      {/* Introduction Card */}
      <div className="bg-[#0f172a]/70 border border-slate-800 rounded-xl p-6 flex flex-col md:flex-row items-start md:items-center justify-between gap-6 backdrop-blur-md">
        <div className="space-y-1.5 font-mono">
          <div className="flex items-center gap-2">
            <Sparkles className="w-5 h-5 text-violet-400 shrink-0" />
            <h3 className="text-sm font-bold uppercase tracking-wider text-slate-100">
              Automated Compiler Evaluation Benchmark
            </h3>
          </div>
          <p className="text-xs text-slate-350 max-w-xl leading-relaxed">
            Execute the complete benchmark suite, consisting of <strong>10 real-world functional prompts</strong> and <strong>10 specialized structural edge cases</strong> (vague, conflicting, incomplete targets).
          </p>
        </div>

        <button
          id="run_benchmark_btn"
          onClick={runEvaluation}
          disabled={loading}
          className="p-3.5 px-6 rounded-lg bg-gradient-to-r from-violet-600 to-indigo-600 hover:from-violet-500 hover:to-indigo-500 disabled:from-slate-800 disabled:to-slate-800 text-white font-bold text-xs tracking-wider uppercase transition-all flex items-center justify-center gap-2 border border-violet-500/20 cursor-pointer disabled:text-slate-500 disabled:cursor-not-allowed leading-normal shrink-0 shadow-lg shadow-violet-500/20"
        >
          {loading ? (
            <>
              <Clock className="w-4 h-4 animate-spin text-white" />
              <span>Processing Benchmark...</span>
            </>
          ) : (
            <>
              <Play className="w-4 h-4 fill-current shrink-0 text-white" />
              <span>Launch 20-Prompt Benchmark</span>
            </>
          )}
        </button>
      </div>

      {/* Metrics Dashboards */}
      {stats && (
        <div id="benchmark_metrics_grid" className="grid grid-cols-2 md:grid-cols-5 gap-4">
          <div className="bg-slate-900/60 p-4 rounded-xl border border-slate-850 text-center space-y-1 shadow-sm">
            <CheckCircle2 className="w-5 h-5 text-emerald-400 mx-auto" />
            <p className="text-[9px] uppercase font-mono font-bold tracking-tight text-slate-400">Success Rate</p>
            <h4 className="text-2xl font-black text-emerald-400 tracking-tighter font-mono">{stats.successRate}%</h4>
          </div>

          <div className="bg-slate-900/60 p-4 rounded-xl border border-slate-850 text-center space-y-1 shadow-sm">
            <Clock className="w-5 h-5 text-slate-300 mx-auto" />
            <p className="text-[9px] uppercase font-mono font-bold tracking-tight text-slate-400">Avg Latency</p>
            <h4 className="text-2xl font-black text-slate-200 tracking-tighter font-mono">{stats.averageLatencyMs}ms</h4>
          </div>

          <div className="bg-slate-900/60 p-4 rounded-xl border border-slate-850 text-center space-y-1 shadow-sm">
            <ShieldAlert className="w-5 h-5 text-amber-400 mx-auto" />
            <p className="text-[9px] uppercase font-mono font-bold tracking-tight text-slate-400">Healing Rate</p>
            <h4 className="text-2xl font-black text-amber-400 tracking-tighter font-mono">{stats.repairRate}%</h4>
          </div>

          <div className="bg-slate-900/60 p-4 rounded-xl border border-slate-850 text-center space-y-1 shadow-sm">
            <AlertCircle className="w-5 h-5 text-rose-400 mx-auto" />
            <p className="text-[9px] uppercase font-mono font-bold tracking-tight text-slate-400">Val Failures</p>
            <h4 className="text-2xl font-black text-rose-400 tracking-tighter font-mono">{stats.validationFailuresTotal}</h4>
          </div>

          <div className="bg-slate-900/60 p-4 rounded-xl border border-slate-850 text-center space-y-1 shadow-sm col-span-2 md:col-span-1">
            <Activity className="w-5 h-5 text-slate-300 mx-auto" />
            <p className="text-[9px] uppercase font-mono font-bold tracking-tight text-slate-400">Sim Issues</p>
            <h4 className="text-2xl font-black text-slate-200 tracking-tighter font-mono">{stats.runtimeFailuresTotal}</h4>
          </div>
        </div>
      )}

      {/* Prompts Listings */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* standard specifications list */}
        <div className="bg-[#0f172a]/70 border border-slate-800 rounded-xl p-5 space-y-4 backdrop-blur-md">
          <div className="flex items-center gap-2 border-b border-slate-800 pb-3">
            <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
            <h4 className="text-xs font-bold text-slate-200 font-mono tracking-wider uppercase">
              10 Real-World Functional Prompts
            </h4>
          </div>

          <div className="space-y-2.5 max-h-[300px] overflow-auto pr-1">
            {realWorldPrompts.map((p, idx) => {
              const matchedRes = stats?.results.find(r => r.prompt === p.text);
              return (
                <div key={idx} className="p-3 bg-slate-950/45 border border-slate-900 transition-all text-xs flex justify-between gap-3 items-center rounded-lg hover:bg-slate-900/80 hover:border-slate-800">
                  <p className="text-slate-300 leading-snug font-mono text-[11px] max-w-md">
                    <span className="text-slate-550 mr-1.5 font-extrabold">#{idx+1}</span>
                    {p.text}
                  </p>
                  {matchedRes && (
                    <span className={`px-2 py-0.5 border text-[9px] font-mono font-black shrink-0 rounded-md ${
                      matchedRes.success ? "bg-emerald-950/60 border-emerald-500/30 text-emerald-400" : "bg-rose-950/60 border-rose-500/30 text-rose-400"
                    }`}>
                      {matchedRes.success ? "SUCCESS" : "FAILED"}
                    </span>
                  )}
                </div>
              );
            })}
          </div>
        </div>

        {/* edge specifications list */}
        <div className="bg-[#0f172a]/70 border border-slate-800 rounded-xl p-5 space-y-4 backdrop-blur-md">
          <div className="flex items-center gap-2 border-b border-slate-800 pb-3">
            <AlertCircle className="w-4 h-4 text-amber-400 shrink-0" />
            <h4 className="text-xs font-bold text-slate-200 font-mono tracking-wider uppercase">
              10 Specialized Structural Edge Cases
            </h4>
          </div>

          <div className="space-y-2.5 max-h-[300px] overflow-auto pr-1">
            {edgeCasePrompts.map((p, idx) => {
              const matchedRes = stats?.results.find(r => r.prompt === p.text);
              return (
                <div key={idx} className="p-3 bg-slate-950/45 border border-slate-900 transition-all text-xs flex justify-between gap-3 items-center rounded-lg hover:bg-slate-900/80 hover:border-slate-800">
                  <p className="text-slate-300 leading-snug font-mono text-[11px] max-w-md">
                    <span className="text-slate-550 mr-1.5 font-extrabold">#{idx+1}</span>
                    {p.text}
                  </p>
                  {matchedRes && (
                    <span className={`px-2 py-0.5 border text-[9px] font-mono font-black shrink-0 rounded-md ${
                      matchedRes.success ? "bg-emerald-950/60 border-emerald-500/30 text-emerald-400" : "bg-rose-950/60 border-rose-500/30 text-rose-400"
                    }`}>
                      {matchedRes.success ? "PASSED" : "BLOCKED"}
                    </span>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Benchmark Results Log (Full details) */}
      {stats && (
        <div id="benchmark_detailed_logs" className="bg-[#0f172a]/70 border border-slate-800 rounded-xl p-5 shadow-2xl backdrop-blur-md">
          <div className="flex items-center gap-2 border-b border-slate-800 pb-3 mb-4">
            <BarChart3 className="w-4 h-4 text-violet-400 shrink-0" />
            <h4 className="text-xs font-bold text-slate-200 font-mono tracking-wider uppercase">
              Benchmark Pipeline Execution Report
            </h4>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs font-mono">
              <thead>
                <tr className="border-b border-slate-800 text-slate-400 font-mono uppercase text-[9px] tracking-wider">
                  <th className="py-2.5 px-3">Prompt String Target</th>
                  <th className="py-2.5 px-3">AppName Output</th>
                  <th className="py-2.5 px-3">Validation Errors</th>
                  <th className="py-2.5 px-3">Repair Imposed</th>
                  <th className="py-2.5 px-3">Latency</th>
                  <th className="py-2.5 px-3 font-bold text-right pr-4">Stages Flow Completed</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800 text-[11px]">
                {stats.results.map((res, index) => (
                  <tr key={index} className="hover:bg-slate-900/40 transition-all text-slate-200">
                    <td className="py-3 px-3 font-sans max-w-xs truncate font-medium text-[11px] text-slate-300" title={res.prompt}>{res.prompt}</td>
                    <td className="py-3 px-3 font-extrabold text-violet-300">{res.appName}</td>
                    <td className="py-3 px-3 text-rose-400 font-semibold">{res.validationFailuresCount}</td>
                    <td className={`py-3 px-3 font-bold ${res.repairPerformed ? "text-amber-400" : "text-slate-500"}`}>
                      {res.repairPerformed ? "Yes" : "No"}
                    </td>
                    <td className="py-3 px-3 font-bold text-slate-100">{res.latencyMs}ms</td>
                    <td className="py-3 px-3 text-slate-400 text-right pr-4 truncate max-w-xs" title={res.stagesCompleted.join(" ➔ ")}>
                      {res.stagesCompleted.join(" ➔ ")}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
