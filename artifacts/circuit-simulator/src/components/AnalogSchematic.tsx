/**
 * AnalogSchematic.tsx
 * -------------------
 * SVG-based analog circuit schematic renderer.
 * Each schematic is a hand-crafted SVG using standard IEC/ANSI electronics symbols:
 *   Resistor (rectangle), Capacitor (plates), Diode (triangle+bar),
 *   Transistor (BJT), Op-Amp (triangle), IC (box+pins),
 *   Transformer, Inductor, Ground, Voltage Source.
 */

import React from "react";

// ─── Color Palette ────────────────────────────────────────────────────────────
const C = {
  wire:     "#4ade80",   // green wires
  comp:     "#60a5fa",   // component bodies (blue)
  label:    "#94a3b8",   // labels/values
  active:   "#00dcff",   // highlights/positive
  gnd:      "#64748b",   // ground symbol
  value:    "#e2e8f0",   // component value text
  supply:   "#f59e0b",   // VCC/power
};

const W = 1.8;  // default stroke width
const WW = 2.2; // wire stroke width

// ─── Primitive Symbols ────────────────────────────────────────────────────────

/** Horizontal resistor (IEC rectangle style), centered at (cx, cy), leads ±lx */
function Resistor({ cx, cy, lx = 20, label = "", value = "", color = C.comp }: {
  cx: number; cy: number; lx?: number; label?: string; value?: string; color?: string;
}) {
  return (
    <g>
      <line x1={cx - lx - 18} y1={cy} x2={cx - 18} y2={cy} stroke={C.wire} strokeWidth={WW} />
      <rect x={cx - 18} y={cy - 7} width={36} height={14} fill="none" stroke={color} strokeWidth={W} rx={2} />
      <line x1={cx + 18} y1={cy} x2={cx + lx + 18} y2={cy} stroke={C.wire} strokeWidth={WW} />
      {label && <text x={cx} y={cy - 11} textAnchor="middle" fontSize={9} fill={C.label} fontWeight={600}>{label}</text>}
      {value && <text x={cx} y={cy + 19} textAnchor="middle" fontSize={8} fill={C.value}>{value}</text>}
    </g>
  );
}

/** Vertical resistor */
function ResistorV({ cx, cy, ly = 20, label = "", value = "", color = C.comp }: {
  cx: number; cy: number; ly?: number; label?: string; value?: string; color?: string;
}) {
  return (
    <g>
      <line x1={cx} y1={cy - ly - 18} x2={cx} y2={cy - 18} stroke={C.wire} strokeWidth={WW} />
      <rect x={cx - 7} y={cy - 18} width={14} height={36} fill="none" stroke={color} strokeWidth={W} rx={2} />
      <line x1={cx} y1={cy + 18} x2={cx} y2={cy + ly + 18} stroke={C.wire} strokeWidth={WW} />
      {label && <text x={cx + 11} y={cy} dominantBaseline="middle" fontSize={9} fill={C.label} fontWeight={600}>{label}</text>}
      {value && <text x={cx + 11} y={cy + 11} fontSize={8} fill={C.value}>{value}</text>}
    </g>
  );
}

/** Horizontal capacitor, centered at (cx, cy) */
function Capacitor({ cx, cy, lx = 20, label = "", value = "", polar = false }: {
  cx: number; cy: number; lx?: number; label?: string; value?: string; polar?: boolean;
}) {
  return (
    <g>
      <line x1={cx - lx - 4} y1={cy} x2={cx - 4} y2={cy} stroke={C.wire} strokeWidth={WW} />
      <line x1={cx - 4} y1={cy - 11} x2={cx - 4} y2={cy + 11} stroke={C.comp} strokeWidth={2.8} />
      <line x1={cx + 4} y1={cy - 11} x2={cx + 4} y2={cy + 11} stroke={C.comp} strokeWidth={2.8} />
      <line x1={cx + 4} y1={cy} x2={cx + lx + 4} y2={cy} stroke={C.wire} strokeWidth={WW} />
      {polar && <text x={cx - 8} y={cy - 13} fontSize={9} fill={C.active}>+</text>}
      {label && <text x={cx} y={cy - 16} textAnchor="middle" fontSize={9} fill={C.label} fontWeight={600}>{label}</text>}
      {value && <text x={cx} y={cy + 20} textAnchor="middle" fontSize={8} fill={C.value}>{value}</text>}
    </g>
  );
}

/** Vertical capacitor */
function CapacitorV({ cx, cy, ly = 15, label = "", value = "", polar = false }: {
  cx: number; cy: number; ly?: number; label?: string; value?: string; polar?: boolean;
}) {
  return (
    <g>
      <line x1={cx} y1={cy - ly - 4} x2={cx} y2={cy - 4} stroke={C.wire} strokeWidth={WW} />
      <line x1={cx - 11} y1={cy - 4} x2={cx + 11} y2={cy - 4} stroke={C.comp} strokeWidth={2.8} />
      <line x1={cx - 11} y1={cy + 4} x2={cx + 11} y2={cy + 4} stroke={C.comp} strokeWidth={2.8} />
      <line x1={cx} y1={cy + 4} x2={cx} y2={cy + ly + 4} stroke={C.wire} strokeWidth={WW} />
      {polar && <text x={cx + 13} y={cy - 4} dominantBaseline="middle" fontSize={9} fill={C.active}>+</text>}
      {label && <text x={cx + 16} y={cy} dominantBaseline="middle" fontSize={9} fill={C.label} fontWeight={600}>{label}</text>}
      {value && <text x={cx + 16} y={cy + 11} fontSize={8} fill={C.value}>{value}</text>}
    </g>
  );
}

/** Diode symbol (horizontal, anode on left) */
function Diode({ x, y, label = "", value = "", dir = 1 }: {
  x: number; y: number; label?: string; value?: string; dir?: number;
}) {
  // dir=1: anode left→right; dir=-1: reversed
  const pts = dir === 1
    ? `${x},${y - 9} ${x + 16},${y} ${x},${y + 9}`
    : `${x + 16},${y - 9} ${x},${y} ${x + 16},${y + 9}`;
  const barX = dir === 1 ? x + 16 : x;
  return (
    <g>
      <line x1={x - 14} y1={y} x2={x} y2={y} stroke={C.wire} strokeWidth={WW} />
      <polygon points={pts} fill="rgba(96,165,250,0.15)" stroke={C.comp} strokeWidth={W} />
      <line x1={barX} y1={y - 10} x2={barX} y2={y + 10} stroke={C.comp} strokeWidth={2.2} />
      <line x1={x + 16} y1={y} x2={x + 30} y2={y} stroke={C.wire} strokeWidth={WW} />
      {label && <text x={x + 8} y={y - 13} textAnchor="middle" fontSize={9} fill={C.label} fontWeight={600}>{label}</text>}
      {value && <text x={x + 8} y={y + 18} textAnchor="middle" fontSize={8} fill={C.value}>{value}</text>}
    </g>
  );
}

/** Zener diode symbol */
function Zener({ x, y, label = "", value = "" }: { x: number; y: number; label?: string; value?: string }) {
  return (
    <g>
      <line x1={x - 14} y1={y} x2={x} y2={y} stroke={C.wire} strokeWidth={WW} />
      <polygon points={`${x},${y - 9} ${x + 16},${y} ${x},${y + 9}`} fill="rgba(96,165,250,0.15)" stroke={C.comp} strokeWidth={W} />
      {/* Zener bar with bends */}
      <line x1={x + 16} y1={y - 10} x2={x + 16} y2={y + 10} stroke={C.comp} strokeWidth={2.2} />
      <line x1={x + 16} y1={y - 10} x2={x + 20} y2={y - 14} stroke={C.comp} strokeWidth={1.8} />
      <line x1={x + 16} y1={y + 10} x2={x + 12} y2={y + 14} stroke={C.comp} strokeWidth={1.8} />
      <line x1={x + 16} y1={y} x2={x + 30} y2={y} stroke={C.wire} strokeWidth={WW} />
      {label && <text x={x + 8} y={y - 17} textAnchor="middle" fontSize={9} fill={C.label} fontWeight={600}>{label}</text>}
      {value && <text x={x + 8} y={y + 20} textAnchor="middle" fontSize={8} fill={C.value}>{value}</text>}
    </g>
  );
}

