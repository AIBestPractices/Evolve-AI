<h1>
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="assets/evolve-ai-logo-dark.png">
    <img src="assets/evolve-ai-logo.png" alt="Evolve AI" width="320">
  </picture>
</h1>

**Status: being rebuilt (branch `feat/best-practices-site`).** Evolve AI is becoming an evidence-based best-practices site for AI-assisted research code. Done so far: the sources audit and the new homepage. Still to come: the chatbot server, the chat page and the docs. The live site still shows the previous version until this branch is merged. Test records: [TESTING.md](TESTING.md).

- **Website:** https://aibestpractices.github.io/Evolve-AI/
- **Repository:** https://github.com/AIBestPractices/Evolve-AI (renamed from `Verve-AI` on 2026-12-01, and before that from `Think-First-Chatbot`; old GitHub links to the repository redirect here, but old website addresses do not)

Evolve AI teaches scientists, programmers, researchers and students to use AI for research coding, effectively and safely. The homepage holds 11 rules, guidelines by level of rigor, nine risks with their evidence, a pre-merge checklist, a rules file for AI coding tools, and 16 checked sources ([docs/SOURCES_AUDIT.md](docs/SOURCES_AUDIT.md)). A separate chat page (in progress) shows the rules in action.

Until the new chat page is finished, the chatbot code in this repository is still the earlier science and math tutor (the Think-First Robot), described below.

## How it works

1. **Ask a question.** The student types a science or math question.
2. **Explain your thinking.** Until the student explains how they'd approach it, the answer stays locked.
3. **Get guided.** If the reasoning is on track, the robot affirms what's right (and corrects anything that is only partly true) and gives a small example to work through. If the student is stuck, it gives one hint at a time. When the student answers correctly, it says "Correct!" and explains why.

Example:

> **Student:** Can you tell me what 1+1 is?
> **Robot:** Sorry, you have to say what you think first. I can't just give you the answer. Explain your approach first.
> **Student:** When you add two positive numbers, the sum has to be bigger than each number you started with.
> **Robot:** Yes, you're thinking in the right direction. That's true for positive numbers, and here's an example. Your friend Sally has a car. You also have a car. How many cars do you and Sally have in total?
> **Student:** 2?
> **Robot:** Correct!

## Logo

The Evolve AI logo is two V letters that turn into code brackets: the left V rotates into `<`, the right V into `>`. The logo in the site header plays the "Slide and turn" animation: the two V's slide in, turn into `<>`, and then "evolve AI" appears (about 2.9 seconds); the finished logo holds for 3.5 seconds and the animation plays again, on a loop. People who turn off motion in their device settings see the finished logo. Colours are option A, two-tone: indigo `<` and teal `>` on light backgrounds, periwinkle and mint on dark ones (set in `evolve-logo.css`). The wordmark uses the Sora font. The site has a light and a dark theme: it follows the device setting, and a toggle (header on wider screens, footer on phones) lets visitors choose.

## Architecture

```
Browser (static site on GitHub Pages)
   │  POST /chat {messages, audience}
   ▼
Cloudflare Worker "evolve-ai-chat" (holds the API key as a secret)
   │  0. checks: origin, 20 a minute per IP, size and shape, daily limits (Durable Object)
   │  1. router: the fast model → {"route", "complexity"}   (bad output → safe default)
   │  2. answer: simple → the fast model, complex → the advanced model, streamed
   ▼
Anthropic Messages API (official SDK, @anthropic-ai/sdk)
   │
   └─► back to the browser as Server-Sent Events: meta, delta…, done {rules} or error {reason}
```

- **GitHub Pages** hosts the site: plain HTML, CSS and JavaScript, no build step. Pages is static and can't keep secrets, so the site never holds the API key.
- **The Cloudflare Worker** (`worker/`) holds the key and calls the AI model through the official Anthropic SDK. A short router call on the fast model sorts each message into concept, homework, code, clarify or off-topic, and simple or complex. Complex requests are answered by the advanced model, everything else by the fast model. The answer streams back as it is written. The model ends each reply with a "Rules used" line; the Worker removes it from the text and sends the rule ids separately, so the page can show them as chips.
- **Request and response contract:** `POST /chat` with `{"messages": [{"role": "user"|"assistant", "content": "…"}], "audience": "scientist"|"student"|"engineer"|"educator"|"other"}`. The reply is a `text/event-stream`: `meta {model, route}`, then `delta {text}` events, then `done {rules, stop_reason, truncated}` or `error {reason, message, partial}`. Problems found before streaming come back as JSON with a status: 400 (bad request), 403 (origin), 404 (path), 413 (too large), 429 (`reason` "minute", "daily" or "site_daily"), 503 (not configured, or limits unavailable).

### Files

