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

const STORE_KEYS = ["ghar_map", "ghar_text", "ghar_city", "ghar_log"];

// Remove long digit runs (phone numbers) before anything leaves the browser.
const scrub = (s) => (s || "").replace(/\+?\d[\d\s-]{7,}\d/g, "[number removed]");

function safeGet(k) { try { return JSON.parse(localStorage.getItem(k) || "null"); } catch { return null; } }
function safeSet(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} }
function safeClearAll() { try { STORE_KEYS.forEach((k) => localStorage.removeItem(k)); } catch {} }

// Calls our own API. Turns every kind of failure into a plain message.
async function callApi(path, payload) {
  let r;
  try {
    r = await fetch(path, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(payload) });
  } catch {
    throw new Error("Could not reach the app. Check your internet and try again.");
  }
  let j = null;
  try { j = await r.json(); } catch { /* not JSON, e.g. a timeout page */ }
  if (!r.ok || !j) {
    if (r.status === 400 && j?.error) throw new Error(j.error);
    throw new Error("The free AI model is busy or took too long. Please wait a minute and try again.");
  }
  return j;
}

// Copies text, with a fallback for browsers that block the clipboard API.
async function copyText(t) {
  try { await navigator.clipboard.writeText(t); return true; } catch {}
  try {
    const ta = document.createElement("textarea");
    ta.value = t; ta.setAttribute("readonly", ""); ta.style.position = "fixed"; ta.style.opacity = "0";
    document.body.appendChild(ta); ta.select();
    const ok = document.execCommand("copy"); document.body.removeChild(ta); return ok;
  } catch { return false; }
}

function CopyButton({ text, label, className = "", onCopied }) {
  const [state, setState] = useState("idle");
  async function go() {
    const ok = await copyText(text);
    setState(ok ? "done" : "fail");
    if (ok && onCopied) onCopied();
    setTimeout(() => setState("idle"), 2200);
  }
  return (
    <button className={`${className} copybtn ${state === "done" ? "copied" : ""}`} onClick={go} aria-live="polite">
      {state === "done" ? <><span className="tick" aria-hidden="true">✓</span> Copied</> : state === "fail" ? "Copy failed: select the text and copy it by hand" : label}
    </button>
  );
}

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

function Waiting({ what }) {
  return <p className="waiting" role="status"><span className="spinner" aria-hidden="true" /> {what} The free AI can take 10 to 30 seconds.</p>;
}

function ErrorBox({ msg, onRetry }) {
  if (!msg) return null;
  return (
    <div className="errbox" role="alert">
      <p>{msg}</p>
      {onRetry && <button className="secondary" onClick={onRetry}>Try again</button>}
    </div>
  );
}

