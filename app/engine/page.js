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
  ["Uses Urban Company for many kinds of jobs (\"one-stop shop\")", 43],
  ["Went or would go elsewhere (only 4 say they actually did)", 40],
  ["Says they won't book again", 33],
  ["Books again or uses it regularly (13 describe doing it, 10 only promise to)", 23],
  ["Wrongly tagged (e.g. only \"highly recommended\")", 18],
  ["Unclear", 5],
  ["Asks for a new kind of service", 4],
  ["Uses Urban Company only as a backup", 4],
];

const STEPS = [
  ["Gather", "Public posts only. Play Store: 35,000 reviews in a file, of which 9,014 are in scope (Jan 2025 to Nov 2026). App Store: 450 reviews from Apple's public feed for India (about 6 weeks). Reddit: 28 posts from Indian city and household communities, read by hand. Company documents, read by hand: Annual Report FY26, the prospectus, and the Q2 FY27 shareholders' letter and earnings-call transcript. Nothing from logged-in Urban Company pages or the app."],
  ["Clean and protect", "Code removes reviews outside the time range and hides personal details before any AI sees the text."],
  ["Pick fair samples", "Inside each of the 23 months, reviews are shuffled at random. A discovery sample of 13 per month (299 reviews) is used to find themes. A separate counting sample of 65 per month (1,495 reviews) is used to measure them. No review is in both."],
];

const THEME_STEPS = [
  ["First read, no themes given", "The AI lists what each review in the discovery sample talks about, in its own words, with a quote. 299 reviews gave 464 topics."],
  ["A person builds the themes", "I grouped the 464 topics into 14 themes plus \"no clear point\". While hand-labelling the golden set, I found no theme for booking the same service again, so I widened one theme before any counting run."],
  ["The AI tags everything", "Every review in the counting sample, all App Store reviews and the golden set are tagged with themes, sentiment and service category."],
  ["Code checks the AI", "Every quote must appear word for word in the review, or that tag is dropped. Invalid themes are dropped too."],
];

