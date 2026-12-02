<h1>
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="assets/evolve-ai-logo-dark.png">
    <img src="assets/evolve-ai-logo.png" alt="Evolve AI" width="320">
  </picture>
</h1>

**Teaching scientists, programmers, researchers and students to use AI for research coding, effectively and safely.**

- **Website:** https://aibestpractices.github.io/Evolve-AI/
- **Repository:** https://github.com/AIBestPractices/Evolve-AI
- **Feedback:** [open an issue](https://github.com/AIBestPractices/Evolve-AI/issues)

AI tools make it far easier for scientists to write software. That can enable research that was previously out of reach. But AI is an amplifier: it magnifies the strengths and the weaknesses of the people using it. Without software engineering practices it multiplies risk. Evolve AI collects, checks and explains the practices that keep AI-assisted research code trustworthy. Its headline principle: **the easier code is to produce, the more rigor matters.**

## What is on the site

**The homepage** ([index.html](index.html)) holds all the content:
- **Start here:** three-step paths for scientists, students, programmers and engineers, and educators.
- **Why best practices:** the opportunity, the risk, and what "vibe coding" means.
- **The 11 rules:** each with the reason, what to do, a research example and its sources. Our own advice is labelled.
- **Guidelines:** three levels of rigor (explore, research, shared software), the workflow, a weak and a strong prompt, tips by reader, and prompt templates.
- **Risks:** nine risks with their evidence, its limits, newer updates and the rules that address them.
- **Adopt it:** a pre-merge checklist saved in the browser, and [a rules file](downloads/AI_CODING_RULES.md) to give an AI coding tool.
- **Sources:** 16 sources, each checked against its own page ([docs/SOURCES_AUDIT.md](docs/SOURCES_AUDIT.md)). None of them endorse Evolve AI.

**The chat page** ([chat.html](chat.html), "See the rules in action") is the AI coach. It answers questions about coding, science and AI, and shows which rules it applied. It gives hints first on homework and asks up to three questions when a complex task is unclear. Code answers follow the same structure every time: assumptions, code, a test, how to verify, and risks. It never claims to have run code. If the AI is unavailable the page says so, and students can switch to a built-in practice tutor.

The site is static: plain HTML, CSS and JavaScript, with no build step and relative paths. Everything except the chat works with JavaScript off. It has light and dark themes and respects reduced-motion settings.

## Architecture

```
Browser (static site on GitHub Pages)
   │  POST /chat {messages, audience}
   ▼
Cloudflare Worker "evolve-ai-chat" (holds the API key as a secret)
   │  0. checks: origin, 20 a minute per IP, size and shape, daily limits (Durable Object)
   │  1. router: fast model → {"route", "complexity"}   (bad output → safe default)
   │  2. answer: simple → fast model, complex → advanced model, streamed
   ▼
Anthropic Messages API (official SDK, @anthropic-ai/sdk)
   │
   └─► back to the browser as Server-Sent Events: meta, delta…, done {rules} or error {reason}
```

- **GitHub Pages** hosts the site. Pages is static and can't keep secrets, so the site never holds the API key.
- **The Cloudflare Worker** (`worker/`) holds the key and calls the model API through the official Anthropic SDK.
  - A short router call on the fast model sorts each message: concept, homework, code, clarify or off-topic, and simple or complex.
  - Complex requests are answered by the advanced model, everything else by the fast model. The model IDs are Worker secrets (`FAST_MODEL`, `ADVANCED_MODEL`), set when you deploy; they are not stored in this repository.
  - The answer streams back as it is written. The model ends each reply with a "Rules used" line; the Worker removes it from the text and sends the rule ids separately, and the page shows them as links to the rules.
  - How the coach behaves, and how to change it: [docs/CHAT_GUIDE.md](docs/CHAT_GUIDE.md).

**Request and response contract.**

The request:

```
POST /chat
{"messages": [{"role": "user"|"assistant", "content": "…"}],
 "audience": "scientist"|"student"|"engineer"|"educator"|"other"}
```

The reply is a `text/event-stream`, in this order:
1. `meta {model, route}`
2. `delta {text}` events
3. `done {rules, stop_reason, truncated}` or `error {reason, message, partial}`

Problems found before streaming come back as JSON with a status:

| Status | Meaning |
|---|---|
| 400 | Bad request |
| 403 | Origin not allowed |
| 404 | Wrong path |
| 413 | Request too large |
| 429 | Limit reached; `reason` is `minute`, `daily` or `site_daily` |
| 503 | Not configured, or the limits can't be checked |

### Files

| Path | What it is |
|---|---|
| `index.html` | The homepage: rules, guidelines, risks, checklist and sources |
| `chat.html`, `chat-ui.js` | The AI coach page: streams answers from the Worker; Stop, Copy, Retry, Clear; audience picker; practice mode for students when the AI is unavailable |
| `render.js` | Turns the coach's markdown into page elements with text only, never HTML (unit tested) |
| `tutor.js` | The practice-mode tutor: built-in maths and science problems (pure functions, unit tested) |
| `config.js` | `WORKER_URL`, the Worker's address (the chat page calls `${WORKER_URL}/chat`) |
| `style.css` | Site styles: light and dark themes, ambient background, section colours |
| `evolve-logo.css` | The Evolve AI logo: colours for both themes, the static logo and the animated header logo |
| `site.js`, `theme.js` | Page enhancements (links open their rule, section highlight, checklist, theme toggle, old `#chat` link) and the saved-theme loader |
| `downloads/AI_CODING_RULES.md` | The rules as instructions for an AI coding tool |
| `docs/SOURCES_AUDIT.md` | How each source was checked, and the claims the site may make from it |
| `docs/CHAT_GUIDE.md` | How the coach works, and how to change models, prompts, rules and limits |
| `docs/CONTENT_GUIDE.md` | How to write and update the site's content and sources |
| `worker/chat.js` | The Worker's logic: checks, router, answer streaming, the rules line, limits (unit tested) |
| `worker/usage.js` | The daily usage counter (a Durable Object, one per UTC day) |
| `worker/index.js`, `worker/wrangler.toml` | The Worker's entry point (exports only the handler and the Durable Object class) and its config |
| `package.json`, `package-lock.json` | The one dependency, the Anthropic SDK (pinned), used by the Worker and its tests |
| `tests/` | Unit tests (`node --test tests/`) |
| `scripts/live-check.mjs` | Scripted conversations against a running Worker, with a report (costs a little; never in CI) |
| `404.html`, `.nojekyll` | GitHub Pages support files (the 404 page keeps its styles inline) |
| `assets/`, `site.webmanifest` | Logo files, app icons, the share image and the web app manifest |

## Logo

The logo is two V letters that turn into code brackets: the left V rotates into `<`, the right V into `>`.
- **Animation:** in the site header it plays "Slide and turn". The two V's slide in, turn into `<>`, and "evolve AI" appears (about 2.9 seconds). It holds for 3.5 seconds and repeats. With reduced motion, the finished logo shows.
- **Colours:** indigo `<` and teal `>` on light backgrounds, periwinkle and mint on dark ones (`evolve-logo.css`).
- **Font:** the wordmark uses Sora.

## Safety and privacy

**In the Worker:**
- **The API key** is a Cloudflare secret (`ANTHROPIC_API_KEY`). It is not in this repository, the browser or the logs. The model IDs are secrets too (`FAST_MODEL`, `ADVANCED_MODEL`); without them the Worker answers "not configured".
- **CORS** only allows `https://aibestpractices.github.io` (plus `http://localhost:*` when `ALLOW_LOCALHOST=true` is set in `worker/.dev.vars` for local testing). CORS stops other websites from using the Worker in a browser, but it is not a password: a script can send any `Origin` header. The limits below and your Anthropic spend limit are what cap the cost.
- **Size limits:** each user message is capped at 2,000 characters, and a request at 40 messages and 96 KB. The answer model reads the last 12 messages and the router the last 6. Earlier replies sent back as history are truncated, never rejected.
- **Output caps:** 2,000 tokens for fast-model answers and 8,000 for advanced-model answers (thinking counts toward this). A reply cut off by the cap is marked as cut off.
- **Per minute:** 20 requests per IP. Each request must pass an exact in-memory count (within one Worker instance) and Cloudflare's rate limiting binding (`RATE_LIMITER`, which spans instances but is approximate).
- **Per day:** 40 AI answers per IP and 1,500 for the whole site per UTC day (`DAILY_LIMIT_PER_IP` and `DAILY_LIMIT_TOTAL` in `wrangler.toml`).
  - They are counted in a SQLite-backed Durable Object, one per day. It stores a SHA-256 hash of the IP and the date, never the raw IP, and deletes its counts two days later.
  - If the counter can't be reached, the Worker does not call the model.
- **Deadlines:** 8 seconds for the router and 90 seconds for the whole answer. If the browser disconnects (for example the Stop button), the Worker stops the model call.
- **Refusals** reach the page as an `error` event with reason `refused`. Advanced-model requests use server-side fallback (`fallbacks: "default"`), which retries some declines on another model; the fast model has none.
- **Model failures** become an `error` event with a short reason (`timeout`, `unreachable`, `busy`, `setup`, `upstream`) and a plain message. The Worker never sends the API's own error details or the key.
- **No chat logs.** The Worker's own log lines hold only an error status and reason, never messages, IPs or keys. Cloudflare also records basic request details (time, status, duration) in its dashboard.

**In the pages:**
- **Content-Security-Policy:** each page allows only its own scripts and styles and Google Fonts. Inline scripts and inline `style` attributes are blocked, so the pages use classes. `chat.html` also allows the Worker's address and `http://localhost:8787`.
- **No HTML from the model:** chat messages are always inserted as text. `render.js` builds the coach's markdown with `createElement` and `textContent` only, and shows links as text.
- **No saved conversations:** the conversation lives only in the open tab. Only the theme choice and the checklist ticks are saved in the browser.

## Cost

These are estimates, not measurements. They use Anthropic's list prices per million tokens, checked on 1 December 2026 on Anthropic's pricing page; check it again before you rely on them:
- Fast model: $0.10 input, $0.50 output, for prompts up to 100K tokens.
- Advanced model: $2 input, $10 output.

| Call | Assumed size | Cost per call |
|---|---|---|
| Router (fast model) | about 1,200 input and 20 output tokens | about $0.0001 |
| Simple answer (fast model) | about 2,000 input and 500 output tokens | about $0.0005 |
| Complex answer (advanced model) | about 2,000 input and 2,000 output tokens, including thinking | about $0.02 |
| Longest complex answer | 2,000 input and 8,000 output tokens (the cap) | about $0.08 |

- If 70% of answers are simple, a message costs about **$0.007** on average, including the router.
- At the daily caps, one IP (40 answers) costs about $0.30 a day. The whole site at its 1,500-answer cap costs about $11 a day with that mix. If every answer were the longest advanced-model answer, it would cost about $125.
- Prompt caching of the system prompt lowers input costs, so real costs should come in lower.

**Set a monthly spend limit** on your Anthropic account (Console → Settings → Limits). It is the real safety net. To spend less, lower `DAILY_LIMIT_TOTAL` in `worker/wrangler.toml`.

## Run it locally

You need [Node.js](https://nodejs.org/) 26 or newer.

```sh
npm ci            # installs the Anthropic SDK (for the Worker and its tests)
npx serve .       # or any static server; the site works without the Worker
```

To run the Worker locally with the real model (this spends real API credit):

1. Create `worker/.dev.vars` (it is gitignored) with four lines: `ANTHROPIC_API_KEY=` followed by your Anthropic API key, `FAST_MODEL=` and `ADVANCED_MODEL=` followed by the model IDs to use (see [docs/CHAT_GUIDE.md](docs/CHAT_GUIDE.md)), and `ALLOW_LOCALHOST=true`.
2. Run `cd worker` and then `npx wrangler dev`. The Worker runs at `http://localhost:8787` with a local Durable Object.
3. In `config.js`, set `WORKER_URL` to `http://localhost:8787` while testing. Don't commit that change.
4. Optional: run `node scripts/live-check.mjs` to send scripted conversations through it and print a report.

## Test

```sh
npm ci
node --test tests/
```

| File | What it covers |
|---|---|
| `tests/site.test.js` | The homepage: the rules and their sources, risks, sources and the audit file, links, page structure and hygiene |
| `tests/chat.test.js` | The chat page, the safe renderer and the stream parser |
| `tests/worker.test.js` | The Worker, with the real SDK running against a mocked API |
| `tests/tutor.test.js` | The practice tutor |
| `tests/logo.test.js` | The logo, icons and brand name |

They need no API key. GitHub Actions runs them on every push and pull request. Browser checks (Chromium, Firefox, WebKit; phones and desktops; light and dark; JavaScript off) and live checks are recorded in [TESTING.md](TESTING.md).

## Deploy

Deploy the Worker first, then the site, so the live chat never points at a Worker that doesn't exist.

1. **Check the Worker locally with the real model.** Follow "Run it locally", then run `node scripts/live-check.mjs` and read the replies.
2. **Deploy the Worker:**
   ```sh
   cd worker
   npx wrangler login                          # once
   npx wrangler deploy                         # creates evolve-ai-chat; prints its *.workers.dev address
   npx wrangler secret put ANTHROPIC_API_KEY   # paste the key when prompted
   npx wrangler secret put FAST_MODEL          # the model ID for the router and simple answers
   npx wrangler secret put ADVANCED_MODEL      # the model ID for complex answers
   ```
   If the printed address differs from `WORKER_URL` in `config.js`, update `config.js` and the `connect-src` address in `chat.html`'s Content-Security-Policy to match. The tests check the two agree.
3. **Check the deployed Worker:** run `node scripts/live-check.mjs` followed by the address `wrangler deploy` printed. It sends `Origin: http://localhost:8080`, so either run it with `CHECK_ORIGIN=https://aibestpractices.github.io` or test from the chat page after step 4.
4. **Deploy the site:** merge the branch into `main`. GitHub Pages redeploys within a minute or two.
5. **Update the repository's About text on GitHub** so its description matches the new site.
6. **Retire the old Worker** (`think-first-ai`) after a few days, once the new chat has worked: run `npx wrangler delete --name think-first-ai` (add `--dry-run` first to see what it would delete). This also deletes the old Worker's Cloudflare resources.

### Roll back

- **Site:** revert the merge commit on `main` and push (`git revert -m 1` followed by the merge commit's hash). Pages serves the previous version within minutes. The old Worker still runs until you delete it, so the old chat works again too.
- **Worker:** `npx wrangler rollback` in `worker/` returns to the previous deployed version. Or point `config.js` (and the `chat.html` Content-Security-Policy) back at a working Worker address.
- **Spend:** to stop all AI calls at once, delete the `ANTHROPIC_API_KEY` secret. The chat then shows "not configured", and students can still use practice mode.

## Rename the chatbot server address

The Worker's address is `evolve-ai-chat.` followed by the Cloudflare account's `workers.dev` subdomain. Today that subdomain is the account's original username. To change it:

1. In the Cloudflare dashboard, go to the **Workers & Pages** page and select **Change** next to **Your subdomain**. Every Worker in the account uses this subdomain, so check what else uses it first. Cloudflare's documentation does not say whether the old address keeps working, so make steps 2 and 3 straight away.
2. Update `WORKER_URL` in `config.js` and the matching `connect-src` entry in `chat.html`.
3. Run `node --test tests/`, push, and check the chat page.

Instead of a new subdomain, you can serve the Worker from a custom domain that is active on Cloudflare: on the **Workers & Pages** page select the Worker, then **Settings** > **Domains & Routes** > **Add** > **Custom Domain**. Then make the same two edits.

The repository has already been renamed to `Evolve-AI`. To rename it again, use Settings → General → Repository name on GitHub. The site address changes with it, and old site addresses stop working; GitHub only redirects repository links. The 404 page finds the site root from whatever the repository is called.

## Author

Evolve AI is designed, written and maintained by [AIBestPractices](https://github.com/AIBestPractices).

## License

Code is under the MIT License. Written content (the site's text, the rules file and the docs) is under CC BY 4.0. See [LICENSE](LICENSE). The sources cited on the site keep their own licenses, and none of them endorse Evolve AI.
