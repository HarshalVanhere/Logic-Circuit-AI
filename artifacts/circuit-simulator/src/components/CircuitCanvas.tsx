/**
 * CircuitCanvas.tsx
 * -----------------
 * SVG-based circuit diagram renderer.
 * Draws:
 *  - Input nodes (labeled circles)
 *  - Logic gate shapes (custom SVG paths per gate type)
 *  - Output nodes (labeled squares)
 *  - Wires connecting all nodes
 * All elements are colored based on their live signal value (0 = dark, 1 = cyan glow).
 */

import React, { useMemo } from "react";
import type { Circuit, Gate } from "../lib/circuitEngine";

interface CircuitCanvasProps {
  circuit: Circuit;
  gateValues: Record<string, number>;
}

// ─── Gate Colors ──────────────────────────────────────────────────────────────

const ACTIVE_COLOR = "#00dcff";
const INACTIVE_COLOR = "#334155";
const ACTIVE_FILL = "rgba(0, 220, 255, 0.12)";
const INACTIVE_FILL = "rgba(51, 65, 85, 0.25)";
const ACTIVE_TEXT = "#00dcff";
const INACTIVE_TEXT = "#64748b";
const OUTPUT_ACTIVE_FILL = "rgba(0, 220, 255, 0.18)";
const OUTPUT_INACTIVE_FILL = "rgba(51, 65, 85, 0.18)";

// ─── Gate Shapes ──────────────────────────────────────────────────────────────

/** Render the SVG body of a logic gate at position (0,0) with given width/height */
function GateShape({ type, w, h, active }: { type: string; w: number; h: number; active: boolean }) {
  const stroke = active ? ACTIVE_COLOR : INACTIVE_COLOR;
  const fill = active ? ACTIVE_FILL : INACTIVE_FILL;
  const hw = w / 2;
  const hh = h / 2;

  switch (type) {
    case "AND": {
      // D-shaped body: flat left, curved right
      const d = `M 0 0 L ${hw} 0 Q ${w} 0 ${w} ${hh} Q ${w} ${h} ${hw} ${h} L 0 ${h} Z`;
      return <path d={d} fill={fill} stroke={stroke} strokeWidth={1.8} />;
    }
    case "OR":
    case "XOR": {
      // Curved body
      const d = `M 0 0 Q ${hw * 0.6} ${hh * 0.5} ${w} ${hh} Q ${hw * 0.6} ${h - hh * 0.5} 0 ${h} Q ${hw * 0.8} ${hh} 0 0 Z`;
      return (
        <>
          <path d={d} fill={fill} stroke={stroke} strokeWidth={1.8} />
          {type === "XOR" && (
            // Extra curve on left side for XOR
            <path
              d={`M -6 0 Q ${hw * 0.8 - 6} ${hh} -6 ${h}`}
              fill="none"
              stroke={stroke}
              strokeWidth={1.8}
            />
          )}
        </>
      );
    }
    case "NOT": {
      // Triangle with bubble
      const d = `M 0 0 L ${w - 10} ${hh} L 0 ${h} Z`;
      return (
        <>
          <path d={d} fill={fill} stroke={stroke} strokeWidth={1.8} />
          <circle cx={w - 5} cy={hh} r={4.5} fill={fill} stroke={stroke} strokeWidth={1.8} />
        </>
      );
    }
    case "NAND": {
      const d = `M 0 0 L ${hw} 0 Q ${w - 10} 0 ${w - 10} ${hh} Q ${w - 10} ${h} ${hw} ${h} L 0 ${h} Z`;
      return (
        <>
          <path d={d} fill={fill} stroke={stroke} strokeWidth={1.8} />
          <circle cx={w - 5} cy={hh} r={4.5} fill={fill} stroke={stroke} strokeWidth={1.8} />
        </>
      );
    }
    case "NOR": {
      const d = `M 0 0 Q ${hw * 0.6} ${hh * 0.5} ${w - 10} ${hh} Q ${hw * 0.6} ${h - hh * 0.5} 0 ${h} Q ${hw * 0.8} ${hh} 0 0 Z`;
      return (
        <>
          <path d={d} fill={fill} stroke={stroke} strokeWidth={1.8} />
          <circle cx={w - 5} cy={hh} r={4.5} fill={fill} stroke={stroke} strokeWidth={1.8} />
        </>
      );
    }
    case "XNOR": {
      const d = `M 0 0 Q ${hw * 0.6} ${hh * 0.5} ${w - 10} ${hh} Q ${hw * 0.6} ${h - hh * 0.5} 0 ${h} Q ${hw * 0.8} ${hh} 0 0 Z`;
      return (
        <>
          <path d={d} fill={fill} stroke={stroke} strokeWidth={1.8} />
          <path
            d={`M -6 0 Q ${hw * 0.8 - 6} ${hh} -6 ${h}`}
            fill="none"
            stroke={stroke}
            strokeWidth={1.8}
          />
          <circle cx={w - 5} cy={hh} r={4.5} fill={fill} stroke={stroke} strokeWidth={1.8} />
        </>
      );
    }
    default:
      return <rect x={0} y={0} width={w} height={h} fill={fill} stroke={stroke} strokeWidth={1.8} rx={4} />;
  }
}

