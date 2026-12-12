"use client";
import { useState } from "react";

const REPO = "https://github.com/Create-source1/urban-company-discovery-engine";

// Results from the discovery engine runs (Dec 2026). Play Store shares are weighted by
// real month size; App Store covers about 6 weeks, so it is not weighted.
// "act" is my own judgement of whether a customer-side product can act on the theme.
const THEMES = [
  { n: 6, name: "Job not done well", play: 27.0, app: 26.0, act: "Partly" },
  { n: 1, name: "Can't get real help", play: 21.0, app: 18.2, act: "Partly" },
  { n: 14, name: "Happy with the service", play: 20.6, app: 24.9, act: "n/a" },
  { n: 4, name: "Costs too much, or the price changed", play: 16.1, app: 13.8, act: "No: pricing is off-limits" },
  { n: 8, name: "How the pro behaved", play: 11.6, app: 7.8, act: "No: managing pros is off-limits" },
  { n: 13, name: "Booking again, other jobs, or going elsewhere", play: 11.1, app: 11.3, act: "Yes: closest to the metric" },
  { n: 3, name: "Booking cancelled or moved without asking", play: 10.5, app: 8.9, act: "No: mostly operations" },
  { n: 2, name: "Pro didn't show up or came late", play: 9.4, app: 10.7, act: "No: mostly operations" },
  { n: 5, name: "Money owed back", play: 8.9, app: 6.2, act: "Mostly no" },
  { n: 10, name: "Not available where, when or in the form I want", play: 7.8, app: 8.7, act: "Partly" },
  { n: 7, name: "Problem came back after the job", play: 5.6, app: 2.7, act: "Partly" },
  { n: 11, name: "Felt cheated or unsafe", play: 4.1, app: 2.7, act: "Partly" },
  { n: 9, name: "App glitches and booking errors", play: 3.9, app: 4.0, act: "Yes" },
  { n: 12, name: "Getting the same or a good pro again", play: 1.7, app: 1.6, act: "Partly" },
];

const T13 = [
  ["Uses UC for many jobs (\"one-stop shop\")", 43],
  ["Went or would go elsewhere (only 4 say they actually did)", 40],
  ["Says they won't book again", 33],
  ["Books again or uses regularly (13 past behaviour, 10 promises)", 23],
  ["Misfiled (e.g. only \"highly recommended\")", 18],
  ["Unclear", 5],
  ["Asks for a new service", 4],
  ["Uses UC only as a backup", 4],
];

const STEPS = [
  ["Collect", "Public reviews only. Play Store: 35,000 reviews in a file, 9,014 in scope (Jan 2025 to Nov 2026). App Store: 450 from Apple's public feed (India, about 6 weeks). Reddit: 28 items read by hand. No logged-in Urban Company pages or app scraping."],
  ["Clean and protect", "Code removes reviews outside the scope and masks personal details before any AI sees the text."],
  ["Sample by month", "Inside each of 23 months, reviews are shuffled at random. Sample A: 13 per month (299) for discovery. Sample B: the next 65 per month (1,495) for counting. No review is in both."],
  ["Pass 1: open reading", "The AI lists what each Sample A review talks about, with no themes given. 299 reviews gave 464 topics."],
  ["Codebook by a person", "A person grouped the topics into 14 themes plus \"no clear point\", then widened theme 13 after finding a gap while labelling the golden set."],
  ["Pass 2: coding", "The AI tags every topic in Sample B, all App Store reviews and the golden set with a theme, sentiment and service category. Code checks every quote word for word and drops any it cannot find."],
  ["Weight and compare", "Play Store shares are weighted by each month's real size, then compared with the App Store and against what a customer-side product could act on."],
  ["Validate", "20 golden items labelled by hand before any AI output, plus repeat runs to test consistency. Then a person relabelled all 170 theme 13 rows by hand."],
];

const SAMPLES = [
  "Sample text written for this demo: The AC technician came on time and explained everything. Cooling is much better now.",
  "Sample text written for this demo: Booking was cancelled 30 minutes before the slot and nobody called. Customer care is only a chatbot.",
  "Sample text written for this demo: Too costly for a simple tap repair, next time I will call the local plumber.",
  "Sample text written for this demo: I have used them for cleaning, pest control and the geyser. One app for all home needs.",
];

