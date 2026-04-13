/**
 * circuitEngine.ts
 * ----------------
 * Core logic engine for the AI Digital Circuit Simulator.
 * Handles:
 *  - Parsing natural-language prompts into circuit definitions
 *  - Evaluating gate logic (AND, OR, XOR, NOT, NAND, NOR, XNOR)
 *  - Computing full truth tables for any circuit
 *  - Laying out gates and wires for canvas rendering
 */

// ─── Types ────────────────────────────────────────────────────────────────────

export type GateType = "AND" | "OR" | "XOR" | "NOT" | "NAND" | "NOR" | "XNOR" | "INPUT" | "OUTPUT";

export interface Gate {
  id: string;
  type: GateType;
  label: string;
  inputs: string[];   // IDs of gates/inputs feeding into this gate
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface Wire {
  id: string;
  fromId: string;
  toId: string;
  toInputIndex: number; // which input slot of the destination gate
}

export interface Circuit {
  name: string;
  description: string;
  gates: Gate[];
  wires: Wire[];
  inputIds: string[];   // ordered list of input gate IDs
  outputIds: string[];  // ordered list of output gate IDs
  inputLabels: string[];
  outputLabels: string[];
}

export interface TruthTableRow {
  inputs: number[];
  outputs: number[];
  isActive: boolean; // true when this row matches current live input state
}

// ─── Gate Evaluation ──────────────────────────────────────────────────────────

/** Evaluate a single gate given its input values (0 or 1). */
export function evaluateGate(type: GateType, inputs: number[]): number {
  switch (type) {
    case "AND":   return inputs.reduce((a, b) => a & b, 1);
    case "OR":    return inputs.reduce((a, b) => a | b, 0);
    case "XOR":   return inputs.reduce((a, b) => a ^ b, 0);
    case "NOT":   return inputs[0] === 1 ? 0 : 1;
    case "NAND":  return inputs.reduce((a, b) => a & b, 1) === 1 ? 0 : 1;
    case "NOR":   return inputs.reduce((a, b) => a | b, 0) === 0 ? 1 : 0;
    case "XNOR":  return inputs.reduce((a, b) => a ^ b, 0) === 0 ? 1 : 0;
    case "INPUT": return inputs[0] ?? 0;
    case "OUTPUT":return inputs[0] ?? 0;
    default:      return 0;
  }
}

/**
 * Evaluate all gate outputs for a given set of input values.
 * Returns a map: gateId → output value (0 or 1).
 */
export function evaluateCircuit(
  circuit: Circuit,
  inputValues: Record<string, number>
): Record<string, number> {
  const values: Record<string, number> = { ...inputValues };

  // Topological sort to evaluate in dependency order
  const visited = new Set<string>();

  function evaluate(gateId: string): number {
    if (values[gateId] !== undefined) return values[gateId];
    if (visited.has(gateId)) return 0; // cycle guard
    visited.add(gateId);

    const gate = circuit.gates.find((g) => g.id === gateId);
    if (!gate) return 0;

    if (gate.type === "INPUT") {
      values[gateId] = inputValues[gateId] ?? 0;
      return values[gateId];
    }

    const inputVals = gate.inputs.map((id) => evaluate(id));
    values[gateId] = evaluateGate(gate.type, inputVals);
    return values[gateId];
  }

  circuit.gates.forEach((g) => evaluate(g.id));
  return values;
}

// ─── Truth Table Generation ───────────────────────────────────────────────────

/** Generate the complete truth table for a circuit. */
export function generateTruthTable(
  circuit: Circuit,
  currentInputValues: Record<string, number>
): TruthTableRow[] {
  const n = circuit.inputIds.length;
  const rows: TruthTableRow[] = [];

  for (let i = 0; i < Math.pow(2, n); i++) {
    const inputValues: Record<string, number> = {};

    // Assign binary inputs for this row
    circuit.inputIds.forEach((id, idx) => {
      inputValues[id] = (i >> (n - 1 - idx)) & 1;
    });

    const allValues = evaluateCircuit(circuit, inputValues);
    const inputs = circuit.inputIds.map((id) => inputValues[id]);
    const outputs = circuit.outputIds.map((id) => allValues[id] ?? 0);

    // Check if this row matches current live input state
    const isActive = circuit.inputIds.every(
      (id, idx) => inputValues[id] === (currentInputValues[id] ?? 0)
    );

    rows.push({ inputs, outputs, isActive });
  }

  return rows;
}

// ─── Circuit Definitions ─────────────────────────────────────────────────────

/**
 * Layout helper: compute x/y positions for gates in columns.
 * col 0 = inputs, col 1..n = logic gates, last col = outputs
 */
function layoutCircuit(circuit: Omit<Circuit, "gates"> & { gates: Omit<Gate, "x" | "y">[] }): Circuit {
  const COL_WIDTH = 160;
  const ROW_HEIGHT = 80;
  const GATE_W = 80;
  const GATE_H = 44;
  const PADDING_X = 60;
  const PADDING_Y = 60;

  // Group gates by column (dependency depth)
  const depthMap: Record<string, number> = {};

  function getDepth(gateId: string): number {
    if (depthMap[gateId] !== undefined) return depthMap[gateId];
    const gate = circuit.gates.find((g) => g.id === gateId);
    if (!gate || gate.type === "INPUT") {
      depthMap[gateId] = 0;
      return 0;
    }
    const d = 1 + Math.max(0, ...gate.inputs.map(getDepth));
    depthMap[gateId] = d;
    return d;
  }

  circuit.gates.forEach((g) => getDepth(g.id));

  // Group by depth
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
      gateMap[id] = {
        ...g,
        x: PADDING_X + col * COL_WIDTH,
        y: PADDING_Y + row * ROW_HEIGHT,
        width: GATE_W,
        height: GATE_H,
      };
    });
  });

  return {
    ...circuit,
    gates: Object.values(gateMap),
  } as Circuit;
}

