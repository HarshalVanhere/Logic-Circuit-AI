/**
 * Simulator.tsx
 * -------------
 * Main page of the AI Digital Circuit Simulator.
 * 
 * Layout (three-panel):
 *   Left  — Prompt input + example suggestions + gate legend
 *   Center — SVG circuit diagram (CircuitCanvas) + interactive input toggles
 *   Right — Truth table (TruthTable)
 *
 * State:
 *   - circuit       : the parsed Circuit definition (or null)
 *   - inputValues   : live input state { gateId: 0 | 1 }
 *   - gateValues    : computed output of all gates (from evaluateCircuit)
 *   - truthTable    : full truth table rows
 */

import React, { useState, useCallback, useMemo } from "react";
import { parsePrompt, evaluateCircuit, generateTruthTable, EXAMPLE_PROMPTS } from "../lib/circuitEngine";
import type { Circuit } from "../lib/circuitEngine";
import CircuitCanvas from "../components/CircuitCanvas";
import TruthTable from "../components/TruthTable";

// ─── Gate Type Badge Colors ───────────────────────────────────────────────────

const GATE_COLORS: Record<string, string> = {
  AND:    "bg-blue-500/20 text-blue-300 border-blue-500/30",
  OR:     "bg-violet-500/20 text-violet-300 border-violet-500/30",
  XOR:    "bg-cyan-500/20 text-cyan-300 border-cyan-500/30",
  NOT:    "bg-amber-500/20 text-amber-300 border-amber-500/30",
  NAND:   "bg-red-500/20 text-red-300 border-red-500/30",
  NOR:    "bg-pink-500/20 text-pink-300 border-pink-500/30",
  XNOR:   "bg-teal-500/20 text-teal-300 border-teal-500/30",
};

// ─── Gate Descriptions (tooltip/legend) ──────────────────────────────────────

const GATE_INFO: { type: string; desc: string }[] = [
  { type: "AND",  desc: "OUT = A & B" },
  { type: "OR",   desc: "OUT = A | B" },
  { type: "XOR",  desc: "OUT = A ⊕ B" },
  { type: "NOT",  desc: "OUT = ¬A" },
  { type: "NAND", desc: "OUT = ¬(A & B)" },
  { type: "NOR",  desc: "OUT = ¬(A | B)" },
  { type: "XNOR", desc: "OUT = ¬(A ⊕ B)" },
];

// ─── Component ────────────────────────────────────────────────────────────────

