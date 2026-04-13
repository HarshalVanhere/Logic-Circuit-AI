/**
 * analogCircuits.ts
 * -----------------
 * Definitions for analog/mixed electronics circuits.
 * Each circuit has:
 *   - metadata (name, description, category)
 *   - components list with values
 *   - key specifications
 *   - working principle
 *   - schematicType key (used by AnalogSchematic to pick which SVG to render)
 */

// ─── Types ────────────────────────────────────────────────────────────────────

export interface ComponentSpec {
  id: string;
  type: "resistor" | "capacitor" | "inductor" | "diode" | "zener" | "transistor" | "opamp" | "ic" | "led" | "transformer" | "voltage_source" | "battery" | "switch" | "ground" | "other";
  label: string;
  value: string;
  description: string;
}

export interface AnalogCircuit {
  name: string;
  description: string;
  category: "power" | "amplifier" | "filter" | "oscillator" | "rectifier" | "switching" | "logic" | "sensor" | "misc";
  components: ComponentSpec[];
  specs: { label: string; value: string }[];
  workingPrinciple: string;
  applications: string[];
  schematicType: string;
  waveformType?: "sine" | "square" | "dc" | "pulsed_dc" | "ac_to_dc" | "half_wave_dc";
}

// ─── Circuits ─────────────────────────────────────────────────────────────────