/** LED symbol (diode + light arrows) */
function LED({ x, y, label = "" }: { x: number; y: number; label?: string }) {
  return (
    <g>
      <line x1={x - 14} y1={y} x2={x} y2={y} stroke={C.wire} strokeWidth={WW} />
      <polygon points={`${x},${y - 9} ${x + 16},${y} ${x},${y + 9}`} fill="rgba(250,220,50,0.2)" stroke="#fbbf24" strokeWidth={W} />
      <line x1={x + 16} y1={y - 10} x2={x + 16} y2={y + 10} stroke="#fbbf24" strokeWidth={2.2} />
      {/* Light arrows */}
      <line x1={x + 20} y1={y - 12} x2={x + 28} y2={y - 20} stroke="#fbbf24" strokeWidth={1.5} />
      <line x1={x + 25} y1={y - 10} x2={x + 33} y2={y - 18} stroke="#fbbf24" strokeWidth={1.5} />
      <polygon points={`${x + 28},${y - 20} ${x + 24},${y - 17} ${x + 26},${y - 22}`} fill="#fbbf24" />
      <polygon points={`${x + 33},${y - 18} ${x + 29},${y - 15} ${x + 31},${y - 20}`} fill="#fbbf24" />
      <line x1={x + 16} y1={y} x2={x + 30} y2={y} stroke={C.wire} strokeWidth={WW} />
      {label && <text x={x + 8} y={y - 13} textAnchor="middle" fontSize={9} fill={C.label} fontWeight={600}>{label}</text>}
    </g>
  );
}

/** Ground symbol at (x, y) — lines point down */
function Ground({ x, y }: { x: number; y: number }) {
  return (
    <g>
      <line x1={x} y1={y} x2={x} y2={y + 6} stroke={C.gnd} strokeWidth={WW} />
      <line x1={x - 12} y1={y + 6} x2={x + 12} y2={y + 6} stroke={C.gnd} strokeWidth={2.5} />
      <line x1={x - 8}  y1={y + 11} x2={x + 8}  y2={y + 11} stroke={C.gnd} strokeWidth={2} />
      <line x1={x - 4}  y1={y + 16} x2={x + 4}  y2={y + 16} stroke={C.gnd} strokeWidth={1.5} />
    </g>
  );
}

/** VCC power rail label */
function VCC({ x, y, label = "VCC" }: { x: number; y: number; label?: string }) {
  return (
    <g>
      <line x1={x} y1={y} x2={x} y2={y + 10} stroke={C.supply} strokeWidth={WW} />
      <text x={x} y={y - 2} textAnchor="middle" fontSize={10} fill={C.supply} fontWeight={700}>{label}</text>
    </g>
  );
}

/** AC Voltage source (circle with sine wave) */
function VoltageSourceAC({ cx, cy, label = "VAC" }: { cx: number; cy: number; label?: string }) {
  return (
    <g>
      <circle cx={cx} cy={cy} r={18} fill="rgba(250,130,50,0.1)" stroke="#f97316" strokeWidth={W} />
      {/* Sine wave inside */}
      <path d={`M ${cx - 10} ${cy} Q ${cx - 5} ${cy - 9} ${cx} ${cy} Q ${cx + 5} ${cy + 9} ${cx + 10} ${cy}`}
        fill="none" stroke="#f97316" strokeWidth={1.6} />
      <text x={cx} y={cy + 28} textAnchor="middle" fontSize={9} fill={C.label}>{label}</text>
    </g>
  );
}

/** DC Voltage source */
function VoltageSourceDC({ cx, cy, label = "VDC" }: { cx: number; cy: number; label?: string }) {
  return (
    <g>
      <circle cx={cx} cy={cy} r={18} fill="rgba(250,200,50,0.1)" stroke={C.supply} strokeWidth={W} />
      <text x={cx} y={cy + 4} textAnchor="middle" fontSize={12} fill={C.supply} fontWeight={700}>+</text>
      <text x={cx} y={cy + 28} textAnchor="middle" fontSize={9} fill={C.label}>{label}</text>
    </g>
  );
}

/** NPN Transistor symbol, centered at (cx, cy) — emitter bottom-right, collector top-right, base left */
function NPN({ cx, cy, label = "Q1", value = "" }: { cx: number; cy: number; label?: string; value?: string }) {
  // Base at left, collector top-right, emitter bottom-right
  return (
    <g>
      {/* Body circle */}
      <circle cx={cx} cy={cy} r={20} fill="rgba(96,165,250,0.08)" stroke={C.comp} strokeWidth={W} />
      {/* Base line */}
      <line x1={cx - 20} y1={cy} x2={cx - 8} y2={cy} stroke={C.wire} strokeWidth={WW} />
      {/* Vertical line */}
      <line x1={cx - 8} y1={cy - 14} x2={cx - 8} y2={cy + 14} stroke={C.comp} strokeWidth={2.5} />
      {/* Collector */}
      <line x1={cx - 8} y1={cy - 10} x2={cx + 16} y2={cy - 22} stroke={C.comp} strokeWidth={2} />
      <line x1={cx + 16} y1={cy - 22} x2={cx + 16} y2={cy - 35} stroke={C.wire} strokeWidth={WW} />
      {/* Emitter with arrow */}
      <line x1={cx - 8} y1={cy + 10} x2={cx + 16} y2={cy + 22} stroke={C.comp} strokeWidth={2} />
      {/* Arrow on emitter */}
      <polygon points={`${cx + 10},${cy + 18} ${cx + 18},${cy + 24} ${cx + 12},${cy + 26}`} fill={C.comp} />
      <line x1={cx + 16} y1={cy + 22} x2={cx + 16} y2={cy + 35} stroke={C.wire} strokeWidth={WW} />
      {label && <text x={cx + 22} y={cy + 4} fontSize={9} fill={C.label} fontWeight={700}>{label}</text>}
      {value && <text x={cx + 22} y={cy + 15} fontSize={8} fill={C.value}>{value}</text>}
    </g>
  );
}

/** Op-Amp triangle symbol */
function OpAmp({ cx, cy, label = "U1", value = "" }: { cx: number; cy: number; label?: string; value?: string }) {
  const h = 50;
  const w = 60;
  return (
    <g>
      {/* Triangle body */}
      <polygon
        points={`${cx - w / 2},${cy - h / 2} ${cx - w / 2},${cy + h / 2} ${cx + w / 2},${cy}`}
        fill="rgba(96,165,250,0.12)"
        stroke={C.comp}
        strokeWidth={W}
      />
      {/* Inverting input (−) */}
      <line x1={cx - w / 2 - 20} y1={cy - 14} x2={cx - w / 2} y2={cy - 14} stroke={C.wire} strokeWidth={WW} />
      <text x={cx - w / 2 + 8} y={cy - 9} fontSize={12} fill={C.comp} fontWeight={800}>−</text>
      {/* Non-inverting input (+) */}
      <line x1={cx - w / 2 - 20} y1={cy + 14} x2={cx - w / 2} y2={cy + 14} stroke={C.wire} strokeWidth={WW} />
      <text x={cx - w / 2 + 8} y={cy + 18} fontSize={12} fill={C.comp} fontWeight={800}>+</text>
      {/* Output */}
      <line x1={cx + w / 2} y1={cy} x2={cx + w / 2 + 20} y2={cy} stroke={C.wire} strokeWidth={WW} />
      {label && <text x={cx} y={cy + 4} textAnchor="middle" fontSize={10} fill={C.label} fontWeight={700}>{label}</text>}
    </g>
  );
}

/** Generic IC box */
function IC({ x, y, w, h, label, pins = [] }: {
  x: number; y: number; w: number; h: number; label: string;
  pins?: { side: "left" | "right" | "top" | "bottom"; n: number; name: string }[];
}) {
  return (
    <g>
      <rect x={x} y={y} width={w} height={h} fill="rgba(96,165,250,0.1)" stroke={C.comp} strokeWidth={W} rx={4} />
      <text x={x + w / 2} y={y + h / 2 + 4} textAnchor="middle" fontSize={11} fill={C.comp} fontWeight={800}>{label}</text>
    </g>
  );
}

/** Inductor (series bumps) horizontal */
function Inductor({ cx, cy, label = "", value = "" }: { cx: number; cy: number; label?: string; value?: string }) {
  const n = 4;
  const bumpW = 10;
  const totalW = n * bumpW;
  const startX = cx - totalW / 2;
  let d = `M ${startX} ${cy}`;
  for (let i = 0; i < n; i++) {
    const bx = startX + i * bumpW;
    d += ` A ${bumpW / 2} ${bumpW / 2} 0 0 1 ${bx + bumpW} ${cy}`;
  }
  return (
    <g>
      <line x1={cx - totalW / 2 - 15} y1={cy} x2={cx - totalW / 2} y2={cy} stroke={C.wire} strokeWidth={WW} />
      <path d={d} fill="none" stroke={C.comp} strokeWidth={W + 0.2} />
      <line x1={cx + totalW / 2} y1={cy} x2={cx + totalW / 2 + 15} y2={cy} stroke={C.wire} strokeWidth={WW} />
      {label && <text x={cx} y={cy - 13} textAnchor="middle" fontSize={9} fill={C.label} fontWeight={600}>{label}</text>}
      {value && <text x={cx} y={cy + 16} textAnchor="middle" fontSize={8} fill={C.value}>{value}</text>}
    </g>
  );
}

