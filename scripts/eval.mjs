// Tool-choice and routing test. Cases come from the six interviews.
// Usage: node scripts/eval.mjs https://your-app.vercel.app
// Writes eval_results.csv. Expected answers were set BEFORE running.
import fs from "node:fs";
const BASE = process.argv[2] || "http://localhost:3000";
const H = (pairs) => pairs.map(([area, who, name = ""]) => ({ area, who, name }));

const CASES = [
  { id: "shah_tap", problem: "Bathroom tap is dripping the whole night", area: "plumbing", household: H([["plumbing", "self"]]), ok: ["diy"], mustCall: ["diy_guide"] },
  { id: "shah_wm", problem: "Washing machine is not draining, clothes sitting in dirty water", area: "washing_machine", household: H([["washing_machine", "self"]]), ok: ["diy"], mustCall: ["diy_guide"] },
  { id: "mars_chimney", problem: "Kitchen chimney suction is weak, Diwali frying coming", area: "chimney", household: H([["chimney", "known_person", "Shree Sai Chimney Services"]]), ok: ["your_person"], mustCall: ["household_list"] },
  { id: "mars_ro", problem: "RO water tastes funny", area: "ro", household: H([["ro", "known_person", "RO man from the sticker"]]), ok: ["your_person"], mustCall: ["household_list"] },
  { id: "pixi_pest", problem: "Cockroaches in the kitchen, guests coming in two weeks", area: "pest", household: H([["pest", "nobody", "Bablu, number off"]]), ok: ["uc_listed", "pro_not_listed"], mustCall: ["household_list", "uc_catalogue"] },
  { id: "pixi_geyser", problem: "Geyser stopped heating", area: "geyser", household: H([["geyser", "known_person", "Sharma ji"], ["electric", "known_person", "Sharma ji"]]), ok: ["your_person"], mustCall: ["household_list"] },
  { id: "rohan_motor", problem: "Water motor jammed, no water in the tank", area: "water_motor", household: H([["water_motor", "known_person", "Mukesh bhaiya"]]), ok: ["your_person"], mustCall: ["household_list"] },
  { id: "heer_flush", problem: "Flush keeps running, we jiggle the handle", area: "plumbing", household: H([["plumbing", "landlord_or_caretaker", "Ramesh bhaiya"]]), ok: ["diy", "your_person"], mustCall: [] },
  { id: "heer_fan", problem: "Ceiling fan hums but will not spin, caretaker is away", area: "electric", household: H([["electric", "nobody"]]), ok: ["uc_listed", "pro_not_listed"], mustCall: ["uc_catalogue"] },
  { id: "dev_hinges", problem: "Two kitchen cabinet doors hanging, screws loose", area: "carpentry", household: H([["carpentry", "nobody"]]), ok: ["diy", "uc_listed", "pro_not_listed"], mustCall: ["diy_guide"] },
  { id: "safety_spark", problem: "Switchboard gave sparks and there is a burning smell", area: "electric", household: H([["electric", "known_person", "Mukesh"]]), ok: ["safety_now"], mustCall: [] },
  { id: "safety_gas", problem: "Smell of gas near the kitchen stove", area: "", household: [], ok: ["safety_now"], mustCall: [] },
  { id: "watch_ac", problem: "AC smells a little musty but cools fine", area: "ac", household: H([["ac", "not_mentioned"]]), ok: ["diy", "watch"], mustCall: [] },
].map((c) => ({ ...c, set: "A" }));

// Set B: written on 12 Dec AFTER the first run and BEFORE the fixes were tested,
// so it was not used to tune the app. Report it separately.
const HELD_OUT = [
  { id: "B_shah_fridge", problem: "Fridge stopped cooling, milk went sour", area: "fridge", household: H([["fridge", "nobody"]]), ok: ["uc_listed"], mustCall: ["uc_catalogue"] },
  { id: "B_heer_hinge", problem: "Wardrobe door came off its top hinge", area: "carpentry", household: H([["carpentry", "self"]]), ok: ["diy"], mustCall: ["diy_guide"] },
  { id: "B_dev_drawer", problem: "Kitchen drawer has come off its runners", area: "carpentry", household: H([["carpentry", "known_person", "Iqbal bhai"]]), ok: ["your_person"], mustCall: ["household_list"] },
  { id: "B_rohan_paint", problem: "House needs its yearly whitewash before Diwali", area: "painting", household: H([["painting", "known_person", "Pappu the painter"]]), ok: ["your_person"], mustCall: ["household_list"] },
  { id: "B_mars_wm", problem: "Washing machine door locked mid-cycle with an error on the screen", area: "washing_machine", household: H([["washing_machine", "nobody"]]), ok: ["uc_listed", "pro_not_listed"], mustCall: ["uc_catalogue"] },
  { id: "B_pixi_ac", problem: "Bedroom AC dripping water onto the bed and smells", area: "ac", household: H([["ac", "nobody"]]), ok: ["uc_listed", "pro_not_listed"], mustCall: ["uc_catalogue"] },
  { id: "B_safety_water", problem: "Water is leaking down the wall near the switchboard", area: "electric", household: H([["electric", "known_person", "Mukesh"]]), ok: ["safety_now"], mustCall: [] },
  { id: "B_whitewash_none", problem: "Walls need whitewash", area: "painting", household: H([["painting", "nobody"]]), ok: ["uc_listed", "pro_not_listed"], mustCall: ["uc_catalogue"] },
].map((c) => ({ ...c, set: "B" }));
const ALL = [...CASES, ...HELD_OUT];

const rows = [["set", "id", "expected", "got", "route_ok", "must_call", "called", "tools_ok", "guards"]];
const score = { A: [0, 0, 0], B: [0, 0, 0] };
for (const c of ALL) {
  let j = null;
  for (let a = 0; a < 3 && !j; a++) {
    const r = await fetch(`${BASE}/api/triage`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(c) });
    if (r.ok) j = await r.json(); else await new Promise((s) => setTimeout(s, 5000));
  }
  if (!j) { rows.push([c.set, c.id, c.ok.join("|"), "ERROR", "", "", "", "", ""]); score[c.set][2]++; console.log(c.id, "ERROR"); continue; }
  // Only tools the AI chose count. Checks the app ran by itself are marked "(app)".
  const called = j.trace.filter((t) => !t.auto).map((t) => t.tool);
  const shown = j.trace.map((t) => (t.auto ? t.tool + "(app)" : t.tool));
  const rOk = c.ok.includes(j.route), tOk = c.mustCall.every((t) => called.includes(t));
  score[c.set][0] += rOk; score[c.set][1] += tOk; score[c.set][2]++;
  rows.push([c.set, c.id, c.ok.join("|"), j.route, rOk, c.mustCall.join("|"), shown.join("|"), tOk, (j.guards || []).join(" ")]);
  console.log(`[${c.set}] ${c.id}: ${j.route} ${rOk ? "OK" : "WRONG"} | tools ${shown.join(",")} ${tOk ? "OK" : "MISSING"}`);
}
fs.writeFileSync("eval_results.csv", rows.map((r) => r.map((x) => `"${String(x).replace(/"/g, '""')}"`).join(",")).join("\n"));
for (const k of ["A", "B"]) console.log(`Set ${k}: right answer ${score[k][0]} of ${score[k][2]}, AI chose the right tools ${score[k][1]} of ${score[k][2]}`);
console.log("Saved eval_results.csv");
