/**
 * circuitEngine.ts
 * ----------------
 * Core logic engine for digital circuits.
 * Handles:
 *  - Parsing natural-language prompts into digital circuit definitions
 *  - Evaluating gate logic (AND, OR, XOR, NOT, NAND, NOR, XNOR)
 *  - Computing full truth tables
 *  - Auto-layout for SVG rendering
 *  - Unified prompt classification (digital vs analog)
 */

import { matchAnalogCircuit } from "./analogCircuits";
import type { AnalogCircuit } from "./analogCircuits";

// ─── Types ────────────────────────────────────────────────────────────────────

export type GateType = "AND" | "OR" | "XOR" | "NOT" | "NAND" | "NOR" | "XNOR" | "INPUT" | "OUTPUT";

export interface Gate {
  id: string;
  type: GateType;
  label: string;
  inputs: string[];
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface Wire {
  id: string;
  fromId: string;
  toId: string;
  toInputIndex: number;
}

export interface Circuit {
  name: string;
  description: string;
  gates: Gate[];
  wires: Wire[];
  inputIds: string[];
  outputIds: string[];
  inputLabels: string[];
  outputLabels: string[];
}

export interface TruthTableRow {
  inputs: number[];
  outputs: number[];
  isActive: boolean;
}

/** Result of prompt classification */
export type PromptResult =
  | { kind: "digital";  circuit: Circuit }
  | { kind: "analog";   circuit: AnalogCircuit }
  | { kind: "unknown" };

// ─── Gate Evaluation ──────────────────────────────────────────────────────────

export function evaluateGate(type: GateType, inputs: number[]): number {
  switch (type) {
    case "AND":    return inputs.reduce((a, b) => a & b, 1);
    case "OR":     return inputs.reduce((a, b) => a | b, 0);
    case "XOR":    return inputs.reduce((a, b) => a ^ b, 0);
    case "NOT":    return inputs[0] === 1 ? 0 : 1;
    case "NAND":   return inputs.reduce((a, b) => a & b, 1) === 1 ? 0 : 1;
    case "NOR":    return inputs.reduce((a, b) => a | b, 0) === 0 ? 1 : 0;
    case "XNOR":   return inputs.reduce((a, b) => a ^ b, 0) === 0 ? 1 : 0;
    case "INPUT":  return inputs[0] ?? 0;
    case "OUTPUT": return inputs[0] ?? 0;
    default:       return 0;
  }
}

export function evaluateCircuit(
  circuit: Circuit,
  inputValues: Record<string, number>
): Record<string, number> {
  const values: Record<string, number> = { ...inputValues };
  const visited = new Set<string>();

  function evaluate(gateId: string): number {
    if (values[gateId] !== undefined) return values[gateId];
    if (visited.has(gateId)) return 0;
    visited.add(gateId);
    const gate = circuit.gates.find((g) => g.id === gateId);
    if (!gate) return 0;
    if (gate.type === "INPUT") { values[gateId] = inputValues[gateId] ?? 0; return values[gateId]; }
    const inputVals = gate.inputs.map((id) => evaluate(id));
    values[gateId] = evaluateGate(gate.type, inputVals);
    return values[gateId];
  }

  circuit.gates.forEach((g) => evaluate(g.id));
  return values;
}

// ─── Truth Table ──────────────────────────────────────────────────────────────

export function generateTruthTable(
  circuit: Circuit,
  currentInputValues: Record<string, number>
): TruthTableRow[] {
  const n = circuit.inputIds.length;
  const rows: TruthTableRow[] = [];

  for (let i = 0; i < Math.pow(2, n); i++) {
    const inputValues: Record<string, number> = {};
    circuit.inputIds.forEach((id, idx) => {
      inputValues[id] = (i >> (n - 1 - idx)) & 1;
    });
    const allValues = evaluateCircuit(circuit, inputValues);
    const inputs = circuit.inputIds.map((id) => inputValues[id]);
    const outputs = circuit.outputIds.map((id) => allValues[id] ?? 0);
    const isActive = circuit.inputIds.every((id) => inputValues[id] === (currentInputValues[id] ?? 0));
    rows.push({ inputs, outputs, isActive });
  }
  return rows;
}

// ─── Layout ───────────────────────────────────────────────────────────────────

function layoutCircuit(circuit: Omit<Circuit, "gates"> & { gates: Omit<Gate, "x" | "y">[] }): Circuit {
  const COL_WIDTH = 160;
  const ROW_HEIGHT = 80;
  const GATE_W = 80;
  const GATE_H = 44;
  const PADDING_X = 60;
  const PADDING_Y = 60;

  const depthMap: Record<string, number> = {};

  function getDepth(gateId: string): number {
    if (depthMap[gateId] !== undefined) return depthMap[gateId];
    const gate = circuit.gates.find((g) => g.id === gateId);
    if (!gate || gate.type === "INPUT") { depthMap[gateId] = 0; return 0; }
    const d = 1 + Math.max(0, ...gate.inputs.map(getDepth));
    depthMap[gateId] = d;
    return d;
  }

  circuit.gates.forEach((g) => getDepth(g.id));

  const columns: Record<number, string[]> = {};
  circuit.gates.forEach((g) => {
    const d = depthMap[g.id] ?? 0;
    if (!columns[d]) columns[d] = [];
    columns[d].push(g.id);
  });

  const gateMap: Record<string, Gate> = {};
  Object.entries(columns).forEach(([colStr, ids]) => {
    const col = Number(colStr);
    ids.forEach((id, row) => {
      const g = circuit.gates.find((g) => g.id === id)!;
      gateMap[id] = { ...g, x: PADDING_X + col * COL_WIDTH, y: PADDING_Y + row * ROW_HEIGHT, width: GATE_W, height: GATE_H };
    });
  });

  return { ...circuit, gates: Object.values(gateMap) } as Circuit;
}

// ─── Digital Circuit Definitions ─────────────────────────────────────────────

function makeHalfAdder(): Circuit {
  return layoutCircuit({
    name: "Half Adder",
    description: "Adds two single bits. Produces Sum (XOR) and Carry (AND).",
    inputIds: ["inA", "inB"],
    outputIds: ["outSum", "outCarry"],
    inputLabels: ["A", "B"],
    outputLabels: ["Sum", "Carry"],
    wires: [
      { id: "w1", fromId: "inA",  toId: "gXOR",     toInputIndex: 0 },
      { id: "w2", fromId: "inB",  toId: "gXOR",     toInputIndex: 1 },
      { id: "w3", fromId: "inA",  toId: "gAND",     toInputIndex: 0 },
      { id: "w4", fromId: "inB",  toId: "gAND",     toInputIndex: 1 },
      { id: "w5", fromId: "gXOR", toId: "outSum",   toInputIndex: 0 },
      { id: "w6", fromId: "gAND", toId: "outCarry", toInputIndex: 0 },
    ],
    gates: [
      { id: "inA",      type: "INPUT",  label: "A",      inputs: [],              width: 0, height: 0 },
      { id: "inB",      type: "INPUT",  label: "B",      inputs: [],              width: 0, height: 0 },
      { id: "gXOR",     type: "XOR",    label: "XOR",    inputs: ["inA", "inB"],  width: 0, height: 0 },
      { id: "gAND",     type: "AND",    label: "AND",    inputs: ["inA", "inB"],  width: 0, height: 0 },
      { id: "outSum",   type: "OUTPUT", label: "Sum",    inputs: ["gXOR"],        width: 0, height: 0 },
      { id: "outCarry", type: "OUTPUT", label: "Carry",  inputs: ["gAND"],        width: 0, height: 0 },
    ],
  });
}

function makeFullAdder(): Circuit {
  return layoutCircuit({
    name: "Full Adder",
    description: "Adds three single bits (A, B, Cin). Produces Sum and Carry-out.",
    inputIds: ["inA", "inB", "inCin"],
    outputIds: ["outSum", "outCout"],
    inputLabels: ["A", "B", "Cin"],
    outputLabels: ["Sum", "Cout"],
    wires: [
      { id: "w1",  fromId: "inA",   toId: "xor1",    toInputIndex: 0 },
      { id: "w2",  fromId: "inB",   toId: "xor1",    toInputIndex: 1 },
      { id: "w3",  fromId: "xor1",  toId: "xor2",    toInputIndex: 0 },
      { id: "w4",  fromId: "inCin", toId: "xor2",    toInputIndex: 1 },
      { id: "w5",  fromId: "inA",   toId: "and1",    toInputIndex: 0 },
      { id: "w6",  fromId: "inB",   toId: "and1",    toInputIndex: 1 },
      { id: "w7",  fromId: "xor1",  toId: "and2",    toInputIndex: 0 },
      { id: "w8",  fromId: "inCin", toId: "and2",    toInputIndex: 1 },
      { id: "w9",  fromId: "and1",  toId: "or1",     toInputIndex: 0 },
      { id: "w10", fromId: "and2",  toId: "or1",     toInputIndex: 1 },
      { id: "w11", fromId: "xor2",  toId: "outSum",  toInputIndex: 0 },
      { id: "w12", fromId: "or1",   toId: "outCout", toInputIndex: 0 },
    ],
    gates: [
      { id: "inA",     type: "INPUT",  label: "A",    inputs: [],                  width: 0, height: 0 },
      { id: "inB",     type: "INPUT",  label: "B",    inputs: [],                  width: 0, height: 0 },
      { id: "inCin",   type: "INPUT",  label: "Cin",  inputs: [],                  width: 0, height: 0 },
      { id: "xor1",    type: "XOR",    label: "XOR",  inputs: ["inA", "inB"],      width: 0, height: 0 },
      { id: "and1",    type: "AND",    label: "AND",  inputs: ["inA", "inB"],      width: 0, height: 0 },
      { id: "xor2",    type: "XOR",    label: "XOR",  inputs: ["xor1", "inCin"],   width: 0, height: 0 },
      { id: "and2",    type: "AND",    label: "AND",  inputs: ["xor1", "inCin"],   width: 0, height: 0 },
      { id: "or1",     type: "OR",     label: "OR",   inputs: ["and1", "and2"],    width: 0, height: 0 },
      { id: "outSum",  type: "OUTPUT", label: "Sum",  inputs: ["xor2"],            width: 0, height: 0 },
      { id: "outCout", type: "OUTPUT", label: "Cout", inputs: ["or1"],             width: 0, height: 0 },
    ],
  });
}

function makeSingleGate(type: GateType, name: string, desc: string): Circuit {
  const twoInput = type !== "NOT";
  return layoutCircuit({
    name,
    description: desc,
    inputIds: twoInput ? ["inA", "inB"] : ["inA"],
    outputIds: ["outY"],
    inputLabels: twoInput ? ["A", "B"] : ["A"],
    outputLabels: ["Y"],
    wires: [
      ...(twoInput ? [
        { id: "w1", fromId: "inA",   toId: "gate", toInputIndex: 0 },
        { id: "w2", fromId: "inB",   toId: "gate", toInputIndex: 1 },
      ] : [
        { id: "w1", fromId: "inA",   toId: "gate", toInputIndex: 0 },
      ]),
      { id: "w3", fromId: "gate", toId: "outY", toInputIndex: 0 },
    ],
    gates: [
      { id: "inA",  type: "INPUT",  label: "A",    inputs: [],                                     width: 0, height: 0 },
      ...(twoInput ? [{ id: "inB",  type: "INPUT" as GateType, label: "B", inputs: [], width: 0, height: 0 }] : []),
      { id: "gate", type,           label: type,   inputs: twoInput ? ["inA", "inB"] : ["inA"],   width: 0, height: 0 },
      { id: "outY", type: "OUTPUT", label: "Y",    inputs: ["gate"],                               width: 0, height: 0 },
    ],
  });
}

function makeSRLatch(): Circuit {
  return layoutCircuit({
    name: "SR Latch (NOR-based)",
    description: "Set-Reset latch built from two cross-coupled NOR gates. Basic memory element.",
    inputIds: ["inS", "inR"],
    outputIds: ["outQ", "outQbar"],
    inputLabels: ["S", "R"],
    outputLabels: ["Q", "Q̄"],
    wires: [
      { id: "w1", fromId: "inS",   toId: "nor1", toInputIndex: 0 },
      { id: "w2", fromId: "nor2",  toId: "nor1", toInputIndex: 1 },
      { id: "w3", fromId: "inR",   toId: "nor2", toInputIndex: 0 },
      { id: "w4", fromId: "nor1",  toId: "nor2", toInputIndex: 1 },
      { id: "w5", fromId: "nor1",  toId: "outQ",    toInputIndex: 0 },
      { id: "w6", fromId: "nor2",  toId: "outQbar", toInputIndex: 0 },
    ],
    gates: [
      { id: "inS",     type: "INPUT",  label: "S",   inputs: [],               width: 0, height: 0 },
      { id: "inR",     type: "INPUT",  label: "R",   inputs: [],               width: 0, height: 0 },
      { id: "nor1",    type: "NOR",    label: "NOR", inputs: ["inS", "nor2"],  width: 0, height: 0 },
      { id: "nor2",    type: "NOR",    label: "NOR", inputs: ["inR", "nor1"],  width: 0, height: 0 },
      { id: "outQ",    type: "OUTPUT", label: "Q",   inputs: ["nor1"],         width: 0, height: 0 },
      { id: "outQbar", type: "OUTPUT", label: "Q̄",   inputs: ["nor2"],        width: 0, height: 0 },
    ],
  });
}

function makeMux2to1(): Circuit {
  return layoutCircuit({
    name: "2-to-1 Multiplexer",
    description: "Selects one of two inputs (A or B) based on select line S. Y = S?B:A",
    inputIds: ["inA", "inB", "inS"],
    outputIds: ["outY"],
    inputLabels: ["A", "B", "S"],
    outputLabels: ["Y"],
    wires: [
      { id: "w1", fromId: "inS",   toId: "notS",  toInputIndex: 0 },
      { id: "w2", fromId: "notS",  toId: "and1",  toInputIndex: 0 },
      { id: "w3", fromId: "inA",   toId: "and1",  toInputIndex: 1 },
      { id: "w4", fromId: "inS",   toId: "and2",  toInputIndex: 0 },
      { id: "w5", fromId: "inB",   toId: "and2",  toInputIndex: 1 },
      { id: "w6", fromId: "and1",  toId: "or1",   toInputIndex: 0 },
      { id: "w7", fromId: "and2",  toId: "or1",   toInputIndex: 1 },
      { id: "w8", fromId: "or1",   toId: "outY",  toInputIndex: 0 },
    ],
    gates: [
      { id: "inA",  type: "INPUT",  label: "A",   inputs: [],              width: 0, height: 0 },
      { id: "inB",  type: "INPUT",  label: "B",   inputs: [],              width: 0, height: 0 },
      { id: "inS",  type: "INPUT",  label: "S",   inputs: [],              width: 0, height: 0 },
      { id: "notS", type: "NOT",    label: "NOT", inputs: ["inS"],         width: 0, height: 0 },
      { id: "and1", type: "AND",    label: "AND", inputs: ["notS", "inA"], width: 0, height: 0 },
      { id: "and2", type: "AND",    label: "AND", inputs: ["inS",  "inB"], width: 0, height: 0 },
      { id: "or1",  type: "OR",     label: "OR",  inputs: ["and1", "and2"],width: 0, height: 0 },
      { id: "outY", type: "OUTPUT", label: "Y",   inputs: ["or1"],         width: 0, height: 0 },
    ],
  });
}

function makeComparator(): Circuit {
  return layoutCircuit({
    name: "1-bit Comparator",
    description: "Compares two 1-bit numbers A and B. Outputs: A=B, A>B, A<B.",
    inputIds: ["inA", "inB"],
    outputIds: ["outEQ", "outAGT", "outALT"],
    inputLabels: ["A", "B"],
    outputLabels: ["A=B", "A>B", "A<B"],
    wires: [
      { id: "w1",  fromId: "inA",  toId: "xnor1",  toInputIndex: 0 },
      { id: "w2",  fromId: "inB",  toId: "xnor1",  toInputIndex: 1 },
      { id: "w3",  fromId: "inA",  toId: "notA",   toInputIndex: 0 },
      { id: "w4",  fromId: "inB",  toId: "notB",   toInputIndex: 0 },
      { id: "w5",  fromId: "inA",  toId: "andAGT", toInputIndex: 0 },
      { id: "w6",  fromId: "notB", toId: "andAGT", toInputIndex: 1 },
      { id: "w7",  fromId: "notA", toId: "andALT", toInputIndex: 0 },
      { id: "w8",  fromId: "inB",  toId: "andALT", toInputIndex: 1 },
      { id: "w9",  fromId: "xnor1",  toId: "outEQ",  toInputIndex: 0 },
      { id: "w10", fromId: "andAGT", toId: "outAGT", toInputIndex: 0 },
      { id: "w11", fromId: "andALT", toId: "outALT", toInputIndex: 0 },
    ],
    gates: [
      { id: "inA",    type: "INPUT",  label: "A",    inputs: [],              width: 0, height: 0 },
      { id: "inB",    type: "INPUT",  label: "B",    inputs: [],              width: 0, height: 0 },
      { id: "notA",   type: "NOT",    label: "NOT",  inputs: ["inA"],         width: 0, height: 0 },
      { id: "notB",   type: "NOT",    label: "NOT",  inputs: ["inB"],         width: 0, height: 0 },
      { id: "xnor1",  type: "XNOR",   label: "XNOR", inputs: ["inA", "inB"],  width: 0, height: 0 },
      { id: "andAGT", type: "AND",    label: "AND",  inputs: ["inA", "notB"], width: 0, height: 0 },
      { id: "andALT", type: "AND",    label: "AND",  inputs: ["notA", "inB"], width: 0, height: 0 },
      { id: "outEQ",  type: "OUTPUT", label: "A=B",  inputs: ["xnor1"],       width: 0, height: 0 },
      { id: "outAGT", type: "OUTPUT", label: "A>B",  inputs: ["andAGT"],      width: 0, height: 0 },
      { id: "outALT", type: "OUTPUT", label: "A<B",  inputs: ["andALT"],      width: 0, height: 0 },
    ],
  });
}

// ─── Digital Prompt Parser ────────────────────────────────────────────────────

function parseDigitalPrompt(prompt: string): Circuit | null {
  const p = prompt.toLowerCase().trim();

  if (p.includes("half adder") || p.includes("half-adder") || p === "ha") return makeHalfAdder();
  if (p.includes("full adder") || p.includes("full-adder") || p === "fa") return makeFullAdder();
  if (p.includes("sr latch") || p.includes("set reset") || p.includes("sr flip")) return makeSRLatch();
  if (p.includes("mux") || p.includes("multiplexer") || p.includes("2 to 1") || p.includes("2-to-1")) return makeMux2to1();
  if (p.includes("comparator") || p.includes("compare")) return makeComparator();
  if (p.includes("nand")) return makeSingleGate("NAND", "NAND Gate", "NOT-AND gate. Output is 0 only when all inputs are 1.");
  if (p.includes("nor"))  return makeSingleGate("NOR",  "NOR Gate",  "NOT-OR gate. Output is 1 only when all inputs are 0.");
  if (p.includes("xnor") || p.includes("x-nor")) return makeSingleGate("XNOR", "XNOR Gate", "Exclusive-NOR. Output is 1 when inputs are equal.");
  if (p.includes("xor")  || p.includes("exclusive or")) return makeSingleGate("XOR", "XOR Gate", "Exclusive-OR. Output is 1 when inputs differ.");
  if ((p.includes("and") && !p.includes("adder") && !p.includes("nand"))) return makeSingleGate("AND", "AND Gate", "Output is 1 only when all inputs are 1.");
  if (p.includes("or gate") || p === "or" || (p.includes("or") && !p.includes("xor") && !p.includes("nor") && !p.includes("adder") && !p.includes("oscillator"))) return makeSingleGate("OR", "OR Gate", "Output is 1 when at least one input is 1.");
  if (p.includes("not gate") || p === "not" || p.includes("inverter") || p.includes("invert") ) return makeSingleGate("NOT", "NOT Gate", "Inverts the input. Output is opposite of input.");
  if (p.includes("adder")) return makeHalfAdder();

  return null;
}

// ─── Unified Prompt Classifier ────────────────────────────────────────────────

/** Classify any electronics prompt as digital, analog, or unknown */
export function classifyPrompt(prompt: string): PromptResult {
  const p = prompt.toLowerCase().trim();

  // Try digital first (logic gates, adders, latches, muxes)
  const digitalKeywords = [
    "gate", "adder", "latch", "flip flop", "mux", "multiplexer",
    "comparator", "xor", "xnor", "nand", "nor", "and gate", "or gate",
    "not gate", "logic", "binary", "boolean", "digital",
  ];

  const isLikelyDigital = digitalKeywords.some((kw) => p.includes(kw));

  if (isLikelyDigital) {
    const digital = parseDigitalPrompt(p);
    if (digital) return { kind: "digital", circuit: digital };
  }

  // Try analog
  const analog = matchAnalogCircuit(p);
  if (analog) return { kind: "analog", circuit: analog };

  // Try digital as fallback (even without strong keywords)
  const digital = parseDigitalPrompt(p);
  if (digital) return { kind: "digital", circuit: digital };

  return { kind: "unknown" };
}

// ─── Example Prompts ──────────────────────────────────────────────────────────

export const DIGITAL_EXAMPLE_PROMPTS = [
  "Half Adder",
  "Full Adder",
  "AND Gate",
  "OR Gate",
  "XOR Gate",
  "NOT Gate",
  "NAND Gate",
  "NOR Gate",
  "XNOR Gate",
  "SR Latch",
  "2-to-1 Multiplexer",
  "1-bit Comparator",
];

export type { AnalogCircuit };