// ─── Predefined Circuits ──────────────────────────────────────────────────────

function makeHalfAdder(): Circuit {
  return layoutCircuit({
    name: "Half Adder",
    description: "Adds two single bits. Produces Sum (XOR) and Carry (AND).",
    inputIds: ["inA", "inB"],
    outputIds: ["outSum", "outCarry"],
    inputLabels: ["A", "B"],
    outputLabels: ["Sum", "Carry"],
    wires: [
      { id: "w1", fromId: "inA",  toId: "gXOR",  toInputIndex: 0 },
      { id: "w2", fromId: "inB",  toId: "gXOR",  toInputIndex: 1 },
      { id: "w3", fromId: "inA",  toId: "gAND",  toInputIndex: 0 },
      { id: "w4", fromId: "inB",  toId: "gAND",  toInputIndex: 1 },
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
      { id: "w1",  fromId: "inA",   toId: "xor1",  toInputIndex: 0 },
      { id: "w2",  fromId: "inB",   toId: "xor1",  toInputIndex: 1 },
      { id: "w3",  fromId: "xor1",  toId: "xor2",  toInputIndex: 0 },
      { id: "w4",  fromId: "inCin", toId: "xor2",  toInputIndex: 1 },
      { id: "w5",  fromId: "inA",   toId: "and1",  toInputIndex: 0 },
      { id: "w6",  fromId: "inB",   toId: "and1",  toInputIndex: 1 },
      { id: "w7",  fromId: "xor1",  toId: "and2",  toInputIndex: 0 },
      { id: "w8",  fromId: "inCin", toId: "and2",  toInputIndex: 1 },
      { id: "w9",  fromId: "and1",  toId: "or1",   toInputIndex: 0 },
      { id: "w10", fromId: "and2",  toId: "or1",   toInputIndex: 1 },
      { id: "w11", fromId: "xor2",  toId: "outSum",  toInputIndex: 0 },
      { id: "w12", fromId: "or1",   toId: "outCout", toInputIndex: 0 },
    ],
    gates: [
      { id: "inA",    type: "INPUT",  label: "A",    inputs: [],                  width: 0, height: 0 },
      { id: "inB",    type: "INPUT",  label: "B",    inputs: [],                  width: 0, height: 0 },
      { id: "inCin",  type: "INPUT",  label: "Cin",  inputs: [],                  width: 0, height: 0 },
      { id: "xor1",   type: "XOR",    label: "XOR",  inputs: ["inA", "inB"],      width: 0, height: 0 },
      { id: "and1",   type: "AND",    label: "AND",  inputs: ["inA", "inB"],      width: 0, height: 0 },
      { id: "xor2",   type: "XOR",    label: "XOR",  inputs: ["xor1", "inCin"],   width: 0, height: 0 },
      { id: "and2",   type: "AND",    label: "AND",  inputs: ["xor1", "inCin"],   width: 0, height: 0 },
      { id: "or1",    type: "OR",     label: "OR",   inputs: ["and1", "and2"],    width: 0, height: 0 },
      { id: "outSum",  type: "OUTPUT", label: "Sum",  inputs: ["xor2"],           width: 0, height: 0 },
      { id: "outCout", type: "OUTPUT", label: "Cout", inputs: ["or1"],            width: 0, height: 0 },
    ],
  });
}