const pct = (x) => `${x.toFixed(1)}%`;

function Bar({ value, max, label, kind }) {
  return (
    <div className="barrow">
      <span className="barlabel">{label}</span>
      <span className="bartrack" aria-hidden="true"><span className={`bar ${kind}`} style={{ width: `${(value / max) * 100}%` }} /></span>
      <span className="barval">{pct(value)}</span>
    </div>
  );
}

export default function Engine() {
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const [res, setRes] = useState(null);

  async function run() {
    setBusy(true); setErr(""); setRes(null);
    try {
      const items = text.split("\n").map((s) => s.trim()).filter(Boolean);
      const r = await fetch("/api/engine", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ items }) });
      const j = await r.json();
      if (!r.ok) throw new Error(j.error || "Something went wrong");
      setRes(j.results);
    } catch (e) { setErr(e.message); } finally { setBusy(false); }
  }

  const max = Math.max(...THEMES.flatMap((t) => [t.play, t.app]));

  return (
    <main className="engine">
      <p className="muted"><a href="/">← Ghar ki List (the MVP)</a></p>
      <h1>Discovery engine: why customers don&apos;t come back</h1>
      <p>An AI-assisted pipeline that reads public Urban Company reviews, finds what customers talk about, counts it fairly and checks itself against hand labels. Built for a product case on the share of customers who book again within 90 days. Code and prompts: <a href={REPO} target="_blank" rel="noopener noreferrer">GitHub repository</a>.</p>

      <div className="keybox">
        <h2>What it found</h2>
        <ol>
          <li><strong>Reviews are about what went wrong in one booking, not about coming back.</strong> In open reading, only 1 of 464 topics was about booking again.</li>
          <li><strong>The top themes are ones a customer-side product cannot fix:</strong> job quality, getting help, price, the pro&apos;s behaviour. Price and managing pros are off-limits in the brief.</li>
          <li><strong>People who say they are leaving almost always describe something going wrong first.</strong> Only 4 of 40 &quot;going elsewhere&quot; reviews say they actually used someone else.</li>
          <li><strong>So reviews cannot see the quiet customers who just drift away.</strong> The engine pointed the interviews there. In 6 interviews, 13 later home needs came up after a good first booking, and only 1 went to Urban Company.</li>
        </ol>
      </div>

      <h2>1. Try it</h2>
      <p>Paste up to 10 reviews, one per line. The engine runs the same Pass 2 prompt and the same code checks as the full pipeline.</p>
      <label htmlFor="rv">Reviews (one per line)</label>
      <textarea id="rv" value={text} onChange={(e) => setText(e.target.value)} placeholder="Paste reviews here, one per line" />
      <button className="secondary" onClick={() => setText(SAMPLES.join("\n"))}>Use sample text</button>
      <button onClick={run} disabled={busy || !text.trim()}>{busy ? "Coding…" : "Run the engine"}</button>
      {err && <p className="err" role="alert">{err}</p>}
      {res && (
        <div aria-live="polite">
          {res.map((r) => (
            <div className="card" key={r.id}>
              <p className="muted">{r.id}: {r.text}</p>
              <table className="tbl">
                <thead><tr><th>Theme</th><th>Sentiment</th><th>Category</th><th>Quote</th><th>Quote found in text?</th></tr></thead>
                <tbody>
                  {r.topics.map((t, i) => (
                    <tr key={i}>
                      <td>{t.theme}. {t.themeName}{!t.valid && " (invalid, dropped)"}</td>
                      <td>{t.sentiment}</td>
                      <td>{t.category}</td>
                      <td className="quote">{t.quote || "—"}</td>
                      <td>{t.quoteFound === null ? "n/a" : t.quoteFound ? "✓ Yes" : "✗ No (dropped)"}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ))}
        </div>
      )}

      <h2>2. How it works</h2>
      <ol className="steps">
        {STEPS.map(([h, b]) => <li key={h}><strong>{h}.</strong> {b}</li>)}
      </ol>

      <h2>3. Themes, counted and compared</h2>
      <p className="muted">Share of reviews mentioning each theme. <span className="key play">Play Store</span>: 1,494 reviews, weighted by month. <span className="key app">App Store</span>: 450 reviews, about 6 weeks. A review can mention more than one theme. The engine under-counts second themes, so read these as &quot;at least&quot;.</p>
      {THEMES.map((t) => (
        <div className="themeblock" key={t.n}>
          <div className="themehead"><strong>{t.name}</strong><span className="act">Customer-side product can act? {t.act}</span></div>
          <Bar value={t.play} max={max} label="Play Store" kind="play" />
          <Bar value={t.app} max={max} label="App Store" kind="app" />
        </div>
      ))}
      <p className="muted">The two stores agree on the order of the main themes. &quot;Can act?&quot; is my own judgement against the brief&apos;s rules, used for the metric breakdown.</p>

      <h3>Theme 13, split by hand (170 Play Store reviews)</h3>
      <table className="tbl">
        <thead><tr><th>What the review says</th><th>Reviews</th></tr></thead>
        <tbody>{T13.map(([a, b]) => <tr key={a}><td>{a}</td><td>{b}</td></tr>)}</tbody>
      </table>

      <h2>4. How the two biases are handled</h2>
      <div className="card">
        <h3>Angry customers write more reviews</h3>
        <p>In the Play Store file, 48.6% of reviews are 1-star and 36.4% are 5-star. The samples are drawn at random inside each month (not picked by rating), counts are weighted by month size, and positive themes are counted too. Reviews are used to show what goes wrong for those who post, not to estimate why most people leave.</p>
      </div>
      <div className="card">
        <h3>Customers who quietly stop leave no trace</h3>
        <p>No review can show them. They were reached through a survey (13 responses, 9 eligible) and 6 interviews with people whose first booking went well: 2 who booked again within 90 days and 4 who did not. Their later home needs went to a parent&apos;s electrician, a diary of numbers, a neighbour&apos;s recommendation or YouTube. Both groups are small and from my own network, so they are directional, not representative.</p>
      </div>

      <h2>5. How good is it?</h2>
      <table className="tbl">
        <tbody>
          <tr><th>Golden set (20 items labelled by hand before any AI output)</th><td>Main theme found in 18 of 20 (Play Store 13/14, App Store 3/3, Reddit 2/3). With 20 items the likely range is about 70% to 97%.</td></tr>
          <tr><th>Exact same set of themes</th><td>9 of 20. It found 25 of my 35 labels: it gives fewer topics per review than a person.</td></tr>
          <tr><th>Consistency</th><td>Three complete runs on the same 17 items scored 15, 15 and 16. The main theme holds; vague reviews and second themes change.</td></tr>
          <tr><th>Invented quotes</th><td>Checked by code on every topic. Pass 1: all 458 quotes found. Sample B: 11 of 2,444 dropped. App Store: 2 of 688 dropped.</td></tr>
          <tr><th>Where it fails</th><td>It rarely uses the smaller themes (felt cheated, cancelled, app errors). One golden review about feeling cheated was coded only as price.</td></tr>
          <tr><th>Model</th><td>Gemini 3.5 Flash Lite, temperature 0, free tier. Busy-server errors were retried; no review was lost.</td></tr>
        </tbody>
      </table>

      <h2>6. Limits</h2>
      <ul>
        <li>Mostly Play Store. App Store covers about 6 weeks. Reddit (28 items) was read by hand, not coded.</li>
        <li>YouTube comments, Trustpilot and other complaint sites were not collected.</li>
        <li>Reviews cannot show city, household type or how the customer found Urban Company.</li>
        <li>Reviews almost never say why someone did or did not book again. Interviews carry that question.</li>
      </ul>

      <footer>Student project. Not made by or linked to Urban Company. Code: <a href={REPO} target="_blank" rel="noopener noreferrer">GitHub repository</a>. Prototype built from these findings: <a href="/">Ghar ki List</a>.</footer>
    </main>
  );
}
