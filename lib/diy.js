// A small, hand-written list of safe do-it-yourself fixes.
// The AI can only point to these; it cannot invent repair steps.
export const DIY = [
  { id: "tap_washer", title: "Dripping tap: change the washer", keys: ["tap", "drip", "washer"],
    steps: ["Close the water valve under the sink or the main valve.", "Open the tap fully to drain it.", "Unscrew the tap head with a spanner (wrap it in cloth to avoid scratches).", "Swap the old rubber washer for a new one of the same size (any hardware shop has them).", "Screw it back, open the valve, and check."],
    stop: "Stop and call someone if the valve will not close, the pipe itself is leaking, or the tap body is cracked." },
  { id: "wm_filter", title: "Washing machine not draining: clean the drain filter", keys: ["washing machine", "drain", "not draining", "water stuck"],
    steps: ["Switch off and unplug the machine.", "Put a towel and a shallow tray under the small door at the bottom front.", "Slowly unscrew the filter and let the water drain.", "Remove coins, hairclips or lint, rinse the filter, and screw it back tightly.", "Run a short rinse cycle to check."],
    stop: "Stop and call someone if water is near the socket, the filter will not open, or the drum does not spin after cleaning." },
  { id: "ac_filter", title: "AC weak or smelly: wash the filters", keys: ["ac", "filter", "smell", "weak cooling"],
    steps: ["Switch off the AC at the wall.", "Lift the front panel and slide out the mesh filters.", "Wash them with plain water, let them dry fully in shade.", "Slide them back and switch on."],
    stop: "Call a professional if water drips from the indoor unit, it still does not cool, or it needs gas or a deep foam wash." },
  { id: "flush", title: "Flush keeps running: adjust the float", keys: ["flush", "running", "toilet", "cistern"],
    steps: ["Lift the cistern lid.", "Check the float (a plastic ball or cup). If it sits too high, water keeps overflowing.", "Turn the adjusting screw or slide the float clip down a little.", "Flush and watch it refill and stop."],
    stop: "Call a plumber if the rubber seal at the bottom is worn out, or the cistern or pipe is cracked." },
  { id: "hinge", title: "Loose cabinet door or hinge: tighten or re-seat", keys: ["hinge", "cabinet", "door hanging", "loose door", "wardrobe"],
    steps: ["Open the door and find the hinge screws.", "Tighten each screw with a screwdriver.", "If a screw spins without gripping, push a matchstick with a little glue into the hole, let it dry, then screw again.", "Use the small adjustment screw on the hinge to level the door."],
    stop: "Call a carpenter if the wood around the hinge is broken, or the door or drawer runner is bent." },
  { id: "fan_capacitor_note", notDIY: true, title: "Fan hums but will not spin: usually the capacitor", keys: ["fan", "hum", "slow", "not spinning"],
    steps: ["This is not a safe fix without electrical experience, because it means opening the fan at the ceiling.", "Note the fan brand and what it does (hums, slow, stops).", "Tell your electrician: it is probably the capacitor. It is a small, cheap part and a short job."],
    stop: "Do not open the fan yourself. Switch it off and call an electrician." },
];

export function diyLookup(text) {
  const t = (text || "").toLowerCase();
  const scored = DIY.map((d) => ({ d, s: d.keys.filter((k) => t.includes(k)).length })).filter((x) => x.s > 0).sort((a, b) => b.s - a.s);
  return scored.length ? scored[0].d : null;
}