function makeAndGate(): Circuit {
  return layoutCircuit({
    name: "AND Gate",
    description: "Output is 1 only when both inputs are 1.",
    inputIds: ["inA", "inB"],
    outputIds: ["outY"],
    inputLabels: ["A", "B"],
    outputLabels: ["Y"],
    wires: [
      { id: "w1", fromId: "inA", toId: "gAND", toInputIndex: 0 },
      { id: "w2", fromId: "inB", toId: "gAND", toInputIndex: 1 },
      { id: "w3", fromId: "gAND", toId: "outY", toInputIndex: 0 },
    ],
    gates: [
      { id: "inA",  type: "INPUT",  label: "A", inputs: [],           width: 0, height: 0 },
      { id: "inB",  type: "INPUT",  label: "B", inputs: [],           width: 0, height: 0 },
      { id: "gAND", type: "AND",    label: "AND", inputs: ["inA","inB"], width: 0, height: 0 },
      { id: "outY", type: "OUTPUT", label: "Y", inputs: ["gAND"],     width: 0, height: 0 },
    ],
  });
}

function makeOrGate(): Circuit {
  return layoutCircuit({
    name: "OR Gate",
    description: "Output is 1 when at least one input is 1.",
    inputIds: ["inA", "inB"],
    outputIds: ["outY"],
    inputLabels: ["A", "B"],
    outputLabels: ["Y"],
    wires: [
      { id: "w1", fromId: "inA", toId: "gOR", toInputIndex: 0 },
      { id: "w2", fromId: "inB", toId: "gOR", toInputIndex: 1 },
      { id: "w3", fromId: "gOR", toId: "outY", toInputIndex: 0 },
    ],
    gates: [
      { id: "inA",  type: "INPUT",  label: "A", inputs: [],           width: 0, height: 0 },
      { id: "inB",  type: "INPUT",  label: "B", inputs: [],           width: 0, height: 0 },
      { id: "gOR",  type: "OR",     label: "OR",  inputs: ["inA","inB"], width: 0, height: 0 },
      { id: "outY", type: "OUTPUT", label: "Y", inputs: ["gOR"],      width: 0, height: 0 },
    ],
  });
}

function makeXorGate(): Circuit {
  return layoutCircuit({
    name: "XOR Gate",
    description: "Output is 1 when inputs differ.",
    inputIds: ["inA", "inB"],
    outputIds: ["outY"],
    inputLabels: ["A", "B"],
    outputLabels: ["Y"],
    wires: [
      { id: "w1", fromId: "inA", toId: "gXOR", toInputIndex: 0 },
      { id: "w2", fromId: "inB", toId: "gXOR", toInputIndex: 1 },
      { id: "w3", fromId: "gXOR", toId: "outY", toInputIndex: 0 },
    ],
    gates: [
      { id: "inA",  type: "INPUT",  label: "A", inputs: [],           width: 0, height: 0 },
      { id: "inB",  type: "INPUT",  label: "B", inputs: [],           width: 0, height: 0 },
      { id: "gXOR", type: "XOR",    label: "XOR", inputs: ["inA","inB"], width: 0, height: 0 },
      { id: "outY", type: "OUTPUT", label: "Y", inputs: ["gXOR"],     width: 0, height: 0 },
    ],
  });
}

function makeNotGate(): Circuit {
  return layoutCircuit({
    name: "NOT Gate",
    description: "Inverts the input. Output is opposite of input.",
    inputIds: ["inA"],
    outputIds: ["outY"],
    inputLabels: ["A"],
    outputLabels: ["Y"],
    wires: [
      { id: "w1", fromId: "inA", toId: "gNOT", toInputIndex: 0 },
      { id: "w2", fromId: "gNOT", toId: "outY", toInputIndex: 0 },
    ],
    gates: [
      { id: "inA",  type: "INPUT",  label: "A",   inputs: [],      width: 0, height: 0 },
      { id: "gNOT", type: "NOT",    label: "NOT", inputs: ["inA"], width: 0, height: 0 },
      { id: "outY", type: "OUTPUT", label: "Y",   inputs: ["gNOT"], width: 0, height: 0 },
    ],
  });
}

function makeNandGate(): Circuit {
  return layoutCircuit({
    name: "NAND Gate",
    description: "NOT-AND gate. Output is 0 only when both inputs are 1.",
    inputIds: ["inA", "inB"],
    outputIds: ["outY"],
    inputLabels: ["A", "B"],
    outputLabels: ["Y"],
    wires: [
      { id: "w1", fromId: "inA",  toId: "gNAND", toInputIndex: 0 },
      { id: "w2", fromId: "inB",  toId: "gNAND", toInputIndex: 1 },
      { id: "w3", fromId: "gNAND", toId: "outY", toInputIndex: 0 },
    ],
    gates: [
      { id: "inA",   type: "INPUT",  label: "A",    inputs: [],            width: 0, height: 0 },
      { id: "inB",   type: "INPUT",  label: "B",    inputs: [],            width: 0, height: 0 },
      { id: "gNAND", type: "NAND",   label: "NAND", inputs: ["inA","inB"], width: 0, height: 0 },
      { id: "outY",  type: "OUTPUT", label: "Y",    inputs: ["gNAND"],     width: 0, height: 0 },
    ],
  });
}