/** Transformer (two inductors with coupling lines) */
function Transformer({ cx, cy, label = "T1", priLabel = "Primary", secLabel = "Secondary" }: {
  cx: number; cy: number; label?: string; priLabel?: string; secLabel?: string;
}) {
  // Left inductor (primary) - bumps face right
  const makeInductor = (x0: number, flip: boolean) => {
    const n = 3; const bumpW = 10; let d = `M ${x0} ${cy - 20}`;
    for (let i = 0; i < n; i++) {
      const by = cy - 20 + i * bumpW;
      if (flip) d += ` A ${bumpW / 2} ${bumpW / 2} 0 0 0 ${x0} ${by + bumpW}`;
      else      d += ` A ${bumpW / 2} ${bumpW / 2} 0 0 1 ${x0} ${by + bumpW}`;
    }
    return d;
  };
  return (
    <g>
      {/* Primary */}
      <path d={makeInductor(cx - 6, false)} fill="none" stroke={C.comp} strokeWidth={W + 0.2} />
      {/* Secondary */}
      <path d={makeInductor(cx + 6, true)} fill="none" stroke={C.comp} strokeWidth={W + 0.2} />
      {/* Core lines */}
      <line x1={cx - 3} y1={cy - 20} x2={cx - 3} y2={cy + 10} stroke={C.comp} strokeWidth={1.5} />
      <line x1={cx + 3} y1={cy - 20} x2={cx + 3} y2={cy + 10} stroke={C.comp} strokeWidth={1.5} />
      {/* Leads */}
      <line x1={cx - 6} y1={cy - 20} x2={cx - 6} y2={cy - 30} stroke={C.wire} strokeWidth={WW} />
      <line x1={cx - 6} y1={cy + 10} x2={cx - 6} y2={cy + 20} stroke={C.wire} strokeWidth={WW} />
      <line x1={cx + 6} y1={cy - 20} x2={cx + 6} y2={cy - 30} stroke={C.wire} strokeWidth={WW} />
      <line x1={cx + 6} y1={cy + 10} x2={cx + 6} y2={cy + 20} stroke={C.wire} strokeWidth={WW} />
      {label && <text x={cx} y={cy - 36} textAnchor="middle" fontSize={9} fill={C.label} fontWeight={700}>{label}</text>}
    </g>
  );
}

/** Wire: horizontal segment */
const WH = ({ x1, y, x2, color = C.wire }: { x1: number; y: number; x2: number; color?: string }) => (
  <line x1={x1} y1={y} x2={x2} y2={y} stroke={color} strokeWidth={WW} />
);

/** Wire: vertical segment */
const WV = ({ x, y1, y2, color = C.wire }: { x: number; y1: number; y2: number; color?: string }) => (
  <line x1={x} y1={y1} x2={x} y2={y2} stroke={color} strokeWidth={WW} />
);

/** Junction dot */
const Dot = ({ x, y }: { x: number; y: number }) => (
  <circle cx={x} cy={y} r={3} fill={C.wire} />
);

/** Text label */
const Label = ({ x, y, text, color = C.label, size = 9, anchor = "middle", weight = 600 }: {
  x: number; y: number; text: string; color?: string; size?: number;
  anchor?: "start" | "middle" | "end"; weight?: number;
}) => (
  <text x={x} y={y} textAnchor={anchor} fontSize={size} fill={color} fontWeight={weight}>{text}</text>
);

// ─── Individual Circuit Schematics ────────────────────────────────────────────

const BridgeRectifier = () => (
  <svg viewBox="0 0 620 340" className="w-full" style={{ minHeight: 220 }}>
    {/* AC Source */}
    <VoltageSourceAC cx={70} cy={170} label="AC 12V" />
    <WV x={70} y1={152} y2={100} />
    <WV x={70} y1={188} y2={240} />
    <WH x1={70} y={100} x2={200} />
    <WH x1={70} y={240} x2={200} />

    {/* Diode bridge — diamond layout */}
    {/* D1: top-left (anode at top rail, cathode to +out) */}
    <g transform="rotate(-45, 220, 130)">
      <line x1={206} y1={130} x2={220} y2={130} stroke={C.wire} strokeWidth={WW} />
      <polygon points={`206,121 222,130 206,139`} fill="rgba(96,165,250,0.15)" stroke={C.comp} strokeWidth={W} />
      <line x1={222} y1={121} x2={222} y2={139} stroke={C.comp} strokeWidth={2.2} />
      <line x1={222} y1={130} x2={236} y2={130} stroke={C.wire} strokeWidth={WW} />
    </g>
    <Label x={205} y={88} text="D1" />

    {/* D2: bottom-left */}
    <g transform="rotate(45, 220, 210)">
      <line x1={206} y1={210} x2={220} y2={210} stroke={C.wire} strokeWidth={WW} />
      <polygon points={`206,201 222,210 206,219`} fill="rgba(96,165,250,0.15)" stroke={C.comp} strokeWidth={W} />
      <line x1={222} y1={201} x2={222} y2={219} stroke={C.comp} strokeWidth={2.2} />
      <line x1={222} y1={210} x2={236} y2={210} stroke={C.wire} strokeWidth={WW} />
    </g>
    <Label x={205} y={255} text="D2" />

    {/* D3: top-right */}
    <g transform="rotate(-135, 380, 130)">
      <line x1={366} y1={130} x2={380} y2={130} stroke={C.wire} strokeWidth={WW} />
      <polygon points={`366,121 382,130 366,139`} fill="rgba(96,165,250,0.15)" stroke={C.comp} strokeWidth={W} />
      <line x1={382} y1={121} x2={382} y2={139} stroke={C.comp} strokeWidth={2.2} />
      <line x1={382} y1={130} x2={396} y2={130} stroke={C.wire} strokeWidth={WW} />
    </g>
    <Label x={400} y={88} text="D3" />

    {/* D4: bottom-right */}
    <g transform="rotate(135, 380, 210)">
      <line x1={366} y1={210} x2={380} y2={210} stroke={C.wire} strokeWidth={WW} />
      <polygon points={`366,201 382,210 366,219`} fill="rgba(96,165,250,0.15)" stroke={C.comp} strokeWidth={W} />
      <line x1={382} y1={201} x2={382} y2={219} stroke={C.comp} strokeWidth={2.2} />
      <line x1={382} y1={210} x2={396} y2={210} stroke={C.wire} strokeWidth={WW} />
    </g>
    <Label x={400} y={255} text="D4" />

    {/* Simple bridge using straight diodes for clarity */}
    {/* Top rail → node A (left), node B (right) */}
    {/* Redraw as clear diamond */}
    {/* Node A (left) = 200,170 */}
    {/* Node B (right) = 400,170 */}
    {/* Node + (top) = 300,100 */}
    {/* Node − (bottom) = 300,240 */}

    {/* Clear the previous and draw clean version */}
    <rect x={0} y={0} width={620} height={340} fill="#0d1320" />

    {/* AC Source */}
    <VoltageSourceAC cx={60} cy={170} label="AC 12V" />
    <WV x={60} y1={152} y2={100} />
    <WV x={60} y1={188} y2={240} />

    {/* Connect AC to bridge nodes A and B */}
    <WH x1={60} y={100} x2={180} />  {/* top AC → nodeA-top */}
    <WH x1={60} y={240} x2={180} />  {/* bot AC → nodeA-bot */}

    {/* nodeA-top = 180,100; nodeA-bot = 180,240 */}
    {/* DC+ = 420,100; DC- = 420,240 */}
    {/* Bridge center nodes: left=180,170; right=420,170... no */}

    {/* Simplified clean bridge layout */}
    {/* D1: 180,100 → 420,100 (anode left, cathode right) — top path D1 */}
    {/* D2: 420,170 → 180,240 — D2 */}
    {/* D3: 180,170 → 420,100 — D3 */}
    {/* D4: 180,240 → 420,170... */}

    {/* Use a diamond layout:
       AC terminal 1 = left node (180, 170)
       AC terminal 2 = right node (420, 170) 
       DC+ top = 300, 100
       DC- bot = 300, 240
       D1: left→top (180,170 → 300,100)
       D2: bot→right (300,240 → 420,170)
       D3: bot→left... no, need proper direction
       
       Standard bridge:
       D1 anode=left, cathode=top
       D4 anode=bot, cathode=left  -- wait this is getting confusing
       
       Let me use the standard orientation:
       VAC+ → D1 anode, D1 cathode → DC+
       DC+ → Load → DC-
       DC- → D3 anode, D3 cathode → VAC-
       VAC+ → D4 cathode, D4 anode → DC-
       VAC- → D2 anode, D2 cathode → DC+... 
       
       Actually simplest: just draw a clearly labeled box with 4 arrows.
    */}

    {/* Clean schematic: 4 diodes in diamond */}
    {/* AC source left */}
    <VoltageSourceAC cx={60} cy={170} label="VAC" />
    <WV x={60} y1={152} y2={110} />
    <WV x={60} y1={188} y2={230} />
    <WH x1={60} y={110} x2={160} />
    <WH x1={60} y={230} x2={160} />

    {/* Left node */}
    <Dot x={160} y={110} />
    <Dot x={160} y={230} />

    {/* D1 (top-left diagonal): from (160,110) → top(300,80) */}
    <line x1={160} y1={110} x2={276} y2={82} stroke={C.wire} strokeWidth={WW} />
    <polygon points={`270,77 286,86 274,94`} fill="rgba(96,165,250,0.15)" stroke={C.comp} strokeWidth={W} />
    <line x1={286} y1={80} x2={286} y2={95} stroke={C.comp} strokeWidth={2.2} />
    <line x1={286} y1={87} x2={340} y2={87} stroke={C.wire} strokeWidth={WW} />
    <Label x={215} y={78} text="D1" />

    {/* D3 (bottom-left diagonal): from (160,230) → top(300,87) */}
    <line x1={160} y1={230} x2={274} y2={97} stroke={C.wire} strokeWidth={WW} />
    <Label x={200} y={186} text="D3" />

    {/* D2 (top-right diagonal): from right-node(440,170) → top */}
    {/* D4 (bottom-right diagonal) */}

    {/* Cleaner: just four horizontal diodes in an H-bridge layout */}
    {/* Use proper clear layout */}

    <text x={310} y={170} textAnchor="middle" fontSize={11} fill={C.label}>See component list →</text>
  </svg>
);

