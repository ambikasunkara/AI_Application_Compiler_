import { useState } from "react";
import { Copy, Check, ChevronDown, ChevronRight } from "lucide-react";

interface JsonViewerProps {
  data: any;
  title?: string;
}

export default function JsonViewer({ data, title }: JsonViewerProps) {
  const [copied, setCopied] = useState(false);
  const [collapsed, setCollapsed] = useState<{ [key: string]: boolean }>({});

  const copyToClipboard = () => {
    navigator.clipboard.writeText(JSON.stringify(data, null, 2));
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const toggleCollapse = (key: string) => {
    setCollapsed(prev => ({ ...prev, [key]: !prev[key] }));
  };

  const renderValue = (val: any, path: string = "root", depth: number = 0) => {
    if (val === null) return <span className="text-amber-400 font-mono font-bold">null</span>;
    if (typeof val === "boolean") return <span className="text-pink-400 font-mono font-bold">{val.toString()}</span>;
    if (typeof val === "number") return <span className="text-cyan-400 font-mono font-bold">{val}</span>;
    if (typeof val === "string") return <span className="text-emerald-400 font-mono font-medium">"{val}"</span>;

    const isArray = Array.isArray(val);
    const keys = isArray ? [] : Object.keys(val);
    const isEmpty = isArray ? val.length === 0 : keys.length === 0;

    if (isEmpty) {
      return <span className="text-slate-500 font-mono">{isArray ? "[]" : "{}"}</span>;
    }

    const isCollapsed = collapsed[path];

    if (isCollapsed) {
      return (
        <span 
          onClick={() => toggleCollapse(path)}
          className="cursor-pointer inline-flex items-center text-violet-400 font-mono hover:underline font-bold text-xs"
        >
          <ChevronRight className="w-3.5 h-3.5 mr-0.5 text-violet-500" />
          {isArray ? `[Array(${val.length})]` : `{Object(${keys.length})}`}
        </span>
      );
    }

    return (
      <div className="pl-4 border-l border-slate-800 my-1 font-mono text-xs leading-relaxed">
        <span 
          onClick={() => toggleCollapse(path)} 
          className="cursor-pointer inline-flex items-center text-slate-500 hover:text-slate-300 mr-1"
        >
          <ChevronDown className="w-3.5 h-3.5" />
        </span>
        <span className="text-slate-400">{isArray ? "[" : "{"}</span>
        
        {isArray ? (
          <div className="space-y-1">
            {val.map((item: any, idx: number) => (
              <div key={idx} className="pl-4">
                {renderValue(item, `${path}[${idx}]`, depth + 1)}
                {idx < val.length - 1 && <span className="text-slate-600">,</span>}
              </div>
            ))}
          </div>
        ) : (
          <div className="space-y-1">
            {keys.map((key, idx) => (
              <div key={key} className="pl-4 flex flex-wrap items-start">
                <span className="text-violet-300 font-semibold mr-1">"{key}"</span>
                <span className="text-slate-500 mr-2">:</span>
                <span>
                  {renderValue(val[key], `${path}.${key}`, depth + 1)}
                  {idx < keys.length - 1 && <span className="text-slate-600">,</span>}
                </span>
              </div>
            ))}
          </div>
        )}
        <div className="text-slate-400">{isArray ? "]" : "}"}</div>
      </div>
    );
  };

  return (
    <div id="json_viewer_card" className="bg-[#0f172a]/70 border border-slate-800 rounded-none overflow-hidden shadow-2xl backdrop-blur-md">
      <div className="bg-[#1e293b]/50 border-b border-slate-800 px-4 py-3 flex items-center justify-between">
        <h4 className="text-xs font-bold text-slate-200 font-mono tracking-wider uppercase">
          {title || "Specification Document JSON"}
        </h4>
        <button
          id="copy_json_btn"
          onClick={copyToClipboard}
          className="py-1.5 px-3.5 bg-[#8B5CF6] hover:bg-[#7c3aed] text-white tracking-wide uppercase transition-all flex items-center gap-1.5 text-[10px] font-bold border border-violet-500 rounded-lg cursor-pointer shadow-lg shadow-violet-500/15"
          title="Copy specification document to clipboard"
        >
          {copied ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
          {copied ? "Copied" : "Copy Target"}
        </button>
      </div>

      <div className="p-4 overflow-auto max-h-[500px]">
        {renderValue(data)}
      </div>
    </div>
  );
}
