// chat-ui.js: the AI coach page. Streams answers from the Worker (POST ${WORKER_URL}/chat),
// renders them safely (render.js: text only, never HTML), and offers Stop, Copy, Retry and Clear.
// If the AI is unavailable the page says so, and students can switch to practice mode (tutor.js).
// The conversation lives only in this tab: nothing is saved in the browser or kept by the site.
import { WORKER_URL } from './config.js';
import { createSession, respond, EXAMPLE_PROMPTS as PRACTICE_PROMPTS } from './tutor.js';
import { parseMarkdown, toDom } from './render.js';

const MAX_CHARS = 2000;
const HISTORY_SENT = 20; // the Worker reads the last 12; a few more keep the start on a user turn
const FIRST_BYTE_MS = 30000; // give up if the Worker sends nothing for this long

export const AUDIENCES = ['scientist', 'student', 'engineer', 'educator', 'other'];

export const RULE_TITLES = {
  R1: 'Plan before prompting.',
  R2: 'You are responsible for AI output.',
  R3: 'Use small steps and version control.',
  R4: 'Write tests first. AI must not weaken them.',
  R5: 'Run and verify results yourself.',
  R6: 'Check that packages and citations exist.',
  R7: 'Check code security. Give the least access.',
  R8: 'Protect private data.',
  R9: 'Keep a human in charge of decisions.',
  R10: 'Disclose AI use. Keep it reproducible.',
  R11: 'Use AI to learn, not only to delegate.',
};

export const EXAMPLES = {
  scientist: [
    'Help me plan a Python script that computes fold change from qPCR Ct values.',
    'What tests should I write for a function that normalises my data?',
    'How do I say in my methods section that I used an AI coding assistant?',
  ],
  student: [
    'What is version control, and why should I use it for coursework?',
    'Homework: write a function that returns the median of a list. Can I get a hint?',
    "What does 'IndexError: list index out of range' mean?",
  ],
  engineer: [
    'How do I check that a package an AI suggested really exists and is safe?',
    'Review this approach: an AI agent with access to my whole home directory.',
    'What is prompt injection, and how does it affect coding agents?',
  ],
  educator: [
    'How can I assess students who use AI for coding assignments?',
    'Explain rule R4 to a beginner in three sentences.',
    'Suggest a short exercise that teaches why tests matter.',
  ],
  other: [
    'What is vibe coding, and when is it fine?',
    'What is a unit test?',
    'Why does it matter if AI-written code runs but is wrong?',
  ],
};

// Plain messages for answers the Worker gives before streaming (HTTP status and reason).
export function messageForStatus(status, body) {
  const reason = body && body.reason;
  if (status === 429 && reason === 'daily') return { text: "You have reached today's limit for AI answers. Please come back tomorrow.", reason: 'daily' };
  if (status === 429 && reason === 'site_daily') return { text: "The site has reached today's limit for AI answers. Please come back tomorrow.", reason: 'site_daily' };
  if (status === 429) return { text: "You're sending messages quickly. Wait a moment and try again.", reason: 'minute' };
  if (status === 400) return { text: (body && body.error) || "That message couldn't be sent. Try a shorter one.", reason: 'bad_request' };
  if (status === 413) return { text: 'That conversation is too long to send. Clear the chat and start again.', reason: 'bad_request' };
  if (status === 503 && reason === 'limits') return { text: 'The chat limits could not be checked, so the AI is paused. Please try again later.', reason: 'unavailable' };
  return { text: 'The AI coach is unavailable right now. Please try again later.', reason: 'unavailable' };
}

