/**
 * TruthTable.tsx
 * --------------
 * Renders the truth table for the current circuit.
 * Highlights the active row matching the current live input state.
 * Columns: all input labels, all output labels.
 * Values: 0 or 1, styled with color.
 */

import React from "react";
import type { TruthTableRow } from "../lib/circuitEngine";

interface TruthTableProps {
  inputLabels: string[];
  outputLabels: string[];
  rows: TruthTableRow[];
}

export default function TruthTable({ inputLabels, outputLabels, rows }: TruthTableProps) {
  return (
    <div className="overflow-auto rounded-lg border border-border">
      <table className="w-full text-sm font-mono border-collapse">
        {/* Header */}
        <thead>
          <tr className="border-b border-border">
            {inputLabels.map((label) => (
              <th
                key={label}
                className="px-4 py-2.5 text-center font-semibold text-muted-foreground bg-secondary/60 border-r border-border last:border-r-0"
              >
                {label}
              </th>
            ))}
            {/* Divider column */}
            <th className="px-2 py-2.5 text-center text-muted/40 bg-secondary/60 border-r border-border select-none">
              →
            </th>
            {outputLabels.map((label, i) => (
              <th
                key={label}
                className={`px-4 py-2.5 text-center font-semibold bg-secondary/60 border-r border-border last:border-r-0 text-[#00dcff]`}
              >
                {label}
              </th>
            ))}
          </tr>
        </thead>

        {/* Rows */}
        <tbody>
          {rows.map((row, rowIdx) => (
            <tr
              key={rowIdx}
              className={
                row.isActive
                  ? "truth-row-active"
                  : "border-b border-border/60 hover:bg-secondary/20 transition-colors"
              }
            >
              {/* Input cells */}
              {row.inputs.map((val, colIdx) => (
                <td
                  key={colIdx}
                  className="px-4 py-2 text-center border-r border-border/60 last:border-r-0"
                >
                  <span
                    className={`inline-block w-6 h-6 rounded text-center leading-6 text-xs font-bold ${
                      val === 1
                        ? "bg-[rgba(0,220,255,0.15)] text-[#00dcff]"
                        : "text-slate-500"
                    }`}
                  >
                    {val}
                  </span>
                </td>
              ))}

              {/* Arrow divider cell */}
              <td className="px-2 py-2 text-center text-muted/30 border-r border-border/60 select-none text-xs">
                →
              </td>

              {/* Output cells */}
              {row.outputs.map((val, colIdx) => (
                <td
                  key={colIdx}
                  className="px-4 py-2 text-center border-r border-border/60 last:border-r-0"
                >
                  <span
                    className={`inline-block w-7 h-7 rounded-full text-center leading-7 text-xs font-bold transition-all ${
                      val === 1
                        ? "bg-[#00dcff] text-[#001a20] shadow-[0_0_8px_rgba(0,220,255,0.6)]"
                        : "bg-slate-800 text-slate-500 border border-slate-700"
                    }`}
                  >
                    {val}
                  </span>
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