const QUESTIONS = [
  ["What do customers expect once a booking is complete?", "Reviews: real help when something is wrong (21% of reviews) and a fix that lasts (5.6% say the problem came back). Interviews: to see what was done, like being shown the dirty water from an AC wash, or having the fault explained."],
  ["How do they decide a service is needed, and when?", "Interviews only: mostly when something breaks, or just before a festival or function. One flat put problems off for months; one family plans by a diary of dates. Reviews do not show this."],
  ["Who or what do they turn to for the same or a different service?", "Interviews: a parent's long-time electrician, numbers in a diary or on appliance stickers, the society WhatsApp group, YouTube. Reviews: 40 mention going or wanting to go to a local person, another app or the brand's service."],
  ["How do customers describe why they did or did not book again, in their own words?", "Only 56 of 1,494 reviews were found saying anything about it. Of the 73 that say they will leave or go elsewhere, 70 also describe something going wrong. In the interviews, where nothing went wrong: \"It just didn't come up\" and, about the house, \"Papa handles that\"."],
  ["What do they do outside the app?", "Interviews: local providers, neighbours' recommendations, family members who decide about the house, and doing it themselves."],
  ["What separates customers who return from those who do not?", "Interviews (6 people, directional): the two who returned had a reason Urban Company filled, like the same professional every time or a usual person who could not be reached. The four who did not had someone closer for the next need."],
  ["How do patterns differ by category, city, household type and how they found Urban Company?", "Category, from reviews: job quality is the top theme in each of the four main service categories (cleaning, AC and appliances, salon, plumber and electrician and carpenter). City, household type and how they found Urban Company are not in reviews. The interviews hint at differences (families with one person who decides, versus people living alone or flatmates) but are too few to compare. How they first found Urban Company, from the interviews: a friend's post in a WhatsApp group, an Instagram reel, a Google ad, a Play Store search, an offer banner and a cousin's tip. Each person found it for one specific job, which matches the main finding."],
  ["What unmet needs emerge consistently?", "Customers do not know what else Urban Company does beyond their first job (4 of 6 interviews). Getting the same good professional again comes up in reviews (1.7%) and in interviews."],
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
  const actKind = (a) => (a.startsWith("Yes") ? "yes" : a.startsWith("Partly") ? "partly" : a === "n/a" ? "na" : "no");
  const t13max = Math.max(...T13.map(([, b]) => b));
  const NAV = [["test", "Test it"], ["gather", "Data"], ["themes", "Themes"], ["insights", "Insights"], ["biases", "Biases"], ["quality", "Quality"], ["questions", "Brief's questions"], ["limits", "Limits"]];

  return (
    <main className="engine">
      <header className="hero ehero">
        <p className="backlink"><a href="/">← Ghar ki List (the MVP built from these findings)</a></p>
        <p className="brand">AI Discovery Engine</p>
        <h1>Why do Urban Company customers book again, or not?</h1>
        <p className="lead">This workflow analyses user feedback at scale to find out why Urban Company customers do or do not book another service within 90 days. It reads public reviews, finds the themes, counts them fairly, compares the opportunity areas and checks its own quality against labels I made by hand.</p>
        <div className="estats">
          <div><b>2,243</b><span>reviews read by the AI</span></div>
          <div><b>464 → 14</b><span>topics grouped into themes</span></div>
          <div><b>18 of 20</b><span>main themes matched my hand labels</span></div>
          <div><b>13 of 3,132</b><span>tags dropped by the quote check</span></div>
        </div>
        <a className="ghbtn" href={REPO} target="_blank" rel="noopener noreferrer">Code and prompts on GitHub ↗</a>
      </header>

      <nav className="enav" aria-label="Sections">{NAV.map(([id, l]) => <a key={id} href={`#${id}`}>{l}</a>)}</nav>

      <section className="panel">
        <h2><span className="num">★</span> Key insights</h2>
        <div className="insights">
          <div className="insight"><b>56 of 1,494</b><p><strong>Reviews are about what went wrong in one booking, not about coming back.</strong> Only 56 of 1,494 reviews (about 4%) were found saying anything about booking again or not.</p></div>
          <div className="insight"><b>Top 4 themes</b><p><strong>The biggest themes are mostly ones a customer-side product cannot fix:</strong> job quality, getting help, price and the professional&apos;s behaviour. The brief rules out changing pricing or how professionals are managed.</p></div>
          <div className="insight"><b>70 of 73</b><p><strong>People who post that they are leaving almost always had something go wrong first:</strong> 70 of 73. Only 4 of 40 &quot;going elsewhere&quot; reviews say they actually used someone else.</p></div>
          <div className="insight hot"><b>1 of 13</b><p><strong>So reviews cannot see customers who simply never came back.</strong> The interviews looked there. After a good first booking, 13 more home needs came up, and only 1 went to Urban Company.</p></div>
        </div>
      </section>

      <section className="panel" id="test">
        <h2><span className="num">1</span> Test the workflow</h2>
        <p className="muted">Paste up to 10 reviews, one per line. They go through the same tagging prompt and the same code checks as the full run.</p>
        <label htmlFor="rv">Reviews (one per line)</label>
        <textarea id="rv" value={text} onChange={(e) => setText(e.target.value)} placeholder="Paste reviews here, one per line" />
        <div className="btnrow">
          <button className="secondary" onClick={() => setText(SAMPLES.join("\n"))}>Use sample text</button>
          <button onClick={run} disabled={busy || !text.trim()}>{busy ? "Tagging…" : "Run the engine"}</button>
        </div>
        {busy && <p className="waiting" role="status"><span className="spinner" aria-hidden="true" /> Tagging with the free AI model. This can take 10 to 30 seconds.</p>}
        {err && <div className="errbox" role="alert"><p>{err}</p></div>}
        {res && (
          <div aria-live="polite">
            {res.map((r) => (
              <div className="card result" key={r.id}>
                <p className="muted">{r.id}: {r.text}</p>
                <div className="tblwrap"><table className="tbl">
                  <thead><tr><th>Theme</th><th>Sentiment</th><th>Service category</th><th>Quote</th><th>Quote found in the review?</th></tr></thead>
                  <tbody>
                    {r.topics.map((t, i) => (
                      <tr key={i}>
                        <td><strong>{t.theme}. {t.themeName}</strong>{!t.valid && " (invalid, dropped)"}</td>
                        <td><span className={`sent ${t.sentiment}`}>{t.sentiment}</span></td>
                        <td>{t.category.replace(/_/g, " ")}</td>
                        <td className="quote">{t.quote || "—"}</td>
                        <td className={t.quoteFound ? "okcell" : "badcell"}>{t.quoteFound === null ? "n/a" : t.quoteFound ? "✓ Yes" : "✗ No (dropped)"}</td>
                      </tr>
                    ))}
                  </tbody>
                </table></div>
              </div>
            ))}
          </div>
        )}
      </section>

      <section className="panel" id="gather">
        <h2><span className="num">2</span> How the workflow gathers and analyses data</h2>
        <ol className="flow">{STEPS.map(([h, b], i) => <li key={h}><span className="fnum">{i + 1}</span><div><strong>{h}</strong><p>{b}</p></div></li>)}</ol>
      </section>

      <section className="panel" id="themes">
        <h2><span className="num">3</span> How themes are identified</h2>
        <ol className="flow">{THEME_STEPS.map(([h, b], i) => <li key={h} className={i === 1 ? "human" : ""}><span className="fnum">{i + 1}</span><div><strong>{h}</strong>{i === 1 && <span className="pill">person</span>}{i === 3 && <span className="pill code">code</span>}<p>{b}</p></div></li>)}</ol>
      </section>

      <section className="panel" id="insights">
        <h2><span className="num">4</span> How insights are generated: opportunity areas, quantified and compared</h2>
        <p className="muted">Share of reviews that mention each theme. <span className="key play">Play Store</span>: 1,494 reviews, adjusted so each month counts as much as its real number of reviews. <span className="key app">App Store</span>: 450 reviews over about 6 weeks. One review can mention more than one theme. The AI misses some second themes, so read these as &quot;at least&quot;. <strong>Can act</strong> is my judgement of whether a product on the customer&apos;s side could do anything about the theme, within the brief&apos;s rules.</p>
        <div className="themes">
          {THEMES.map((t) => (
            <div className={`themeblock ${t.n === 13 ? "focus" : ""}`} key={t.n}>
              <div className="themehead"><strong>{t.name}</strong><span className={`actchip ${actKind(t.act)}`}>Can act: {t.act}</span></div>
              <Bar value={t.play} max={max} label="Play Store" kind="play" />
              <Bar value={t.app} max={max} label="App Store" kind="app" />
            </div>
          ))}
        </div>
        <p className="muted">Both stores rank the main themes in the same order.</p>

        <h3 className="subh">Reviews that talk about booking again, other jobs or going elsewhere (170, all read by hand)</h3>
        <div className="t13">
          {T13.map(([a, b]) => (
            <div className="t13row" key={a}>
              <span className="t13label">{a}</span>
              <span className="bartrack" aria-hidden="true"><span className="bar t13bar" style={{ width: `${(b / t13max) * 100}%` }} /></span>
              <span className="barval">{b}</span>
            </div>
          ))}
        </div>
      </section>

      <section className="panel" id="biases">
        <h2><span className="num">5</span> How the workflow accounts for both biases</h2>
        <div className="grid2 biasgrid">
          <div className="card bias">
            <p className="biasicon" aria-hidden="true">📣</p>
            <h3>Public posts over-represent people who had a bad experience</h3>
            <p>In the 9,014 in-scope Play Store reviews, 48.6% are 1-star and 36.4% are 5-star. So the samples are picked at random inside each month, not by rating; good experiences are counted as themes too; and the counts are adjusted by month size. Reviews are used to show what goes wrong for people who post, not to explain why most customers do not return.</p>
          </div>
          <div className="card bias">
            <p className="biasicon" aria-hidden="true">🤫</p>
            <h3>Customers who simply never came back leave no trace</h3>
            <p>No review can show them, so I reached them directly: a short survey (13 responses, 9 eligible) and 6 interviews with people whose first booking went well (2 booked again within 90 days, 4 did not). Their next home needs went to a parent&apos;s electrician, a diary of numbers, a neighbour&apos;s recommendation or YouTube. Both groups are small and from my own network, so they show a direction, not a measurement.</p>
          </div>
        </div>
      </section>

      <section className="panel" id="quality">
        <h2><span className="num">6</span> How I validated the quality of the insights</h2>
        <div className="qstats">
          <div><b>18 of 20</b><span>main theme matched (Play Store 13 of 14, App Store 3 of 3, Reddit 2 of 3)</span></div>
          <div><b>9 of 20</b><span>exactly the same themes</span></div>
          <div><b>15, 15, 16</b><span>of 17 matched across three runs</span></div>
        </div>
        <div className="qlist">
          <div><h4>Golden set: 20 items I labelled by hand before seeing any AI output</h4><p>The AI found my main theme in 18 of 20 (Play Store 13 of 14, App Store 3 of 3, Reddit 2 of 3). With only 20 items, the true rate is likely between about 70% and 97%.</p></div>
          <div><h4>Full agreement</h4><p>Exactly the same themes as mine in 9 of 20. It found 25 of my 35 labels, because it gives fewer themes per review than a person does.</p></div>
          <div><h4>Same answer each time?</h4><p>Three full runs on the same 17 items scored 15, 15 and 16. The main theme holds; vague reviews and second themes can change.</p></div>
          <div><h4>Made-up quotes</h4><p>Checked by code on every tag. First read: all 458 quotes found. Counting sample: 11 of 2,444 tags dropped. App Store: 2 of 688 dropped.</p></div>
          <div><h4>Where it fails</h4><p>In the golden set it rarely used the smaller themes (felt cheated, cancelled, app errors). One post about feeling cheated was tagged only as price.</p></div>
          <div><h4>Corrected by a person</h4><p>I relabelled all 170 &quot;booking again or going elsewhere&quot; reviews by hand and changed the AI-assisted draft on 77 of them.</p></div>
          <div><h4>AI model</h4><p>Gemini 3.5 Flash Lite (free tier). After retries for busy-server errors, 1 of 1,495 counting-sample reviews was still missed.</p></div>
        </div>
      </section>

      <section className="panel" id="questions">
        <h2><span className="num">7</span> The brief&apos;s questions: what the engine could and could not answer</h2>
        <div className="qcards">{QUESTIONS.map(([q, a], i) => <div className="qcard" key={q}><span className="qn">Q{i + 1}</span><h4>{q}</h4><p>{a}</p></div>)}</div>
      </section>

      <section className="panel limits" id="limits">
        <h2><span className="num">8</span> Limits</h2>
        <ul>
          <li>Mostly Play Store. The App Store covers about 6 weeks. Reddit (28 posts) was read by hand, not tagged by the AI.</li>
          <li>YouTube comments, Trustpilot and other complaint sites were not collected.</li>
          <li>60% of reviews do not say which service they are about, so category comparisons rest on the other 40%.</li>
          <li>The interviews and survey are small and from my own network.</li>
          <li>The theme shares include reviews about InstaHelp (about 4% name it), which the metric leaves out of the first booking.</li>
        </ul>
      </section>

      <footer>Student project. Not made by or linked to Urban Company. Code: <a href={REPO} target="_blank" rel="noopener noreferrer">GitHub repository</a>. Prototype built from these findings: <a href="/">Ghar ki List</a>.</footer>
    </main>
  );
}
