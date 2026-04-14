/**
 * Simulator.tsx
 * -------------
 * Main page of the AI Digital & Analog Circuit Simulator.
 *
 * Handles BOTH:
 *   - Digital circuits (logic gates, adders, latches, mux) → gate diagram + truth table
 *   - Analog circuits (power supplies, amplifiers, filters, oscillators) → schematic + specs panel
 *
 * State:
 *   - result         : PromptResult (digital | analog | unknown)
 *   - inputValues    : live bit-toggle state (digital only)
 *   - gateValues     : computed gate outputs (digital only)
 *   - truthTable     : full truth table (digital only)
 */

import React, { useState, useCallback, useMemo } from "react";
import {
  classifyPrompt,
  evaluateCircuit,
  generateTruthTable,
  DIGITAL_EXAMPLE_PROMPTS,
} from "../lib/circuitEngine";
import type { PromptResult } from "../lib/circuitEngine";
import { ANALOG_EXAMPLE_PROMPTS } from "../lib/analogCircuits";
import CircuitCanvas from "../components/CircuitCanvas";
import TruthTable from "../components/TruthTable";
import AnalogSchematic from "../components/AnalogSchematic";
import CircuitSpecs from "../components/CircuitSpecs";

// ─── Gate reference legend ────────────────────────────────────────────────────

const GATE_COLORS: Record<string, string> = {
  AND:  "bg-blue-500/20 text-blue-300 border-blue-500/30",
  OR:   "bg-violet-500/20 text-violet-300 border-violet-500/30",
  XOR:  "bg-cyan-500/20 text-cyan-300 border-cyan-500/30",
  NOT:  "bg-amber-500/20 text-amber-300 border-amber-500/30",
  NAND: "bg-red-500/20 text-red-300 border-red-500/30",
  NOR:  "bg-pink-500/20 text-pink-300 border-pink-500/30",
  XNOR: "bg-teal-500/20 text-teal-300 border-teal-500/30",
};