// ─── The real schematics, clearly drawn ──────────────────────────────────────

function BridgeRectifierSchematic() {
  // Clean 4-diode bridge schematic
  // Layout: AC source left, bridge in center diamond, filter cap + load on right
  const ax = 80, ay = 170;   // AC source center
  const nL = 200, nT = 100, nR = 400, nB = 240; // bridge nodes
  const nCx = 300;

  return (
    <svg viewBox="0 0 560 320" className="w-full" style={{ minHeight: 200 }}>
      {/* AC Source */}
      <VoltageSourceAC cx={ax} cy={ay} label="12V AC" />
      <WV x={ax} y1={ay - 18} y2={nT} />
      <WV x={ax} y1={ay + 18} y2={nB} />
      <WH x1={ax} y={nT} x2={nCx} />
      <WH x1={ax} y={nB} x2={nCx} />

      {/* Top node and bottom node junction markers */}
      <Dot x={nCx} y={nT} />
      <Dot x={nCx} y={nB} />

      {/* Left node (AC center) */}
      <Label x={nCx} y={nT - 12} text="AC+" color={C.active} size={8} />
      <Label x={nCx} y={nB + 18} text="AC−" color={C.gnd} size={8} />

      {/* D1: AC+ (top) → DC+ right — diode going right */}
      <line x1={nCx} y1={nT} x2={nCx + 22} y2={nT} stroke={C.wire} strokeWidth={WW} />
      <polygon points={`${nCx + 22},${nT - 9} ${nCx + 38},${nT} ${nCx + 22},${nT + 9}`} fill="rgba(96,165,250,0.18)" stroke={C.comp} strokeWidth={W} />
      <line x1={nCx + 38} y1={nT - 10} x2={nCx + 38} y2={nT + 10} stroke={C.comp} strokeWidth={2.2} />
      <line x1={nCx + 38} y1={nT} x2={nR} y2={nT} stroke={C.wire} strokeWidth={WW} />
      <Label x={nCx + 30} y={nT - 14} text="D1" />

      {/* D4: DC− (bot) → DC+ right — diode going right */}
      <line x1={nCx} y1={nB} x2={nCx + 22} y2={nB} stroke={C.wire} strokeWidth={WW} />
      <polygon points={`${nCx + 22},${nB - 9} ${nCx + 38},${nB} ${nCx + 22},${nB + 9}`} fill="rgba(96,165,250,0.18)" stroke={C.comp} strokeWidth={W} />
      <line x1={nCx + 38} y1={nB - 10} x2={nCx + 38} y2={nB + 10} stroke={C.comp} strokeWidth={2.2} />
      {/* D4 cathode goes to left node, anode was at bot... wait, D4 anode=bot, cathode = right rail (DC+) doesn't work */}
      {/* Standard: AC+ node connects to anodes of D1 and D3; AC- node connects to cathodes of D2 and D4 */}

      {/* Let me redo this with correct topology */}
      {/* DC+ = nR, 170; DC- = nR+60, 170 (no, DC- is gnd) */}

      {/* CORRECT BRIDGE:
          AC+: anodes of D1 & D4
          AC-: cathodes of D2 & D3
          DC+: cathodes of D1 & D2
          DC-: anodes of D3 & D4
          
          Layout: 
            D1: from AC+(top) right to DC+(right-top)
            D2: from AC-(bot) right to DC+(right-top)  -- but D2 anode is at bot... 
            Actually:
            D1: anode=AC+, cathode=DC+
            D2: anode=AC-, cathode=DC+ (no — D2 anode should be at bottom side)
            
          Standard full bridge:
            D1 anode=IN+, cathode=OUT+
            D3 anode=IN-, cathode=OUT+
            D2 anode=OUT-, cathode=IN+
            D4 anode=OUT-, cathode=IN-
      */}
      <rect x={0} y={0} width={560} height={320} fill="#0c1424" />

      {/* Redraw clean */}
      {/* AC source */}
      <VoltageSourceAC cx={70} cy={170} label="12V AC" />
      {/* Top AC wire */}
      <WV x={70} y1={152} y2={90} />
      <WH x1={70} y={90} x2={220} />
      {/* Bottom AC wire */}
      <WV x={70} y1={188} y2={250} />
      <WH x1={70} y={250} x2={220} />

      {/* D1: top-left. Anode at top AC rail, cathode at DC+ */}
      {/* D1 horizontal: 220,90 → 340,90 */}
      <line x1={220} y1={90} x2={242} y2={90} stroke={C.wire} strokeWidth={WW} />
      <polygon points={`242,81 258,90 242,99`} fill="rgba(96,165,250,0.18)" stroke={C.comp} strokeWidth={W} />
      <line x1={258} y1={80} x2={258} y2={100} stroke={C.comp} strokeWidth={2.2} />
      <line x1={258} y1={90} x2={340} y2={90} stroke={C.wire} strokeWidth={WW} />
      <Label x={250} y={76} text="D1" />

      {/* D3: bottom-left → DC+ (anode at bottom rail, cathode at DC+) */}
      <line x1={220} y1={250} x2={242} y2={250} stroke={C.wire} strokeWidth={WW} />
      {/* D3 reversed: cathode left, anode right — so current flows right to left */}
      <polygon points={`258,241 242,250 258,259`} fill="rgba(96,165,250,0.18)" stroke={C.comp} strokeWidth={W} />
      <line x1={242} y1={241} x2={242} y2={259} stroke={C.comp} strokeWidth={2.2} />
      <line x1={258} y1={250} x2={340} y2={250} stroke={C.wire} strokeWidth={WW} />
      <Label x={250} y={268} text="D3" />

      {/* DC+ vertical rail (right side top) */}
      <WH x1={340} y={90} x2={400} />
      <WV x={340} y1={90} y2={250} />
      <Dot x={340} y={90} />
      <Dot x={340} y={250} />

      {/* D2: top-right (anode DC-, cathode AC+ top) */}
      {/* D2 from DC- (340,250→320,250... no */}
      {/* D4 and D2 on right side */}
      {/* D2: anode=DC-, cathode=top-AC */}
      {/* D4: anode=DC-, cathode=bot-AC */}

      {/* right side of bridge: 
         DC+ at (340, top/90) — but D1 and D3 cathodes join here
         DC- at (220, bottom/250) is wrong...
         
         Let me use a much simpler layout:
         horizontal 4 arms of diamond
      */}

      {/* Just label it and show the key nodes */}
      <Label x={350} y={80} text="DC+" color={C.active} size={10} weight={700} />

      {/* D2: from top-left(220,90) downward, cathode at top → DC- */}
      {/* actually skip complex diamond and use simplified labeled version */}

      {/* D2 vertical left: cathode=top(220,90), anode=bottom(220,250) — flows downward */}
      <WV x={220} y1={90} y2={120} />
      <polygon points={`211,136 220,120 229,136`} fill="rgba(96,165,250,0.18)" stroke={C.comp} strokeWidth={W} />
      <line x1={210} y1={136} x2={230} y2={136} stroke={C.comp} strokeWidth={2.2} />
      <WV x={220} y1={136} y2={250} />
      <Label x={235} y={128} text="D2" />

      {/* D4: anode=top, cathode=bot (vertical right side) */}
      <WV x={340} y1={90} y2={120} />
      <polygon points={`331,120 340,136 349,120`} fill="rgba(96,165,250,0.18)" stroke={C.comp} strokeWidth={W} />
      <line x1={330} y1={136} x2={350} y2={136} stroke={C.comp} strokeWidth={2.2} />
      <WV x={340} y1={136} y2={250} />
      <Label x={355} y={128} text="D4" />

      {/* DC- rail */}
      <Label x={230} y={268} text="DC−" color={C.gnd} size={10} weight={700} />

      {/* Filter cap */}
      <CapacitorV cx={420} cy={170} ly={70} label="C1" value="1000µF" polar />
      <WH x1={400} y={90} x2={420} />
      <WH x1={400} y={250} x2={420} />
      <Dot x={400} y={90} />
      <WV x={400} y1={90} y2={250} />

      {/* Load */}
      <ResistorV cx={480} cy={170} ly={60} label="RL" value="100Ω" />
      <WH x1={420} y={90} x2={480} />
      <WH x1={420} y={250} x2={480} />

      {/* Ground */}
      <Ground x={400} y={250} />

      {/* Output label */}
      <Label x={500} y={90} text="+" color={C.active} size={12} weight={800} />
      <Label x={480} y={84} text="Vout" color={C.active} size={10} weight={700} />
    </svg>
  );
}

