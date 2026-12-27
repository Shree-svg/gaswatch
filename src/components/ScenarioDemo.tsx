import { useEffect, useRef, useState } from "react";
import { enableDemoMode, setDemoScenario } from "../api";

/* Interactive scenario demo. Buttons drive the real bridge demo stream
   (enableDemoMode + setDemoScenario) and a local animated gauge so the
   effect is visible immediately, even before readings arrive. */

type Key = "normal" | "steam" | "gas_leak";
const SCENARIOS: Record<Key, { label: string; raw: number; comp: number; hum: number; status: string; stage: number; note: string; colour: string }> = {
  normal:   { label: "Normal",        raw: 190, comp: 188, hum: 50, status: "Safe — baseline air",              stage: 0, note: "Readings sit at the calibrated baseline.", colour: "#16a34a" },
  steam:    { label: "Cooking steam", raw: 390, comp: 205, hum: 90, status: "Steam suppressed — no alarm",      stage: 1, note: "Humidity compensation removes the steam spike, so no false alarm.", colour: "#d97706" },
  gas_leak: { label: "Gas leak",      raw: 720, comp: 705, hum: 52, status: "Alarm — leak trajectory rising",   stage: 3, note: "Compensated reading keeps climbing through the escalation stages.", colour: "#dc2626" },
};
const STAGES = ["Normal", "Warning", "Alarm", "Escalated", "Emergency"];

export default function ScenarioDemo() {
  const [active, setActive] = useState<Key>("normal");
  const [shown, setShown] = useState(SCENARIOS.normal);
  const [bridgeNote, setBridgeNote] = useState("");
  const timer = useRef<number | undefined>(undefined);

  useEffect(() => () => window.clearInterval(timer.current), []);

  function pick(key: Key) {
    setActive(key);
    const target = SCENARIOS[key];
    const from = { ...shown };
    const start = performance.now();
    window.clearInterval(timer.current);
    timer.current = window.setInterval(() => {
      const t = Math.min(1, (performance.now() - start) / 1100);
      const ease = 1 - Math.pow(1 - t, 3);
      setShown({
        ...target,
        raw: Math.round(from.raw + (target.raw - from.raw) * ease),
        comp: Math.round(from.comp + (target.comp - from.comp) * ease),
        hum: Math.round(from.hum + (target.hum - from.hum) * ease),
      });
      if (t >= 1) window.clearInterval(timer.current);
    }, 30);
    // Drive the real demo stream too; the gauge above is the instant preview.
    enableDemoMode()
      .then(() => setDemoScenario(key))
      .then(() => setBridgeNote("Bridge demo stream is running this scenario — live gauges below follow it."))
      .catch(() => setBridgeNote("Bridge not reachable, so this panel is previewing the scenario locally."));
  }

  const pct = Math.min(100, (shown.comp / 800) * 100);
  return (
    <section aria-label="Scenario demo" className="elevation-1 p-5" style={{ background: "#eaf4e6" }}>
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2 className="text-base font-extrabold" style={{ color: "#173f35" }}>Try a scenario <span className="text-xs font-semibold" style={{ color: "#3f6656" }}>(demo)</span></h2>
        <span className="text-xs font-bold px-2.5 py-1 rounded-full" style={{ background: "#fff7e0", border: "1px solid #e3b959", color: "#7a5200" }}>{shown.status}</span>
      </div>
      <div className="flex flex-wrap gap-2 mt-3" role="group" aria-label="Choose scenario">
        {(Object.keys(SCENARIOS) as Key[]).map((k) => (
          <button key={k} onClick={() => pick(k)} aria-pressed={active === k}
            className={`scenario-btn px-4 py-2 rounded-[10px] text-sm font-bold border ${active === k ? "active" : ""}`}
            style={active === k
              ? { background: SCENARIOS[k].colour, color: "#ffffff", borderColor: SCENARIOS[k].colour }
              : { background: "#f4faf0", color: "#173f35", borderColor: "#9fc4a8" }}>
            {SCENARIOS[k].label}
          </button>
        ))}
      </div>
      <div className="grid sm:grid-cols-3 gap-3 mt-4 text-center">
        {[["Raw sensor", `${shown.raw} ADC`], ["Compensated", `${shown.comp} ADC`], ["Humidity", `${shown.hum}% RH`]].map(([l, v]) => (
          <div key={l} className="rounded-[10px] py-3" style={{ background: "#f4faf0", border: "1px solid #b9d4bd" }}>
            <div className="text-[11px] font-bold" style={{ color: "#3f6656" }}>{l}</div>
            <div className="text-xl font-mono font-black" style={{ color: "#173f35" }}>{v}</div>
          </div>
        ))}
      </div>
      <div className="mt-4" aria-hidden="true">
        <div className="h-3.5 rounded-full overflow-hidden" style={{ background: "#dcead8", border: "1px solid #b9d4bd" }}>
          <div className="gauge-fill h-full rounded-full" style={{ width: `${pct}%`, background: shown.colour }} />
        </div>
        <div className="flex justify-between text-[11px] mt-1" style={{ color: "#3f6656" }}><span>0</span><span>danger threshold 500 ADC</span><span>800</span></div>
      </div>
      <div className="flex flex-wrap gap-1.5 mt-3" aria-label={`Escalation stage: ${STAGES[shown.stage]}`}>
        {STAGES.map((s, i) => (
          <span key={s} className="stage-chip text-[11px] font-bold px-2.5 py-1 rounded-full border"
            style={i <= shown.stage
              ? { background: i >= 2 ? "#fbdcd6" : "#d3ecd9", borderColor: i >= 2 ? "#e08a7d" : "#7fb98f", color: i >= 2 ? "#8f1d16" : "#14532d", transform: i === shown.stage ? "scale(1.08)" : undefined }
              : { background: "#eef6e9", borderColor: "#c4dcc9", color: "#7a9a89" }}>
            {s}
          </span>
        ))}
      </div>
      <p className="text-xs mt-3" style={{ color: "#2f5a4c" }}>{shown.note}{bridgeNote ? ` ${bridgeNote}` : ""}</p>
    </section>
  );
}
