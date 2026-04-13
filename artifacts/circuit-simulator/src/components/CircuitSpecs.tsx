/**
 * CircuitSpecs.tsx
 * ----------------
 * Right-panel info card for analog circuits.
 * Shows: key specs table, working principle, applications.
 * Replaces the truth table panel for analog circuit types.
 */

import React, { useState } from "react";
import type { AnalogCircuit } from "../lib/analogCircuits";

const CATEGORY_COLORS: Record<string, string> = {
  power:     "bg-amber-500/20 text-amber-300 border-amber-500/30",
  amplifier: "bg-blue-500/20 text-blue-300 border-blue-500/30",
  filter:    "bg-violet-500/20 text-violet-300 border-violet-500/30",
  oscillator:"bg-cyan-500/20 text-cyan-300 border-cyan-500/30",
  rectifier: "bg-orange-500/20 text-orange-300 border-orange-500/30",
  switching: "bg-red-500/20 text-red-300 border-red-500/30",
  misc:      "bg-slate-500/20 text-slate-300 border-slate-500/30",
};

const COMPONENT_TYPE_COLORS: Record<string, string> = {
  resistor:  "text-amber-400",
  capacitor: "text-blue-400",
  inductor:  "text-violet-400",
  diode:     "text-orange-400",
  zener:     "text-pink-400",
  transistor:"text-green-400",
  opamp:     "text-cyan-400",
  ic:        "text-cyan-400",
  led:       "text-yellow-400",
  transformer:"text-purple-400",
  other:     "text-slate-400",
};

const COMPONENT_ICONS: Record<string, string> = {
  resistor:  "R",
  capacitor: "C",
  inductor:  "L",
  diode:     "D",
  zener:     "Z",
  transistor:"Q",
  opamp:     "U",
  ic:        "U",
  led:       "D",
  transformer:"T",
  other:     "?",
};

interface CircuitSpecsProps {
  circuit: AnalogCircuit;
}

export default function CircuitSpecs({ circuit }: CircuitSpecsProps) {
  const [tab, setTab] = useState<"specs" | "components" | "info">("specs");

  return (
    <div className="flex flex-col gap-3 text-sm">
      {/* Category badge */}
      <span className={`self-start text-xs font-mono font-bold px-2 py-0.5 rounded border ${CATEGORY_COLORS[circuit.category] ?? CATEGORY_COLORS.misc}`}>
        {circuit.category.toUpperCase()}
      </span>

      {/* Tab switcher */}
      <div className="flex gap-1 p-0.5 rounded-lg bg-secondary/40 border border-border/40">
        {(["specs", "components", "info"] as const).map((t) => (
          <button
            key={t}
            onClick={() => setTab(t)}
            className={`flex-1 py-1 text-xs font-semibold rounded-md capitalize transition-all ${
              tab === t
                ? "bg-primary text-primary-foreground"
                : "text-muted-foreground hover:text-foreground"
            }`}
          >
            {t}
          </button>
        ))}
      </div>

      {/* ── Specs tab ── */}
      {tab === "specs" && (
        <div className="rounded-lg border border-border overflow-hidden">
          <table className="w-full text-xs">
            <tbody>
              {circuit.specs.map((s, i) => (
                <tr key={i} className={`border-b border-border/50 last:border-b-0 ${i % 2 === 0 ? "bg-secondary/20" : ""}`}>
                  <td className="px-3 py-2 font-semibold text-muted-foreground whitespace-nowrap">{s.label}</td>
                  <td className="px-3 py-2 font-mono text-foreground text-right">{s.value}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* ── Components tab ── */}
      {tab === "components" && (
        <div className="flex flex-col gap-1.5">
          {circuit.components.map((comp) => (
            <div key={comp.id} className="rounded-lg border border-border/60 bg-secondary/20 px-3 py-2">
              <div className="flex items-center gap-2 mb-0.5">
                <span className={`w-5 h-5 rounded text-center text-xs font-bold leading-5 bg-secondary ${COMPONENT_TYPE_COLORS[comp.type] ?? "text-slate-400"}`}>
                  {COMPONENT_ICONS[comp.type] ?? "?"}
                </span>
                <span className="font-semibold text-foreground text-xs">{comp.label}</span>
                <span className="font-mono text-xs text-primary ml-auto">{comp.value}</span>
              </div>
              <p className="text-xs text-muted-foreground leading-tight">{comp.description}</p>
            </div>
          ))}
        </div>
      )}

      {/* ── Info tab ── */}
      {tab === "info" && (
        <div className="flex flex-col gap-3">
          <div>
            <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-1.5">How It Works</p>
            <p className="text-xs text-foreground/80 leading-relaxed">{circuit.workingPrinciple}</p>
          </div>
          <div>
            <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-1.5">Applications</p>
            <div className="flex flex-wrap gap-1">
              {circuit.applications.map((app) => (
                <span key={app} className="text-xs px-2 py-0.5 rounded-full bg-secondary/60 border border-border/60 text-muted-foreground">
                  {app}
                </span>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