export const ANALOG_CIRCUITS: Record<string, AnalogCircuit> = {

  // ── Bridge Rectifier ──────────────────────────────────────────────────────
  bridge_rectifier: {
    name: "Bridge Rectifier",
    description: "Full-wave bridge rectifier that converts AC to pulsed DC using four diodes.",
    category: "rectifier",
    schematicType: "bridge_rectifier",
    waveformType: "ac_to_dc",
    components: [
      { id: "D1", type: "diode", label: "D1", value: "1N4007", description: "Rectifier diode (1A, 1000V PIV)" },
      { id: "D2", type: "diode", label: "D2", value: "1N4007", description: "Rectifier diode (1A, 1000V PIV)" },
      { id: "D3", type: "diode", label: "D3", value: "1N4007", description: "Rectifier diode (1A, 1000V PIV)" },
      { id: "D4", type: "diode", label: "D4", value: "1N4007", description: "Rectifier diode (1A, 1000V PIV)" },
      { id: "C1", type: "capacitor", label: "C1", value: "1000µF / 50V", description: "Filter capacitor — smooths output ripple" },
      { id: "T1", type: "transformer", label: "T1", value: "12V AC secondary", description: "Step-down transformer" },
      { id: "RL", type: "resistor", label: "RL", value: "100Ω", description: "Load resistor" },
    ],
    specs: [
      { label: "Input", value: "12V AC (50/60 Hz)" },
      { label: "Output (no filter)", value: "~10.8V DC pulsed" },
      { label: "Output (filtered)", value: "~11.5V DC smooth" },
      { label: "Ripple frequency", value: "2× input = 100/120 Hz" },
      { label: "Diode drop", value: "2× 0.7V = 1.4V" },
      { label: "Efficiency", value: "~81%" },
    ],
    workingPrinciple:
      "During the positive AC half-cycle, D1 and D2 conduct. During the negative half-cycle, D3 and D4 conduct. Both half-cycles are redirected to flow in the same direction through the load, producing full-wave rectification. The filter capacitor C1 charges during peaks and discharges during troughs, smoothing the output.",
    applications: ["DC power supplies", "Battery chargers", "Motor drivers", "Linear regulators"],
  },

  // ── Half-Wave Rectifier ───────────────────────────────────────────────────
  half_wave_rectifier: {
    name: "Half-Wave Rectifier",
    description: "Simplest rectifier — passes only one half (positive or negative) of the AC cycle.",
    category: "rectifier",
    schematicType: "half_wave_rectifier",
    waveformType: "half_wave_dc",
    components: [
      { id: "D1", type: "diode", label: "D1", value: "1N4007", description: "Rectifier diode" },
      { id: "C1", type: "capacitor", label: "C1", value: "470µF / 25V", description: "Filter capacitor" },
      { id: "RL", type: "resistor", label: "RL", value: "1kΩ", description: "Load resistor" },
    ],
    specs: [
      { label: "Input", value: "12V AC peak" },
      { label: "Output (Vdc)", value: "Vpeak / π ≈ 3.8V" },
      { label: "Ripple frequency", value: "= input frequency (50/60 Hz)" },
      { label: "Efficiency", value: "~40.6%" },
      { label: "Diode drop", value: "0.7V" },
    ],
    workingPrinciple:
      "The diode only conducts during the positive half of the AC cycle. During the negative half, the diode is reverse-biased and blocks current. The result is a pulsed DC at the same frequency as the AC input. The filter capacitor charges during each pulse and partially discharges between pulses.",
    applications: ["Simple DC supplies", "Signal demodulation", "Low-power chargers"],
  },

  // ── 5V Regulated Power Supply ─────────────────────────────────────────────
  power_supply_5v: {
    name: "5V Regulated Power Supply",
    description: "Linear regulated 5V power supply using a 7805 voltage regulator IC.",
    category: "power",
    schematicType: "power_supply_5v",
    waveformType: "dc",
    components: [
      { id: "T1",   type: "transformer", label: "T1",  value: "9V AC / 1A",    description: "Step-down mains transformer" },
      { id: "D1",   type: "diode",       label: "D1",  value: "1N4007 ×4",     description: "Bridge rectifier diodes" },
      { id: "C1",   type: "capacitor",   label: "C1",  value: "1000µF / 25V",  description: "Input bulk filter capacitor" },
      { id: "U1",   type: "ic",          label: "U1",  value: "LM7805",        description: "Fixed +5V linear voltage regulator (up to 1A)" },
      { id: "C2",   type: "capacitor",   label: "C2",  value: "0.33µF",        description: "Input bypass capacitor (regulator stability)" },
      { id: "C3",   type: "capacitor",   label: "C3",  value: "0.1µF",         description: "Output bypass capacitor (regulator stability)" },
      { id: "LED1", type: "led",         label: "LED1", value: "Red LED",      description: "Power indicator" },
      { id: "R1",   type: "resistor",    label: "R1",  value: "470Ω",          description: "LED current-limiting resistor" },
    ],
    specs: [
      { label: "Input voltage",  value: "7V – 35V DC" },
      { label: "Output voltage", value: "5.0V ± 0.2V DC" },
      { label: "Max output current", value: "1A (with heatsink)" },
      { label: "Dropout voltage",   value: "~2V" },
      { label: "Load regulation",   value: "±4mV typical" },
      { label: "Line regulation",   value: "±3mV typical" },
      { label: "Ripple rejection",  value: "62 dB" },
    ],
    workingPrinciple:
      "Mains AC is stepped down by the transformer, rectified by the bridge diode network, and smoothed by C1. The LM7805 linear regulator then holds the output at exactly 5V regardless of load current (up to 1A) or input variation, using internal feedback. Bypass capacitors C2/C3 prevent oscillation in the regulator.",
    applications: ["Microcontroller power", "Arduino/ESP32 power", "Sensor circuits", "TTL logic supply"],
  },

  // ── 12V Power Supply ──────────────────────────────────────────────────────
  power_supply_12v: {
    name: "12V Regulated Power Supply",
    description: "Linear regulated 12V power supply using a 7812 voltage regulator IC.",
    category: "power",
    schematicType: "power_supply_12v",
    waveformType: "dc",
    components: [
      { id: "T1",  type: "transformer", label: "T1",  value: "18V AC / 1A",   description: "Step-down mains transformer" },
      { id: "D1",  type: "diode",       label: "D1",  value: "1N4007 ×4",     description: "Bridge rectifier diodes" },
      { id: "C1",  type: "capacitor",   label: "C1",  value: "2200µF / 35V",  description: "Input bulk filter capacitor" },
      { id: "U1",  type: "ic",          label: "U1",  value: "LM7812",        description: "Fixed +12V linear voltage regulator" },
      { id: "C2",  type: "capacitor",   label: "C2",  value: "0.33µF",        description: "Input bypass capacitor" },
      { id: "C3",  type: "capacitor",   label: "C3",  value: "0.1µF",         description: "Output bypass capacitor" },
    ],
    specs: [
      { label: "Input voltage",  value: "14.5V – 35V DC" },
      { label: "Output voltage", value: "12.0V ± 0.24V DC" },
      { label: "Max output current", value: "1A (with heatsink)" },
      { label: "Dropout voltage",   value: "~2.5V" },
    ],
    workingPrinciple:
      "Same topology as 5V supply but with LM7812. Transformer output ~18V AC → bridge rectifier → ~24V pulsed DC → 2200µF filter → ~22V smooth DC into LM7812 → steady 12V output.",
    applications: ["Motor power", "Relay coils", "LED strips", "Car electronics simulation"],
  },

  // ── RC Low-Pass Filter ────────────────────────────────────────────────────
  rc_lowpass: {
    name: "RC Low-Pass Filter",
    description: "Passes low frequencies and attenuates high frequencies. Cutoff frequency defined by R and C.",
    category: "filter",
    schematicType: "rc_lowpass",
    waveformType: "sine",
    components: [
      { id: "R1", type: "resistor",  label: "R1", value: "1kΩ",  description: "Series resistor" },
      { id: "C1", type: "capacitor", label: "C1", value: "159nF", description: "Shunt capacitor to ground" },
    ],
    specs: [
      { label: "Cutoff frequency (fc)", value: "1 / (2π·R·C) ≈ 1 kHz" },
      { label: "Roll-off",              value: "−20 dB/decade" },
      { label: "Phase at fc",           value: "−45°" },
      { label: "Gain at fc",            value: "−3 dB (≈ 0.707×)" },
      { label: "Formula",               value: "fc = 1 / (2π × 1kΩ × 159nF)" },
    ],
    workingPrinciple:
      "At low frequencies, the capacitor's reactance (Xc = 1/2πfC) is very high, so little voltage drops across it — most appears across the output. At high frequencies, Xc drops, effectively short-circuiting the signal to ground. The cutoff point is where R = Xc.",
    applications: ["Audio treble cut", "Anti-aliasing", "Noise smoothing", "Signal conditioning"],
  },

  // ── RC High-Pass Filter ───────────────────────────────────────────────────
  rc_highpass: {
    name: "RC High-Pass Filter",
    description: "Passes high frequencies and attenuates low frequencies (including DC).",
    category: "filter",
    schematicType: "rc_highpass",
    waveformType: "sine",
    components: [
      { id: "C1", type: "capacitor", label: "C1", value: "159nF", description: "Series capacitor" },
      { id: "R1", type: "resistor",  label: "R1", value: "1kΩ",  description: "Shunt resistor to ground" },
    ],
    specs: [
      { label: "Cutoff frequency (fc)", value: "1 / (2π·R·C) ≈ 1 kHz" },
      { label: "Roll-off",              value: "−20 dB/decade (below fc)" },
      { label: "Phase at fc",           value: "+45°" },
      { label: "Gain at fc",            value: "−3 dB (≈ 0.707×)" },
    ],
    workingPrinciple:
      "The capacitor blocks DC and attenuates low frequencies (high Xc means most voltage drops across C). At high frequencies, Xc is small so the signal passes largely unaffected to the output resistor. The cutoff is where Xc = R.",
    applications: ["DC blocking", "Bass cut / treble boost", "AC coupling", "Differentiation"],
  },

  // ── BJT Common-Emitter Amplifier ──────────────────────────────────────────
  bjt_amplifier: {
    name: "BJT Common-Emitter Amplifier",
    description: "Classic NPN transistor amplifier providing voltage gain with 180° phase inversion.",
    category: "amplifier",
    schematicType: "bjt_amplifier",
    waveformType: "sine",
    components: [
      { id: "Q1", type: "transistor", label: "Q1",  value: "2N2222 (NPN)",  description: "NPN BJT — amplifying device" },
      { id: "R1", type: "resistor",   label: "R1",  value: "47kΩ",          description: "Upper bias resistor (voltage divider)" },
      { id: "R2", type: "resistor",   label: "R2",  value: "10kΩ",          description: "Lower bias resistor (voltage divider)" },
      { id: "RC", type: "resistor",   label: "RC",  value: "4.7kΩ",         description: "Collector load resistor" },
      { id: "RE", type: "resistor",   label: "RE",  value: "1kΩ",           description: "Emitter resistor (bias stability)" },
      { id: "C1", type: "capacitor",  label: "C1",  value: "10µF",          description: "Input coupling capacitor (blocks DC)" },
      { id: "C2", type: "capacitor",  label: "C2",  value: "10µF",          description: "Output coupling capacitor (blocks DC)" },
      { id: "CE", type: "capacitor",  label: "CE",  value: "100µF",         description: "Emitter bypass capacitor (boosts AC gain)" },
    ],
    specs: [
      { label: "Supply voltage (VCC)", value: "12V DC" },
      { label: "Quiescent IC",         value: "~1 mA" },
      { label: "Voltage gain (Av)",    value: "−RC/re ≈ −47 (33 dB)" },
      { label: "Input impedance",      value: "~2kΩ" },
      { label: "Phase shift",          value: "180° (inverting)" },
      { label: "Bandwidth",            value: "~100 Hz – 1 MHz" },
    ],
    workingPrinciple:
      "R1/R2 form a voltage divider to bias the base at ~2V, placing Q1 in the active region. The small AC input signal at the base modulates the collector current, creating a larger voltage swing across RC. RE provides thermal stability; CE bypasses RE at AC frequencies to restore gain. The output is taken from the collector.",
    applications: ["Audio preamplifier", "RF amplifier", "Signal conditioning", "Sensor interface"],
  },

  // ── Op-Amp Inverting Amplifier ────────────────────────────────────────────
  opamp_inverting: {
    name: "Inverting Op-Amp Amplifier",
    description: "Operational amplifier in inverting configuration. Output is amplified and phase-inverted.",
    category: "amplifier",
    schematicType: "opamp_inverting",
    waveformType: "sine",
    components: [
      { id: "U1", type: "opamp",    label: "U1", value: "LM741 / TL071",  description: "Operational amplifier IC" },
      { id: "Rin",type: "resistor", label: "Rin", value: "10kΩ",          description: "Input resistor" },
      { id: "Rf", type: "resistor", label: "Rf",  value: "100kΩ",         description: "Feedback resistor" },
    ],
    specs: [
      { label: "Voltage gain", value: "−Rf / Rin = −10 (−20 dB)" },
      { label: "Phase",        value: "180° (inverting)" },
      { label: "Input impedance", value: "= Rin = 10kΩ" },
      { label: "Virtual ground",  value: "V− ≈ 0V (summing point)" },
      { label: "Supply",       value: "±15V dual supply" },
    ],
    workingPrinciple:
      "The inverting input (−) is held at virtual ground by the op-amp's feedback. Input current through Rin equals feedback current through Rf (Kirchhoff's current law). The gain is −Rf/Rin. Changing Rf or Rin adjusts the gain. The negative sign indicates phase inversion.",
    applications: ["Audio mixers", "Signal inverters", "Summing amplifiers", "Active filters"],
  },

  // ── Op-Amp Non-Inverting Amplifier ────────────────────────────────────────
  opamp_noninverting: {
    name: "Non-Inverting Op-Amp Amplifier",
    description: "Op-amp amplifier where output is in phase with input. High input impedance.",
    category: "amplifier",
    schematicType: "opamp_noninverting",
    waveformType: "sine",
    components: [
      { id: "U1", type: "opamp",    label: "U1", value: "LM741 / TL071", description: "Operational amplifier IC" },
      { id: "R1", type: "resistor", label: "R1", value: "10kΩ",          description: "Feedback network resistor" },
      { id: "R2", type: "resistor", label: "R2", value: "90kΩ",          description: "Feedback network resistor" },
    ],
    specs: [
      { label: "Voltage gain", value: "1 + R2/R1 = 10 (+20 dB)" },
      { label: "Phase",        value: "0° (non-inverting)" },
      { label: "Input impedance", value: "Very high (MΩ range)" },
      { label: "Output impedance", value: "Very low (<1Ω)" },
      { label: "Supply",       value: "±15V dual supply" },
    ],
    workingPrinciple:
      "Input is applied to the non-inverting (+) terminal. Negative feedback through R1/R2 sets the gain to 1 + R2/R1. The high input impedance makes it ideal as a buffer stage. The op-amp's output drives whatever load is needed without disturbing the input signal.",
    applications: ["Buffer / impedance matching", "Sensor signal conditioning", "Voltage follower", "DAC output stage"],
  },

  // ── Audio Amplifier (LM386) ───────────────────────────────────────────────
  audio_amplifier: {
    name: "Audio Amplifier (LM386)",
    description: "Low-voltage audio power amplifier IC for driving small speakers.",
    category: "amplifier",
    schematicType: "audio_amplifier",
    waveformType: "sine",
    components: [
      { id: "U1", type: "ic",        label: "U1",  value: "LM386",      description: "Audio power amplifier IC (up to 1W)" },
      { id: "C1", type: "capacitor", label: "C1",  value: "10µF",       description: "Input coupling capacitor" },
      { id: "C2", type: "capacitor", label: "C2",  value: "250µF",      description: "Output coupling capacitor" },
      { id: "C3", type: "capacitor", label: "C3",  value: "0.047µF",    description: "Zobel network capacitor (stability)" },
      { id: "R1", type: "resistor",  label: "R1",  value: "10Ω",        description: "Zobel network resistor" },
      { id: "C4", type: "capacitor", label: "C4",  value: "0.1µF",      description: "Bypass decoupling capacitor" },
      { id: "LS", type: "other",     label: "LS1", value: "8Ω Speaker", description: "Speaker load" },
    ],
    specs: [
      { label: "Supply voltage",  value: "4V – 12V (typ. 9V)" },
      { label: "Output power",    value: "325 mW @ 9V, 8Ω load" },
      { label: "Voltage gain",    value: "26 dB (default, no external gain resistor)" },
      { label: "THD",             value: "0.2% @ 125 mW" },
      { label: "Bandwidth",       value: "300 kHz" },
      { label: "Quiescent current", value: "4 mA" },
    ],
    workingPrinciple:
      "The LM386 is a self-contained audio amplifier with internal biasing. The input signal couples in through C1. The IC amplifies it with a default gain of 20 (26 dB), driving the speaker through coupling capacitor C2. The Zobel network (R1+C3) prevents high-frequency oscillation. A bypass capacitor on pin 7 improves ripple rejection.",
    applications: ["Portable radio", "Intercom", "AM/FM radio output stage", "Toy amplifier"],
  },

  // ── 555 Timer Astable Oscillator ──────────────────────────────────────────
  timer_555: {
    name: "555 Timer — Astable Oscillator",
    description: "Classic 555 IC wired as a free-running square-wave oscillator (astable mode).",
    category: "oscillator",
    schematicType: "timer_555",
    waveformType: "square",
    components: [
      { id: "U1", type: "ic",        label: "U1", value: "NE555 / LM555",  description: "555 timer IC" },
      { id: "R1", type: "resistor",  label: "R1", value: "1kΩ",            description: "Charge path resistor" },
      { id: "R2", type: "resistor",  label: "R2", value: "10kΩ",           description: "Charge/discharge resistor" },
      { id: "C1", type: "capacitor", label: "C1", value: "10µF",           description: "Timing capacitor" },
      { id: "C2", type: "capacitor", label: "C2", value: "10nF",           description: "Control voltage bypass" },
    ],
    specs: [
      { label: "Frequency",       value: "f = 1.44 / ((R1+2R2)×C1) ≈ 6.6 Hz" },
      { label: "Charge time (t1)", value: "0.693 × (R1+R2) × C1 ≈ 76 ms" },
      { label: "Discharge time (t2)", value: "0.693 × R2 × C1 ≈ 69 ms" },
      { label: "Duty cycle",      value: "(R1+R2) / (R1+2R2) ≈ 52%" },
      { label: "Supply voltage",  value: "5V – 15V" },
      { label: "Output current",  value: "200 mA max" },
    ],
    workingPrinciple:
      "In astable mode, C1 alternately charges through R1+R2 and discharges through R2 alone. The internal comparators flip the output when the capacitor voltage crosses 2/3 VCC (charge) or 1/3 VCC (discharge). This creates a continuous square wave. Frequency is set by R1, R2, and C1.",
    applications: ["LED blinker", "Clock signal", "Pulse-width modulation", "Tone generation"],
  },

  // ── Voltage Divider ───────────────────────────────────────────────────────
  voltage_divider: {
    name: "Voltage Divider",
    description: "Simple two-resistor network that scales down a voltage by a fixed ratio.",
    category: "misc",
    schematicType: "voltage_divider",
    waveformType: "dc",
    components: [
      { id: "R1", type: "resistor", label: "R1", value: "10kΩ", description: "Upper resistor (from Vin to Vout)" },
      { id: "R2", type: "resistor", label: "R2", value: "10kΩ", description: "Lower resistor (from Vout to GND)" },
    ],
    specs: [
      { label: "Formula",       value: "Vout = Vin × R2 / (R1 + R2)" },
      { label: "Ratio (example)", value: "Vout = 5V × 10k/(10k+10k) = 2.5V" },
      { label: "Current (Vin=5V)", value: "I = 5V / 20kΩ = 0.25 mA" },
      { label: "Thevenin resistance", value: "Rth = R1 ∥ R2 = 5kΩ" },
    ],
    workingPrinciple:
      "The two resistors form a series circuit. The output voltage is taken at the junction between them. The fraction of input voltage that appears at the output depends on the ratio R2/(R1+R2). A low load impedance will reduce Vout below the ideal value.",
    applications: ["Level shifting", "ADC input scaling", "Sensor biasing", "Reference voltage"],
  },

  // ── LED Circuit ───────────────────────────────────────────────────────────
  led_circuit: {
    name: "LED Driver Circuit",
    description: "Simple LED circuit with current-limiting resistor for safe LED operation.",
    category: "misc",
    schematicType: "led_circuit",
    waveformType: "dc",
    components: [
      { id: "LED1", type: "led",      label: "LED1", value: "Red LED (Vf=2V)", description: "Light Emitting Diode" },
      { id: "R1",   type: "resistor", label: "R1",   value: "330Ω",           description: "Current-limiting resistor" },
    ],
    specs: [
      { label: "Supply voltage",  value: "5V" },
      { label: "LED forward voltage", value: "2V (red), 3.2V (blue/white)" },
      { label: "LED current",     value: "(5V − 2V) / 330Ω ≈ 9 mA" },
      { label: "Resistor formula", value: "R = (Vcc − Vf) / If" },
      { label: "Typical If",      value: "10–20 mA for standard LEDs" },
    ],
    workingPrinciple:
      "The resistor limits the current through the LED to a safe value. Without a resistor, the LED's low forward resistance would draw excessive current and burn out. The formula R = (Vcc − Vf) / If gives the required resistance for any supply voltage and desired forward current.",
    applications: ["Indicator lights", "Status LED", "Display backlight", "Optocoupler driver"],
  },

  // ── Zener Voltage Regulator ───────────────────────────────────────────────
  zener_regulator: {
    name: "Zener Voltage Regulator",
    description: "Simple shunt voltage regulator using a Zener diode to clamp output to a fixed voltage.",
    category: "power",
    schematicType: "zener_regulator",
    waveformType: "dc",
    components: [
      { id: "D1", type: "zener",   label: "D1", value: "5.1V Zener (1N4733)", description: "Zener diode — clamps voltage at 5.1V" },
      { id: "R1", type: "resistor",label: "R1", value: "470Ω",               description: "Series current-limiting resistor" },
    ],
    specs: [
      { label: "Input voltage",    value: "9V – 15V DC" },
      { label: "Output voltage",   value: "5.1V (zener voltage)" },
      { label: "Max zener current", value: "(Vin−Vz)/R1 = (12−5.1)/470 = ~14.7 mA" },
      { label: "Max load current", value: "Iz(max) − Iz(min) ≈ 10 mA" },
      { label: "Power dissipation", value: "Pz = Vz × Iz ≈ 75 mW" },
    ],
    workingPrinciple:
      "The Zener diode, connected in reverse bias, enters breakdown at its rated Zener voltage and holds that voltage regardless of current (within limits). R1 drops the excess voltage and limits current. The load is placed in parallel with the Zener. As load current increases, Zener current decreases, maintaining constant output.",
    applications: ["Reference voltage", "Simple voltage regulator", "Overvoltage protection", "Clipping circuit"],
  },

  // ── DC-AC Inverter (conceptual) ───────────────────────────────────────────
  dc_ac_inverter: {
    name: "DC-AC Inverter Circuit",
    description: "Push-pull transistor oscillator that converts DC to AC square wave. Basis of all inverter circuits.",
    category: "switching",
    schematicType: "dc_ac_inverter",
    waveformType: "square",
    components: [
      { id: "Q1",  type: "transistor", label: "Q1",  value: "NPN (2N3055)",   description: "Push transistor" },
      { id: "Q2",  type: "transistor", label: "Q2",  value: "NPN (2N3055)",   description: "Pull transistor" },
      { id: "T1",  type: "transformer",label: "T1",  value: "Center-tap transformer", description: "Oscillation and voltage step-up" },
      { id: "R1",  type: "resistor",   label: "R1",  value: "10kΩ",           description: "Base bias resistor Q1" },
      { id: "R2",  type: "resistor",   label: "R2",  value: "10kΩ",           description: "Base bias resistor Q2" },
      { id: "C1",  type: "capacitor",  label: "C1",  value: "10µF",           description: "Feedback capacitor" },
    ],
    specs: [
      { label: "Input",         value: "12V DC" },
      { label: "Output",        value: "220V AC (square wave)" },
      { label: "Frequency",     value: "~50 Hz" },
      { label: "Efficiency",    value: "60–75% (basic design)" },
      { label: "Output waveform", value: "Square wave (modified sine)" },
    ],
    workingPrinciple:
      "Q1 and Q2 alternately conduct through opposite halves of the transformer primary, creating a push-pull oscillation. The transformer steps up the low-voltage square wave to mains voltage. Cross-coupling feedback through the transformer secondary maintains oscillation. Real inverters use MOSFET H-bridges for efficiency.",
    applications: ["UPS systems", "Solar inverters", "Off-grid power", "Motor drives"],
  },

  // ── Colpitts Oscillator ───────────────────────────────────────────────────
  colpitts_oscillator: {
    name: "Colpitts LC Oscillator",
    description: "LC oscillator using capacitive voltage divider feedback. Generates a stable sine wave.",
    category: "oscillator",
    schematicType: "colpitts_oscillator",
    waveformType: "sine",
    components: [
      { id: "Q1",  type: "transistor", label: "Q1",  value: "2N2222 (NPN)",  description: "Amplifying transistor" },
      { id: "L1",  type: "inductor",   label: "L1",  value: "10µH",          description: "Tank circuit inductor" },
      { id: "C1",  type: "capacitor",  label: "C1",  value: "100pF",         description: "Tank capacitor 1 (feedback)" },
      { id: "C2",  type: "capacitor",  label: "C2",  value: "100pF",         description: "Tank capacitor 2 (feedback)" },
      { id: "R1",  type: "resistor",   label: "R1",  value: "10kΩ",          description: "Bias resistor" },
      { id: "R2",  type: "resistor",   label: "R2",  value: "2.2kΩ",         description: "Emitter resistor" },
    ],
    specs: [
      { label: "Frequency formula", value: "f = 1 / (2π√(L·Ceq))" },
      { label: "Ceq",               value: "C1·C2 / (C1+C2) = 50pF" },
      { label: "Frequency",         value: "~7.1 MHz" },
      { label: "Waveform",          value: "Sine wave" },
    ],
    workingPrinciple:
      "The LC tank (L1, C1, C2) resonates at the oscillation frequency. C1 and C2 act as a capacitive voltage divider, feeding back a portion of the tank voltage to the transistor base. The transistor amplifies this feedback to sustain oscillation. The ratio C1/C2 controls the feedback amount.",
    applications: ["RF transmitters", "Signal generators", "Local oscillators", "Clock sources"],
  },
};

