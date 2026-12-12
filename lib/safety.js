// Rule-based urgency and safety check. Runs in code on every problem,
// before the AI decides anything, so safety never depends on the model.
const RULES = [
  { level: "stop_now", words: ["spark", "smoke", "burning smell", "burnt smell", "shock", "current lag", "gas smell", "smell of gas", "gas leak", "fire", "melting", "wire hot", "flooding", "water near switch", "water on switch", "current aa", "current mar", "jhatka", "chingari", "dhuan", "jalne ki", "jal raha", "jal gaya", "gas ki smell", "gas ki badboo", "gas leak ho", "aag lag"],
    advice: "Safety first: switch off the power or gas at the main if it is safe to reach, keep away, and get a professional now. Do not try to fix this yourself." },
  { level: "soon", words: ["no water", "not cooling", "stopped working", "not working", "leaking", "overflow", "not heating", "door locked", "stuck", "tripping", "cockroach", "termite", "bed bug", "rat"],
    advice: "This affects daily life. Sort it out within a day or two." },
];

// Water anywhere near electricity is a safety case even without a fixed phrase.
const WET = ["water", "leak", "wet", "seep", "drip", "damp", "pani", "geel", "seelan", "tapak"];
const ELEC = ["switch", "socket", "plug", "wire", "wiring", "mcb", "meter", "inverter", "extension", "bijli"];

export function urgencyCheck(text) {
  const t = (text || "").toLowerCase();
  const wet = WET.filter((w) => t.includes(w)), elec = ELEC.filter((w) => t.includes(w));
  if (wet.length && elec.length) return { level: "stop_now", matched: [...wet, ...elec], advice: RULES[0].advice };
  for (const r of RULES) {
    const hit = r.words.filter((w) => t.includes(w));
    if (hit.length) return { level: r.level, matched: hit, advice: r.advice };
  }
  return { level: "can_wait", matched: [], advice: "Not urgent from what you wrote. You can plan it." };
}
