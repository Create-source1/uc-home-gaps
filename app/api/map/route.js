import { geminiJSON } from "../../../lib/gemini.js";
import { AREAS } from "../../../lib/areas.js";
import { lookup } from "../../../lib/catalogue.js";

export const runtime = "nodejs";

const SYSTEM = `You read how a household in India gets home jobs done. The input is the user's own words, and may include a photo of a diary page or of a service sticker on an appliance.
For each of these areas, say who handles it, using ONLY what the input says:
${AREAS.map((a) => `- ${a.id}: ${a.en}`).join("\n")}

who is one of:
- known_person: a named or described person or shop they call (e.g. "Mukesh", "the colony electrician", "Saxena aunty's carpenter", a number on a sticker)
- self: they do it themselves (YouTube, DIY)
- landlord_or_caretaker: the landlord or the building caretaker handles it
- nobody: the input says they have no one for it, or their person is no longer reachable
- not_mentioned: the input does not say

Rules:
- Do not guess. If the input does not mention an area, use not_mentioned.
- A general sentence like "I do small things myself" does not name any area. Only mark an area when the input names that job or a thing in it (a tap, the fan, the chimney, cabinets).
- name: the person's name or description as written, else "".
- One sentence can cover several areas. "Mukesh for anything electric and the water motor" means electric AND water_motor are both known_person Mukesh. "The diary has the chimney man and the RO man" means chimney AND ro are both known_person.
- evidence: copy ONE continuous phrase exactly as typed (under 20 words). Do not join separate parts or use "...". If it came only from the photo, write "from photo: " and what the photo shows. Empty for not_mentioned.
Return JSON: {"areas":[{"area":"<id>","who":"<one of the five>","name":"","evidence":""}]}`;

const toks = (s) => (s || "").toLowerCase().replace(/[^\p{L}\p{N} ]/gu, " ").split(/\s+/).filter(Boolean);
// The evidence must come from what the user typed: at least 80% of its words must appear there.
function inInput(evidence, text) {
  const have = new Set(toks(text));
  const w = toks(evidence);
  if (!w.length) return false;
  return w.filter((x) => have.has(x)).length / w.length >= 0.8;
}

export async function POST(req) {
  try {
    const { text = "", image = null, city = "" } = await req.json();
    if (!text.trim() && !image) return Response.json({ error: "Tell me a little about who you call, or add a photo." }, { status: 400 });
    if (text.length > 4000) return Response.json({ error: "Please keep it under 4,000 characters." }, { status: 400 });
    const parts = [{ text: `Household description:\n${text || "(none, see photo)"}` }];
    if (image?.data) parts.push({ inlineData: { mimeType: image.mimeType || "image/jpeg", data: image.data } });

    const out = await geminiJSON({ system: SYSTEM, parts });
    const byId = Object.fromEntries((out.areas || []).map((a) => [a.area, a]));
    const valid = ["known_person", "self", "landlord_or_caretaker", "nobody", "not_mentioned"];
    const areas = AREAS.map((a) => {
      const m = byId[a.id] || {};
      let who = valid.includes(m.who) ? m.who : "not_mentioned";
      let evidence = m.evidence || "";
      let checked = true;
      // Code check: typed evidence must really be in what the user typed.
      if (evidence && !evidence.startsWith("from photo") && !inInput(evidence, text)) checked = false;
      if (who !== "not_mentioned" && !evidence) checked = false;
      if (!checked) { who = "not_mentioned"; evidence = ""; }
      const gap = who === "nobody" || who === "not_mentioned";
      return { area: a.id, who, name: who === "not_mentioned" ? "" : (m.name || ""), evidence, gap, uc: gap ? lookup({ area: a.id }) : null };
    });
    return Response.json({ areas, city });
  } catch (e) {
    return Response.json({ error: "The AI is busy or unavailable right now. Please try again in a minute." , detail: String(e.message || e) }, { status: 503 });
  }
}