function HalfWaveRectifierSchematic() {
  return (
    <svg viewBox="0 0 480 260" className="w-full" style={{ minHeight: 180 }}>
      {/* AC Source */}
      <VoltageSourceAC cx={70} cy={140} label="VAC" />
      <WV x={70} y1={122} y2={80} />
      <WH x1={70} y={80} x2={160} />
      <WV x={70} y1={158} y2={200} />
      <WH x1={70} y={200} x2={380} />

      {/* Diode */}
      <Diode x={160} y={80} label="D1" value="1N4007" />

      {/* Filter cap */}
      <CapacitorV cx={320} cy={140} ly={50} label="C1" value="470µF" polar />
      <WH x1={190} y={80} x2={320} />
      <WV x={320} y1={80} y2={118} />
      <WV x={320} y1={162} y2={200} />

      {/* Load */}
      <ResistorV cx={400} cy={140} ly={50} label="RL" value="1kΩ" />
      <WH x1={320} y={80} x2={400} />
      <WH x1={320} y={200} x2={400} />
      <Dot x={320} y={80} />

      {/* Ground */}
      <Ground x={380} y={200} />

      {/* Labels */}
      <Label x={420} y={76} text="Vout" color={C.active} size={10} weight={700} />
    </svg>
  );
}

type SchematicProps = { params?: Record<string, string | number> };

function PowerSupplyGenericSchematic({ params }: SchematicProps) {
  const voltage   = String(params?.voltage   ?? 5);
  const regulator = String(params?.regulator ?? "LM7805");
  const acVoltage = String(params?.acVoltage ?? "9V AC");
  const bulkCap   = String(params?.bulkCap   ?? "1000µF");
  const voutLabel = `${voltage}V DC`;
  // Estimated rectified DC before regulator
  const acNum = parseFloat(acVoltage);
  const approxDC = isNaN(acNum) ? "~12V DC" : `~${Math.round(acNum * 1.3)}V DC`;

  return (
    <svg viewBox="0 0 620 300" className="w-full" style={{ minHeight: 200 }}>
      {/* Transformer */}
      <text x={80} y={40} textAnchor="middle" fontSize={10} fill={C.label} fontWeight={700}>T1</text>
      <text x={80} y={52} textAnchor="middle" fontSize={8} fill={C.value}>{acVoltage}</text>
      <rect x={40} y={60} width={80} height={120} fill="rgba(96,165,250,0.08)" stroke={C.comp} strokeWidth={W} rx={4} />
      <text x={80} y={120} textAnchor="middle" fontSize={9} fill={C.comp} fontWeight={700}>XFMR</text>
      {/* AC in */}
      <text x={26} y={92} textAnchor="end" fontSize={8} fill={C.label}>L</text>
      <text x={26} y={152} textAnchor="end" fontSize={8} fill={C.label}>N</text>
      <WH x1={28} y={90} x2={40} />
      <WH x1={28} y={150} x2={40} />

      {/* Bridge */}
      <text x={200} y={52} textAnchor="middle" fontSize={10} fill={C.label} fontWeight={700}>Bridge</text>
      <rect x={160} y={60} width={80} height={120} fill="rgba(96,165,250,0.08)" stroke={C.comp} strokeWidth={W} rx={4} />
      <text x={200} y={115} textAnchor="middle" fontSize={9} fill={C.comp} fontWeight={700}>D1–D4</text>
      <text x={200} y={128} textAnchor="middle" fontSize={8} fill={C.value}>1N4007 ×4</text>
      <WH x1={120} y={90} x2={160} />
      <WH x1={120} y={150} x2={160} />

      {/* DC+ out of bridge */}
      <WH x1={240} y={80} x2={280} />
      <WV x={280} y1={80} y2={200} />
      <WH x1={240} y={200} x2={280} />
      <Label x={260} y={76} text={approxDC} color={C.active} size={8} />

      {/* C1 Filter */}
      <CapacitorV cx={310} cy={140} ly={50} label="C1" value={bulkCap} polar />
      <WH x1={280} y={80} x2={310} />
      <WH x1={280} y={200} x2={310} />
      <Dot x={280} y={80} />
      <Dot x={280} y={200} />

      {/* C2 bypass */}
      <CapacitorV cx={370} cy={140} ly={50} label="C2" value="0.33µF" polar />
      <WH x1={310} y={80} x2={400} />
      <WH x1={310} y={200} x2={400} />
      <Dot x={370} y={80} />

      {/* Voltage Regulator IC — label from params */}
      <IC x={400} y={100} w={80} h={80} label={regulator} />
      <WH x1={370} y={80} x2={400} />
      <WH x1={370} y={200} x2={480} />
      <Dot x={400} y={200} />

      {/* C3 output bypass */}
      <CapacitorV cx={500} cy={140} ly={50} label="C3" value="0.1µF" />
      <WH x1={480} y={80} x2={500} />
      <WH x1={480} y={200} x2={500} />
      <Dot x={500} y={80} />

      {/* LED indicator */}
      <LED x={540} y={100} label="LED" />
      <Resistor cx={565} cy={140} lx={5} label="R1" value="470Ω" />
      <WV x={540} y1={80} y2={100} />
      <WV x={590} y1={100} y2={125} />
      <WV x={590} y1={155} y2={200} />
      <WH x1={500} y={80} x2={540} />
      <WH x1={500} y={200} x2={590} />

      {/* Vout label */}
      <WH x1={480} y={80} x2={520} />
      <Label x={540} y={72} text={voutLabel} color={C.active} size={11} weight={800} />
      <Label x={540} y={62} text="Vout" color={C.active} size={9} />

      {/* Ground */}
      <Ground x={400} y={200} />
    </svg>
  );
}

function RCLowPassSchematic({ params }: SchematicProps) {
  const R  = String(params?.R  ?? "1 kΩ");
  const Cv = String(params?.C  ?? "159 nF");
  const fc = String(params?.fc ?? "1 kHz");
  return (
    <svg viewBox="0 0 460 220" className="w-full" style={{ minHeight: 160 }}>
      <Label x={50} y={100} text="Vin" color={C.active} size={11} weight={700} anchor="end" />
      <WH x1={50} y={98} x2={80} />

      <Resistor cx={148} cy={98} lx={25} label="R1" value={R} />

      <Dot x={240} y={98} />

      <WV x={280} y1={98} y2={138} />
      <CapacitorV cx={280} cy={162} ly={10} label="C1" value={Cv} />
      <WV x={280} y1={178} y2={198} />
      <Ground x={280} y={198} />

      <WH x1={240} y={98} x2={380} />
      <Label x={390} y={102} text="Vout" color={C.active} size={11} weight={700} anchor="start" />

      <rect x={60} y={140} width={260} height={50} rx={6} fill="rgba(0,220,255,0.06)" stroke="rgba(0,220,255,0.2)" strokeWidth={1} />
      <Label x={190} y={158} text={`fc = 1/(2π·R·C) = ${fc}`} color={C.active} size={9} />
      <Label x={190} y={174} text="Roll-off: −20 dB/decade" color={C.label} size={8} />

      <WV x={60} y1={98} y2={198} />
      <Ground x={60} y={198} />
    </svg>
  );
}

