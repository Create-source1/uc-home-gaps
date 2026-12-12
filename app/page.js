"use client";
import { useEffect, useState } from "react";
import { AREAS, WHO, areaById } from "../lib/areas.js";

const ROUTE_LABEL = {
  safety_now: "⚠ Safety first: get a professional now",
  diy: "🔧 You can do this yourself",
  your_person: "📞 Call your usual person",
  uc_listed: "🧾 Urban Company lists this",
  pro_not_listed: "🧰 Needs a professional (not found on Urban Company's public list)",
  watch: "👀 Keep an eye on it for now",
};

const EXAMPLE = "Papa calls Mukesh bhaiya for anything electric and the water motor. Aai's diary has the chimney man (Shree Sai) and the RO man. We had a pest control guy, Bablu, but his number is off now. I do small things myself with YouTube.";

// Remove long digit runs (phone numbers) before anything leaves the browser.
const scrub = (s) => (s || "").replace(/\+?\d[\d\s-]{7,}\d/g, "[number removed]");

function safeGet(k) { try { return JSON.parse(localStorage.getItem(k) || "null"); } catch { return null; } }
function safeSet(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} }

async function shrinkImage(file) {
  const img = await new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = rej; i.src = URL.createObjectURL(file); });
  const scale = Math.min(1, 1280 / Math.max(img.width, img.height));
  const c = document.createElement("canvas");
  c.width = Math.round(img.width * scale); c.height = Math.round(img.height * scale);
  c.getContext("2d").drawImage(img, 0, 0, c.width, c.height);
  return { mimeType: "image/jpeg", data: c.toDataURL("image/jpeg", 0.8).split(",")[1] };
}

function summary(areas, lang) {
  const L = (a) => (lang === "hi" ? areaById[a.area].hi : areaById[a.area].en);
  const covered = areas.filter((a) => !a.gap);
  const nobody = areas.filter((a) => a.who === "nobody");
  const unsaid = areas.filter((a) => a.who === "not_mentioned");
  const lines = [];
  const hi = lang === "hi";
  lines.push(hi ? "हमारे घर की लिस्ट:" : "Our home list:");
  covered.forEach((a) => lines.push(`✓ ${L(a)}: ${a.name || WHO[a.who][lang]}`));
  if (nobody.length) {
    lines.push("", hi ? "इनके लिए अभी कोई नहीं है:" : "No one yet for:");
    nobody.forEach((a) => lines.push(`○ ${L(a)}${a.uc?.listed?.length ? (hi ? " (Urban Company की वेबसाइट पर है)" : " (listed on Urban Company's website)") : ""}`));
  }
  if (unsaid.length) {
    lines.push("", hi ? "इनके बारे में अभी तय नहीं:" : "Not decided yet:");
    lines.push(unsaid.map(L).join(", "));
  }
  return lines.join("\n");
}

function UCBlock({ uc, city, onOpen }) {
  if (!uc) return null;
  const other = city && city.trim() && !/^pune$/i.test(city.trim());
  const cityNote = other ? <p className="muted">This list was checked for Pune. Services may differ in {city.trim()}, so check the app for your city.</p> : null;
  if (!uc.loaded) return <p className="muted">Urban Company check: the service list has not been added yet.</p>;
  if (uc.listed.length) {
    const r = uc.listed[0];
    return (
      <><p>
        <strong>On Urban Company&apos;s public pages:</strong> {uc.listed.map((x) => x.service).join(", ")}.{" "}
        <span className="muted">({r.city || "city not noted"}, checked {r.checked}) </span>
        {r.url && <a href={r.url} target="_blank" rel="noopener noreferrer" onClick={() => onOpen && onOpen()}>See the public page<span className="muted"> (opens Urban Company&apos;s website)</span></a>}
      </p>
      {cityNote}</>
    );
  }
  if (uc.notListed.length) return <p><strong>Not found on Urban Company&apos;s public pages</strong> when checked. <span className="muted">Ask around, or check the app for your city.</span></p>;
  return <p className="muted">Not in the checked list of Urban Company&apos;s public pages.</p>;
}