// ─── Wire Path Helper ─────────────────────────────────────────────────────────

/** Compute the SVG "d" attribute for a smooth bezier wire from (x1,y1) to (x2,y2) */
function wirePath(x1: number, y1: number, x2: number, y2: number): string {
  const cx = (x1 + x2) / 2;
  return `M ${x1} ${y1} C ${cx} ${y1} ${cx} ${y2} ${x2} ${y2}`;
}

// ─── Port Position Helpers ────────────────────────────────────────────────────

/** Get the output port position (right-center) of a gate */
function getOutputPort(gate: Gate): { x: number; y: number } {
  return { x: gate.x + gate.width, y: gate.y + gate.height / 2 };
}

/**
 * Get the input port position for a given gate and input index.
 * Ports are evenly spaced on the left side of the gate.
 */
function getInputPort(gate: Gate, inputIndex: number, totalInputs: number): { x: number; y: number } {
  if (gate.type === "INPUT") {
    return { x: gate.x + gate.width, y: gate.y + gate.height / 2 };
  }
  if (gate.type === "OUTPUT") {
    return { x: gate.x, y: gate.y + gate.height / 2 };
  }
  const spacing = gate.height / (totalInputs + 1);
  return { x: gate.x, y: gate.y + spacing * (inputIndex + 1) };
}

// ─── Main Component ───────────────────────────────────────────────────────────