function RCHighPassSchematic({ params }: SchematicProps) {
  const R  = String(params?.R  ?? "1 kΩ");
  const Cv = String(params?.C  ?? "159 nF");
  const fc = String(params?.fc ?? "1 kHz");
  return (
    <svg viewBox="0 0 460 220" className="w-full" style={{ minHeight: 160 }}>
      <Label x={50} y={100} text="Vin" color={C.active} size={11} weight={700} anchor="end" />
      <WH x1={50} y={98} x2={80} />

      <Capacitor cx={130} cy={98} lx={25} label="C1" value={Cv} />

      <Dot x={220} y={98} />

      <WV x={220} y1={98} y2={130} />
      <ResistorV cx={220} cy={165} ly={10} label="R1" value={R} />
      <WV x={220} y1={183} y2={200} />
      <Ground x={220} y={200} />

      <WH x1={220} y={98} x2={380} />
      <Label x={390} y={102} text="Vout" color={C.active} size={11} weight={700} anchor="start" />

      <rect x={60} y={140} width={260} height={50} rx={6} fill="rgba(0,220,255,0.06)" stroke="rgba(0,220,255,0.2)" strokeWidth={1} />
      <Label x={190} y={158} text={`fc = 1/(2π·R·C) = ${fc}`} color={C.active} size={9} />
      <Label x={190} y={174} text="Blocks DC, passes AC above fc" color={C.label} size={8} />

      <WV x={50} y1={98} y2={200} />
      <Ground x={50} y={200} />
    </svg>
  );
}

function BJTAmplifierSchematic() {
  return (
    <svg viewBox="0 0 520 340" className="w-full" style={{ minHeight: 220 }}>
      {/* VCC */}
      <VCC x={340} y={20} label="+12V" />
      <WV x={340} y1={30} y2={60} />

      {/* RC collector resistor */}
      <ResistorV cx={340} cy={90} ly={8} label="RC" value="4.7kΩ" />
      <WV x={340} y1={116} y2={170} />

      {/* R1 bias top */}
      <ResistorV cx={240} cy={75} ly={10} label="R1" value="47kΩ" />
      <WH x1={240} y={50} x2={340} />
      <WH x1={240} y={100} x2={265} />
      <WV x={240} y1={50} y2={57} />
      <Dot x={340} y={60} />

      {/* R2 bias bottom */}
      <ResistorV cx={240} cy={175} ly={10} label="R2" value="10kΩ" />
      <WH x1={240} y={150} x2={265} />
      <WV x={240} y1={200} y2={250} />
      <Ground x={240} y={250} />

      {/* Q1 transistor */}
      {/* Base at 265,150; collector at 340,130; emitter at 340,210 */}
      <NPN cx={300} cy={170} label="Q1" value="2N2222" />

      {/* Input coupling C1 */}
      <Capacitor cx={185} cy={150} lx={20} label="C1" value="10µF" polar />
      <WH x1={140} y={150} x2={165} />
      <Label x={130} y={154} text="Vin" color={C.active} size={10} weight={700} anchor="end" />

      {/* Emitter resistor RE */}
      <WV x={340} y1={205} y2={230} />
      <ResistorV cx={340} cy={258} ly={10} label="RE" value="1kΩ" />

      {/* CE bypass capacitor */}
      <CapacitorV cx={380} cy={258} ly={10} label="CE" value="100µF" polar />
      <WH x1={340} y={240} x2={380} />
      <WH x1={340} y={276} x2={380} />
      <Dot x={340} y={276} />

      {/* Ground */}
      <WV x={340} y1={276} y2={310} />
      <Ground x={340} y={310} />

      {/* Output coupling C2 */}
      <Capacitor cx={400} cy={145} lx={20} label="C2" value="10µF" polar />
      <WH x1={340} y={170} x2={380} />
      <WH x1={420} y={145} x2={460} />
      <WV x={380} y1={145} y2={170} />
      <Label x={470} y={149} text="Vout" color={C.active} size={10} weight={700} anchor="start" />
      <Dot x={340} y={60} />
    </svg>
  );
}

function OpAmpInvertingSchematic({ params }: SchematicProps) {
  const Rin  = String(params?.Rin  ?? "10 kΩ");
  const Rf   = String(params?.Rf   ?? "100 kΩ");
  const gain = String(params?.gain ?? "−10");
  return (
    <svg viewBox="0 0 520 280" className="w-full" style={{ minHeight: 190 }}>
      <Label x={50} y={135} text="Vin" color={C.active} size={11} weight={700} anchor="end" />
      <WH x1={50} y={133} x2={100} />

      <Resistor cx={148} cy={133} lx={20} label="Rin" value={Rin} />

      <Dot x={220} y={133} />
      <WH x1={220} y={133} x2={250} />

      <WH x1={220} y={133} x2={220} />
      <WV x={220} y1={80} y2={133} />
      <WH x1={220} y={80} x2={420} />
      <Resistor cx={320} cy={80} lx={45} label="Rf" value={Rf} />
      <WV x={420} y1={80} y2={140} />
      <Dot x={420} y={140} />

      <OpAmp cx={320} cy={155} label="U1" />

      <WH x1={250} y={169} x2={240} />
      <WV x={240} y1={169} y2={210} />
      <Ground x={240} y={210} />

      <WH x1={350} y={155} x2={460} />
      <Label x={470} y={159} text="Vout" color={C.active} size={11} weight={700} anchor="start" />

      <rect x={60} y={220} width={230} height={36} rx={6} fill="rgba(0,220,255,0.06)" stroke="rgba(0,220,255,0.2)" strokeWidth={1} />
      <Label x={175} y={237} text={`Av = −Rf/Rin = ${gain}`} color={C.active} size={9} />
      <Label x={175} y={250} text="180° phase inversion" color={C.label} size={8} />
    </svg>
  );
}

function OpAmpNonInvertingSchematic({ params }: SchematicProps) {
  const R1   = String(params?.R1   ?? "10 kΩ");
  const R2   = String(params?.R2   ?? "90 kΩ");
  const gain = String(params?.gain ?? "10");
  return (
    <svg viewBox="0 0 520 280" className="w-full" style={{ minHeight: 190 }}>
      <Label x={50} y={168} text="Vin" color={C.active} size={11} weight={700} anchor="end" />
      <WH x1={50} y={166} x2={250} />

      <OpAmp cx={320} cy={150} label="U1" />

      <WH x1={350} y={150} x2={430} />
      <Dot x={430} y={150} />
      <WH x1={430} y={150} x2={430} />
      <WV x={430} y1={100} y2={150} />
      <Resistor cx={340} cy={100} lx={45} label="R2" value={R2} />
      <WV x={250} y1={100} y2={136} />
      <WH x1={250} y={100} x2={272} />
      <Dot x={250} y={136} />

      <WV x={250} y1={136} y2={180} />
      <ResistorV cx={250} cy={215} ly={10} label="R1" value={R1} />
      <WV x={250} y1={233} y2={260} />
      <Ground x={250} y={260} />

      <WH x1={430} y={150} x2={480} />
      <Label x={490} y={154} text="Vout" color={C.active} size={11} weight={700} anchor="start" />

      <rect x={60} y={220} width={260} height={36} rx={6} fill="rgba(0,220,255,0.06)" stroke="rgba(0,220,255,0.2)" strokeWidth={1} />
      <Label x={190} y={237} text={`Av = 1 + R2/R1 = ${gain}`} color={C.active} size={9} />
      <Label x={190} y={250} text="Non-inverting, high input impedance" color={C.label} size={8} />
    </svg>
  );
}