const GATE_INFO = [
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
  const [result, setResult] = useState<PromptResult>({ kind: "unknown" });
  const [inputValues, setInputValues] = useState<Record<string, number>>({});
  const [error, setError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [sidebarTab, setSidebarTab] = useState<"digital" | "analog" | "legend">("digital");

  // ── Digital derived state ──
  const gateValues = useMemo(() => {
    if (result.kind !== "digital") return {};
    return evaluateCircuit(result.circuit, inputValues);
  }, [result, inputValues]);

  const truthTable = useMemo(() => {
    if (result.kind !== "digital") return [];
    return generateTruthTable(result.circuit, inputValues);
  }, [result, inputValues]);

  const usedGateTypes = useMemo(() => {
    if (result.kind !== "digital") return [];
    const types = new Set(result.circuit.gates.filter((g) => g.type !== "INPUT" && g.type !== "OUTPUT").map((g) => g.type));
    return Array.from(types);
  }, [result]);

  // ── Handlers ──

  const handleGenerate = useCallback((text?: string) => {
    const p = (text ?? prompt).trim();
    if (!p) return;
    setIsLoading(true);
    setError(null);

    setTimeout(() => {
      const r = classifyPrompt(p);
      if (r.kind === "unknown") {
        setError(`Couldn't recognize "${p}". Try prompts like "half adder", "bridge rectifier", "5V power supply", "audio amplifier", "555 timer", etc.`);
        setResult({ kind: "unknown" });
        setInputValues({});
      } else {
        setResult(r);
        if (r.kind === "digital") {
          const initInputs: Record<string, number> = {};
          r.circuit.inputIds.forEach((id) => { initInputs[id] = 0; });
          setInputValues(initInputs);
        }
        setError(null);
      }
      setIsLoading(false);
    }, 180);
  }, [prompt]);

  const toggleInput = useCallback((id: string) => {
    setInputValues((prev) => ({ ...prev, [id]: prev[id] === 1 ? 0 : 1 }));
  }, []);

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Enter") handleGenerate();
  };

  // ── Circuit type badge ──
  const circuitTypeBadge = result.kind === "digital"
    ? <span className="text-xs px-2 py-0.5 rounded-full border border-cyan-500/40 bg-cyan-500/10 text-cyan-300 font-semibold">Digital</span>
    : result.kind === "analog"
    ? <span className="text-xs px-2 py-0.5 rounded-full border border-amber-500/40 bg-amber-500/10 text-amber-300 font-semibold">Analog</span>
    : null;

  // ── Render ──
  return (
    <div className="min-h-screen flex flex-col bg-background text-foreground">

      {/* ── Header ── */}
      <header className="border-b border-border/60 px-6 py-3.5 flex items-center justify-between shrink-0">
        <div className="flex items-center gap-3">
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
            <h1 className="text-base font-bold tracking-tight">AI Circuit Simulator</h1>
            <p className="text-xs text-muted-foreground">Digital & Analog Electronics</p>
          </div>
        </div>
        <div className="hidden sm:flex items-center gap-4 text-xs text-muted-foreground">
          <span>Logic Gates</span>
          <span className="text-border">·</span>
          <span>Power Supplies</span>
          <span className="text-border">·</span>
          <span>Amplifiers</span>
          <span className="text-border">·</span>
          <span>Filters & Oscillators</span>
        </div>
      </header>

      {/* ── Body ── */}
      <div className="flex flex-1 overflow-hidden">

        {/* ── LEFT SIDEBAR ── */}
        <aside className="w-60 shrink-0 border-r border-border/60 flex flex-col overflow-y-auto">
          {/* Prompt */}
          <div className="p-4 border-b border-border/60 flex flex-col gap-2">
            <label className="text-xs font-semibold text-muted-foreground uppercase tracking-widest">
              Circuit Prompt
            </label>
            <input
              type="text"
              value={prompt}
              onChange={(e) => setPrompt(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder="e.g. bridge rectifier..."
              className="prompt-input w-full bg-secondary/50 border border-border rounded-lg px-3 py-2 text-sm text-foreground placeholder:text-muted-foreground/50 transition-all"
            />
            <button
              onClick={() => handleGenerate()}
              disabled={isLoading || !prompt.trim()}
              className="py-1.5 rounded-lg text-sm font-semibold transition-all bg-primary text-primary-foreground hover:opacity-90 active:scale-[0.98] disabled:opacity-40 disabled:cursor-not-allowed"
            >
              {isLoading ? "Analyzing..." : "Generate Circuit"}
            </button>
          </div>

          {/* Category tabs */}
          <div className="flex border-b border-border/60">
            {(["digital", "analog", "legend"] as const).map((tab) => (
              <button
                key={tab}
                onClick={() => setSidebarTab(tab)}
                className={`flex-1 py-1.5 text-xs font-semibold capitalize transition-colors ${
                  sidebarTab === tab
                    ? "border-b-2 border-primary text-primary"
                    : "text-muted-foreground hover:text-foreground"
                }`}
              >
                {tab}
              </button>
            ))}
          </div>

          {/* Sidebar content */}
          <div className="flex-1 overflow-y-auto p-3">

            {/* Digital examples */}
            {sidebarTab === "digital" && (
              <div className="flex flex-col gap-0.5">
                <p className="text-xs text-muted-foreground mb-1 font-semibold uppercase tracking-wider">Logic Circuits</p>
                {DIGITAL_EXAMPLE_PROMPTS.map((ex) => (
                  <button
                    key={ex}
                    onClick={() => { setPrompt(ex); handleGenerate(ex); }}
                    className="text-left px-2.5 py-1.5 rounded-md text-sm text-muted-foreground hover:text-foreground hover:bg-secondary/60 transition-colors"
                  >
                    {ex}
                  </button>
                ))}
              </div>
            )}

            {/* Analog examples */}
            {sidebarTab === "analog" && (
              <div className="flex flex-col gap-0.5">
                <p className="text-xs text-muted-foreground mb-1 font-semibold uppercase tracking-wider">Analog Circuits</p>
                {ANALOG_EXAMPLE_PROMPTS.map((ex) => (
                  <button
                    key={ex}
                    onClick={() => { setPrompt(ex); handleGenerate(ex); }}
                    className="text-left px-2.5 py-1.5 rounded-md text-sm text-muted-foreground hover:text-foreground hover:bg-secondary/60 transition-colors"
                  >
                    {ex}
                  </button>
                ))}
              </div>
            )}

            {/* Gate legend */}
            {sidebarTab === "legend" && (
              <div className="flex flex-col gap-1.5">
                <p className="text-xs text-muted-foreground mb-1 font-semibold uppercase tracking-wider">Gate Reference</p>
                {GATE_INFO.map(({ type, desc }) => (
                  <div key={type} className="flex items-center gap-2">
                    <span className={`text-xs font-mono font-bold px-1.5 py-0.5 rounded border ${GATE_COLORS[type] ?? ""}`}>{type}</span>
                    <span className="text-xs text-muted-foreground font-mono">{desc}</span>
                  </div>
                ))}
                <div className="mt-3 pt-3 border-t border-border/40">
                  <p className="text-xs text-muted-foreground mb-2 font-semibold uppercase tracking-wider">Try These Prompts</p>
                  <div className="flex flex-col gap-0.5 text-xs text-muted-foreground">
                    {["5V power supply", "bridge rectifier", "audio amplifier", "RC low-pass filter", "555 timer oscillator", "half adder", "SR latch"].map((s) => (
                      <button key={s} onClick={() => { setPrompt(s); handleGenerate(s); }}
                        className="text-left px-2 py-1 rounded hover:bg-secondary/40 hover:text-foreground transition-colors">
                        → {s}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            )}
          </div>
        </aside>

        {/* ── CENTER PANEL ── */}
        <main className="flex-1 overflow-auto p-5 flex flex-col gap-4 min-w-0">

          {/* Error */}
          {error && (
            <div className="rounded-lg border border-destructive/40 bg-destructive/10 px-4 py-3 text-sm text-destructive-foreground flex items-start gap-2">
              <svg className="w-4 h-4 mt-0.5 shrink-0 text-destructive" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <circle cx="12" cy="12" r="10" /><line x1="12" y1="8" x2="12" y2="12" /><circle cx="12" cy="16" r="0.5" fill="currentColor" />
              </svg>
              {error}
            </div>
          )}

          {/* Welcome state */}
          {result.kind === "unknown" && !error && (
            <div className="flex-1 flex items-center justify-center min-h-[320px]">
              <div className="text-center space-y-5 max-w-md">
                <div className="w-16 h-16 rounded-2xl bg-primary/10 border border-primary/20 flex items-center justify-center mx-auto">
                  <svg viewBox="0 0 48 48" className="w-8 h-8 fill-none stroke-[#00dcff]" strokeWidth={2.5}>
                    <rect x="4" y="18" width="8" height="12" rx="2" />
                    <rect x="20" y="12" width="12" height="24" rx="2" />
                    <rect x="36" y="18" width="8" height="12" rx="2" />
                    <line x1="12" y1="24" x2="20" y2="24" />
                    <line x1="32" y1="24" x2="36" y2="24" />
                  </svg>
                </div>
                <div>
                  <h2 className="text-lg font-semibold">Simulate Any Electronics Circuit</h2>
                  <p className="text-sm text-muted-foreground mt-1">
                    Enter any electronics prompt — digital logic, power supplies, amplifiers, filters, oscillators, and more.
                  </p>
                </div>
                <div className="grid grid-cols-2 gap-2 text-left">
                  {[
                    { label: "Digital Logic", examples: ["Half Adder", "NAND Gate", "SR Latch"] },
                    { label: "Power",         examples: ["5V Power Supply", "Bridge Rectifier", "Zener Regulator"] },
                    { label: "Amplifiers",    examples: ["BJT Amplifier", "Audio Amplifier", "Inverting Op-Amp"] },
                    { label: "Filters & Osc", examples: ["RC Low-Pass Filter", "555 Timer", "Colpitts Oscillator"] },
                  ].map(({ label, examples }) => (
                    <div key={label} className="rounded-lg border border-border/60 bg-card/40 p-3">
                      <p className="text-xs font-semibold text-muted-foreground mb-2">{label}</p>
                      {examples.map((ex) => (
                        <button key={ex} onClick={() => { setPrompt(ex); handleGenerate(ex); }}
                          className="block w-full text-left text-xs py-0.5 text-muted-foreground hover:text-primary transition-colors">
                          → {ex}
                        </button>
                      ))}
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* ── DIGITAL CIRCUIT ── */}
          {result.kind === "digital" && (
            <>
              <div className="flex items-start justify-between gap-3">
                <div>
                  <div className="flex items-center gap-2">
                    <h2 className="text-lg font-bold">{result.circuit.name}</h2>
                    {circuitTypeBadge}
                  </div>
                  <p className="text-sm text-muted-foreground mt-0.5">{result.circuit.description}</p>
                </div>
                <div className="flex gap-1.5 shrink-0 flex-wrap justify-end">
                  {usedGateTypes.map((t) => (
                    <span key={t} className={`text-xs font-mono font-bold px-2 py-0.5 rounded border ${GATE_COLORS[t] ?? ""}`}>{t}</span>
                  ))}
                </div>
              </div>

              {/* Diagram */}
              <div className="rounded-xl border border-border/60 bg-card/60 p-4">
                <CircuitCanvas circuit={result.circuit} gateValues={gateValues} />
              </div>

              {/* Input toggles */}
              <div className="rounded-xl border border-border/60 bg-card/40 px-4 py-3">
                <p className="text-xs font-semibold text-muted-foreground uppercase tracking-widest mb-3">
                  Interactive Inputs — Click to Toggle
                </p>
                <div className="flex flex-wrap gap-2.5">
                  {result.circuit.inputIds.map((id, idx) => {
                    const isOn = (inputValues[id] ?? 0) === 1;
                    return (
                      <button
                        key={id}
                        onClick={() => toggleInput(id)}
                        className={`flex items-center gap-2 px-4 py-2 rounded-lg border font-semibold text-sm transition-all active:scale-95 ${isOn ? "input-toggle-on" : "input-toggle-off"}`}
                      >
                        <span className={`w-2.5 h-2.5 rounded-full transition-all ${isOn ? "bg-[#00dcff] shadow-[0_0_6px_#00dcff]" : "bg-slate-600"}`} />
                        <span>{result.circuit.inputLabels[idx] ?? id}</span>
                        <span className={`font-mono text-xs px-1.5 py-0.5 rounded ${isOn ? "bg-[#00dcff22] text-[#00dcff]" : "bg-slate-800 text-slate-500"}`}>
                          {isOn ? "1" : "0"}
                        </span>
                      </button>
                    );
                  })}
                </div>
                {/* Live outputs */}
                <div className="mt-3 pt-3 border-t border-border/40 flex flex-wrap gap-3">
                  {result.circuit.outputIds.map((id, idx) => {
                    const val = gateValues[id] ?? 0;
                    return (
                      <div key={id} className="flex items-center gap-2 text-sm">
                        <span className="text-muted-foreground font-mono">{result.circuit.outputLabels[idx]}:</span>
                        <span className={`font-mono font-bold text-base transition-all ${val === 1 ? "text-[#00dcff] drop-shadow-[0_0_6px_rgba(0,220,255,0.8)]" : "text-slate-500"}`}>
                          {val}
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>
            </>
          )}

          {/* ── ANALOG CIRCUIT ── */}
          {result.kind === "analog" && (
            <>
              <div className="flex items-start justify-between gap-3">
                <div>
                  <div className="flex items-center gap-2">
                    <h2 className="text-lg font-bold">{result.circuit.name}</h2>
                    {circuitTypeBadge}
                  </div>
                  <p className="text-sm text-muted-foreground mt-0.5">{result.circuit.description}</p>
                </div>
              </div>

              {/* Schematic */}
              <div className="rounded-xl border border-border/60 bg-[#0c1424] p-4">
                <p className="text-xs font-semibold text-muted-foreground uppercase tracking-widest mb-3">Circuit Schematic</p>
                <AnalogSchematic
                  schematicType={result.circuit.schematicType}
                  params={result.circuit.schematicParams}
                />
              </div>

              {/* Waveform indicator */}
              <WaveformIndicator waveformType={result.circuit.waveformType} />
            </>
          )}
        </main>

        {/* ── RIGHT PANEL ── */}
        <aside className="w-72 shrink-0 border-l border-border/60 overflow-y-auto p-4">

          {/* Digital: truth table */}
          {result.kind === "digital" && (
            <>
              <p className="text-xs font-semibold text-muted-foreground uppercase tracking-widest mb-3">Truth Table</p>
              <TruthTable
                inputLabels={result.circuit.inputLabels}
                outputLabels={result.circuit.outputLabels}
                rows={truthTable}
              />
              <p className="text-xs text-muted-foreground mt-2 text-center">Highlighted = current inputs</p>
            </>
          )}

          {/* Analog: specs */}
          {result.kind === "analog" && (
            <CircuitSpecs circuit={result.circuit} />
          )}

          {/* Empty */}
          {result.kind === "unknown" && (
            <div className="text-center mt-8">
              <p className="text-sm text-muted-foreground">
                Generate a circuit to see its details here.
              </p>
              <p className="text-xs text-muted-foreground/60 mt-2">
                Digital circuits show truth tables.<br />
                Analog circuits show specs and components.
              </p>
            </div>
          )}
        </aside>
      </div>
    </div>
  );
}

// ─── Waveform Indicator ───────────────────────────────────────────────────────

function WaveformIndicator({ waveformType }: { waveformType?: string }) {
  if (!waveformType) return null;

  const configs: Record<string, { label: string; color: string; path: string }> = {
    sine:        { label: "Sine Wave Output",   color: "#00dcff", path: "M 0 20 Q 15 0 30 20 Q 45 40 60 20 Q 75 0 90 20 Q 105 40 120 20" },
    square:      { label: "Square Wave Output", color: "#4ade80", path: "M 0 30 L 0 10 L 30 10 L 30 30 L 60 30 L 60 10 L 90 10 L 90 30 L 120 30" },
    dc:          { label: "Steady DC Output",   color: "#f59e0b", path: "M 0 20 L 120 20" },
    pulsed_dc:   { label: "Pulsed DC",          color: "#f97316", path: "M 0 30 Q 10 30 10 10 L 30 10 Q 30 30 40 30 L 60 30 Q 70 30 70 10 L 90 10 Q 90 30 100 30 L 120 30" },
    ac_to_dc:    { label: "AC → Rectified DC",  color: "#f59e0b", path: "M 0 30 Q 15 5 30 30 Q 45 5 60 30 Q 75 5 90 30 Q 105 5 120 30" },
    half_wave_dc:{ label: "Half-Wave Rectified",color: "#fb923c", path: "M 0 30 L 15 30 Q 30 5 45 30 L 75 30 Q 90 5 105 30 L 120 30" },
  };

  const cfg = configs[waveformType];
  if (!cfg) return null;

  return (
    <div className="rounded-xl border border-border/60 bg-card/40 px-4 py-3">
      <p className="text-xs font-semibold text-muted-foreground uppercase tracking-widest mb-2">Output Waveform</p>
      <div className="flex items-center gap-3">
        <svg viewBox="0 0 120 40" className="w-32 h-10 shrink-0">
          <line x1="0" y1="20" x2="120" y2="20" stroke="rgba(255,255,255,0.06)" strokeWidth="0.5" />
          <path d={cfg.path} fill="none" stroke={cfg.color} strokeWidth="2" strokeLinecap="round" />
        </svg>
        <span className="text-xs text-muted-foreground">{cfg.label}</span>
      </div>
    </div>
  );
}
