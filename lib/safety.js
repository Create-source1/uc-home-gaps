// Rule-based urgency and safety check. Runs in code on every problem,
// before the AI decides anything, so safety never depends on the model.
const RULES = [
  { level: "stop_now", words: ["spark", "smoke", "burning smell", "burnt smell", "shock", "current lag", "gas smell", "smell of gas", "gas leak", "fire", "melting", "wire hot", "flooding", "water near switch", "water on switch"],
    advice: "Safety first: switch off the power or gas at the main if it is safe to reach, keep away, and get a professional now. Do not try to fix this yourself." },
  { level: "soon", words: ["no water", "not cooling", "stopped working", "not working", "leaking", "overflow", "not heating", "door locked", "stuck", "tripping", "cockroach", "termite", "bed bug", "rat"],
    advice: "This affects daily life. Sort it out within a day or two." },
];

export function urgencyCheck(text) {
  const t = (text || "").toLowerCase();
  for (const r of RULES) {
    const hit = r.words.filter((w) => t.includes(w));
    if (hit.length) return { level: r.level, matched: hit, advice: r.advice };
  }
  return { level: "can_wait", matched: [], advice: "Not urgent from what you wrote. You can plan it." };
}
