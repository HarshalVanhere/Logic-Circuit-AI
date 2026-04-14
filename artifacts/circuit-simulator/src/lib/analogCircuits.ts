/**
 * analogCircuits.ts
 * -----------------
 * Smart analog/mixed electronics circuit library.
 *
 * KEY FEATURE: Parameter extraction from prompts.
 *   - "10V power supply"   → generates a 10V circuit with correct IC, voltages
 *   - "5kHz low-pass filter" → calculates R and C for exactly 5kHz cutoff
 *   - "100Hz 555 oscillator" → calculates R1, R2, C for 100Hz output
 *   - "gain 20 op-amp"     → sets Rf/Rin for ×20 gain
 *
 * Each circuit includes schematicParams (passed to the SVG renderer for labels).
 */

// ─── Types ────────────────────────────────────────────────────────────────────

export interface ComponentSpec {
  id: string;
  type: "resistor" | "capacitor" | "inductor" | "diode" | "zener" | "transistor"
    | "opamp" | "ic" | "led" | "transformer" | "voltage_source" | "battery"
    | "switch" | "ground" | "other";
  label: string;
  value: string;
  description: string;
}

export interface AnalogCircuit {
  name: string;
  description: string;
  category: "power" | "amplifier" | "filter" | "oscillator" | "rectifier"
    | "switching" | "logic" | "sensor" | "misc";
  components: ComponentSpec[];
  specs: { label: string; value: string }[];
  workingPrinciple: string;
  applications: string[];
  schematicType: string;
  waveformType?: "sine" | "square" | "dc" | "pulsed_dc" | "ac_to_dc" | "half_wave_dc";
  /** Dynamic values passed into the SVG renderer for parameterized labels */
  schematicParams?: Record<string, string | number>;
}

// ─── Value Formatting Helpers ─────────────────────────────────────────────────

function fmtCapacitor(farads: number): string {
  if (farads >= 1e-3) return `${+(farads * 1e3).toFixed(2)} mF`;
  if (farads >= 1e-6) return `${+(farads * 1e6).toFixed(2)} µF`;
  if (farads >= 1e-9) return `${+(farads * 1e9).toFixed(2)} nF`;
  return `${+(farads * 1e12).toFixed(2)} pF`;
}

function fmtResistor(ohms: number): string {
  if (ohms >= 1e6) return `${+(ohms / 1e6).toFixed(2)} MΩ`;
  if (ohms >= 1e3) return `${+(ohms / 1e3).toFixed(1)} kΩ`;
  return `${Math.round(ohms)} Ω`;
}

function fmtFreq(hz: number): string {
  if (hz >= 1e6) return `${+(hz / 1e6).toFixed(2)} MHz`;
  if (hz >= 1e3) return `${+(hz / 1e3).toFixed(2)} kHz`;
  return `${+hz.toFixed(1)} Hz`;
}

/** Pick nearest E12 resistor value */
function nearestE12(ohms: number): number {
  const e12 = [1, 1.2, 1.5, 1.8, 2.2, 2.7, 3.3, 3.9, 4.7, 5.6, 6.8, 8.2];
  const exp = Math.floor(Math.log10(ohms));
  const mantissa = ohms / Math.pow(10, exp);
  const nearest = e12.reduce((a, b) => (Math.abs(b - mantissa) < Math.abs(a - mantissa) ? b : a));
  return nearest * Math.pow(10, exp);
}

// ─── Parameter Extraction ─────────────────────────────────────────────────────

/** Extract voltage from prompt: "10V", "10 volt", "10-volt", "10v" → 10 */
function extractVoltage(p: string): number | null {
  const m = p.match(/(\d+(?:\.\d+)?)\s*[-–]?\s*v(?:olt)?s?\b/i);
  return m ? parseFloat(m[1]) : null;
}

/** Extract frequency: "5kHz", "5 kHz", "100Hz", "1.5MHz" → Hz value */
function extractFrequency(p: string): number | null {
  const m = p.match(/(\d+(?:\.\d+)?)\s*(m|k)?\s*hz\b/i);
  if (!m) return null;
  const val = parseFloat(m[1]);
  const unit = (m[2] ?? "").toLowerCase();
  if (unit === "m") return val * 1e6;
  if (unit === "k") return val * 1e3;
  return val;
}

/** Extract gain: "gain 20", "×20", "x20", "20x", "20dB" */
function extractGain(p: string): number | null {
  // dB gain: "20dB" → linear 10
  const dbMatch = p.match(/(\d+(?:\.\d+)?)\s*db\b/i);
  if (dbMatch) return Math.round(Math.pow(10, parseFloat(dbMatch[1]) / 20));

  // Linear gain: "gain 20", "×20", "x20", "20x"
  const linMatch = p.match(/(?:gain\s*(?:of\s*)?|[×x])(\d+(?:\.\d+)?)|(\d+(?:\.\d+)?)\s*[×x]/i);
  if (linMatch) return parseFloat(linMatch[1] ?? linMatch[2]);
  return null;
}

// ─── Dynamic Power Supply Generator ──────────────────────────────────────────

/** Map standard output voltages to 78xx/79xx series ICs */
const LM78XX_MAP: Record<number, string> = {
  3.3: "LM1117-3.3",
  5:   "LM7805",
  6:   "LM7806",
  8:   "LM7808",
  9:   "LM7809",
  10:  "LM7810",
  12:  "LM7812",
  15:  "LM7815",
  18:  "LM7818",
  24:  "LM7824",
};

function findNearestStdVoltage(v: number): number | null {
  const stdVoltages = Object.keys(LM78XX_MAP).map(Number);
  const nearest = stdVoltages.reduce((a, b) => (Math.abs(b - v) < Math.abs(a - v) ? b : a));
  return Math.abs(nearest - v) < 0.5 ? nearest : null;
}

