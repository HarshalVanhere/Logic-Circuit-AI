# Workspace

## Overview

pnpm workspace monorepo using TypeScript. Each package manages its own dependencies.

## Stack

- **Monorepo tool**: pnpm workspaces
- **Node.js version**: 24
- **Package manager**: pnpm
- **TypeScript version**: 5.9
- **API framework**: Express 5
- **Database**: PostgreSQL + Drizzle ORM

## Key Commands

- `pnpm run typecheck` — full typecheck across all packages
- `pnpm run build` — typecheck + build all packages
- `pnpm --filter @workspace/db run push` — push DB schema changes (dev only)
- `pnpm --filter @workspace/api-server run dev` — run API server locally

---

## Artifacts

### AI Digital & Analog Circuit Simulator (`artifacts/circuit-simulator`)
- **Type**: react-vite, frontend-only (no backend)
- **Preview path**: `/`
- **Tech**: React + Vite + Tailwind CSS v4 + hand-crafted SVG
- **Architecture**: three-panel layout — left sidebar (prompt + examples), center (diagram/schematic), right (truth table / specs)

#### Features

**Digital Circuits (logic gate diagrams + truth table)**
- AND, OR, XOR, NOT, NAND, NOR, XNOR gates
- Half Adder, Full Adder
- SR Latch (NOR-based)
- 2-to-1 Multiplexer
- 1-bit Comparator
- Interactive input toggles (click to flip 0/1) with live evaluation
- Full truth table with active-row highlighting

**Analog Circuits (SVG schematics + specs panel)**
- Bridge Rectifier, Half-Wave Rectifier
- 5V & 12V Regulated Power Supplies (LM7805/7812)
- RC Low-Pass & High-Pass Filters
- BJT Common-Emitter Amplifier (2N2222)
- Inverting & Non-Inverting Op-Amp Amplifiers
- Audio Amplifier (LM386)
- 555 Timer Astable Oscillator
- Voltage Divider, LED Driver Circuit, Zener Regulator
- DC-AC Inverter, Colpitts LC Oscillator

#### Key Files
- `src/lib/circuitEngine.ts` — digital gate evaluation, truth table, layout, unified `classifyPrompt()`
- `src/lib/analogCircuits.ts` — analog circuit definitions, `matchAnalogCircuit()`, example prompts
- `src/components/CircuitCanvas.tsx` — SVG digital gate diagram renderer
- `src/components/TruthTable.tsx` — truth table component (digital circuits)
- `src/components/AnalogSchematic.tsx` — SVG analog schematic renderer with standard EE symbols
- `src/components/CircuitSpecs.tsx` — specs/components/info tabbed panel (analog circuits)
- `src/pages/Simulator.tsx` — main page: handles both digital and analog modes
- `src/index.css` — dark theme (220 20% 6%), cyan primary (#00dcff), Tailwind CSS v4