function UCBlock({ uc, city, onOpen }) {
  if (!uc) return null;
  const other = city && city.trim() && !/^pune$/i.test(city.trim());
  const cityNote = other ? <p className="muted">This list was checked for Pune. Services may differ in {city.trim()}, so check the app for your city.</p> : null;
  if (!uc.loaded) return <p className="muted">Urban Company check: the service list has not been added yet.</p>;
  if (uc.listed.length) {
    const r = uc.listed[0];
    return (
      <div className="ucblock">
        <p>
          <strong>On Urban Company&apos;s public pages:</strong> {uc.listed.map((x) => x.service).join(", ")}.{" "}
          <span className="muted">({r.city || "city not noted"}, checked {r.checked}) </span>
          {r.url && <a href={r.url} target="_blank" rel="noopener noreferrer" onClick={() => onOpen && onOpen()}>See the public page<span className="muted"> (opens Urban Company&apos;s website)</span></a>}
        </p>
        {cityNote}
      </div>
    );
  }
  if (uc.notListed.length) return <p className="ucblock"><strong>Not found on Urban Company&apos;s public pages</strong> when checked. <span className="muted">Ask around, or check the app for your city.</span></p>;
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
      const j = await callApi("/api/triage", { problem: scrub(problem), area, household });
      setRes(j);
      onLog({ type: "triage", at: new Date().toISOString(), area, problem: scrub(problem), route: j.route, tools: j.trace.map((t) => t.auto ? t.tool + " (app)" : t.tool), guards: j.guards });
    } catch (e) { setErr(e.message); } finally { setBusy(false); }
  }

  function feedback(k, v) {
    const n = { ...fb, [k]: v }; setFb(n);
    onLog({ type: "feedback", at: new Date().toISOString(), area, route: res?.route, ...n });
  }

  return (
    <div className="triage">
      <label htmlFor={`p-${area || "any"}`}>What is wrong? Say it in your own words.</label>
      <textarea id={`p-${area || "any"}`} value={problem} onChange={(e) => setProblem(e.target.value)} placeholder="e.g. The bathroom tap drips all night" />
      <button onClick={go} disabled={busy || !problem.trim()}>{busy ? "Thinking…" : "What should I do?"}</button>
      {busy && <Waiting what="Checking safety first, then asking the AI." />}
      <ErrorBox msg={err} onRetry={problem.trim() ? go : null} />
      {res && (
        <div className={`answer ${res.route}`} aria-live="polite">
          <p className={`route ${res.route}`}>{ROUTE_LABEL[res.route]}</p>
          <p>{res.why}</p>
          {res.route === "safety_now" && <p className="note">{res.safety.advice}</p>}
          {res.guide && (
            <div className="guide">
              <h4>{res.guide.title}</h4>
              <ol>{res.guide.steps.map((s, i) => <li key={i}>{s}</li>)}</ol>
              <p><strong>Stop and get help if:</strong> {res.guide.stop.replace(/^Stop and call someone if /, "")}</p>
            </div>
          )}
          {res.uc && <UCBlock uc={res.uc} city={city} onOpen={() => onLog({ type: "uc_page_opened", at: new Date().toISOString(), area, from: "answer", route: res.route })} />}
          {res.what_to_say && res.route !== "uc_listed" && (
            <div className="say">
              <p><strong>Something you could say or send</strong> <span className="muted">(you send it, not this app)</span></p>
              <p className="quote">“{res.what_to_say}”</p>
              <CopyButton className="secondary" text={res.what_to_say} label="Copy" onCopied={() => onLog({ type: "message_copied", at: new Date().toISOString(), area, route: res.route })} />
            </div>
          )}
          <details>
            <summary>How I decided</summary>
            <ol className="trace">{res.trace.map((t, i) => <li key={i}><code>{t.tool}</code>{t.auto ? " (checked by the app, not the AI)" : ""}{t.tool !== "safety_check" ? ` ("${t.input}")` : ""}: {JSON.stringify(t.result)}</li>)}</ol>
            {res.guards.length > 0 && <p className="muted">Safety rules applied: {res.guards.join(" ")}</p>}
          </details>
          <fieldset className="feedback">
            <legend>Was this the right advice for you?</legend>
            <div className="btnrow">
              <button className={fb.right === "yes" ? "" : "secondary"} onClick={() => feedback("right", "yes")}>Yes</button>
              <button className={fb.right === "no" ? "" : "secondary"} onClick={() => feedback("right", "no")}>No</button>
            </div>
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
            {(fb.right || fb.would) && <p className="thanks">✓ Thank you. Saved in your test log.</p>}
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
  const [resetKey, setResetKey] = useState(0);
  const [confirmClear, setConfirmClear] = useState(false);
  const [cleared, setCleared] = useState(false);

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
    setBusy(true); setErr(""); setCleared(false);
    try {
      const j = await callApi("/api/map", { text: scrub(text), image, city });
      setMap(j.areas); safeSet("ghar_map", j.areas); safeSet("ghar_text", scrub(text)); safeSet("ghar_city", city); setRestored(false); setOpen("");
      addLog({ type: "map", at: new Date().toISOString(), covered: j.areas.filter((a) => !a.gap).length, nobody: j.areas.filter((a) => a.who === "nobody").length, not_mentioned: j.areas.filter((a) => a.who === "not_mentioned").length, photo: !!image });
    } catch (e) { setErr(e.message); } finally { setBusy(false); }
  }

  function clearEverything() {
    safeClearAll();
    setLog([]); setMap(null); setText(""); setCity(""); setImage(null); setImgName(""); setErr("");
    setOpen(""); setLang("en"); setRestored(false); setConfirmClear(false); setCleared(true);
    setResetKey((k) => k + 1); // remounts every "What is wrong?" box, so typed problems and answers go too
  }

  const household = (map || []).map(({ area, who, name }) => ({ area, who, name }));
  const covered = (map || []).filter((a) => !a.gap);
  const nobody = (map || []).filter((a) => a.who === "nobody");
  const unsaid = (map || []).filter((a) => a.who === "not_mentioned");

  return (
    <main className="home">
      <header className="hero">
        <p className="brand"><span aria-hidden="true">🏠</span> Ghar ki List</p>
        <h1>Who fixes what in your home?</h1>
        <p className="lead">Write down who your family already calls for home jobs. See which jobs have no one yet. When something breaks, get a simple and honest next step.</p>
        <ol className="howto">
          <li><span>1</span>Tell it who you call</li>
          <li><span>2</span>See your home map</li>
          <li><span>3</span>Ask when something breaks</li>
        </ol>
        <ul className="promises">
          <li>Never books, calls or messages anyone</li>
          <li>No login</li>
          <li>Not linked to Urban Company</li>
        </ul>
      </header>

      <aside className="notice">
        <p><strong>Student project.</strong> Answers come from a <strong>free AI model</strong> (Google Gemini, free tier), so it can be slow or busy. If something fails, wait a minute and press &quot;Try again&quot;. AI can make mistakes, so check anything important with someone you trust. Please don&apos;t type phone numbers or addresses.</p>
      </aside>

      <section className="panel">
        <h2><span className="num">1</span> Who does your home call?</h2>
        <p className="muted">Write it the way you would say it, in English or Hinglish. Not sure what to write? Press &quot;Try the example&quot;.</p>
        <label htmlFor="who">Who do you call for each home job?</label>
        <textarea id="who" value={text} onChange={(e) => setText(e.target.value)} placeholder={EXAMPLE} />
        <button className="secondary" onClick={() => setText(EXAMPLE)}>Try the example</button>
        <div className="grid2">
          <div>
            <label htmlFor="photo">Optional: a photo of a diary page or a service sticker</label>
            <input key={`photo-${resetKey}`} id="photo" type="file" accept="image/*" onChange={pickImage} />
            {imgName && <p className="muted">Photo added: {imgName}</p>}
          </div>
          <div>
            <label htmlFor="city">Your city (optional)</label>
            <input id="city" type="text" value={city} onChange={(e) => setCity(e.target.value)} placeholder="e.g. Pune" />
          </div>
        </div>
        <button className="big" onClick={makeMap} disabled={busy || (!text.trim() && !image)}>{busy ? "Making your map…" : "Make my home map"}</button>
        {busy && <Waiting what="Reading what you wrote." />}
        <ErrorBox msg={err} onRetry={text.trim() || image ? makeMap : null} />
        {cleared && !map && <p className="thanks">✓ Everything cleared on this device.</p>}
      </section>

      {map && (
        <section className="panel" key={`map-${resetKey}`}>
          <h2><span className="num">2</span> Your home map</h2>
          {restored && <p className="note">This is the map you saved on this device last time. Change what you wrote above and press &quot;Make my home map&quot; to redo it, or use &quot;Clear everything&quot; at the bottom.</p>}
          <div className="stats">
            <div className="stat covered"><b>{covered.length}</b><span>jobs have someone</span></div>
            <div className="stat gap"><b>{nobody.length}</b><span>have no one</span></div>
            <div className="stat unsaid"><b>{unsaid.length}</b><span>you did not mention</span></div>
          </div>
          <p className="muted">Where you already have someone, keep them. Tap &quot;Something&apos;s wrong with this&quot; on any job to ask for help.</p>
          <div className="mapgrid">
            {[...covered, ...nobody].map((a) => (
              <div className={`card area ${a.gap ? "isgap" : "iscovered"}`} key={a.area}>
                <div className="cardhead">
                  <h3>{areaById[a.area].en}</h3>
                  <span className={`tag ${a.gap ? "gap" : "covered"}`}>{a.gap ? "○ No one yet" : "✓ Covered"}</span>
                </div>
                <p><strong>{WHO[a.who].en}</strong>{a.name ? (a.who === "nobody" ? <span className="muted"> (before: {a.name})</span> : `: ${a.name}`) : ""}</p>
                {a.evidence && <p className="quote">You said: “{a.evidence}”</p>}
                {a.gap && <UCBlock uc={a.uc} city={city} onOpen={() => addLog({ type: "uc_page_opened", at: new Date().toISOString(), area: a.area, from: "map" })} />}
                <button className="secondary" aria-expanded={open === a.area} onClick={() => setOpen(open === a.area ? "" : a.area)}>
                  {open === a.area ? "Close" : "Something's wrong with this"}
                </button>
                {open === a.area && <Triage area={a.area} household={household} onLog={addLog} city={city} />}
              </div>
            ))}
          </div>
          {unsaid.length > 0 && (
            <div className="card unsaidcard">
              <h3>You did not mention these</h3>
              <p className="muted">Add who you call for them above, or open one when something goes wrong.</p>
              <div className="chips">
                {unsaid.map((a) => (
                  <button key={a.area} className={`chip ${open === a.area ? "on" : ""}`} aria-expanded={open === a.area} onClick={() => setOpen(open === a.area ? "" : a.area)}>{areaById[a.area].en}</button>
                ))}
              </div>
              {unsaid.some((a) => a.area === open) && <Triage area={open} household={household} onLog={addLog} city={city} />}
            </div>
          )}
        </section>
      )}

      {map && (
        <section className="panel">
          <h2><span className="num">3</span> Share your list with your family</h2>
          <p className="muted">Copy it and send it yourself, for example to the family WhatsApp group.</p>
          <div className="seg" role="group" aria-label="Language">
            <button className={lang === "en" ? "" : "secondary"} onClick={() => setLang("en")}>English</button>
            <button className={lang === "hi" ? "" : "secondary"} onClick={() => setLang("hi")}>हिंदी</button>
          </div>
          <pre>{summary(map, lang)}</pre>
          <CopyButton text={summary(map, lang)} label="Copy list" onCopied={() => addLog({ type: "list_copied", at: new Date().toISOString(), lang, covered: covered.length, nobody: nobody.length })} />
        </section>
      )}

      <section className="panel" key={`any-${resetKey}`}>
        <h2><span className="num">{map ? "4" : "2"}</span> Something broke?</h2>
        <p className="muted">This works without a map too. A safety check runs first, then the AI suggests one next step and shows how it decided.</p>
        <Triage area="" household={household} onLog={addLog} city={city} />
      </section>

      <details className="panel testers">
        <summary>For testers: copy my test log</summary>
        <p className="muted">This stays on your device until you copy it. It holds what you typed (with numbers removed), what the app answered, and your feedback.</p>
        <div className="btnrow">
          <CopyButton className="secondary" text={JSON.stringify(log, null, 1)} label={`Copy test log (${log.length} entries)`} />
          {!confirmClear && <button className="secondary danger" onClick={() => setConfirmClear(true)}>Clear everything</button>}
        </div>
        {confirmClear && (
          <div className="confirm" role="alertdialog" aria-label="Clear everything?">
            <p>This deletes your map, what you typed and your test log from this device. Copy your test log first if you need it.</p>
            <div className="btnrow">
              <button className="danger" onClick={clearEverything}>Yes, clear everything</button>
              <button className="secondary" onClick={() => setConfirmClear(false)}>Cancel</button>
            </div>
          </div>
        )}
      </details>

      <footer>
        <a href="/engine">How the research behind this was done: the discovery engine</a>
        <p>Urban Company&apos;s service list here was copied by hand from its public website, with the date checked. Answers come from an AI model and simple safety rules. When in doubt, ask someone you trust.</p>
      </footer>
    </main>
  );
}
