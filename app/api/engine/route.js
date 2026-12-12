import { geminiJSON } from "../../../lib/gemini.js";
import { PASS2 } from "../../../lib/pass2prompt.js";

export const runtime = "nodejs";

const SENTIMENTS = new Set(["negative", "positive", "suggestion"]);
const CATEGORIES = new Set(["cleaning", "ac_appliance_repair", "salon_spa", "plumber_electric_carpentry", "instahelp", "native_product", "unclear"]);
const INSTA = /insta\s*-?\s*help/i;
const norm = (s) => String(s || "").split(/\s+/).join(" ").toLowerCase();

// Theme names, read from the prompt itself so they always match it.
const NAMES = Object.fromEntries(
  PASS2.split("\n").map((l) => l.match(/^(\d+)\.\s+(.*?):/)).filter(Boolean).map((m) => [Number(m[1]), m[2].trim()])
);

// Same checks as pass2.py in the discovery engine.
function cleanTopic(t, text) {
  const theme = Number.isInteger(Number(t.theme)) ? Number(t.theme) : -1;
  const sentiment = String(t.sentiment || "").trim().toLowerCase();
  let category = String(t.category || "").trim().toLowerCase();
  const quote = t.quote || "";
  if (!CATEGORIES.has(category)) category = "unclear";
  if (category === "instahelp" && !INSTA.test(text)) category = "unclear";
  const quoteFound = theme === 0 && !quote ? null : norm(text).includes(norm(quote));
  const valid = theme in NAMES && SENTIMENTS.has(sentiment);
  return { theme, themeName: NAMES[theme] || "Invalid theme", sentiment, category, quote, quoteFound, valid };
}

export async function POST(req) {
  try {
    const { items = [] } = await req.json();
    const list = items.map((x) => String(x || "").trim()).filter(Boolean).slice(0, 10);
    if (!list.length) return Response.json({ error: "Paste at least one review." }, { status: 400 });
    if (list.some((x) => x.length > 1500)) return Response.json({ error: "Each review must be under 1,500 characters." }, { status: 400 });
    const payload = list.map((text, i) => ({ id: `T-${i + 1}`, text }));
    const data = await geminiJSON({ system: "", parts: [{ text: PASS2 + "\n\nITEMS:\n" + JSON.stringify(payload) }] });
    const byId = Object.fromEntries((Array.isArray(data) ? data : []).map((d) => [d.id, d]));
    const results = payload.map((p) => ({ id: p.id, text: p.text, topics: (byId[p.id]?.topics || []).map((t) => cleanTopic(t, p.text)) }));
    return Response.json({ results });
  } catch (e) {
    return Response.json({ error: "The AI is busy or unavailable right now. Please try again in a minute.", detail: String(e.message || e) }, { status: 503 });
  }
}
