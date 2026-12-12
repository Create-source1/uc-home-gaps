import { geminiJSON } from "../../../lib/gemini.js";
import { areaById } from "../../../lib/areas.js";
import { lookup } from "../../../lib/catalogue.js";
import { urgencyCheck } from "../../../lib/safety.js";
import { diyLookup } from "../../../lib/diy.js";

export const runtime = "nodejs";

const ROUTES = ["safety_now", "diy", "your_person", "uc_listed", "pro_not_listed", "watch"];

const SYSTEM = `You help one household in India decide what to do about one home problem.
You are NOT a booking or sales tool. Your job is the honest answer, even if that is "fix it yourself" or "call your usual person". Never push a service the person does not need.

You have tools. Call ONE tool per turn, then decide.
- household_list: who this household already uses for an area. input: an area id (${Object.keys(areaById).join(", ")}).
- diy_guide: a hand-written safe do-it-yourself fix, if one exists. input: short description of the problem.
- uc_catalogue: what Urban Company's public pages list for this. input: short service name (e.g. "chimney cleaning").

The safety check has already run and its result is given to you. If it says stop_now, answer safety_now at once.

How to choose:
1. If household_list says "self" (they do it themselves), or the problem sounds small, call diy_guide first. Small, safe fix with a guide -> diy (only if diy_guide returned a guide with safe_to_diy true).
2. The household has a known_person, landlord_or_caretaker for this -> your_person. Respect that relationship. Never answer your_person when household_list says self, nobody or not_mentioned.
3. Nobody, not mentioned, or their person is not reachable -> you MUST call uc_catalogue before answering. If listed -> uc_listed. If not listed or unknown -> pro_not_listed.
4. Nothing is wrong yet, or it can wait -> watch, with what to watch for.

Each turn return JSON, either
{"action":"call","tool":"household_list|diy_guide|uc_catalogue","input":"..."}
or
{"action":"answer","route":"${ROUTES.join("|")}","why":"one or two plain sentences","what_to_say":"a short message the person could send or say to whoever they choose (they send it themselves), or empty"}`;

function runTool(tool, input, household) {
  if (tool === "household_list") {
    const a = (household || []).find((h) => h.area === String(input).trim());
    if (!a) return { area: input, who: "not_mentioned" };
    return { area: a.area, who: a.who, name: a.name || "" };
  }
  if (tool === "diy_guide") {
    const d = diyLookup(String(input));
    return d ? { found: true, id: d.id, title: d.title, safe_to_diy: !d.notDIY } : { found: false };
  }
  if (tool === "uc_catalogue") {
    const r = lookup({ query: String(input) });
    if (!r.loaded) return { loaded: false };
    return { loaded: true, listed: r.listed.map((x) => `${x.category}: ${x.service}`), not_listed: r.notListed.map((x) => x.service) };
  }
  return { error: "unknown tool" };
}