function Triage({ area, household, onLog, city }) {
  const [problem, setProblem] = useState("");
  const [busy, setBusy] = useState(false);
  const [res, setRes] = useState(null);
  const [err, setErr] = useState("");
  const [fb, setFb] = useState({ right: "", would: "" });

  async function go() {
    setBusy(true); setErr(""); setRes(null); setFb({ right: "", would: "" });
    try {
      const r = await fetch("/api/triage", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ problem: scrub(problem), area, household }) });
      const j = await r.json();
      if (!r.ok) throw new Error(j.error || "Something went wrong");
      setRes(j);
      onLog({ type: "triage", at: new Date().toISOString(), area, problem: scrub(problem), route: j.route, tools: j.trace.map((t) => t.auto ? t.tool + " (app)" : t.tool), guards: j.guards });
    } catch (e) { setErr(e.message); } finally { setBusy(false); }
  }

  function feedback(k, v) {
    const n = { ...fb, [k]: v }; setFb(n);
    onLog({ type: "feedback", at: new Date().toISOString(), area, route: res?.route, ...n });
  }

  return (
    <div className="card">
      <label htmlFor={`p-${area || "any"}`}>What is wrong? Say it in your own words.</label>
      <textarea id={`p-${area || "any"}`} value={problem} onChange={(e) => setProblem(e.target.value)} placeholder="e.g. The bathroom tap drips all night" />
      <button onClick={go} disabled={busy || !problem.trim()}>{busy ? "Thinking…" : "What should I do?"}</button>
      {err && <p className="err" role="alert">{err}</p>}
      {res && (
        <div aria-live="polite">
          <p className={`route ${res.route}`}>{ROUTE_LABEL[res.route]}</p>
          <p>{res.why}</p>
          {res.route === "safety_now" && <p className="note">{res.safety.advice}</p>}
          {res.guide && (
            <div>
              <h3>{res.guide.title}</h3>
              <ol>{res.guide.steps.map((s, i) => <li key={i}>{s}</li>)}</ol>
              <p><strong>Stop and get help if:</strong> {res.guide.stop.replace(/^Stop and call someone if /, "")}</p>
            </div>
          )}
          {res.uc && <UCBlock uc={res.uc} city={city} onOpen={() => onLog({ type: "uc_page_opened", at: new Date().toISOString(), area, from: "answer", route: res.route })} />}
          {res.what_to_say && (
            <p><strong>Something you could say or send (you send it, not this app):</strong><br /><span className="quote">“{res.what_to_say}”</span>{" "}
              <button className="secondary" onClick={() => { navigator.clipboard?.writeText(res.what_to_say); onLog({ type: "message_copied", at: new Date().toISOString(), area, route: res.route }); }}>Copy</button></p>
          )}
          <details>
            <summary>How I decided</summary>
            <ol>{res.trace.map((t, i) => <li key={i}><code>{t.tool}</code>{t.auto ? " (checked by the app, not the AI)" : ""}{t.tool !== "safety_check" ? ` ("${t.input}")` : ""}: {JSON.stringify(t.result)}</li>)}</ol>
            {res.guards.length > 0 && <p className="muted">Safety rules applied: {res.guards.join(" ")}</p>}
          </details>
          <fieldset className="card">
            <legend>Was this the right advice for you?</legend>
            <button className={fb.right === "yes" ? "" : "secondary"} onClick={() => feedback("right", "yes")}>Yes</button>
            <button className={fb.right === "no" ? "" : "secondary"} onClick={() => feedback("right", "no")}>No</button>
            <label htmlFor={`w-${area || "any"}`}>What would you actually do?</label>
            <select id={`w-${area || "any"}`} value={fb.would} onChange={(e) => feedback("would", e.target.value)}>
              <option value="">Choose one</option>
              <option value="diy">Fix it myself</option>
              <option value="usual_person">Call our usual person</option>
              <option value="ask_around">Ask neighbours, family or a WhatsApp group</option>
              <option value="urban_company">Use Urban Company</option>
              <option value="other_app">Use another app or a shop</option>
              <option value="wait">Leave it for now</option>
            </select>
          </fieldset>
        </div>
      )}
    </div>
  );
}