export default function CircuitCanvas({ circuit, gateValues }: CircuitCanvasProps) {
  // Build a lookup map for gates
  const gateMap = useMemo(() => {
    const m: Record<string, Gate> = {};
    circuit.gates.forEach((g) => (m[g.id] = g));
    return m;
  }, [circuit]);

  // Compute canvas bounding box
  const { svgWidth, svgHeight } = useMemo(() => {
    let maxX = 0, maxY = 0;
    circuit.gates.forEach((g) => {
      maxX = Math.max(maxX, g.x + g.width + 80);
      maxY = Math.max(maxY, g.y + g.height + 60);
    });
    return { svgWidth: Math.max(maxX, 400), svgHeight: Math.max(maxY, 260) };
  }, [circuit]);

  return (
    <svg
      className="circuit-canvas w-full"
      viewBox={`0 0 ${svgWidth} ${svgHeight}`}
      style={{ minHeight: 220, background: "transparent" }}
    >
      {/* ── Wires ── */}
      {circuit.wires.map((wire) => {
        const fromGate = gateMap[wire.fromId];
        const toGate = gateMap[wire.toId];
        if (!fromGate || !toGate) return null;

        const from = getOutputPort(fromGate);
        const toInputCount = toGate.inputs.length || 1;
        const to = getInputPort(toGate, wire.toInputIndex, toInputCount);

        // Wire is active if the source gate has value 1
        const isActive = (gateValues[wire.fromId] ?? 0) === 1;

        return (
          <path
            key={wire.id}
            d={wirePath(from.x, from.y, to.x, to.y)}
            fill="none"
            className={isActive ? "wire-active" : "wire-inactive"}
            strokeWidth={isActive ? 2.2 : 1.6}
            strokeLinecap="round"
          />
        );
      })}

      {/* ── Gates ── */}
      {circuit.gates.map((gate) => {
        const isActive = (gateValues[gate.id] ?? 0) === 1;

        // ── INPUT node ──
        if (gate.type === "INPUT") {
          const cx = gate.x + 20;
          const cy = gate.y + 20;
          return (
            <g key={gate.id}>
              <circle
                cx={cx}
                cy={cy}
                r={18}
                fill={isActive ? "rgba(0,220,255,0.18)" : "rgba(51,65,85,0.25)"}
                stroke={isActive ? ACTIVE_COLOR : INACTIVE_COLOR}
                strokeWidth={2}
                className={isActive ? "gate-glow-active" : "gate-glow-inactive"}
              />
              <text
                x={cx}
                y={cy + 1}
                textAnchor="middle"
                dominantBaseline="middle"
                className="gate-label"
                fill={isActive ? ACTIVE_TEXT : INACTIVE_TEXT}
                fontSize={12}
                fontWeight={700}
              >
                {gate.label}
              </text>
              {/* Value badge */}
              <circle
                cx={cx + 14}
                cy={cy - 14}
                r={8}
                fill={isActive ? ACTIVE_COLOR : "#1e293b"}
                stroke={isActive ? ACTIVE_COLOR : INACTIVE_COLOR}
                strokeWidth={1.5}
              />
              <text
                x={cx + 14}
                y={cy - 14}
                textAnchor="middle"
                dominantBaseline="middle"
                fontSize={9}
                fontWeight={800}
                fill={isActive ? "#001a20" : "#94a3b8"}
              >
                {isActive ? "1" : "0"}
              </text>
            </g>
          );
        }

        // ── OUTPUT node ──
        if (gate.type === "OUTPUT") {
          return (
            <g key={gate.id} className={isActive ? "gate-glow-active" : "gate-glow-inactive"}>
              <rect
                x={gate.x}
                y={gate.y}
                width={gate.width}
                height={gate.height}
                rx={8}
                fill={isActive ? OUTPUT_ACTIVE_FILL : OUTPUT_INACTIVE_FILL}
                stroke={isActive ? ACTIVE_COLOR : INACTIVE_COLOR}
                strokeWidth={2}
              />
              <text
                x={gate.x + gate.width / 2}
                y={gate.y + gate.height / 2 - 6}
                textAnchor="middle"
                dominantBaseline="middle"
                className="gate-label"
                fill={isActive ? ACTIVE_TEXT : INACTIVE_TEXT}
                fontSize={11}
                fontWeight={600}
              >
                {gate.label}
              </text>
              <text
                x={gate.x + gate.width / 2}
                y={gate.y + gate.height / 2 + 9}
                textAnchor="middle"
                dominantBaseline="middle"
                fontSize={16}
                fontWeight={800}
                fill={isActive ? ACTIVE_COLOR : "#475569"}
              >
                {isActive ? "1" : "0"}
              </text>
            </g>
          );
        }

        // ── Logic Gate ──
        return (
          <g
            key={gate.id}
            transform={`translate(${gate.x}, ${gate.y})`}
            className={isActive ? "gate-glow-active" : "gate-glow-inactive"}
          >
            <GateShape type={gate.type} w={gate.width} h={gate.height} active={isActive} />
            {/* Gate label */}
            <text
              x={gate.width / 2}
              y={gate.height / 2}
              textAnchor="middle"
              dominantBaseline="middle"
              className="gate-label"
              fill={isActive ? ACTIVE_TEXT : INACTIVE_TEXT}
              fontSize={10}
              fontWeight={700}
            >
              {gate.type === "NOT" || gate.type === "NAND" || gate.type === "NOR" || gate.type === "XNOR"
                ? gate.type
                : gate.type}
            </text>
          </g>
        );
      })}
    </svg>
  );
}