function makeNorGate(): Circuit {
  return layoutCircuit({
    name: "NOR Gate",
    description: "NOT-OR gate. Output is 1 only when both inputs are 0.",
    inputIds: ["inA", "inB"],
    outputIds: ["outY"],
    inputLabels: ["A", "B"],
    outputLabels: ["Y"],
    wires: [
      { id: "w1", fromId: "inA", toId: "gNOR",  toInputIndex: 0 },
      { id: "w2", fromId: "inB", toId: "gNOR",  toInputIndex: 1 },
      { id: "w3", fromId: "gNOR", toId: "outY", toInputIndex: 0 },
    ],
    gates: [
      { id: "inA",  type: "INPUT",  label: "A",   inputs: [],            width: 0, height: 0 },
      { id: "inB",  type: "INPUT",  label: "B",   inputs: [],            width: 0, height: 0 },
      { id: "gNOR", type: "NOR",    label: "NOR", inputs: ["inA","inB"], width: 0, height: 0 },
      { id: "outY", type: "OUTPUT", label: "Y",   inputs: ["gNOR"],      width: 0, height: 0 },
    ],
  });
}

function makeXnorGate(): Circuit {
  return layoutCircuit({
    name: "XNOR Gate",
    description: "NOT-XOR gate. Output is 1 when inputs are equal.",
    inputIds: ["inA", "inB"],
    outputIds: ["outY"],
    inputLabels: ["A", "B"],
    outputLabels: ["Y"],
    wires: [
      { id: "w1", fromId: "inA",  toId: "gXNOR", toInputIndex: 0 },
      { id: "w2", fromId: "inB",  toId: "gXNOR", toInputIndex: 1 },
      { id: "w3", fromId: "gXNOR", toId: "outY", toInputIndex: 0 },
    ],
    gates: [
      { id: "inA",   type: "INPUT",  label: "A",    inputs: [],            width: 0, height: 0 },
      { id: "inB",   type: "INPUT",  label: "B",    inputs: [],            width: 0, height: 0 },
      { id: "gXNOR", type: "XNOR",   label: "XNOR", inputs: ["inA","inB"], width: 0, height: 0 },
      { id: "outY",  type: "OUTPUT", label: "Y",    inputs: ["gXNOR"],     width: 0, height: 0 },
    ],
  });
}

// ─── Prompt Parser ────────────────────────────────────────────────────────────

/** Parse a natural language prompt into a Circuit definition. */
export function parsePrompt(prompt: string): Circuit | null {
  const p = prompt.toLowerCase().trim();

  // Half adder variants
  if (p.includes("half adder") || p.includes("half-adder") || p === "ha") {
    return makeHalfAdder();
  }

  // Full adder variants
  if (p.includes("full adder") || p.includes("full-adder") || p === "fa") {
    return makeFullAdder();
  }

  // NAND gate
  if (p.includes("nand")) {
    return makeNandGate();
  }

  // NOR gate
  if (p.includes("nor")) {
    return makeNorGate();
  }

  // XNOR gate
  if (p.includes("xnor") || p.includes("x-nor")) {
    return makeXnorGate();
  }

  // XOR gate
  if (p.includes("xor") || p.includes("x-or") || p.includes("exclusive or")) {
    return makeXorGate();
  }

  // AND gate
  if (p.includes("and gate") || p === "and" || p.includes("and circuit")) {
    return makeAndGate();
  }

  // OR gate
  if (p.includes("or gate") || p === "or" || p.includes("or circuit")) {
    return makeOrGate();
  }

  // NOT gate / inverter
  if (p.includes("not gate") || p === "not" || p.includes("inverter") || p.includes("invert")) {
    return makeNotGate();
  }

  // Generic "AND" + "OR" multi-gate circuits
  if (p.includes("and") && p.includes("or")) {
    // Default to half adder as a common combo circuit
    return makeHalfAdder();
  }

  // Adder fallback
  if (p.includes("adder")) {
    return makeHalfAdder();
  }

  return null;
}

// ─── Available Prompts (for suggestions) ─────────────────────────────────────

export const EXAMPLE_PROMPTS = [
  "Half Adder",
  "Full Adder",
  "AND Gate",
  "OR Gate",
  "XOR Gate",
  "NOT Gate",
  "NAND Gate",
  "NOR Gate",
  "XNOR Gate",
];
