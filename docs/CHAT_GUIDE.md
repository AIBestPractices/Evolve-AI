# Chat guide: how the AI coach works and how to change it

This guide is for whoever maintains the AI coach (`chat.html`, `chat-ui.js`, `worker/`). The request and response contract and the deploy steps are in the [README](../README.md).

## What the coach is for

The coach shows the site's 11 rules in action. It answers questions about coding, science and AI, from beginner to expert, and ends every answer with the rules it applied. Its behaviour is set by the system prompt (`SYSTEM_PROMPT` in `worker/chat.js`):

| Situation | What the coach does |
|---|---|
| A concept question | Answers directly; defines jargon the first time |
| Homework or an exercise | Hints first, one step at a time; a full solution only after a real attempt, with an explanation |
| A complex, unclear task | Asks up to 3 short questions, then stops |
| A code request | Sections in this order: Assumptions, Code, Test, How to verify, Risks |
| Anything | Never says it ran, tested or executed code; never invents references, URLs, versions, statistics or quotes |
| Private data shared | Says not to share it, and does not repeat it |
| Off-topic | Says briefly what it can help with |

The page adds:
- a warning that AI can be wrong and not to share private data;
- the rules used, as links to the homepage;
- the model's name under each answer;
- Stop, Copy, Retry and Clear;
- plain messages for limits and failures.

## How a message is handled

1. **Page** (`chat-ui.js`): sends the last 20 messages and the chosen audience to `POST ${WORKER_URL}/chat`.
2. **Checks** (`handleRequest` in `worker/chat.js`), in this order:
   - the origin;
   - the per-minute limit (20 per IP);
   - size and shape;
   - the API key and model settings (`FAST_MODEL`, `ADVANCED_MODEL`) are set;
   - the daily limits.

   The daily limits run last so that rejected requests don't use them up.
3. **Router** (`runRouter`): the fast model with structured output returns `route` (concept, homework, code, clarify, off_topic) and `complexity` (simple, complex). It sees the last 6 messages as a JSON-escaped transcript, so a message can't pretend to be another speaker. If the router fails or answers badly, `fallbackRoute` decides by length: over 400 characters counts as complex. A bad API key stops the request here.
4. **Answer** (`answerRequest`, `streamAnswer`):
   - complex goes to the advanced model, everything else to the fast model;
   - the answer model sees the last 12 messages;
   - the system prompt is cached, and a second system block adds the audience and route notes.
5. **Rules line** (`createRulesFilter`): the model ends with `Rules used: R4, R5`. The Worker holds back any line that could be that line, removes it, and sends the ids in the `done` event. Lines that only start like it ("Rules of thumb…") pass straight through.
6. **Page:** renders the streamed markdown with `render.js`, which uses text only and never HTML. Then it adds the rule chips, which model tier answered (fast or advanced), Copy and Retry.

## Model settings

These follow Anthropic's API reference as checked on 1 December 2026. Re-check them when you change models.

| Call | Model (Worker secret) | Settings |
|---|---|---|
| Router | `FAST_MODEL` | `thinking: {type: "disabled"}`, effort `low`, JSON schema output, `max_tokens` 100 |
| Simple answer | `FAST_MODEL` | `thinking: {type: "disabled"}`, effort `low`, `max_tokens` 2000; no `fallbacks` (this model has no server-side fallback) |
| Complex answer | `ADVANCED_MODEL` | adaptive thinking (no `thinking` field; `disabled` is rejected on this model), effort `low`, or `medium` for code; `max_tokens` 8000 (thinking counts toward it); `fallbacks: "default"` with the `server-side-fallback-2026-07-01` beta |

The SDK sends API version `2026-10-21`, which rejects `temperature`, `top_p` and `top_k`, so none are sent.

## Common changes

**Change a model or its settings.** The model IDs are Worker secrets: run `npx wrangler secret put FAST_MODEL` or `npx wrangler secret put ADVANCED_MODEL` in `worker/` and enter the new ID. The fast model also runs the router. Before switching, check the new model's rules for thinking, effort and fallbacks in Anthropic's documentation; if they differ, edit `runRouter`, `answerRequest` and the `*_MAX_TOKENS` constants at the top of `worker/chat.js`, and the tests in `tests/worker.test.js`.

**Change how the coach answers.** Edit `SYSTEM_PROMPT`. Keep the final "Rules used" instruction exactly as it is: the Worker relies on it. Then:
1. run `node --test tests/`;
2. run `node scripts/live-check.mjs` against `wrangler dev` with a real key;
3. read the replies, not just the pass/fail lines.

**Add, remove or rename a rule.** A rule lives in five places, and the tests check that they agree:
1. `index.html` (the rule itself);
2. `SYSTEM_PROMPT` in `worker/chat.js`;
3. `RULE_IDS` in `worker/chat.js`;
4. `RULE_TITLES` in `chat-ui.js`;
5. `RULES` in `tests/site.test.js`.

Also update `downloads/AI_CODING_RULES.md` and the checklist.

**Change the limits.**
- Daily limits: `DAILY_LIMIT_PER_IP` and `DAILY_LIMIT_TOTAL` in `worker/wrangler.toml` (no code change).
- Per-minute limit: `RATE_LIMIT` in `worker/chat.js` and the `[[ratelimits]]` block in `wrangler.toml`. The binding's period can only be 10 or 60 seconds.
- Message length: `MAX_CHARS` in `worker/chat.js` and `MAX_CHARS` and the textarea's `maxlength` on the chat page.

**Change the example prompts.** Edit `EXAMPLES` in `chat-ui.js`. Keep three per audience; the tests check it.

## When something goes wrong

The page shows a plain message for each case:

| Reason | What it means | What to check |
|---|---|---|
| `setup` | The API rejected the request (often a missing or wrong key), or `FAST_MODEL` or `ADVANCED_MODEL` is not set | `npx wrangler secret put ANTHROPIC_API_KEY` (or `FAST_MODEL`, `ADVANCED_MODEL`); the Anthropic Console |
| `busy` | Anthropic is overloaded or rate-limited (429 or 529) | Your API rate limits; try again later |
| `timeout` | The answer took over 90 seconds, or the router over 8 | Usually transient |
| `unreachable` | The Worker could not reach the API, or the page could not reach the Worker | `WORKER_URL`, the `chat.html` Content-Security-Policy, the Worker's status |
| `refused` | The model declined the request | Usually correct; the person can rephrase |
| `daily`, `site_daily` | A daily limit was reached | The limits in `wrangler.toml` |
| `limits` | The daily counter could not be reached, so no model call was made | The Durable Object in the Cloudflare dashboard |

The Worker's logs, kept in the Cloudflare dashboard for the evolve-ai-chat Worker (`[observability]` is on in `wrangler.toml`), show only the status and reason, never messages or keys. `npx wrangler tail` in `worker/` shows them live.

## Privacy

- The page keeps the conversation only in the open tab.
- The Worker keeps no chat logs. Its daily counter stores a hash of the IP and the date, and deletes it after two days.
- Messages are sent to Anthropic's API to get an answer. Don't add logging of message content, and don't store conversations, without updating the privacy text on the chat page and this guide.

## Practice mode

When the AI is unavailable, students are offered practice mode: the built-in tutor in `tutor.js`. It has nine maths and science problems and asks for the student's reasoning before it helps. It runs entirely in the browser. Its problems and behaviour are tested in `tests/tutor.test.js`.