export default function Simulator() {
  const [prompt, setPrompt] = useState("");
  const [circuit, setCircuit] = useState<Circuit | null>(null);
  const [inputValues, setInputValues] = useState<Record<string, number>>({});
  const [error, setError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  // ── Derived State ──
  const gateValues = useMemo(() => {
    if (!circuit) return {};
    return evaluateCircuit(circuit, inputValues);
  }, [circuit, inputValues]);

  const truthTable = useMemo(() => {
    if (!circuit) return [];
    return generateTruthTable(circuit, inputValues);
  }, [circuit, inputValues]);

  // ── Handlers ──

  /** Handle prompt submission */
  const handleGenerate = useCallback((text?: string) => {
    const p = (text ?? prompt).trim();
    if (!p) return;

    setIsLoading(true);
    setError(null);

    // Small timeout for perceived "thinking" feedback
    setTimeout(() => {
      const result = parsePrompt(p);
      if (!result) {
        setError(`Couldn't recognize "${p}". Try "half adder", "AND gate", "XOR gate", etc.`);
        setCircuit(null);
        setInputValues({});
      } else {
        setCircuit(result);
        // Initialize all inputs to 0
        const initInputs: Record<string, number> = {};
        result.inputIds.forEach((id) => { initInputs[id] = 0; });
        setInputValues(initInputs);
        setError(null);
      }
      setIsLoading(false);
    }, 200);
  }, [prompt]);

  /** Toggle an input bit between 0 and 1 */
  const toggleInput = useCallback((id: string) => {
    setInputValues((prev) => ({ ...prev, [id]: prev[id] === 1 ? 0 : 1 }));
  }, []);

  /** Handle Enter key in prompt field */
  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Enter") handleGenerate();
  };

  /** Compute unique gate types used in the circuit (for legend) */
  const usedGateTypes = useMemo(() => {
    if (!circuit) return [];
    const types = new Set(
      circuit.gates
        .filter((g) => g.type !== "INPUT" && g.type !== "OUTPUT")
        .map((g) => g.type)
    );
    return Array.from(types);
  }, [circuit]);

  // ── Render ──

  return (
    <div className="min-h-screen flex flex-col bg-background text-foreground">

      {/* ── Header ── */}
      <header className="border-b border-border/60 px-6 py-4 flex items-center justify-between shrink-0">
        <div className="flex items-center gap-3">
          {/* Logo icon */}
          <div className="w-8 h-8 rounded-lg bg-primary/20 border border-primary/40 flex items-center justify-center">
            <svg viewBox="0 0 24 24" className="w-4 h-4 fill-none stroke-[#00dcff]" strokeWidth={2}>
              <rect x="2" y="9" width="4" height="6" rx="1" />
              <rect x="10" y="6" width="6" height="12" rx="1" />
              <rect x="18" y="9" width="4" height="6" rx="1" />
              <line x1="6" y1="12" x2="10" y2="12" />
              <line x1="16" y1="12" x2="18" y2="12" />
            </svg>
          </div>
          <div>
            <h1 className="text-base font-bold tracking-tight text-foreground">
              AI Digital Circuit Simulator
            </h1>
            <p className="text-xs text-muted-foreground">Type a prompt → Get a circuit</p>
          </div>
        </div>
        <div className="text-xs text-muted-foreground hidden sm:block">
          Logic Gates · Truth Tables · Live Simulation
        </div>
      </header>

      {/* ── Main Layout ── */}
      <div className="flex flex-1 gap-0 overflow-hidden">

        {/* ── LEFT PANEL: Prompt + Legend ── */}
        <aside className="w-64 shrink-0 border-r border-border/60 flex flex-col overflow-y-auto p-4 gap-5">

          {/* Prompt Input */}
          <div>
            <label className="text-xs font-semibold text-muted-foreground uppercase tracking-widest mb-2 block">
              Circuit Prompt
            </label>
            <div className="relative">
              <input
                type="text"
                value={prompt}
                onChange={(e) => setPrompt(e.target.value)}
                onKeyDown={handleKeyDown}
                placeholder="e.g. half adder..."
                className="prompt-input w-full bg-secondary/50 border border-border rounded-lg px-3 py-2.5 text-sm text-foreground placeholder:text-muted-foreground/50 transition-all"
              />
            </div>
            <button
              onClick={() => handleGenerate()}
              disabled={isLoading || !prompt.trim()}
              className="mt-2 w-full py-2 rounded-lg text-sm font-semibold transition-all bg-primary text-primary-foreground hover:opacity-90 active:scale-[0.98] disabled:opacity-40 disabled:cursor-not-allowed"
            >
              {isLoading ? "Generating..." : "Generate Circuit"}
            </button>
          </div>

          {/* Example Prompts */}
          <div>
            <label className="text-xs font-semibold text-muted-foreground uppercase tracking-widest mb-2 block">
              Examples
            </label>
            <div className="flex flex-col gap-1">
              {EXAMPLE_PROMPTS.map((ex) => (
                <button
                  key={ex}
                  onClick={() => { setPrompt(ex); handleGenerate(ex); }}
                  className="text-left px-3 py-1.5 rounded-md text-sm text-muted-foreground hover:text-foreground hover:bg-secondary/60 transition-colors"
                >
                  {ex}
                </button>
              ))}
            </div>
          </div>

          {/* Gate Legend */}
          <div>
            <label className="text-xs font-semibold text-muted-foreground uppercase tracking-widest mb-2 block">
              Gate Reference
            </label>
            <div className="flex flex-col gap-1.5">
              {GATE_INFO.map(({ type, desc }) => (
                <div key={type} className="flex items-center gap-2">
                  <span className={`text-xs font-mono font-bold px-1.5 py-0.5 rounded border ${GATE_COLORS[type] ?? "bg-slate-700/30 text-slate-400 border-slate-600/30"}`}>
                    {type}
                  </span>
                  <span className="text-xs text-muted-foreground font-mono">{desc}</span>
                </div>
              ))}
            </div>
          </div>
        </aside>

        {/* ── CENTER PANEL: Circuit Diagram + Input Controls ── */}
        <main className="flex-1 flex flex-col overflow-hidden">

          {/* Circuit area */}
          <div className="flex-1 overflow-auto p-5 flex flex-col gap-4">

            {/* Error banner */}
            {error && (
              <div className="rounded-lg border border-destructive/40 bg-destructive/10 px-4 py-3 text-sm text-destructive-foreground flex items-start gap-2">
                <svg className="w-4 h-4 mt-0.5 shrink-0 text-destructive" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                  <circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><circle cx="12" cy="16" r="0.5" fill="currentColor"/>
                </svg>
                {error}
              </div>
            )}

            {/* Welcome state */}
            {!circuit && !error && (
              <div className="flex-1 flex items-center justify-center min-h-[300px]">
                <div className="text-center space-y-4 max-w-sm">
                  <div className="w-16 h-16 rounded-2xl bg-primary/10 border border-primary/20 flex items-center justify-center mx-auto">
                    <svg viewBox="0 0 48 48" className="w-8 h-8 fill-none stroke-[#00dcff]" strokeWidth={2.5}>
                      <rect x="4" y="18" width="8" height="12" rx="2"/>
                      <rect x="20" y="12" width="12" height="24" rx="2"/>
                      <rect x="36" y="18" width="8" height="12" rx="2"/>
                      <line x1="12" y1="24" x2="20" y2="24"/>
                      <line x1="32" y1="24" x2="36" y2="24"/>
                    </svg>
                  </div>
                  <div>
                    <h2 className="text-lg font-semibold text-foreground">Start Simulating</h2>
                    <p className="text-sm text-muted-foreground mt-1">
                      Type a circuit prompt on the left and hit Generate, or click one of the examples to begin.
                    </p>
                  </div>
                  <div className="flex flex-wrap gap-2 justify-center text-xs text-muted-foreground">
                    {["Half Adder", "NAND Gate", "XOR Gate", "Full Adder"].map((s) => (
                      <button
                        key={s}
                        onClick={() => { setPrompt(s); handleGenerate(s); }}
                        className="px-3 py-1 rounded-full border border-border hover:border-primary/50 hover:text-primary transition-colors"
                      >
                        {s}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {/* Circuit info + diagram */}
            {circuit && (
              <>
                {/* Header row */}
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <h2 className="text-lg font-bold text-foreground">{circuit.name}</h2>
                    <p className="text-sm text-muted-foreground mt-0.5">{circuit.description}</p>
                  </div>
                  {/* Used gate type badges */}
                  <div className="flex gap-1.5 shrink-0 flex-wrap justify-end">
                    {usedGateTypes.map((t) => (
                      <span key={t} className={`text-xs font-mono font-bold px-2 py-0.5 rounded border ${GATE_COLORS[t] ?? ""}`}>
                        {t}
                      </span>
                    ))}
                  </div>
                </div>

                {/* Diagram card */}
                <div className="rounded-xl border border-border/60 bg-card/60 p-4">
                  <CircuitCanvas circuit={circuit} gateValues={gateValues} />
                </div>

                {/* Input toggles */}
                <div className="rounded-xl border border-border/60 bg-card/40 px-4 py-3">
                  <p className="text-xs font-semibold text-muted-foreground uppercase tracking-widest mb-3">
                    Interactive Inputs — Click to Toggle
                  </p>
                  <div className="flex flex-wrap gap-3">
                    {circuit.inputIds.map((id, idx) => {
                      const isOn = (inputValues[id] ?? 0) === 1;
                      return (
                        <button
                          key={id}
                          onClick={() => toggleInput(id)}
                          className={`flex items-center gap-2.5 px-4 py-2.5 rounded-lg border font-semibold text-sm transition-all active:scale-95 ${
                            isOn ? "input-toggle-on" : "input-toggle-off"
                          }`}
                        >
                          {/* Signal indicator dot */}
                          <span className={`w-2.5 h-2.5 rounded-full transition-all ${isOn ? "bg-[#00dcff] shadow-[0_0_6px_#00dcff]" : "bg-slate-600"}`} />
                          <span>{circuit.inputLabels[idx] ?? id}</span>
                          <span className={`font-mono text-xs px-1.5 py-0.5 rounded ${isOn ? "bg-[#00dcff22] text-[#00dcff]" : "bg-slate-800 text-slate-500"}`}>
                            {isOn ? "1" : "0"}
                          </span>
                        </button>
                      );
                    })}
                  </div>

                  {/* Live output display */}
                  <div className="mt-3 pt-3 border-t border-border/40 flex flex-wrap gap-3">
                    {circuit.outputIds.map((id, idx) => {
                      const val = gateValues[id] ?? 0;
                      return (
                        <div key={id} className="flex items-center gap-2 text-sm">
                          <span className="text-muted-foreground font-mono">{circuit.outputLabels[idx]}:</span>
                          <span className={`font-mono font-bold text-base transition-all ${
                            val === 1 ? "text-[#00dcff] drop-shadow-[0_0_6px_rgba(0,220,255,0.8)]" : "text-slate-500"
                          }`}>
                            {val}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </>
            )}
          </div>
        </main>

        {/* ── RIGHT PANEL: Truth Table ── */}
        <aside className="w-72 shrink-0 border-l border-border/60 overflow-y-auto p-4">
          <label className="text-xs font-semibold text-muted-foreground uppercase tracking-widest mb-3 block">
            Truth Table
          </label>

          {!circuit && (
            <p className="text-sm text-muted-foreground text-center mt-8">
              Generate a circuit to see its truth table here.
            </p>
          )}

          {circuit && (
            <>
              <TruthTable
                inputLabels={circuit.inputLabels}
                outputLabels={circuit.outputLabels}
                rows={truthTable}
              />
              <p className="text-xs text-muted-foreground mt-2 text-center">
                Highlighted row = current input state
              </p>
            </>
          )}
        </aside>
      </div>
    </div>
  );
}
