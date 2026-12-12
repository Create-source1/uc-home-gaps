import fs from "node:fs";
import path from "node:path";
import { areaById } from "./areas.js";

// Reads data/catalogue.csv, a list built BY HAND from Urban Company's public
// web pages. Nothing is scraped. Columns: category,service,city,page_url,date_checked
// A service starting with "NOT LISTED:" records something looked for and not found.

function parseCSV(text) {
  const rows = [];
  let row = [], cell = "", q = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (q) {
      if (c === '"' && text[i + 1] === '"') { cell += '"'; i++; }
      else if (c === '"') q = false;
      else cell += c;
    } else if (c === '"') q = true;
    else if (c === ",") { row.push(cell); cell = ""; }
    else if (c === "\n" || c === "\r") {
      if (c === "\r" && text[i + 1] === "\n") i++;
      row.push(cell); cell = "";
      if (row.some((x) => x.trim() !== "")) rows.push(row);
      row = [];
    } else cell += c;
  }
  row.push(cell);
  if (row.some((x) => x.trim() !== "")) rows.push(row);
  return rows;
}

let cache = null;
export function loadCatalogue() {
  if (cache) return cache;
  const file = path.join(process.cwd(), "data", "catalogue.csv");
  let rows = [];
  try { rows = parseCSV(fs.readFileSync(file, "utf8")); } catch { rows = []; }
  const [head, ...body] = rows;
  if (!head) return (cache = []);
  const idx = Object.fromEntries(head.map((h, i) => [h.trim().toLowerCase(), i]));
  cache = body.map((r) => ({
    category: (r[idx.category] || "").trim(),
    service: (r[idx.service] || "").trim(),
    city: (r[idx.city] || "").trim(),
    url: (r[idx.page_url] || "").trim(),
    checked: (r[idx.date_checked] || "").trim(),
  })).filter((r) => r.service);
  return cache;
}

const words = (s) => s.toLowerCase().replace(/[^a-z0-9 ]/g, " ").split(/\s+/).filter(Boolean);
// Words too common to count as a match on their own.
const GENERIC = new Set(["service", "services", "repair", "cleaning", "installation", "install", "replace", "replacement", "check", "up", "section", "combo", "for", "and", "the", "with", "book", "a", "of", "my", "not", "working", "is", "in"]);

function textOf(row) {
  // Service name plus the page address (some addresses name the category, e.g. ac_service_repair).
  return ` ${words(row.service.replace(/^NOT LISTED:/i, "") + " " + row.url.replace(/[_/?=&.-]/g, " ")).join(" ")} `;
}
function hasKey(hay, k) {
  const kk = words(k).join(" ");
  return hay.includes(` ${kk} `) || hay.includes(` ${kk}s `);
}
const isNot = (r) => /^NOT LISTED:/i.test(r.service);

// Look up by area id (for the home map) or by free text (for the agent).
export function lookup({ area, query }) {
  const cat = loadCatalogue();
  if (!cat.length) return { loaded: false, listed: [], notListed: [] };
  let hits = [];
  if (area && areaById[area]) {
    const a = areaById[area];
    hits = cat.filter((r) => {
      const inCat = a.cats.includes(r.category);
      if (inCat && a.all) return true;
      if (!inCat && r.category !== "Site search") return false;
      const hay = textOf(r);
      return a.keys.some((k) => hasKey(hay, k));
    });
  } else if (query) {
    const all = words(query);
    const q = all.filter((w) => !GENERIC.has(w) && w.length > 1);
    const gen = all.filter((w) => GENERIC.has(w));
    hits = cat.map((r) => {
      const svc = textOf(r), catT = ` ${words(r.category).join(" ")} `;
      // A word in the service name counts 2, a word only in the category counts 1.
      let s = q.reduce((n, w) => n + (hasKey(svc, w) ? 2 : hasKey(catT, w) ? 1 : 0), 0);
      if (s >= 2) s += gen.filter((w) => hasKey(svc, w)).length * 0.5; // tie-break: "repair" etc.
      // A broken thing is rarely a cleaning job: rank cleaning lower unless the person asked for cleaning.
      if (s >= 2 && r.category === "Cleaning" && !all.some((w) => w.startsWith("clean"))) s -= 1.5;
      return { r, s };
    }).filter((x) => x.s >= 2).sort((a, b) => b.s - a.s).map((x) => x.r);
  }
  return { loaded: true, listed: hits.filter((r) => !isNot(r)).slice(0, 5), notListed: hits.filter(isNot).slice(0, 3) };
}