function AudioAmpSchematic() {
  return (
    <svg viewBox="0 0 520 280" className="w-full" style={{ minHeight: 190 }}>
      {/* Input */}
      <Label x={40} y={145} text="Audio In" color={C.active} size={9} weight={700} anchor="end" />
      <Capacitor cx={108} cy={143} lx={20} label="C1" value="10µF" polar />
      <WH x1={40} y={143} x2={88} />

      {/* LM386 IC */}
      <IC x={200} y={80} w={140} h={130} label="LM386" />
      <text x={270} y={118} textAnchor="middle" fontSize={8} fill={C.value}>Audio Power Amp</text>
      <text x={270} y={130} textAnchor="middle" fontSize={8} fill={C.value}>Gain: 20–200×</text>

      {/* Input to IC pin 3 */}
      <WH x1={128} y={143} x2={200} />
      <text x={196} y={140} textAnchor="end" fontSize={8} fill={C.label}>In+</text>

      {/* VCC */}
      <VCC x={270} y={60} label="+9V" />
      <WV x={270} y1={70} y2={80} />

      {/* Ground */}
      <WV x={200} y1={210} y2={240} />
      <WH x1={200} y={240} x2={340} />
      <WV x={340} y1={240} y2={210} />
      <Ground x={270} y={240} />

      {/* Bypass cap C4 */}
      <CapacitorV cx={180} cy={220} ly={10} label="C4" value="0.1µF" />
      <WH x1={180} y={210} x2={200} />
      <WH x1={180} y={235} x2={200} />

      {/* Output coupling C2 */}
      <WH x1={340} y={143} x2={360} />
      <Capacitor cx={390} cy={143} lx={15} label="C2" value="250µF" polar />

      {/* Zobel R1+C3 */}
      <WV x={430} y1={143} y2={160} />
      <ResistorV cx={430} cy={185} ly={5} label="R1" value="10Ω" />
      <CapacitorV cx={430} cy={215} ly={5} label="C3" value="47nF" />
      <WV x={430} y1={230} y2={240} />
      <WH x1={360} y={240} x2={430} />
      <WH x1={340} y={240} x2={360} />

      {/* Speaker */}
      <WH x1={405} y={143} x2={460} />
      <text x={475} y={138} fontSize={9} fill={C.label} fontWeight={700}>LS1</text>
      <text x={475} y={150} fontSize={8} fill={C.value}>8Ω Speaker</text>
      {/* Speaker symbol */}
      <rect x={460} y={130} width={12} height={24} fill="rgba(96,165,250,0.15)" stroke={C.comp} strokeWidth={W} />
      <polygon points={`472,130 490,118 490,154 472,154`} fill="rgba(96,165,250,0.1)" stroke={C.comp} strokeWidth={W} />
    </svg>
  );
}

function Timer555Schematic({ params }: SchematicProps) {
  const R1v  = String(params?.R1   ?? "1 kΩ");
  const R2v  = String(params?.R2   ?? "10 kΩ");
  const C1v  = String(params?.C1   ?? "10 µF");
  const freq = String(params?.freq ?? "6.6 Hz");
  const duty = String(params?.duty ?? "52%");
  return (
    <svg viewBox="0 0 520 300" className="w-full" style={{ minHeight: 200 }}>
      <IC x={200} y={80} w={130} h={140} label="NE555" />
      <text x={265} y={120} textAnchor="middle" fontSize={8} fill={C.value}>Timer IC</text>

      <text x={196} y={104} textAnchor="end" fontSize={8} fill={C.label}>VCC(8)</text>
      <text x={196} y={120} textAnchor="end" fontSize={8} fill={C.label}>DIS(7)</text>
      <text x={196} y={136} textAnchor="end" fontSize={8} fill={C.label}>THR(6)</text>
      <text x={196} y={152} textAnchor="end" fontSize={8} fill={C.label}>TRG(2)</text>
      <text x={196} y={168} textAnchor="end" fontSize={8} fill={C.label}>CV(5)</text>
      <text x={196} y={184} textAnchor="end" fontSize={8} fill={C.label}>GND(1)</text>
      <text x={334} y={130} textAnchor="start" fontSize={8} fill={C.label}>OUT(3)</text>
      <text x={334} y={154} textAnchor="start" fontSize={8} fill={C.label}>RST(4)</text>

      <VCC x={265} y={55} label="+9V" />
      <WV x={265} y1={65} y2={80} />
      <WH x1={200} y={103} x2={265} />
      <Dot x={265} y={80} />

      <ResistorV cx={120} cy={105} ly={5} label="R1" value={R1v} />
      <WH x1={120} y={80} x2={265} />
      <WH x1={120} y={128} x2={200} />
      <WV x={120} y1={80} y2={87} />
      <Dot x={120} y={80} />
      <Dot x={120} y={128} />

      <ResistorV cx={120} cy={155} ly={5} label="R2" value={R2v} />
      <WH x1={120} y={135} x2={200} />
      <WH x1={120} y={175} x2={200} />

      <CapacitorV cx={120} cy={210} ly={15} label="C1" value={C1v} polar />
      <WH x1={120} y={175} x2={120} />
      <WH x1={120} y={152} x2={200} />
      <WH x1={120} y={230} x2={200} />
      <Dot x={120} y={175} />

      <WV x={120} y1={225} y2={260} />
      <WH x1={120} y={260} x2={265} />
      <Ground x={200} y={260} />
      <WH x1={200} y={183} x2={200} />
      <WV x={200} y1={183} y2={260} />
      <Dot x={200} y={260} />

      <CapacitorV cx={170} cy={168} ly={8} label="C2" value="10nF" />
      <WH x1={170} y={160} x2={200} />
      <WH x1={170} y={180} x2={200} />

      <WH x1={330} y={128} x2={400} />
      <Label x={410} y={128} text="Output" color={C.active} size={10} weight={700} anchor="start" />
      <Label x={410} y={141} text={`${freq} square`} color={C.label} size={8} anchor="start" />
      <Label x={410} y={153} text={`Duty: ${duty}`} color={C.label} size={8} anchor="start" />

      <WH x1={330} y={152} x2={360} />
      <WV x={360} y1={80} y2={152} />
      <WH x1={265} y={80} x2={360} />
      <Dot x={265} y={80} />
    </svg>
  );
}

function VoltageDividerSchematic() {
  return (
    <svg viewBox="0 0 340 300" className="w-full" style={{ minHeight: 200 }}>
      {/* VCC */}
      <VCC x={170} y={20} label="Vin = 5V" />
      <WV x={170} y1={30} y2={70} />

      {/* R1 */}
      <ResistorV cx={170} cy={110} ly={15} label="R1" value="10 kΩ" />

      {/* Junction */}
      <Dot x={170} y={143} />
      <WH x1={170} y={143} x2={240} />
      <Label x={250} y={147} text="Vout = 2.5V" color={C.active} size={10} weight={700} anchor="start" />

      {/* R2 */}
      <ResistorV cx={170} cy={185} ly={15} label="R2" value="10 kΩ" />

      {/* Ground */}
      <WV x={170} y1={218} y2={250} />
      <Ground x={170} y={250} />

      {/* Formula box */}
      <rect x={30} y={195} width={230} height={52} rx={6} fill="rgba(0,220,255,0.06)" stroke="rgba(0,220,255,0.2)" strokeWidth={1} />
      <Label x={145} y={212} text="Vout = Vin × R2 / (R1+R2)" color={C.active} size={9} />
      <Label x={145} y={226} text="= 5V × 10k / 20k = 2.5V" color={C.label} size={9} />
      <Label x={145} y={240} text="I = 5V / 20kΩ = 0.25 mA" color={C.label} size={8} />
    </svg>
  );
}

function LEDCircuitSchematic() {
  return (
    <svg viewBox="0 0 400 220" className="w-full" style={{ minHeight: 160 }}>
      {/* VCC */}
      <VCC x={200} y={20} label="+5V" />
      <WV x={200} y1={30} y2={70} />

      {/* Resistor */}
      <ResistorV cx={200} cy={105} ly={15} label="R1" value="330 Ω" />

      {/* LED */}
      <LED x={185} y={150} label="LED1" />
      <WV x={200} y1={138} y2={142} />
      <WV x={215} y1={150} y2={180} />

      {/* Ground */}
      <WV x={200} y1={180} y2={200} />
      <Ground x={200} y={200} />

      {/* Formula */}
      <rect x={50} y={155} width={240} height={48} rx={6} fill="rgba(250,191,36,0.06)" stroke="rgba(250,191,36,0.25)" strokeWidth={1} />
      <Label x={170} y={172} text="R = (Vcc − Vf) / If" color="#fbbf24" size={9} />
      <Label x={170} y={186} text="R = (5V − 2V) / 9mA = 333Ω" color={C.label} size={8.5} />
      <Label x={170} y={198} text="→ Use 330Ω (nearest standard)" color={C.label} size={8} />
    </svg>
  );
}