export function generatePowerSupply(outputVoltage: number): AnalogCircuit {
  const stdV = findNearestStdVoltage(outputVoltage);
  const isStandard = stdV !== null;
  const regulator = isStandard ? LM78XX_MAP[stdV!] : "LM317";
  const Vout = isStandard ? stdV! : outputVoltage;

  // Input DC needs to exceed output by at least 3V (dropout)
  const minVinDC = Vout + 3.5;
  // AC transformer voltage (after bridge + filter: Vdc ≈ 1.35 × Vac for a good cap)
  const acVoltage = Math.ceil(minVinDC / 1.3);
  const bulkCap = Vout >= 12 ? "2200µF / 50V" : "1000µF / 25V";

  // LM317 resistors: Vout = 1.25 × (1 + R2/R1), use R1 = 240Ω
  const R1_ohms = 240;
  const R2_ohms = isStandard ? 0 : Math.round(R1_ohms * (Vout / 1.25 - 1));
  const r1Str = fmtResistor(R1_ohms);
  const r2Str = isStandard ? "" : fmtResistor(nearestE12(R2_ohms));

  const components: ComponentSpec[] = [
    { id: "T1",  type: "transformer", label: "T1",    value: `${acVoltage}V AC / 1A`, description: "Step-down mains transformer" },
    { id: "D1",  type: "diode",       label: "D1–D4", value: "1N4007 ×4",             description: "Bridge rectifier diodes (1A, 1000V PIV)" },
    { id: "C1",  type: "capacitor",   label: "C1",    value: bulkCap,                  description: "Bulk filter capacitor (smooths rectified DC)" },
    { id: "U1",  type: "ic",          label: "U1",    value: regulator,                description: `${Vout}V voltage regulator IC` },
    { id: "C2",  type: "capacitor",   label: "C2",    value: "0.33µF",                description: "Input bypass (regulator stability)" },
    { id: "C3",  type: "capacitor",   label: "C3",    value: "0.1µF",                 description: "Output bypass (regulator stability)" },
    { id: "LED", type: "led",         label: "LED1",  value: "Red LED",               description: "Power-on indicator" },
    { id: "R1",  type: "resistor",    label: "R1",    value: "470Ω",                  description: "LED current-limiting resistor" },
    ...(!isStandard ? [
      { id: "Radj1", type: "resistor" as const, label: "R_adj1", value: r1Str,  description: "LM317 adjust resistor (R1 = 240Ω standard)" },
      { id: "Radj2", type: "resistor" as const, label: "R_adj2", value: r2Str,  description: `LM317 output-set resistor (sets Vout = ${Vout}V)` },
    ] : []),
  ];

  return {
    name: `${Vout}V Regulated Power Supply`,
    description: `Linear regulated ${Vout}V DC power supply using ${regulator} voltage regulator.`,
    category: "power",
    schematicType: "power_supply_generic",
    waveformType: "dc",
    schematicParams: {
      voltage:   Vout,
      regulator,
      acVoltage: `${acVoltage}V AC`,
      bulkCap,
      isStandard: isStandard ? 1 : 0,
      r1: r1Str,
      r2: r2Str,
    },
    components,
    specs: [
      { label: "Output voltage",      value: `${Vout}V ± 0.2V DC` },
      { label: "Regulator IC",        value: regulator },
      { label: "Transformer required", value: `${acVoltage}V AC, 1A` },
      { label: "Input voltage (DC)",  value: `${minVinDC.toFixed(0)}V – 35V` },
      { label: "Max output current",  value: "1A (with heatsink)" },
      { label: "Dropout voltage",     value: "~2.5V" },
      { label: "Ripple rejection",    value: "62 dB" },
      ...(!isStandard ? [
        { label: "Adjust resistor R1", value: r1Str },
        { label: "Adjust resistor R2", value: r2Str },
        { label: "Formula",            value: `Vout = 1.25 × (1 + R2/R1)` },
      ] : []),
    ],
    workingPrinciple:
      `Mains AC is stepped down to ${acVoltage}V AC by the transformer, then converted to pulsed DC by the four-diode bridge, and smoothed by the ${bulkCap} bulk capacitor. The ${regulator} then holds the output at exactly ${Vout}V regardless of load changes.` +
      (isStandard ? "" : ` R_adj1 (${r1Str}) and R_adj2 (${r2Str}) set the LM317's output voltage using the formula Vout = 1.25 × (1 + R2/R1).`),
    applications: [`${Vout}V circuit supply`, "Breadboard power", "Sensor power", "Microcontroller supply"],
  };
}

// ─── Dynamic RC Filter Generator ──────────────────────────────────────────────