/** Splits a growing Server-Sent Events buffer into complete events; returns { events, rest }. */
export function takeEvents(buffer) {
  const events = [];
  const parts = buffer.replace(/\r\n/g, '\n').split('\n\n');
  const rest = parts.pop();
  for (const block of parts) {
    let ev = 'message';
    const data = [];
    for (const line of block.split('\n')) {
      if (line.indexOf('event:') === 0) ev = line.slice(6).trim();
      else if (line.indexOf('data:') === 0) data.push(line.slice(5).replace(/^ /, ''));
    }
    if (!data.length) continue;
    try { events.push({ ev, data: JSON.parse(data.join('\n')) }); } catch (e) { /* skip a malformed event */ }
  }
  return { events, rest };
}

// Outage reasons after which a student is offered practice mode.
const OUTAGE = ['unavailable', 'unreachable', 'timeout', 'busy', 'setup', 'upstream'];

// ---------------------------------------------------------------------------
// Page (runs only in the browser)
// ---------------------------------------------------------------------------

if (typeof document !== 'undefined' && document.getElementById('chat-log')) startChat();

function startChat() {
  const log = document.getElementById('chat-log');
  const form = document.getElementById('chat-form');
  const input = document.getElementById('chat-input');
  const sendBtn = document.getElementById('send-btn');
  const stopBtn = document.getElementById('stop-btn');
  const clearBtn = document.getElementById('clear-btn');
  const counter = document.getElementById('counter');
  const modeLine = document.getElementById('mode');
  const examples = document.getElementById('examples');
  const exampleRow = examples.querySelector('.example-row');
  const radios = Array.prototype.slice.call(document.querySelectorAll('input[name="audience"]'));

  const state = {
    history: [], // [{role, content}] sent to the Worker
    audience: 'other',
    busy: false,
    controller: null,
    stoppedByUser: false,
    mode: WORKER_URL ? 'ai' : 'unavailable',
    tutor: createSession(),
  };

  // ----- small helpers -----
  const el = (tag, cls, text) => {
    const n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text !== undefined) n.textContent = text;
    return n;
  };
  const clear = (node) => { while (node.firstChild) node.removeChild(node.firstChild); };
  const scrollToEnd = () => { log.scrollTop = log.scrollHeight; };

  function setBusy(busy) {
    state.busy = busy;
    sendBtn.disabled = busy;
    stopBtn.hidden = !busy || state.mode !== 'ai';
    exampleRow.querySelectorAll('button').forEach((b) => { b.disabled = busy; });
    clearBtn.disabled = busy || !log.querySelector('.msg-user');
    log.querySelectorAll('.retry-btn').forEach((b) => { b.disabled = busy; });
  }

  function setMode(mode) {
    state.mode = mode;
    clear(modeLine);
    if (mode === 'ai') {
      modeLine.textContent = 'AI coach';
    } else if (mode === 'practice') {
      modeLine.append('Practice mode: built-in maths and science problems. ');
      if (WORKER_URL) {
        const back = el('button', 'link-btn', 'Try the AI again');
        back.type = 'button';
        back.addEventListener('click', () => { setMode('ai'); addNote('Back to the AI coach.'); showExamples(); });
        modeLine.append(back);
      }
    } else {
      modeLine.textContent = 'The AI coach is not available on this copy of the site.';
    }
    input.placeholder = mode === 'practice' ? 'Ask a practice question and explain your thinking…' : 'Ask about coding, science or AI…';
    showExamples();
  }

  // ----- audience -----
  function setAudience(value, updateUrl) {
    state.audience = AUDIENCES.indexOf(value) >= 0 ? value : 'other';
    radios.forEach((r) => { r.checked = r.value === state.audience; });
    showExamples();
    if (updateUrl && window.history && window.history.replaceState) {
      const url = new URL(location.href);
      url.searchParams.set('audience', state.audience);
      window.history.replaceState(null, '', url);
    }
  }
  radios.forEach((r) => r.addEventListener('change', () => { if (r.checked) setAudience(r.value, true); }));

  function showExamples() {
    clear(exampleRow);
    const list = state.mode === 'practice' ? PRACTICE_PROMPTS.slice(0, 4) : EXAMPLES[state.audience];
    for (const text of list) {
      const b = el('button', 'pill', text);
      b.type = 'button';
      b.disabled = state.busy;
      b.addEventListener('click', () => send(text));
      exampleRow.appendChild(b);
    }
    examples.hidden = state.mode === 'unavailable' && state.audience !== 'student';
  }

  // ----- messages -----
  function addUser(text) {
    const m = el('div', 'msg msg-user');
    m.append(el('span', 'sr-only', 'You said: '), el('p', '', text));
    log.appendChild(m);
    scrollToEnd();
    return m;
  }

  function addNote(text, extra) {
    const m = el('div', 'msg msg-note');
    m.append(el('p', '', text));
    if (extra) m.append(extra);
    log.appendChild(m);
    scrollToEnd();
    return m;
  }

  /** A coach message: a body that is re-rendered as text streams in, and a footer for rules and actions. */
  function addBot() {
    const m = el('div', 'msg msg-bot');
    const who = el('span', 'sr-only', 'The coach said: ');
    const body = el('div', 'msg-body');
    const typing = el('p', 'typing');
    typing.append(el('span', 'sr-only', 'The coach is writing…'));
    const dots = el('span', 'dots');
    dots.setAttribute('aria-hidden', 'true');
    dots.append(el('span'), el('span'), el('span'));
    typing.append(dots);
    body.append(typing);
    const foot = el('div', 'msg-foot');
    m.append(who, body, foot);
    log.appendChild(m);
    scrollToEnd();
    return { m, body, foot, text: '' };
  }

  function renderBody(bot) {
    clear(bot.body);
    bot.body.appendChild(toDom(parseMarkdown(bot.text), document));
  }

  function addRules(bot, rules) {
    const row = el('div', 'tag-row rules-row');
    row.append(el('span', 'label', rules.length ? 'Rules used' : 'No specific rule used'));
    for (const id of rules) {
      if (!RULE_TITLES[id]) continue;
      const a = el('a', 'tag tag-rule', id);
      a.href = `index.html#${id}`;
      a.title = RULE_TITLES[id];
      a.setAttribute('aria-label', `${id}: ${RULE_TITLES[id]}`);
      row.append(a);
    }
    bot.foot.append(row);
  }

  function addActions(bot, { retry }) {
    const row = el('div', 'msg-actions');
    if (bot.text) {
      const copy = el('button', 'btn btn-ghost btn-small', 'Copy');
      copy.type = 'button';
      copy.addEventListener('click', () => copyText(bot, copy));
      row.append(copy);
    }
    if (retry) {
      const again = el('button', 'btn btn-ghost btn-small retry-btn', 'Retry');
      again.type = 'button';
      again.addEventListener('click', () => retryLast(bot));
      row.append(again);
    }
    bot.foot.append(row);
  }

  async function copyText(bot, button) {
    try {
      await navigator.clipboard.writeText(bot.text);
      button.textContent = 'Copied';
    } catch (e) {
      // Clipboard blocked: select the text so the person can copy it themselves.
      const range = document.createRange();
      range.selectNodeContents(bot.body);
      const sel = window.getSelection();
      sel.removeAllRanges();
      sel.addRange(range);
      button.textContent = 'Selected: press Ctrl+C or ⌘C';
    }
    setTimeout(() => { button.textContent = 'Copy'; }, 2500);
  }

  function offerPractice(bot) {
    if (state.audience !== 'student') return;
    const b = el('button', 'btn btn-secondary btn-small', 'Switch to practice mode');
    b.type = 'button';
    b.addEventListener('click', () => {
      setMode('practice');
      addNote('Practice mode: built-in maths and science problems. Ask one, and explain how you would approach it. The tutor asks for your thinking before it helps.');
      input.focus();
    });
    bot.foot.append(b);
  }

  // ----- sending -----
  async function send(raw, { isRetry } = {}) {
    const text = String(raw || '').trim().slice(0, MAX_CHARS);
    if (!text || state.busy) return;
    if (!isRetry) {
      addUser(text);
      state.history.push({ role: 'user', content: text });
      input.value = '';
      updateCounter();
    }
    if (state.mode === 'practice') return answerPractice(text);
    if (state.mode === 'unavailable') {
      const bot = addBot();
      bot.text = '';
      clear(bot.body);
      bot.body.append(el('p', 'msg-error', 'The AI coach is not available on this copy of the site.'));
      offerPractice(bot);
      return;
    }
    await answerAi();
  }

  async function answerAi() {
    setBusy(true);
    const bot = addBot();
    const controller = new AbortController();
    state.controller = controller;
    state.stoppedByUser = false;
    let firstByte = false;
    const watchdog = setTimeout(() => { if (!firstByte) controller.abort(); }, FIRST_BYTE_MS);
    let ended = null; // { ok, reason, message, partial }
    let queued = false;
    let frame = 0;
    const paint = () => { queued = false; renderBody(bot); scrollToEnd(); };

    try {
      const res = await fetch(`${WORKER_URL}/chat`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ messages: state.history.slice(-HISTORY_SENT), audience: state.audience }),
        signal: controller.signal,
      });
      const type = res.headers.get('Content-Type') || '';
      if (!res.ok || type.indexOf('text/event-stream') !== 0 || !res.body) {
        const body = await res.json().catch(() => null);
        const m = messageForStatus(res.status, body);
        ended = { ok: false, reason: m.reason, message: m.text };
      } else {
        const reader = res.body.getReader();
        const decoder = new TextDecoder();
        let buffer = '';
        for (;;) {
          const { value, done } = await reader.read();
          if (done) break;
          firstByte = true;
          buffer += decoder.decode(value, { stream: true });
          const out = takeEvents(buffer);
          buffer = out.rest;
          for (const { ev, data } of out.events) {
            if (ev === 'meta') {
              bot.model = data.model;
            } else if (ev === 'delta' && typeof data.text === 'string') {
              bot.text += data.text;
              if (!queued) { queued = true; frame = requestAnimationFrame(paint); }
            } else if (ev === 'done') {
              ended = { ok: true, rules: Array.isArray(data.rules) ? data.rules : [], truncated: !!data.truncated };
            } else if (ev === 'error') {
              ended = { ok: false, reason: data.reason, message: data.message || 'The AI had a problem answering.' };
            }
          }
        }
        if (!ended) ended = { ok: false, reason: 'upstream', message: 'The answer was cut off. Please try again.' };
      }
    } catch (err) {
      if (state.stoppedByUser) ended = { ok: false, reason: 'stopped' };
      else if (controller.signal.aborted) ended = { ok: false, reason: 'timeout', message: 'The AI took too long to answer. Please try again.' };
      else ended = { ok: false, reason: 'unreachable', message: 'The AI coach could not be reached. Check your connection, or try again in a minute.' };
    } finally {
      clearTimeout(watchdog);
      state.controller = null;
    }

    // A repaint still queued from streaming would wipe the notes added below, so cancel it first.
    if (queued) { cancelAnimationFrame(frame); queued = false; }
    if (bot.text) renderBody(bot); else clear(bot.body);
    if (bot.model) {
      const name = bot.model === 'advanced' ? 'the advanced model' : 'the fast model';
      bot.foot.append(el('p', 'model-line', `Answered by ${name}. Check it before you rely on it.`));
    }
    if (ended.ok) {
      if (ended.truncated) bot.foot.append(el('p', 'msg-error', 'This answer was cut off at the length limit. Ask the coach to continue, or ask a narrower question.'));
      addRules(bot, ended.rules);
      state.history.push({ role: 'assistant', content: bot.text });
      addActions(bot, { retry: true });
    } else if (ended.reason === 'stopped') {
      bot.foot.append(el('p', 'msg-error', bot.text ? 'Stopped. The answer above is incomplete.' : 'Stopped.'));
      if (bot.text) state.history.push({ role: 'assistant', content: `${bot.text}\n\n[Stopped by the user before the answer was complete.]` });
      addActions(bot, { retry: true });
    } else {
      bot.body.append(el('p', 'msg-error', ended.message));
      addActions(bot, { retry: ended.reason !== 'daily' && ended.reason !== 'site_daily' && ended.reason !== 'bad_request' });
      if (OUTAGE.indexOf(ended.reason) >= 0) offerPractice(bot);
    }
    setBusy(false);
    scrollToEnd();
    const focused = document.activeElement;
    if (!focused || focused === document.body) input.focus({ preventScroll: true });
  }

  /** Retry the last answer: drop it (and its history entry, if it had one) and ask again. */
  function retryLast(bot) {
    if (state.busy) return;
    const msgs = log.querySelectorAll('.msg-bot');
    if (msgs[msgs.length - 1] !== bot.m) { addNote('Only the latest answer can be retried.'); return; }
    const lastTurn = state.history[state.history.length - 1];
    if (lastTurn && lastTurn.role === 'assistant') state.history.pop();
    bot.m.remove();
    send(state.history[state.history.length - 1].content, { isRetry: true });
  }

  function answerPractice(text) {
    const out = respond(state.tutor, text);
    state.tutor = out.session;
    const bot = addBot();
    bot.text = out.reply;
    clear(bot.body);
    bot.body.append(el('p', '', out.reply));
    if (out.suggestions.length) {
      const row = el('div', 'example-row');
      for (const s of out.suggestions) {
        const b = el('button', 'pill', s);
        b.type = 'button';
        b.addEventListener('click', () => send(s));
        row.append(b);
      }
      bot.foot.append(row);
    }
    state.history.push({ role: 'assistant', content: out.reply });
    clearBtn.disabled = false;
    scrollToEnd();
  }

  // ----- controls -----
  stopBtn.addEventListener('click', () => {
    if (state.controller) { state.stoppedByUser = true; state.controller.abort(); }
  });

  let clearArmed = null;
  clearBtn.addEventListener('click', () => {
    if (!clearArmed) {
      clearBtn.textContent = 'Click again to clear';
      clearArmed = setTimeout(() => { clearArmed = null; clearBtn.textContent = 'Clear chat'; }, 3000);
      return;
    }
    clearTimeout(clearArmed);
    clearArmed = null;
    clearBtn.textContent = 'Clear chat';
    if (state.controller) { state.stoppedByUser = true; state.controller.abort(); }
    state.history = [];
    state.tutor = createSession();
    clear(log);
    greet();
    setBusy(false);
    input.focus();
  });

  function updateCounter() {
    counter.textContent = `${input.value.length} / ${MAX_CHARS}`;
  }
  input.addEventListener('input', updateCounter);
  input.addEventListener('keydown', (e) => {
    // Enter sends; Shift+Enter adds a line (and IME composition is left alone).
    if (e.key === 'Enter' && !e.shiftKey && !e.isComposing) {
      e.preventDefault();
      send(input.value);
    }
  });
  form.addEventListener('submit', (e) => { e.preventDefault(); send(input.value); });

  function greet() {
    const bot = addBot();
    bot.text = "Hi, I'm the Evolve AI coach. Ask me about coding, science or AI. I'll show which of the site's rules I applied, and I'll never claim to have run your code. Choose who you are above so I can pitch my answers right.";
    renderBody(bot);
  }

  // ----- start -----
  const noScript = document.getElementById('no-script');
  if (noScript) noScript.remove();
  form.hidden = false;
  setAudience(new URLSearchParams(location.search).get('audience'), false);
  setMode(state.mode);
  greet();
  updateCounter();
  setBusy(false);
}