export async function POST(req) {
  try {
    const { problem = "", area = "", household = [] } = await req.json();
    if (!problem.trim()) return Response.json({ error: "Describe what is wrong." }, { status: 400 });
    if (problem.length > 1500) return Response.json({ error: "Please keep it under 1,500 characters." }, { status: 400 });

    const trace = [];
    const safety = urgencyCheck(problem);
    trace.push({ tool: "safety_check", input: problem, result: { level: safety.level, matched: safety.matched } });

    let convo = `Problem (user's words): ${problem}\nArea the user picked: ${area || "not picked"}\nSafety check result: ${JSON.stringify({ level: safety.level, matched: safety.matched })}`;
    let answer = null;
    for (let step = 0; step < 5 && !answer; step++) {
      const out = await geminiJSON({ system: SYSTEM, parts: [{ text: convo }] });
      if (out.action === "call" && ["household_list", "diy_guide", "uc_catalogue"].includes(out.tool)) {
        const result = runTool(out.tool, out.input, household);
        trace.push({ tool: out.tool, input: out.input, result });
        convo += `\n\nYou called ${out.tool}("${out.input}"). Result: ${JSON.stringify(result)}`;
      } else if (out.action === "answer" && ROUTES.includes(out.route)) {
        answer = out;
      } else {
        convo += `\n\nThat reply was not valid. Return a tool call or an answer in the JSON format.`;
      }
    }
    if (!answer) answer = { route: "pro_not_listed", why: "I could not reach a clear answer. Please ask someone you trust.", what_to_say: "" };

    // Guardrails in code, so the AI cannot overrule them.
    const guards = [];
    const called = (t) => trace.filter((x) => x.tool === t);
    const fixWhy = (txt) => { answer.why = txt; answer.what_to_say = ""; };
    const hh = (household || []).find((h) => h.area === area);
    if (safety.level === "stop_now" && answer.route !== "safety_now") { guards.push("Safety words found, so the answer was changed to safety first."); answer.route = "safety_now"; answer.why = safety.advice; }
    if (answer.route === "your_person" && (!hh || !["known_person", "landlord_or_caretaker"].includes(hh.who)) && !called("household_list").some((x) => ["known_person", "landlord_or_caretaker"].includes(x.result.who))) {
      guards.push("Your list has no usual person for this, so 'call your usual person' was withdrawn.");
      const d = diyLookup(problem);
      if (d && !d.notDIY) { trace.push({ tool: "diy_guide", input: problem, result: { found: true, id: d.id, title: d.title, safe_to_diy: true }, auto: true }); answer.route = "diy"; fixWhy("This looks like a small fix you can do yourself."); }
      else answer.route = "pro_not_listed";
    }
    if (answer.route === "diy" && !called("diy_guide").some((x) => x.result.found && x.result.safe_to_diy)) { guards.push("No safe guide was found, so 'do it yourself' was withdrawn."); answer.route = "pro_not_listed"; fixWhy("This needs someone who knows the work. It is not a safe do-it-yourself job."); }
    // Before any "needs a professional" answer, the catalogue must have been checked. If the AI skipped it, the code checks.
    if (["uc_listed", "pro_not_listed"].includes(answer.route) && !called("uc_catalogue").some((x) => x.result.loaded)) {
      const q = area ? `${area} ${problem}` : problem;
      const r = lookup({ area: area || undefined, query: area ? undefined : problem });
      trace.push({ tool: "uc_catalogue", input: q, result: { loaded: r.loaded, listed: r.listed.map((x) => `${x.category}: ${x.service}`), not_listed: r.notListed.map((x) => x.service) }, auto: true });
      guards.push("The AI did not check Urban Company's list, so the app checked it.");
    }
    const lastCat = called("uc_catalogue").at(-1);
    const catListed = !!(lastCat && lastCat.result.loaded && lastCat.result.listed?.length);
    if (answer.route === "uc_listed" && !catListed) { guards.push("Urban Company's public list did not show this, so 'Urban Company lists it' was withdrawn."); answer.route = "pro_not_listed"; fixWhy("You have no one for this, and Urban Company's public list (as checked) does not show it. Ask family or neighbours for someone they trust."); }
    else if (answer.route === "pro_not_listed" && catListed && (!hh || ["nobody", "not_mentioned"].includes(hh.who))) { guards.push("Urban Company's public list does show this, so the answer was changed to say so."); answer.route = "uc_listed"; fixWhy("You have no one for this, and Urban Company's public list shows it. You could also ask family or neighbours."); }

    let guide = null;
    if (answer.route === "diy") { const d = diyLookup(called("diy_guide").at(-1)?.input || problem); guide = d; }
    if (answer.route === "safety_now") guide = null;
    const lastUC = called("uc_catalogue").at(-1);
    const uc = answer.route === "uc_listed" && lastUC ? (lastUC.auto && area ? lookup({ area }) : lookup({ query: String(lastUC.input) })) : null;

    return Response.json({ route: answer.route, why: answer.why, what_to_say: answer.what_to_say || "", safety, guide, uc, trace, guards });
  } catch (e) {
    return Response.json({ error: "The AI is busy or unavailable right now. Please try again in a minute.", detail: String(e.message || e) }, { status: 503 });
  }
}