export function generateRCFilter(type: "lowpass" | "highpass", cutoffHz: number): AnalogCircuit {
  // Choose R = 10kΩ, solve for C = 1 / (2π·fc·R)
  const R = 10000;
  const C = 1 / (2 * Math.PI * cutoffHz * R);
  const Cnearest = nearestE12(C) * 1e0; // already in farads
  const actualFc = 1 / (2 * Math.PI * R * Cnearest);

  const rStr = fmtResistor(R);
  const cStr = fmtCapacitor(Cnearest);
  const fcStr = fmtFreq(actualFc);
  const typeLabel = type === "lowpass" ? "Low-Pass" : "High-Pass";
  const targetLabel = fmtFreq(cutoffHz);

  return {
    name: `RC ${typeLabel} Filter — ${targetLabel}`,
    description: type === "lowpass"
      ? `First-order RC low-pass filter with ${targetLabel} cutoff frequency. Passes signals below ${targetLabel}, attenuates above.`
      : `First-order RC high-pass filter with ${targetLabel} cutoff frequency. Passes signals above ${targetLabel}, attenuates below.`,
    category: "filter",
    schematicType: type === "lowpass" ? "rc_lowpass" : "rc_highpass",
    waveformType: "sine",
    schematicParams: {
      R: rStr, C: cStr, fc: fcStr,
      targetFc: targetLabel,
    },
    components: [
      { id: "R1", type: "resistor",  label: "R1", value: rStr, description: type === "lowpass" ? "Series resistor" : "Shunt resistor to ground" },
      { id: "C1", type: "capacitor", label: "C1", value: cStr, description: type === "lowpass" ? "Shunt capacitor to ground" : "Series capacitor (blocks DC)" },
    ],
    specs: [
      { label: "Target fc",        value: targetLabel },
      { label: "Actual fc",        value: fcStr },
      { label: "R",                value: rStr },
      { label: "C",                value: cStr },
      { label: "Formula",          value: "fc = 1 / (2π·R·C)" },
      { label: "Roll-off",         value: "−20 dB/decade" },
      { label: "Phase at fc",      value: type === "lowpass" ? "−45°" : "+45°" },
      { label: "Attenuation at fc", value: "−3 dB (0.707×)" },
    ],
    workingPrinciple: type === "lowpass"
      ? `At frequencies below ${fcStr}, the capacitor's reactance (Xc = 1/2πfC) is high so most voltage appears at the output. Above ${fcStr}, Xc drops and the capacitor shunts the signal to ground.`
      : `The series capacitor blocks DC and low-frequency signals (high Xc). Above ${fcStr}, Xc is small and the signal passes unattenuated to the output resistor.`,
    applications: type === "lowpass"
      ? ["Anti-aliasing", "Noise reduction", "Audio treble cut", "Signal smoothing"]
      : ["DC blocking", "AC coupling", "Bass cut", "Differentiation"],
  };
}

// ─── Dynamic 555 Timer Generator ─────────────────────────────────────────────

export function generate555Timer(targetHz: number): AnalogCircuit {
  // For astable 555: f = 1.44 / ((R1 + 2·R2) × C)
  // Strategy: pick C, solve for R1+2R2, then set R1=0.1×R2 for ~50% duty cycle
  let C = 1e-6; // 1µF default
  // Adjust C to get R values in reasonable range (1kΩ–1MΩ)
  const targetRC = 1.44 / targetHz;
  if (targetRC > 1)    C = 1e-3;
  else if (targetRC < 1e-4) C = 1e-9;
  else if (targetRC < 1e-3) C = 10e-9;
  else if (targetRC < 0.01) C = 100e-9;
  else if (targetRC < 0.1)  C = 1e-6;
  else                  C = 10e-6;

  // R1 + 2·R2 = 1.44 / (f × C)
  const totalR = 1.44 / (targetHz * C);
  // Set R1 ≈ 0.05 × totalR so duty cycle ≈ 52%
  const R1 = nearestE12(Math.max(totalR * 0.05, 1000));
  const R2 = nearestE12((totalR - R1) / 2);
  const actualF = 1.44 / ((R1 + 2 * R2) * C);
  const chargeTime  = 0.693 * (R1 + R2) * C;
  const dischargeTime = 0.693 * R2 * C;
  const dutyCycle = ((R1 + R2) / (R1 + 2 * R2) * 100).toFixed(1);

  const r1Str = fmtResistor(R1);
  const r2Str = fmtResistor(R2);
  const cStr  = fmtCapacitor(C);
  const fStr  = fmtFreq(actualF);
  const targetStr = fmtFreq(targetHz);

  return {
    name: `555 Timer — ${targetStr} Oscillator`,
    description: `NE555 astable oscillator producing a ${targetStr} square wave.`,
    category: "oscillator",
    schematicType: "timer_555",
    waveformType: "square",
    schematicParams: {
      R1: r1Str, R2: r2Str, C1: cStr,
      freq: fStr, duty: `${dutyCycle}%`,
      targetFreq: targetStr,
    },
    components: [
      { id: "U1", type: "ic",        label: "U1", value: "NE555 / LM555",  description: "555 timer IC" },
      { id: "R1", type: "resistor",  label: "R1", value: r1Str,             description: "Charge path resistor" },
      { id: "R2", type: "resistor",  label: "R2", value: r2Str,             description: "Charge/discharge resistor" },
      { id: "C1", type: "capacitor", label: "C1", value: cStr,              description: "Timing capacitor" },
      { id: "C2", type: "capacitor", label: "C2", value: "10nF",            description: "Control voltage bypass" },
    ],
    specs: [
      { label: "Target frequency",    value: targetStr },
      { label: "Actual frequency",    value: fStr },
      { label: "R1",                  value: r1Str },
      { label: "R2",                  value: r2Str },
      { label: "C1 (timing cap)",     value: cStr },
      { label: "Duty cycle",          value: `${dutyCycle}%` },
      { label: "Charge time",         value: `${(chargeTime * 1000).toFixed(2)} ms` },
      { label: "Discharge time",      value: `${(dischargeTime * 1000).toFixed(2)} ms` },
      { label: "Formula",             value: "f = 1.44 / ((R1+2R2)×C)" },
    ],
    workingPrinciple:
      `C1 charges through R1+R2 until 2/3 VCC, then discharges through R2 to 1/3 VCC. This creates a continuous ${fStr} square wave. R1=${r1Str}, R2=${r2Str}, C1=${cStr} were computed to achieve approximately ${targetStr}.`,
    applications: ["LED blinker", "Clock signal", "Tone generator", "PWM source"],
  };
}

// ─── Dynamic Op-Amp Amplifier Generator ──────────────────────────────────────