// ─── Prompt Matcher ───────────────────────────────────────────────────────────

/** Classify a prompt and return the appropriate AnalogCircuit, or null if not matched. */
export function matchAnalogCircuit(prompt: string): AnalogCircuit | null {
  const p = prompt.toLowerCase().trim();

  // Bridge rectifier
  if (p.includes("bridge rectifier") || p.includes("full wave rectifier") || p.includes("full-wave rectifier")) {
    return ANALOG_CIRCUITS.bridge_rectifier;
  }

  // Half-wave rectifier
  if (p.includes("half wave rectifier") || p.includes("half-wave rectifier") || p.includes("halfwave rectifier")) {
    return ANALOG_CIRCUITS.half_wave_rectifier;
  }

  // Standalone "rectifier" → bridge
  if (p.includes("rectifier")) {
    return ANALOG_CIRCUITS.bridge_rectifier;
  }

  // 5V power supply
  if ((p.includes("5v") || p.includes("five volt") || p.includes("5 volt")) && p.includes("power")) {
    return ANALOG_CIRCUITS.power_supply_5v;
  }

  // 12V power supply
  if ((p.includes("12v") || p.includes("twelve volt") || p.includes("12 volt")) && p.includes("power")) {
    return ANALOG_CIRCUITS.power_supply_12v;
  }

  // Any power supply / voltage regulator
  if (
    (p.includes("power supply") || p.includes("power source") || p.includes("regulated supply")) &&
    !p.includes("12v")
  ) {
    return ANALOG_CIRCUITS.power_supply_5v;
  }

  // 7805 / 7812
  if (p.includes("7805") || p.includes("lm7805")) return ANALOG_CIRCUITS.power_supply_5v;
  if (p.includes("7812") || p.includes("lm7812")) return ANALOG_CIRCUITS.power_supply_12v;

  // Zener
  if (p.includes("zener")) return ANALOG_CIRCUITS.zener_regulator;

  // Low-pass filter
  if (p.includes("low pass") || p.includes("low-pass") || p.includes("lowpass")) {
    return ANALOG_CIRCUITS.rc_lowpass;
  }

  // High-pass filter
  if (p.includes("high pass") || p.includes("high-pass") || p.includes("highpass")) {
    return ANALOG_CIRCUITS.rc_highpass;
  }

  // RC filter (generic → low pass)
  if (p.includes("rc filter") || p.includes("filter circuit")) {
    return ANALOG_CIRCUITS.rc_lowpass;
  }

  // Audio amplifier
  if (
    p.includes("audio amplifier") ||
    p.includes("lm386") ||
    p.includes("speaker amplifier") ||
    p.includes("audio amp")
  ) {
    return ANALOG_CIRCUITS.audio_amplifier;
  }

  // Inverting op-amp
  if (
    p.includes("inverting") && (p.includes("op") || p.includes("amplifier") || p.includes("amp"))
  ) {
    return ANALOG_CIRCUITS.opamp_inverting;
  }

  // Non-inverting op-amp
  if (
    (p.includes("non inverting") || p.includes("non-inverting") || p.includes("noninverting")) &&
    (p.includes("op") || p.includes("amplifier"))
  ) {
    return ANALOG_CIRCUITS.opamp_noninverting;
  }

  // Op-amp / operational amplifier (generic)
  if (p.includes("op-amp") || p.includes("op amp") || p.includes("opamp") || p.includes("operational amplifier")) {
    return ANALOG_CIRCUITS.opamp_inverting;
  }

  // BJT / transistor amplifier
  if (
    p.includes("bjt") ||
    p.includes("common emitter") ||
    p.includes("common-emitter") ||
    (p.includes("transistor") && p.includes("amplifier"))
  ) {
    return ANALOG_CIRCUITS.bjt_amplifier;
  }

  // Generic amplifier
  if (p.includes("amplifier") || p.includes("amp circuit") || p.includes("signal amp")) {
    return ANALOG_CIRCUITS.bjt_amplifier;
  }

  // 555 timer
  if (p.includes("555") || p.includes("ne555") || p.includes("astable") || p.includes("timer circuit")) {
    return ANALOG_CIRCUITS.timer_555;
  }

  // Oscillator
  if (p.includes("oscillator") || p.includes("oscillat")) {
    return ANALOG_CIRCUITS.colpitts_oscillator;
  }

  // Voltage divider
  if (p.includes("voltage divider") || p.includes("potential divider") || p.includes("resistor divider")) {
    return ANALOG_CIRCUITS.voltage_divider;
  }

  // LED
  if (p.includes("led circuit") || p.includes("led driver") || (p.includes("led") && !p.includes("logic"))) {
    return ANALOG_CIRCUITS.led_circuit;
  }

  // DC-AC inverter
  if (
    p.includes("inverter circuit") || p.includes("dc to ac") || p.includes("dc-ac") ||
    p.includes("ac inverter") || p.includes("ups circuit")
  ) {
    return ANALOG_CIRCUITS.dc_ac_inverter;
  }

  // Colpitts / LC oscillator
  if (p.includes("colpitts") || p.includes("lc oscillator") || p.includes("rf oscillator")) {
    return ANALOG_CIRCUITS.colpitts_oscillator;
  }

  return null;
}

/** All analog example prompts for the sidebar */
export const ANALOG_EXAMPLE_PROMPTS = [
  "Bridge Rectifier",
  "5V Power Supply",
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