| Path | What it is |
|---|---|
| `index.html` | The homepage: rules, guidelines, risks, checklist and sources |
| `style.css` | Site styles: light and dark themes, ambient background, section colours |
| `site.js`, `theme.js` | Page enhancements (links open their rule, section highlight, checklist saved in the browser, theme toggle, old `#chat` link) and the saved-theme loader |
| `downloads/AI_CODING_RULES.md` | The rules as instructions for an AI coding tool |
| `docs/SOURCES_AUDIT.md` | How each source was checked, and the claims the site may make from it |
| `evolve-logo.css` | The Evolve AI logo: colours for both themes, the static logo and the animated header logo |
| `chat.html`, `chat-ui.js` | The AI coach page: streams answers from the Worker; Stop, Copy, Retry, Clear; audience picker; practice mode for students when the AI is unavailable |
| `render.js` | Turns the coach's markdown into page elements with text only, never HTML (unit tested) |
| `tutor.js` | The practice-mode tutor: built-in maths and science problems (pure functions, unit tested) |
| `config.js` | `WORKER_URL`, the Worker's address (the chat page calls `${WORKER_URL}/chat`) |
| `worker/chat.js` | The Worker's logic: checks, router, answer streaming, the rules line, limits (unit tested) |
| `worker/usage.js` | The daily usage counter (a Durable Object, one per UTC day) |
| `worker/index.js`, `worker/wrangler.toml` | The Worker's entry point (exports only the handler and the Durable Object class) and its config |
| `package.json`, `package-lock.json` | The one dependency, the Anthropic SDK (pinned), used by the Worker and its tests |
| `scripts/live-check.mjs` | Scripted conversations against a running Worker, with a report (costs a little; never in CI) |
| `tests/` | Unit tests (`node --test tests/`) |
| `404.html`, `.nojekyll` | GitHub Pages support files (the 404 page keeps its styles, including the logo, inline) |
| `assets/`, `site.webmanifest` | Logo files, app icons, the share image (`og-image.png`) and the web app manifest |

### Safety and cost controls in the Worker

- The API key is a Cloudflare secret (`ANTHROPIC_API_KEY`). It is not in this repo, the browser, or the logs.
- CORS only allows `https://aibestpractices.github.io` (plus `http://localhost:*` when `ALLOW_LOCALHOST=true` is set in `worker/.dev.vars` for local testing). CORS stops other *websites* from using the Worker in a browser, but it is not a password: a script can send any `Origin` header. The rate and daily limits and your Anthropic spend limit are what cap the cost.
- Each user message is capped at 2,000 characters and a request at 40 messages and 96 KB. The answer model reads the last 12 messages, the router the last 6. Earlier replies sent back as history are truncated, never rejected.
- Output caps: 2,000 tokens for the fast model answers and 8,000 for the advanced model (its thinking counts toward this). A reply cut off by the cap is marked as cut off.
- Per-minute limit: 20 requests per IP. Each request must pass an exact in-memory count (within one Worker instance) and Cloudflare's rate limiting binding (`RATE_LIMITER`, which spans instances but is approximate).
- Daily limits: 40 AI answers per IP and 1,500 for the whole site per UTC day (`DAILY_LIMIT_PER_IP`, `DAILY_LIMIT_TOTAL` in `wrangler.toml`), counted in a SQLite-backed Durable Object, one per day. It stores a SHA-256 hash of the IP and the date, never the raw IP, and deletes its counts two days later. If the counter can't be reached, the Worker refuses to call the model (it fails closed).
- Deadlines: 8 seconds for the router, 90 seconds for the whole answer. If the browser disconnects (for example the Stop button), the Worker stops the model call.
- Refusals: if the model declines, the page gets an `error` event with reason `refused`. the advanced model requests use server-side fallback (`fallbacks: "default"`), which retries some declines on another model; the fast model has none.
- Model failures become an `error` event with a short reason (`timeout`, `unreachable`, `busy`, `setup`, `upstream`) and a plain message. The Worker never sends the API's own error details or the key.
- No chat logs. The Worker's own log lines hold only an error status and reason, never messages, IPs or keys. Cloudflare also records basic request details for each call (time, status, duration) in the dashboard (`[observability]` in `wrangler.toml`).

### Safety in the page

- A Content-Security-Policy in `index.html` only lets the page load its own scripts and styles and Google Fonts. It blocks inline scripts and inline `style` attributes, so the pages use classes instead. The homepage makes no network requests of its own.
- `chat.html` has its own Content-Security-Policy that also allows the Worker's address (and `http://localhost:8787` for local testing).
- Chat messages are always inserted as text, never as HTML: `render.js` builds the coach's markdown with `createElement` and `textContent` only, and shows links as text.
- The conversation is kept only in the open tab. Nothing is saved in the browser.

## Run it locally

You need [Node.js](https://nodejs.org/) 26 or newer (the version the tests run on in CI).

```sh
# Serve the site (any static server works). Practice mode needs no key.
npx serve .
```

To run the Worker locally with the real model:

1. Create `worker/.dev.vars` (this file is gitignored) with two lines:
   ```
   ANTHROPIC_API_KEY=sk-ant-...
   ALLOW_LOCALHOST=true
   ```
2. Run `cd worker` and then `npx wrangler dev`. The Worker runs at `http://localhost:8787`.
3. In `config.js`, set `WORKER_URL` to `http://localhost:8787` while testing. Don't commit that change.

## Test

```sh
node --test tests/
```

The tests cover the scripted tutor (including that the answer never appears while a problem is locked) and the Worker with a mocked model (gate allow and deny, fail-closed parsing, CORS, the length cap, history trimming, rate limiting), plus the logo markup, icon files, share tags and brand name. They need no API key. GitHub Actions runs them on every push and pull request (`.github/workflows/tests.yml`).

Live-model test results are in [TESTING.md](TESTING.md).

## Deploy

**Site (GitHub Pages):** the site is served from the `main` branch, root folder. Every push to `main` redeploys it within a minute or two.

**Worker (Cloudflare, free tier):**

```sh
cd worker
npx wrangler login                          # once
npx wrangler deploy                         # prints the *.workers.dev URL
npx wrangler secret put ANTHROPIC_API_KEY   # paste the key when prompted
```

Then put the Worker URL into `config.js` and push.

## Keep costs under control

Set a **monthly spend limit** on your Anthropic API account (Console → Settings → Limits). The Worker's caps keep each conversation cheap, but a spend limit is the real safety net if the site gets heavy traffic.