export function generateInvertingOpAmp(gain: number): AnalogCircuit {
  // Av = -Rf/Rin; pick Rin = 10kΩ
  const Rin = 10000;
  const Rf  = nearestE12(Rin * Math.abs(gain));
  const rinStr = fmtResistor(Rin);
  const rfStr  = fmtResistor(Rf);
  const actualGain = -(Rf / Rin);

  return {
    name: `Inverting Op-Amp Amplifier — ×${Math.abs(gain).toFixed(0)}`,
    description: `Op-amp inverting amplifier with gain = ${actualGain.toFixed(1)} (Rf=${rfStr}, Rin=${rinStr}).`,
    category: "amplifier",
    schematicType: "opamp_inverting",
    waveformType: "sine",
    schematicParams: { Rin: rinStr, Rf: rfStr, gain: actualGain.toFixed(1) },
    components: [
      { id: "U1",  type: "opamp",    label: "U1",  value: "LM741 / TL071", description: "Operational amplifier" },
      { id: "Rin", type: "resistor", label: "Rin", value: rinStr,           description: "Input resistor" },
      { id: "Rf",  type: "resistor", label: "Rf",  value: rfStr,            description: "Feedback resistor" },
    ],
    specs: [
      { label: "Voltage gain (Av)", value: `${actualGain.toFixed(1)} (inverting)` },
      { label: "Rin",               value: rinStr },
      { label: "Rf",                value: rfStr },
      { label: "Formula",           value: "Av = −Rf / Rin" },
      { label: "Phase",             value: "180° inversion" },
      { label: "Input impedance",   value: rinStr },
      { label: "Supply",            value: "±15V dual" },
    ],
    workingPrinciple:
      `The inverting input is at virtual ground. Input current flows through Rin=${rinStr} and must equal the feedback current through Rf=${rfStr}. The output swings to maintain this balance, giving a gain of −Rf/Rin = ${actualGain.toFixed(1)}.`,
    applications: ["Audio amplifier", "Signal inverter", "Active filter", "Summing amplifier"],
  };
}

export function generateNonInvertingOpAmp(gain: number): AnalogCircuit {
  // Av = 1 + R2/R1; pick R1 = 10kΩ
  const R1  = 10000;
  const R2  = nearestE12(R1 * (gain - 1));
  const r1Str = fmtResistor(R1);
  const r2Str = fmtResistor(R2);
  const actualGain = 1 + R2 / R1;

  return {
    name: `Non-Inverting Op-Amp Amplifier — ×${gain.toFixed(0)}`,
    description: `High-impedance non-inverting op-amp amplifier with gain = ${actualGain.toFixed(1)}.`,
    category: "amplifier",
    schematicType: "opamp_noninverting",
    waveformType: "sine",
    schematicParams: { R1: r1Str, R2: r2Str, gain: actualGain.toFixed(1) },
    components: [
      { id: "U1", type: "opamp",    label: "U1", value: "LM741 / TL071", description: "Operational amplifier" },
      { id: "R1", type: "resistor", label: "R1", value: r1Str,            description: "Feedback voltage divider — to GND" },
      { id: "R2", type: "resistor", label: "R2", value: r2Str,            description: "Feedback voltage divider — from output" },
    ],
    specs: [
      { label: "Voltage gain (Av)", value: `+${actualGain.toFixed(1)}` },
      { label: "R1",                value: r1Str },
      { label: "R2",                value: r2Str },
      { label: "Formula",           value: "Av = 1 + R2/R1" },
      { label: "Phase",             value: "0° (non-inverting)" },
      { label: "Input impedance",   value: "Very high (MΩ)" },
    ],
    workingPrinciple:
      `Input is applied to the non-inverting (+) terminal. Feedback through R1=${r1Str} and R2=${r2Str} sets gain = 1 + R2/R1 = ${actualGain.toFixed(1)}.`,
    applications: ["Buffer / impedance matching", "Sensor conditioning", "Voltage follower"],
  };
}

// ─── Static Circuit Definitions ───────────────────────────────────────────────

