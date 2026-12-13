# Ghar ki List

An AI-native prototype for a product management assessment on Urban Company's 90-day rebooking metric.

**The problem it works on.** In my interviews, customers whose first booking went well still didn't come back. Their next home need went to whoever was already closest: a parent's electrician, a number in a diary or on an appliance sticker, a neighbour's recommendation, YouTube. Urban Company won only when that person was missing. In their heads, Urban Company stayed "the app for the one job I booked".

**What it does.**
1. You describe who your household calls for each home job, or add a photo of a diary page or a service sticker.
2. It builds a home map: where you already have someone (keep them), and where you have no one yet. For the gaps, it shows whether Urban Company's public website lists that service.
3. When something breaks, an AI agent decides the honest next step: do it yourself, call your usual person, it needs a professional (and whether Urban Company lists it), keep watching, or safety first.
4. You can copy the list, in English or Hindi, to send to your family yourself.

**Free AI model.** Answers come from Google Gemini on the free tier, so the app can be slow or busy at times. The page says so, and every error offers "Try again".

**What it never does.** It does not book, call or message anyone, does not touch any account, and does not scrape Urban Company. It is not made by or linked to Urban Company.

## How the agent decides
- A rule-based **safety check** runs in code on every problem first (sparks, gas smell, burning and so on).
- The AI then picks from three tools: `household_list` (who you already use), `diy_guide` (a short, hand-written list of safe fixes; the AI cannot invent steps), and `uc_catalogue` (a service list I copied by hand from Urban Company's public pages, with the city and date checked).
- **Guardrails in code** can overrule the AI: safety words force "safety first"; "do it yourself" needs a real safe guide; "Urban Company lists this" needs a real catalogue match.
- Every answer shows "How I decided": each tool called and what it returned.

## The catalogue
`data/catalogue.csv`, columns `category,service,city,page_url,date_checked`. Built by hand from public pages (not logged in). Rows starting `NOT LISTED:` record services I looked for and did not find.

## Testing
- `scripts/eval.mjs` runs 13 cases taken from the interviews against the deployed app and reports right answers and right tool choices: `node scripts/eval.mjs https://<your-app>.vercel.app`
- Testers can copy a test log from the page (kept only on their phone until they copy it).

## Run and deploy
Needs a Gemini API key. Copy `.env.example` to `.env.local` and fill it in, then `npm install` and `npm run dev`. On Vercel, set `GEMINI_API_KEY` and `GEMINI_MODEL` in the project settings.

## Who wrote what
Code drafted with Claude (Anthropic) and reviewed, run and deployed by me. The research, the catalogue and the test cases are mine.
