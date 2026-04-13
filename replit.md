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
- **Validation**: Zod (`zod/v4`), `drizzle-zod`
- **API codegen**: Orval (from OpenAPI spec)
- **Build**: esbuild (CJS bundle)

## Key Commands

- `pnpm run typecheck` — full typecheck across all packages
- `pnpm run build` — typecheck + build all packages
- `pnpm --filter @workspace/api-spec run codegen` — regenerate API hooks and Zod schemas from OpenAPI spec
- `pnpm --filter @workspace/db run push` — push DB schema changes (dev only)
- `pnpm --filter @workspace/api-server run dev` — run API server locally

See the `pnpm-workspace` skill for workspace structure, TypeScript setup, and package details.

## Artifacts

### AI Digital Circuit Simulator (`artifacts/circuit-simulator`)
- **Type**: react-vite, frontend-only (no backend)
- **Preview path**: `/`
- **Tech**: React + Vite + Tailwind CSS + SVG canvas
- **Features**:
  - Natural language prompt parsing → circuit generation
  - SVG circuit diagram with live signal coloring (cyan glow = HIGH)
  - Interactive input toggles (click to flip 0/1)
  - Real-time output evaluation via `evaluateCircuit()`
  - Full truth table with active-row highlighting
  - Circuits: Half Adder, Full Adder, AND, OR, XOR, NOT, NAND, NOR, XNOR
- **Key files**:
  - `src/lib/circuitEngine.ts` — all logic: types, gate eval, truth table, layout, prompt parser
  - `src/components/CircuitCanvas.tsx` — SVG circuit diagram renderer
  - `src/components/TruthTable.tsx` — truth table component
  - `src/pages/Simulator.tsx` — main simulator page with all state
  - `src/App.tsx` — root router
  - `src/index.css` — dark theme with cyan primary, Tailwind CSS v4