export const ANALOG_CIRCUITS: Record<string, AnalogCircuit> = {

  bridge_rectifier: {
    name: "Bridge Rectifier",
    description: "Full-wave bridge rectifier that converts AC to pulsed DC using four diodes.",
    category: "rectifier",
    schematicType: "bridge_rectifier",
    waveformType: "ac_to_dc",
    components: [
      { id: "D1", type: "diode",     label: "D1",  value: "1N4007", description: "Rectifier diode (1A, 1000V PIV)" },
      { id: "D2", type: "diode",     label: "D2",  value: "1N4007", description: "Rectifier diode (1A, 1000V PIV)" },
      { id: "D3", type: "diode",     label: "D3",  value: "1N4007", description: "Rectifier diode (1A, 1000V PIV)" },
      { id: "D4", type: "diode",     label: "D4",  value: "1N4007", description: "Rectifier diode (1A, 1000V PIV)" },
      { id: "C1", type: "capacitor", label: "C1",  value: "1000µF / 50V", description: "Filter capacitor" },
      { id: "RL", type: "resistor",  label: "RL",  value: "100Ω",   description: "Load resistor" },
    ],
    specs: [
      { label: "Input",           value: "12V AC (50/60 Hz)" },
      { label: "Output (filtered)", value: "~11.5V DC" },
      { label: "Ripple frequency", value: "2× input = 100/120 Hz" },
      { label: "Diode drop",      value: "2× 0.7V = 1.4V" },
      { label: "Efficiency",      value: "~81%" },
    ],
    workingPrinciple: "D1/D2 conduct during positive half-cycle, D3/D4 during negative. Both half-cycles flow in the same direction through the load. The filter capacitor smooths the pulsed output.",
    applications: ["DC power supplies", "Battery chargers", "Motor drivers"],
  },

  half_wave_rectifier: {
    name: "Half-Wave Rectifier",
    description: "Passes only one AC half-cycle using a single diode.",
    category: "rectifier",
    schematicType: "half_wave_rectifier",
    waveformType: "half_wave_dc",
    components: [
      { id: "D1", type: "diode",     label: "D1", value: "1N4007",      description: "Rectifier diode" },
      { id: "C1", type: "capacitor", label: "C1", value: "470µF / 25V", description: "Filter capacitor" },
      { id: "RL", type: "resistor",  label: "RL", value: "1kΩ",         description: "Load resistor" },
    ],
    specs: [
      { label: "Input",         value: "12V AC peak" },
      { label: "Output (Vdc)", value: "Vpeak/π ≈ 3.8V" },
      { label: "Ripple freq",  value: "= input freq (50/60 Hz)" },
      { label: "Efficiency",   value: "~40.6%" },
    ],
    workingPrinciple: "The single diode conducts only during the positive half of the AC cycle. C1 holds charge between pulses to reduce ripple.",
    applications: ["Simple DC supply", "Signal demodulation", "Low-power charger"],
  },

  bjt_amplifier: {
    name: "BJT Common-Emitter Amplifier",
    description: "Classic NPN transistor amplifier providing voltage gain with 180° phase inversion.",
    category: "amplifier",
    schematicType: "bjt_amplifier",
    waveformType: "sine",
    components: [
      { id: "Q1", type: "transistor", label: "Q1",  value: "2N2222 (NPN)",  description: "NPN BJT" },
      { id: "R1", type: "resistor",   label: "R1",  value: "47kΩ",          description: "Upper bias resistor" },
      { id: "R2", type: "resistor",   label: "R2",  value: "10kΩ",          description: "Lower bias resistor" },
      { id: "RC", type: "resistor",   label: "RC",  value: "4.7kΩ",         description: "Collector load resistor" },
      { id: "RE", type: "resistor",   label: "RE",  value: "1kΩ",           description: "Emitter resistor" },
      { id: "C1", type: "capacitor",  label: "C1",  value: "10µF",          description: "Input coupling capacitor" },
      { id: "C2", type: "capacitor",  label: "C2",  value: "10µF",          description: "Output coupling capacitor" },
      { id: "CE", type: "capacitor",  label: "CE",  value: "100µF",         description: "Emitter bypass capacitor" },
    ],
    specs: [
      { label: "Supply (VCC)",   value: "12V DC" },
      { label: "Voltage gain",   value: "−RC/re ≈ −47 (33 dB)" },
      { label: "Quiescent IC",   value: "~1 mA" },
      { label: "Input impedance", value: "~2kΩ" },
      { label: "Phase shift",    value: "180° (inverting)" },
    ],
    workingPrinciple: "R1/R2 bias the base to the active region. Small AC input modulates collector current, creating a larger voltage swing across RC. CE bypasses RE at AC to restore gain.",
    applications: ["Audio preamp", "RF amplifier", "Signal conditioning"],
  },

  opamp_inverting: {
    name: "Inverting Op-Amp Amplifier",
    description: "Op-amp inverting configuration. Gain = −Rf/Rin.",
    category: "amplifier",
    schematicType: "opamp_inverting",
    waveformType: "sine",
    schematicParams: { Rin: "10 kΩ", Rf: "100 kΩ", gain: "−10" },
    components: [
      { id: "U1",  type: "opamp",    label: "U1",  value: "LM741 / TL071", description: "Op-amp IC" },
      { id: "Rin", type: "resistor", label: "Rin", value: "10kΩ",           description: "Input resistor" },
      { id: "Rf",  type: "resistor", label: "Rf",  value: "100kΩ",          description: "Feedback resistor" },
    ],
    specs: [
      { label: "Voltage gain", value: "−Rf/Rin = −10 (−20 dB)" },
      { label: "Phase",        value: "180° inversion" },
      { label: "Input Z",      value: "= Rin = 10kΩ" },
      { label: "Supply",       value: "±15V" },
    ],
    workingPrinciple: "Inverting input held at virtual ground. Gain = −Rf/Rin. Changing Rf or Rin adjusts gain.",
    applications: ["Audio mixer", "Active filter", "Signal inverter"],
  },

  opamp_noninverting: {
    name: "Non-Inverting Op-Amp Amplifier",
    description: "Op-amp non-inverting configuration. Gain = 1 + R2/R1.",
    category: "amplifier",
    schematicType: "opamp_noninverting",
    waveformType: "sine",
    schematicParams: { R1: "10 kΩ", R2: "90 kΩ", gain: "10" },
    components: [
      { id: "U1", type: "opamp",    label: "U1", value: "LM741 / TL071", description: "Op-amp IC" },
      { id: "R1", type: "resistor", label: "R1", value: "10kΩ",           description: "Feedback divider to GND" },
      { id: "R2", type: "resistor", label: "R2", value: "90kΩ",           description: "Feedback divider from output" },
    ],
    specs: [
      { label: "Voltage gain", value: "1 + R2/R1 = 10 (+20 dB)" },
      { label: "Phase",        value: "0° (non-inverting)" },
      { label: "Input Z",      value: "Very high (MΩ)" },
      { label: "Supply",       value: "±15V" },
    ],
    workingPrinciple: "Input applied to non-inverting (+) terminal. Gain = 1 + R2/R1.",
    applications: ["Buffer", "Sensor interface", "DAC output"],
  },

  audio_amplifier: {
    name: "Audio Amplifier (LM386)",
    description: "Low-voltage audio power amplifier for driving small speakers.",
    category: "amplifier",
    schematicType: "audio_amplifier",
    waveformType: "sine",
    components: [
      { id: "U1", type: "ic",        label: "U1",  value: "LM386",      description: "Audio power amp IC (up to 1W)" },
      { id: "C1", type: "capacitor", label: "C1",  value: "10µF",       description: "Input coupling" },
      { id: "C2", type: "capacitor", label: "C2",  value: "250µF",      description: "Output coupling" },
      { id: "C3", type: "capacitor", label: "C3",  value: "0.047µF",    description: "Zobel network capacitor" },
      { id: "R1", type: "resistor",  label: "R1",  value: "10Ω",        description: "Zobel network resistor" },
      { id: "LS", type: "other",     label: "LS1", value: "8Ω Speaker", description: "Speaker load" },
    ],
    specs: [
      { label: "Supply",          value: "4V – 12V (typ. 9V)" },
      { label: "Output power",    value: "325 mW @ 9V, 8Ω" },
      { label: "Voltage gain",    value: "26 dB (default)" },
      { label: "THD",             value: "0.2% @ 125 mW" },
      { label: "Quiescent current", value: "4 mA" },
    ],
    workingPrinciple: "Self-contained audio amp IC with default gain of 20 (26 dB). The Zobel network prevents HF oscillation.",
    applications: ["Portable radio", "Intercom", "AM/FM output stage"],
  },

  timer_555: {
    name: "555 Timer — Astable Oscillator",
    description: "NE555 free-running square-wave oscillator (astable mode).",
    category: "oscillator",
    schematicType: "timer_555",
    waveformType: "square",
    schematicParams: { R1: "1 kΩ", R2: "10 kΩ", C1: "10 µF", freq: "6.6 Hz", duty: "52%" },
    components: [
      { id: "U1", type: "ic",        label: "U1", value: "NE555 / LM555", description: "555 timer IC" },
      { id: "R1", type: "resistor",  label: "R1", value: "1kΩ",           description: "Charge path resistor" },
      { id: "R2", type: "resistor",  label: "R2", value: "10kΩ",          description: "Charge/discharge resistor" },
      { id: "C1", type: "capacitor", label: "C1", value: "10µF",          description: "Timing capacitor" },
      { id: "C2", type: "capacitor", label: "C2", value: "10nF",          description: "Control voltage bypass" },
    ],
    specs: [
      { label: "Frequency",       value: "f = 1.44 / ((R1+2R2)×C1) ≈ 6.6 Hz" },
      { label: "Duty cycle",      value: "52%" },
      { label: "Supply",          value: "5V – 15V" },
      { label: "Output current",  value: "200 mA max" },
    ],
    workingPrinciple: "C1 charges through R1+R2, discharges through R2. Internal comparators flip output at 2/3 VCC and 1/3 VCC, producing a continuous square wave.",
    applications: ["LED blinker", "Clock signal", "PWM", "Tone generation"],
  },

  rc_lowpass: {
    name: "RC Low-Pass Filter",
    description: "Passes low frequencies and attenuates high frequencies.",
    category: "filter",
    schematicType: "rc_lowpass",
    waveformType: "sine",
    schematicParams: { R: "1 kΩ", C: "159 nF", fc: "1 kHz" },
    components: [
      { id: "R1", type: "resistor",  label: "R1", value: "1kΩ",  description: "Series resistor" },
      { id: "C1", type: "capacitor", label: "C1", value: "159nF", description: "Shunt capacitor to ground" },
    ],
    specs: [
      { label: "Cutoff fc", value: "1 / (2π·R·C) ≈ 1 kHz" },
      { label: "Roll-off",  value: "−20 dB/decade" },
      { label: "Phase@fc",  value: "−45°" },
    ],
    workingPrinciple: "At low frequencies Xc is high — signal passes. At high frequencies Xc drops, shunting signal to ground. Cutoff at Xc = R.",
    applications: ["Anti-aliasing", "Noise smoothing", "Audio treble cut"],
  },

  rc_highpass: {
    name: "RC High-Pass Filter",
    description: "Passes high frequencies, attenuates low frequencies and DC.",
    category: "filter",
    schematicType: "rc_highpass",
    waveformType: "sine",
    schematicParams: { R: "1 kΩ", C: "159 nF", fc: "1 kHz" },
    components: [
      { id: "C1", type: "capacitor", label: "C1", value: "159nF", description: "Series capacitor" },
      { id: "R1", type: "resistor",  label: "R1", value: "1kΩ",  description: "Shunt resistor to ground" },
    ],
    specs: [
      { label: "Cutoff fc", value: "1 / (2π·R·C) ≈ 1 kHz" },
      { label: "Roll-off",  value: "−20 dB/decade below fc" },
      { label: "Phase@fc",  value: "+45°" },
    ],
    workingPrinciple: "Series capacitor blocks DC and low frequencies. Above fc, Xc is small and signal passes through to output resistor.",
    applications: ["DC blocking", "Bass cut", "AC coupling"],
  },

  voltage_divider: {
    name: "Voltage Divider",
    description: "Two-resistor network that scales down voltage by a fixed ratio.",
    category: "misc",
    schematicType: "voltage_divider",
    waveformType: "dc",
    components: [
      { id: "R1", type: "resistor", label: "R1", value: "10kΩ", description: "Upper resistor (Vin to Vout)" },
      { id: "R2", type: "resistor", label: "R2", value: "10kΩ", description: "Lower resistor (Vout to GND)" },
    ],
    specs: [
      { label: "Formula",   value: "Vout = Vin × R2 / (R1+R2)" },
      { label: "Ratio",     value: "Vout = 5V × 10k/20k = 2.5V" },
      { label: "Rth",       value: "R1 ∥ R2 = 5kΩ" },
    ],
    workingPrinciple: "Output voltage is proportional to R2/(R1+R2). A low load impedance will pull Vout below the ideal value.",
    applications: ["Level shifting", "ADC input scaling", "Reference voltage"],
  },

  led_circuit: {
    name: "LED Driver Circuit",
    description: "LED with current-limiting resistor for safe operation.",
    category: "misc",
    schematicType: "led_circuit",
    waveformType: "dc",
    components: [
      { id: "LED1", type: "led",      label: "LED1", value: "Red LED (Vf=2V)", description: "Light Emitting Diode" },
      { id: "R1",   type: "resistor", label: "R1",   value: "330Ω",           description: "Current-limiting resistor" },
    ],
    specs: [
      { label: "Supply",       value: "5V" },
      { label: "LED current",  value: "(5−2)/330Ω ≈ 9 mA" },
      { label: "Formula",      value: "R = (Vcc − Vf) / If" },
    ],
    workingPrinciple: "Resistor limits current to prevent LED burnout. Without it, the LED's low resistance would draw excessive current.",
    applications: ["Indicator", "Status light", "Display backlight"],
  },

  zener_regulator: {
    name: "Zener Voltage Regulator",
    description: "Shunt regulator using a Zener diode to clamp output voltage.",
    category: "power",
    schematicType: "zener_regulator",
    waveformType: "dc",
    components: [
      { id: "D1", type: "zener",   label: "D1", value: "5.1V Zener (1N4733)", description: "Zener diode — clamps at 5.1V" },
      { id: "R1", type: "resistor",label: "R1", value: "470Ω",               description: "Series current-limiting resistor" },
    ],
    specs: [
      { label: "Input",     value: "9V – 15V DC" },
      { label: "Output",    value: "5.1V (zener voltage)" },
      { label: "Max Iz",    value: "(12−5.1)/470 ≈ 14.7 mA" },
      { label: "Power Pz",  value: "Vz × Iz ≈ 75 mW" },
    ],
    workingPrinciple: "Zener in reverse breakdown clamps at Vz regardless of current. R1 drops excess voltage. Load in parallel with Zener.",
    applications: ["Reference voltage", "Overvoltage protection", "Clipping circuit"],
  },

  dc_ac_inverter: {
    name: "DC-AC Inverter Circuit",
    description: "Push-pull transistor oscillator converting DC to AC square wave.",
    category: "switching",
    schematicType: "dc_ac_inverter",
    waveformType: "square",
    components: [
      { id: "Q1",  type: "transistor", label: "Q1",  value: "NPN (2N3055)",         description: "Push transistor" },
      { id: "Q2",  type: "transistor", label: "Q2",  value: "NPN (2N3055)",         description: "Pull transistor" },
      { id: "T1",  type: "transformer",label: "T1",  value: "Center-tap transformer", description: "Oscillation and voltage step-up" },
      { id: "R1",  type: "resistor",   label: "R1",  value: "10kΩ",                 description: "Base bias Q1" },
      { id: "R2",  type: "resistor",   label: "R2",  value: "10kΩ",                 description: "Base bias Q2" },
    ],
    specs: [
      { label: "Input",       value: "12V DC" },
      { label: "Output",      value: "220V AC square wave" },
      { label: "Frequency",   value: "~50 Hz" },
      { label: "Efficiency",  value: "60–75%" },
    ],
    workingPrinciple: "Q1 and Q2 alternately conduct through opposite halves of the transformer primary, creating push-pull oscillation. The transformer steps up the voltage.",
    applications: ["UPS", "Solar inverter", "Off-grid power"],
  },

  colpitts_oscillator: {
    name: "Colpitts LC Oscillator",
    description: "LC oscillator using capacitive voltage divider feedback.",
    category: "oscillator",
    schematicType: "colpitts_oscillator",
    waveformType: "sine",
    components: [
      { id: "Q1", type: "transistor", label: "Q1",  value: "2N2222 (NPN)", description: "Amplifying transistor" },
      { id: "L1", type: "inductor",   label: "L1",  value: "10µH",          description: "Tank inductor" },
      { id: "C1", type: "capacitor",  label: "C1",  value: "100pF",         description: "Tank capacitor 1" },
      { id: "C2", type: "capacitor",  label: "C2",  value: "100pF",         description: "Tank capacitor 2" },
      { id: "R1", type: "resistor",   label: "R1",  value: "10kΩ",          description: "Bias resistor" },
      { id: "R2", type: "resistor",   label: "R2",  value: "2.2kΩ",         description: "Emitter resistor" },
    ],
    specs: [
      { label: "Frequency",  value: "1 / (2π√(L·Ceq)) ≈ 7.1 MHz" },
      { label: "Ceq",        value: "C1·C2/(C1+C2) = 50pF" },
      { label: "Waveform",   value: "Sine wave" },
    ],
    workingPrinciple: "LC tank resonates at f = 1/(2π√(L·Ceq)). C1/C2 capacitive divider feeds back voltage to sustain oscillation.",
    applications: ["RF transmitter", "Signal generator", "Local oscillator"],
  },
};