export default function Home() {
  const [text, setText] = useState("");
  const [city, setCity] = useState("");
  const [image, setImage] = useState(null);
  const [imgName, setImgName] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const [map, setMap] = useState(null);
  const [open, setOpen] = useState("");
  const [lang, setLang] = useState("en");
  const [log, setLog] = useState([]);
  const [restored, setRestored] = useState(false);

  useEffect(() => {
    const m = safeGet("ghar_map");
    if (m) { setMap(m); setRestored(true); setText(safeGet("ghar_text") || ""); setCity(safeGet("ghar_city") || ""); }
    setLog(safeGet("ghar_log") || []);
  }, []);
  const addLog = (e) => setLog((l) => { const n = [...l, e]; safeSet("ghar_log", n); return n; });

  async function pickImage(e) {
    const f = e.target.files?.[0]; if (!f) return;
    try { setImage(await shrinkImage(f)); setImgName(f.name); } catch { setErr("Could not read that photo."); }
  }

  async function makeMap() {
    setBusy(true); setErr("");
    try {
      const r = await fetch("/api/map", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ text: scrub(text), image, city }) });
      const j = await r.json();
      if (!r.ok) throw new Error(j.error || "Something went wrong");
      setMap(j.areas); safeSet("ghar_map", j.areas); safeSet("ghar_text", scrub(text)); safeSet("ghar_city", city); setRestored(false);
      addLog({ type: "map", at: new Date().toISOString(), covered: j.areas.filter((a) => !a.gap).length, nobody: j.areas.filter((a) => a.who === "nobody").length, not_mentioned: j.areas.filter((a) => a.who === "not_mentioned").length, photo: !!image });
    } catch (e) { setErr(e.message); } finally { setBusy(false); }
  }

  const household = (map || []).map(({ area, who, name }) => ({ area, who, name }));
  const covered = (map || []).filter((a) => !a.gap);
  const nobody = (map || []).filter((a) => a.who === "nobody");
  const unsaid = (map || []).filter((a) => a.who === "not_mentioned");

  return (
    <main>
      <h1>Ghar ki List</h1>
      <p>Who fixes what in your home? Map the people your household already trusts, see where you have no one, and get an honest next step when something breaks.</p>
      <p className="note">A student project prototype. It is not made by or linked to Urban Company. It never books, calls or messages anyone, and it does not need your account. Please do not type phone numbers or addresses.</p>

      <h2>1. Who does your home call?</h2>
      <label htmlFor="who">Tell me in your own words, in English or Hinglish</label>
      <textarea id="who" value={text} onChange={(e) => setText(e.target.value)} placeholder={EXAMPLE} />
      <button className="secondary" onClick={() => setText(EXAMPLE)}>Try the example</button>
      <label htmlFor="photo">Optional: a photo of your diary page or a service sticker on an appliance</label>
      <input id="photo" type="file" accept="image/*" onChange={pickImage} />
      {imgName && <p className="muted">Photo added: {imgName}</p>}
      <label htmlFor="city">Your city (optional)</label>
      <input id="city" type="text" value={city} onChange={(e) => setCity(e.target.value)} placeholder="e.g. Pune" />
      <button onClick={makeMap} disabled={busy || (!text.trim() && !image)}>{busy ? "Making your map…" : "Make my home map"}</button>
      {err && <p className="err" role="alert">{err}</p>}

      {map && (
        <>
          <h2>2. Your home map</h2>
          {restored && <p className="note">This is the map you saved on this phone last time. Change what you wrote above and press &quot;Make my home map&quot; to redo it, or use &quot;Clear everything&quot; at the bottom.</p>}
          <p className="muted">{covered.length} jobs have someone. {nobody.length} have no one. {unsaid.length} you did not mention. Where you already have someone, keep them.</p>
          {[...covered, ...nobody].map((a) => (
            <div className="card" key={a.area}>
              <div className="row" style={{ justifyContent: "space-between" }}>
                <h3>{areaById[a.area].en}</h3>
                <span className={`tag ${a.gap ? "gap" : "covered"}`}>{a.gap ? "○ No one yet" : "✓ Covered"}</span>
              </div>
              <p><strong>{WHO[a.who].en}</strong>{a.name ? `: ${a.name}` : ""}</p>
              {a.evidence && <p className="quote">You said: “{a.evidence}”</p>}
              {a.gap && <UCBlock uc={a.uc} city={city} onOpen={() => addLog({ type: "uc_page_opened", at: new Date().toISOString(), area: a.area, from: "map" })} />}
              <button className="secondary" aria-expanded={open === a.area} onClick={() => setOpen(open === a.area ? "" : a.area)}>
                {open === a.area ? "Close" : "Something's wrong with this"}
              </button>
              {open === a.area && <Triage area={a.area} household={household} onLog={addLog} city={city} />}
            </div>
          ))}
          {unsaid.length > 0 && (
            <div className="card">
              <h3>You did not mention these</h3>
              <p className="muted">Add who you call for them above, or open one when something goes wrong.</p>
              {unsaid.map((a) => (
                <button key={a.area} className="secondary" aria-expanded={open === a.area} onClick={() => setOpen(open === a.area ? "" : a.area)}>{areaById[a.area].en}</button>
              ))}
              {unsaid.some((a) => a.area === open) && <Triage area={open} household={household} onLog={addLog} city={city} />}
            </div>
          )}

          <h2>3. Share your list with your family</h2>
          <p className="muted">Copy it and send it yourself, for example to the family WhatsApp group.</p>
          <button className={lang === "en" ? "" : "secondary"} onClick={() => setLang("en")}>English</button>
          <button className={lang === "hi" ? "" : "secondary"} onClick={() => setLang("hi")}>हिंदी</button>
          <pre>{summary(map, lang)}</pre>
          <button onClick={() => { navigator.clipboard?.writeText(summary(map, lang)); addLog({ type: "list_copied", at: new Date().toISOString(), lang, covered: covered.length, nobody: nobody.length }); }}>Copy list</button>
        </>
      )}

      <h2>{map ? "4." : "2."} Something broke? (works without a map too)</h2>
      <Triage area="" household={household} onLog={addLog} city={city} />

      <details>
        <summary>For testers: copy my test log</summary>
        <p className="muted">This stays on your phone until you copy it. It holds what you typed (with numbers removed), what the app answered, and your feedback.</p>
        <button className="secondary" onClick={() => navigator.clipboard?.writeText(JSON.stringify(log, null, 1))}>Copy test log ({log.length} entries)</button>
        <button className="secondary" onClick={() => { setLog([]); safeSet("ghar_log", []); setMap(null); safeSet("ghar_map", null); safeSet("ghar_text", ""); safeSet("ghar_city", ""); setText(""); setCity(""); setRestored(false); }}>Clear everything</button>
      </details>

      <footer><a href="/engine">How the research behind this was done: the discovery engine</a><br />Urban Company&apos;s service list here was copied by hand from its public website, with the date checked. Answers come from an AI model and simple safety rules. When in doubt, ask someone you trust.</footer>
    </main>
  );
}