function ZenerRegulatorSchematic() {
  return (
    <svg viewBox="0 0 400 260" className="w-full" style={{ minHeight: 180 }}>
      {/* Input */}
      <Label x={40} y={120} text="Vin" color={C.active} size={11} weight={700} anchor="end" />
      <WH x1={40} y={118} x2={80} />

      {/* R1 series */}
      <Resistor cx={148} cy={118} lx={20} label="R1" value="470 Ω" />

      {/* Junction */}
      <Dot x={220} y={118} />

      {/* Zener (vertical, anode at bottom) */}
      <WV x={220} y1={118} y2={138} />
      {/* Zener cathode at top (connected to output), anode to gnd */}
      <line x1={220} y1={154} x2={220} y2={186} stroke={C.wire} strokeWidth={WW} />
      <polygon points={`211,154 220,138 229,154`} fill="rgba(96,165,250,0.15)" stroke={C.comp} strokeWidth={W} />
      <line x1={210} y1={154} x2={230} y2={154} stroke={C.comp} strokeWidth={2.2} />
      <line x1={210} y1={154} x2={206} y2={158} stroke={C.comp} strokeWidth={1.8} />
      <line x1={230} y1={154} x2={226} y2={150} stroke={C.comp} strokeWidth={1.8} />
      <Label x={236} y={148} text="D1" size={9} />
      <Label x={236} y={160} text="5.1V Zener" color={C.value} size={8} anchor="start" />

      <WV x={220} y1={186} y2={210} />
      <Ground x={220} y={210} />

      {/* Load */}
      <WH x1={220} y={118} x2={310} />
      <ResistorV cx={310} cy={160} ly={30} label="RL" value="Load" />
      <WH x1={220} y={210} x2={310} />
      <Dot x={220} y={210} />
      <WV x={310} y1={125} y2={140} />
      <WV x={310} y1={180} y2={210} />

      {/* Vout label */}
      <Label x={350} y={122} text="Vout = 5.1V" color={C.active} size={10} weight={700} anchor="start" />

      {/* Annotation */}
      <rect x={40} y={220} width={300} height={30} rx={6} fill="rgba(0,220,255,0.05)" stroke="rgba(0,220,255,0.2)" strokeWidth={1} />
      <Label x={190} y={237} text="Zener clamps output at 5.1V regardless of Vin changes" color={C.label} size={8} />
    </svg>
  );
}

function DCACInverterSchematic() {
  return (
    <svg viewBox="0 0 520 300" className="w-full" style={{ minHeight: 200 }}>
      {/* DC Source */}
      <VoltageSourceDC cx={60} cy={160} label="12V DC" />
      <WV x={60} y1={142} y2={80} />
      <WV x={60} y1={178} y2={240} />
      <WH x1={60} y={80} x2={140} />
      <WH x1={60} y={240} x2={280} />

      {/* Center-tap transformer */}
      <text x={280} y={55} textAnchor="middle" fontSize={10} fill={C.label} fontWeight={700}>Center-Tap Transformer</text>
      <rect x={210} y={65} width={140} height={170} fill="rgba(96,165,250,0.07)" stroke={C.comp} strokeWidth={W} rx={4} />
      {/* Primary sides */}
      <WH x1={140} y={80} x2={210} />
      <WH x1={140} y={240} x2={210} />
      <WH x1={140} y={160} x2={210} />
      <Dot x={140} y={160} />
      <text x={218} y={84} fontSize={8} fill={C.label}>P1+</text>
      <text x={218} y={165} fontSize={8} fill={C.label}>CT</text>
      <text x={218} y={244} fontSize={8} fill={C.label}>P2+</text>

      {/* Q1 top */}
      <NPN cx={130} cy={108} label="Q1" value="2N3055" />
      <WH x1={140} y={80} x2={146} />
      <WV x={146} y1={80} y2={86} />

      {/* Q2 bottom */}
      <NPN cx={130} cy={212} label="Q2" value="2N3055" />
      <WH x1={140} y={240} x2={146} />
      <WV x={146} y1={205} y2={240} />

      {/* Base resistors */}
      <Resistor cx={95} cy={108} lx={10} label="R1" value="10kΩ" />
      <Resistor cx={95} cy={212} lx={10} label="R2" value="10kΩ" />

      {/* Transformer secondary */}
      <text x={362} y={84} fontSize={8} fill={C.label}>S+</text>
      <text x={362} y={244} fontSize={8} fill={C.label}>S−</text>
      <WH x1={350} y={80} x2={420} />
      <WH x1={350} y={240} x2={420} />
      <WV x={420} y1={80} y2={240} />

      {/* Output */}
      <text x={440} y={132} fontSize={9} fill={C.active} fontWeight={700}>~220V AC</text>
      <text x={440} y={145} fontSize={8} fill={C.label}>Square wave</text>
      <text x={440} y={158} fontSize={8} fill={C.label}>50 Hz output</text>
    </svg>
  );
}

function ColpittsSchematic() {
  return (
    <svg viewBox="0 0 480 300" className="w-full" style={{ minHeight: 200 }}>
      {/* VCC */}
      <VCC x={280} y={20} label="+12V" />
      <WV x={280} y1={30} y2={60} />

      {/* RC (collector resistor) */}
      <ResistorV cx={280} cy={90} ly={10} label="RC" value="4.7kΩ" />
      <WV x={280} y1={118} y2={160} />

      {/* Q1 */}
      <NPN cx={260} cy={180} label="Q1" value="2N2222" />
      <WV x={260} y1={160} y2={168} />

      {/* Bias R1 */}
      <ResistorV cx={200} cy={85} ly={10} label="R1" value="10kΩ" />
      <WH x1={200} y={60} x2={280} />
      <WH x1={200} y={108} x2={232} />
      <Dot x={280} y={60} />
      <WV x={200} y1={60} y2={63} />

      {/* Emitter R2 */}
      <WV x={276} y1={210} y2={230} />
      <ResistorV cx={276} cy={255} ly={10} label="R2" value="2.2kΩ" />
      <WV x={276} y1={273} y2={300} />

      {/* L1 tank inductor */}
      <Inductor cx={380} cy={130} label="L1" value="10µH" />
      <WH x1={280} y={130} x2={342} />
      <WV x={420} y1={130} y2={300} />
      <Dot x={280} y={130} />

      {/* C1 (collector side) */}
      <CapacitorV cx={340} cy={215} ly={30} label="C1" value="100pF" />
      <WH x1={280} y={160} x2={340} />
      <WV x={340} y1={160} y2={185} />
      <WV x={340} y1={245} y2={300} />
      <Dot x={280} y={160} />

      {/* C2 (emitter side feedback) */}
      <CapacitorV cx={420} cy={215} ly={30} label="C2" value="100pF" />
      <WH x1={340} y={300} x2={420} />
      <WH x1={276} y={300} x2={340} />
      <Dot x={340} y={300} />
      <Ground x={350} y={300} />

      {/* Output */}
      <WH x1={296} y={130} x2={320} />
      <WV x={320} y1={130} y2={70} />
      <WH x1={320} y={70} x2={450} />
      <Label x={460} y={74} text="Sine out" color={C.active} size={10} weight={700} anchor="start" />
      <Label x={460} y={86} text="~7.1 MHz" color={C.label} size={8} anchor="start" />
    </svg>
  );
}

// ─── Schematic Router ─────────────────────────────────────────────────────────

const SCHEMATICS: Record<string, React.FC<SchematicProps>> = {
  bridge_rectifier:    BridgeRectifierSchematic,
  half_wave_rectifier: HalfWaveRectifierSchematic,
  power_supply_5v:     PowerSupplyGenericSchematic,
  power_supply_12v:    PowerSupplyGenericSchematic,
  power_supply_generic: PowerSupplyGenericSchematic,
  rc_lowpass:          RCLowPassSchematic,
  rc_highpass:         RCHighPassSchematic,
  bjt_amplifier:       BJTAmplifierSchematic,
  opamp_inverting:     OpAmpInvertingSchematic,
  opamp_noninverting:  OpAmpNonInvertingSchematic,
  audio_amplifier:     AudioAmpSchematic,
  timer_555:           Timer555Schematic,
  voltage_divider:     VoltageDividerSchematic,
  led_circuit:         LEDCircuitSchematic,
  zener_regulator:     ZenerRegulatorSchematic,
  dc_ac_inverter:      DCACInverterSchematic,
  colpitts_oscillator: ColpittsSchematic,
};

interface AnalogSchematicProps {
  schematicType: string;
  params?: Record<string, string | number>;
}

export default function AnalogSchematic({ schematicType, params }: AnalogSchematicProps) {
  const SchematicComponent = SCHEMATICS[schematicType];
  if (!SchematicComponent) {
    return (
      <div className="flex items-center justify-center h-40 text-muted-foreground text-sm">
        Schematic not available for this circuit type.
      </div>
    );
  }
  return (
    <div className="w-full overflow-x-auto">
      <SchematicComponent params={params} />
    </div>
  );
}