// ─── Smart Prompt Matcher ─────────────────────────────────────────────────────

/**
 * Parse ANY electronics prompt and return the most appropriate AnalogCircuit.
 * Extracts numerical parameters (voltage, frequency, gain) for dynamic generation.
 */
export function matchAnalogCircuit(prompt: string): AnalogCircuit | null {
  const p = prompt.toLowerCase().trim();

  // ── Power Supplies ───────────────────────────────────────────────────────
  const isPowerSupply =
    p.includes("power supply") || p.includes("power source") ||
    p.includes("voltage regulator") || p.includes("regulated supply") ||
    p.includes("regulated power") || p.includes("lm317") || p.includes("lm7");

  if (isPowerSupply) {
    const v = extractVoltage(p);
    if (v !== null && v > 0 && v <= 50) return generatePowerSupply(v);
    // Keyword-specific defaults
    if (p.includes("12v") || p.includes("twelve")) return generatePowerSupply(12);
    if (p.includes("5v") || p.includes("five volt")) return generatePowerSupply(5);
    if (p.includes("3.3v") || p.includes("3v3")) return generatePowerSupply(3.3);
    if (p.includes("9v") || p.includes("nine volt")) return generatePowerSupply(9);
    if (p.includes("lm317")) return generatePowerSupply(10); // LM317 hint
    return generatePowerSupply(5); // default
  }

  // Bare voltage + supply hint
  const bareV = extractVoltage(p);
  if (bareV !== null && bareV > 0 && bareV <= 50) {
    if (p.includes("supply") || p.includes("regul") || p.includes("dc")) {
      return generatePowerSupply(bareV);
    }
  }

  // ── Bridge Rectifier ────────────────────────────────────────────────────
  if (p.includes("bridge rectifier") || p.includes("full wave rectifier") || p.includes("full-wave rectifier")) {
    return ANALOG_CIRCUITS.bridge_rectifier;
  }

  // ── Half-Wave Rectifier ─────────────────────────────────────────────────
  if (p.includes("half wave rectifier") || p.includes("half-wave") || p.includes("halfwave")) {
    return ANALOG_CIRCUITS.half_wave_rectifier;
  }

  if (p.includes("rectifier")) return ANALOG_CIRCUITS.bridge_rectifier;

  // ── Zener ───────────────────────────────────────────────────────────────
  if (p.includes("zener")) return ANALOG_CIRCUITS.zener_regulator;

  // ── Filters ─────────────────────────────────────────────────────────────
  const isLowPass  = p.includes("low pass") || p.includes("low-pass") || p.includes("lowpass");
  const isHighPass = p.includes("high pass") || p.includes("high-pass") || p.includes("highpass");
  const isFilter   = isLowPass || isHighPass || p.includes("rc filter") || p.includes("filter circuit");

  if (isFilter) {
    const freq = extractFrequency(p);
    if (freq !== null && freq > 0) {
      return generateRCFilter(isHighPass ? "highpass" : "lowpass", freq);
    }
    if (isHighPass) return ANALOG_CIRCUITS.rc_highpass;
    return ANALOG_CIRCUITS.rc_lowpass;
  }

  // ── 555 Timer ───────────────────────────────────────────────────────────
  const is555 = p.includes("555") || p.includes("ne555") || p.includes("astable") || p.includes("timer circuit");
  if (is555) {
    const freq = extractFrequency(p);
    if (freq !== null && freq > 0) return generate555Timer(freq);
    return ANALOG_CIRCUITS.timer_555;
  }

  // ── Oscillators ─────────────────────────────────────────────────────────
  if (p.includes("oscillator") || p.includes("oscillat")) {
    const freq = extractFrequency(p);
    if (freq !== null && freq > 0 && freq < 100e6) {
      return generate555Timer(freq); // use 555 for general oscillator requests with freq
    }
    return ANALOG_CIRCUITS.colpitts_oscillator;
  }

  // ── Amplifiers ──────────────────────────────────────────────────────────
  const gain = extractGain(p);

  // Audio amplifier
  if (p.includes("audio amplifier") || p.includes("lm386") || p.includes("audio amp") || p.includes("speaker amp")) {
    return ANALOG_CIRCUITS.audio_amplifier;
  }

  // Inverting op-amp
  if (p.includes("inverting") && (p.includes("op") || p.includes("amplifier") || p.includes("amp"))) {
    return gain !== null ? generateInvertingOpAmp(gain) : ANALOG_CIRCUITS.opamp_inverting;
  }

  // Non-inverting op-amp
  if ((p.includes("non inverting") || p.includes("non-inverting") || p.includes("noninverting")) &&
      (p.includes("op") || p.includes("amplifier") || p.includes("amp"))) {
    return gain !== null ? generateNonInvertingOpAmp(gain) : ANALOG_CIRCUITS.opamp_noninverting;
  }

  // Generic op-amp
  if (p.includes("op-amp") || p.includes("op amp") || p.includes("opamp") || p.includes("operational amplifier")) {
    return gain !== null ? generateInvertingOpAmp(gain) : ANALOG_CIRCUITS.opamp_inverting;
  }

  // BJT / transistor amplifier
  if (p.includes("bjt") || p.includes("common emitter") || p.includes("common-emitter") ||
      (p.includes("transistor") && p.includes("amplifier"))) {
    return ANALOG_CIRCUITS.bjt_amplifier;
  }

  // Generic amplifier
  if (p.includes("amplifier") || p.includes("amp circuit") || p.includes("signal amp")) {
    if (gain !== null) return generateInvertingOpAmp(gain);
    return ANALOG_CIRCUITS.bjt_amplifier;
  }

  // ── Voltage Divider ─────────────────────────────────────────────────────
  if (p.includes("voltage divider") || p.includes("potential divider") || p.includes("resistor divider")) {
    return ANALOG_CIRCUITS.voltage_divider;
  }

  // ── LED ─────────────────────────────────────────────────────────────────
  if (p.includes("led circuit") || p.includes("led driver") || (p.includes("led") && !p.includes("logic"))) {
    return ANALOG_CIRCUITS.led_circuit;
  }

  // ── DC-AC Inverter ──────────────────────────────────────────────────────
  if (p.includes("inverter circuit") || p.includes("dc to ac") || p.includes("dc-ac") ||
      p.includes("ac inverter") || p.includes("ups circuit")) {
    return ANALOG_CIRCUITS.dc_ac_inverter;
  }

  // ── Colpitts / LC ───────────────────────────────────────────────────────
  if (p.includes("colpitts") || p.includes("lc oscillator") || p.includes("rf oscillator")) {
    return ANALOG_CIRCUITS.colpitts_oscillator;
  }

  return null;
}

/** All analog example prompts for the sidebar */
export const ANALOG_EXAMPLE_PROMPTS = [
  "Bridge Rectifier",
  "5V Power Supply",
  "12V Power Supply",
  "Audio Amplifier",
  "BJT Amplifier",
  "RC Low-Pass Filter",
  "RC High-Pass Filter",
  "555 Timer Oscillator",
  "Inverting Op-Amp",
  "Voltage Divider",
  "LED Driver Circuit",
  "Zener Voltage Regulator",
  "DC-AC Inverter Circuit",
];
