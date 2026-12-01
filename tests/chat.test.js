// Tests for the chat page: the safe markdown renderer (render.js), the chat client's pure helpers
// (chat-ui.js), and the structure of chat.html.
import { test, describe } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { parseMarkdown, parseInline, toDom } from '../render.js';
import { takeEvents, messageForStatus, RULE_TITLES, EXAMPLES, AUDIENCES } from '../chat-ui.js';
import { WORKER_URL } from '../config.js';

const read = (f) => readFileSync(new URL(`../${f}`, import.meta.url), 'utf8');
const chat = read('chat.html');
const index = read('index.html');

/** A tiny stand-in for `document` that records how nodes are built and renders them back to text. */
function fakeDocument() {
  const node = (tag) => ({
    tag, children: [], attrs: {}, text: '',
    appendChild(c) { this.children.push(c); return c; },
    setAttribute(k, v) { this.attrs[k] = v; },
    set textContent(v) { this.text = String(v); },
    get textContent() { return this.text + this.children.map((c) => c.textContent).join(''); },
  });
  return {
    createElement: node,
    createTextNode: (t) => ({ tag: '#text', children: [], text: String(t), get textContent() { return this.text; } }),
    createDocumentFragment: () => node('#fragment'),
  };
}
const tags = (n) => [n.tag, ...n.children.flatMap(tags)];

describe('render.js: markdown to safe elements', () => {
  test('paragraphs, headings, lists and code blocks', () => {
    const blocks = parseMarkdown('## Assumptions\n- one\n- two\n\nText line\nnext line\n\n```python\nx = 1\n```\n\n1. first\n2. second');
    assert.deepEqual(blocks.map((b) => b.type), ['h', 'ul', 'p', 'code', 'ol']);
    assert.equal(blocks[0].level, 2);
    assert.equal(blocks[1].items.length, 2);
    assert.equal(blocks[2].lines.length, 2);
    assert.deepEqual([blocks[3].lang, blocks[3].text, blocks[3].closed], ['python', 'x = 1', true]);
  });

  test('an unclosed code fence (still streaming) runs to the end', () => {
    const [b] = parseMarkdown('```js\nconst a = 1;\nconst b');
    assert.deepEqual([b.type, b.text, b.closed], ['code', 'const a = 1;\nconst b', false]);
  });

  test('inline code, bold and italic; underscores in names are left alone', () => {
    assert.deepEqual(parseInline('Use `pytest` and **always** *check*.').map((p) => p.type), ['text', 'code', 'text', 'strong', 'text', 'em', 'text']);
    assert.deepEqual(parseInline('call __init__ and my_var_name'), [{ type: 'text', text: 'call __init__ and my_var_name' }]);
  });

  test('HTML and script in model output stay text: no element other than the safe set is ever created', () => {
    const src = '<script>alert(1)</script>\n<img src=x onerror=alert(1)>\n[click](javascript:alert(1))\n```html\n<b>hi</b>\n```';
    const frag = toDom(parseMarkdown(src), fakeDocument());
    const used = new Set(tags(frag));
    for (const t of used) assert.ok(['#fragment', '#text', 'p', 'br', 'pre', 'code', 'h3', 'h4', 'ul', 'ol', 'li', 'strong', 'em'].includes(t), t);
    assert.match(frag.textContent, /<script>alert\(1\)<\/script>/);
    assert.match(frag.textContent, /\[click\]\(javascript:alert\(1\)\)/);
  });

  test('a code block\'s language is only kept when it is a plain word', () => {
    const doc = fakeDocument();
    const ok = toDom(parseMarkdown('```python\nx\n```'), doc).children[0].children[0];
    assert.equal(ok.attrs['data-lang'], 'python');
    assert.deepEqual(parseMarkdown('```py"><x\nx\n```')[0].type, 'p', 'a fence with odd characters is not a fence');
  });

  test('render.js and chat-ui.js never insert HTML strings', () => {
    for (const f of ['render.js', 'chat-ui.js']) {
      const code = read(f);
      assert.doesNotMatch(code, /\.innerHTML\s*=|outerHTML|insertAdjacentHTML|document\.write|new Function|eval\(/, f);
    }
  });
});

describe('chat-ui.js helpers', () => {
  test('takeEvents splits complete Server-Sent Events and keeps the unfinished rest', () => {
    const buf = 'event: meta\ndata: {"model":"fast","route":"concept"}\n\nevent: delta\ndata: {"text":"Hi"}\n\nevent: del';
    const { events, rest } = takeEvents(buf);
    assert.deepEqual(events, [{ ev: 'meta', data: { model: 'fast', route: 'concept' } }, { ev: 'delta', data: { text: 'Hi' } }]);
    assert.equal(rest, 'event: del');
    assert.deepEqual(takeEvents('event: x\ndata: not json\n\n').events, []);
  });

  test('every limit and error status has a plain message', () => {
    assert.match(messageForStatus(429, { reason: 'daily' }).text, /today's limit/);
    assert.match(messageForStatus(429, { reason: 'site_daily' }).text, /site has reached today's limit/);
    assert.match(messageForStatus(429, { reason: 'minute' }).text, /quickly/);
    assert.equal(messageForStatus(503, { reason: 'limits' }).reason, 'unavailable');
    assert.equal(messageForStatus(404, null).reason, 'unavailable');
    assert.equal(messageForStatus(400, { error: 'Each message must be 2000 characters or fewer.' }).text, 'Each message must be 2000 characters or fewer.');
  });

  test('rule titles match the homepage', () => {
    for (const [id, title] of Object.entries(RULE_TITLES)) {
      assert.match(index, new RegExp(`<details class="item" id="${id}">[\\s\\S]*?<span class="item-title">${title.replace(/[.]/g, '\\.')}</span>`), id);
    }
    assert.equal(Object.keys(RULE_TITLES).length, 11);
  });

  test('three example prompts for each audience, and the page offers the same audiences', () => {
    assert.deepEqual(Object.keys(EXAMPLES), AUDIENCES);
    for (const a of AUDIENCES) assert.equal(EXAMPLES[a].length, 3, a);
    const radios = [...chat.matchAll(/<input type="radio" name="audience" value="(\w+)"/g)].map((m) => m[1]);
    assert.deepEqual(radios, AUDIENCES);
    const worker = read('worker/chat.js');
    assert.match(worker, new RegExp(`AUDIENCES = \\[${AUDIENCES.map((a) => `'${a}'`).join(', ')}\\]`));
  });
});

describe('chat.html', () => {
  test('the Content-Security-Policy lets the page talk only to itself and the Worker in config.js', () => {
    const csp = chat.match(/<meta http-equiv="Content-Security-Policy" content="([^"]+)">/)[1];
    assert.match(csp, /script-src 'self';/);
    assert.match(csp, new RegExp(`connect-src 'self' ${new URL(WORKER_URL).origin.replace(/\./g, '\\.')} http://localhost:8787;`));
    assert.doesNotMatch(chat, /\sstyle="/);
    for (const m of chat.matchAll(/<script\b([^>]*)>/g)) assert.match(m[1], /src="/);
  });

  test('config.js points at the evolve-ai-chat Worker over https', () => {
    assert.match(WORKER_URL, /^https:\/\/evolve-ai-chat\.[a-z0-9-]+\.workers\.dev$/);
  });

  test('same header as the homepage: logo, section links to the homepage, primary button marked current', () => {
    const header = chat.slice(chat.indexOf('<header class="site-header">'), chat.indexOf('</header>'));
    const links = [...header.matchAll(/<a href="index\.html#(\w+)"[^>]*>([^<]+)<\/a>/g)].map((m) => `${m[1]}:${m[2]}`);
    assert.deepEqual(links, ['rules:Rules', 'guidelines:Guidelines', 'risks:Risks', 'sources:Sources']);
    assert.match(header, /<a class="btn btn-primary header-cta" href="chat.html" aria-current="page">See the rules in action<\/a>/);
    assert.match(header, /aria-label="Evolve AI home"/);
  });

  test('warns that AI can be wrong and not to share private data', () => {
    assert.match(chat, /<strong>AI can be wrong\.<\/strong>/);
    assert.match(chat, /don't share private data/);
  });

  test('works as a page without JavaScript: a note explains the chat needs it and the form starts hidden', () => {
    assert.match(chat, /<div class="msg msg-note" id="no-script">[\s\S]*needs JavaScript/);
    assert.match(chat, /<form class="chat-form" id="chat-form" autocomplete="off" hidden>/);
  });

  test('message box: 2000-character limit, a label, Stop, Send and Clear', () => {
    assert.match(chat, /<label for="chat-input" class="sr-only">Your message<\/label>/);
    assert.match(chat, /<textarea id="chat-input"[^>]*maxlength="2000"/);
    for (const id of ['stop-btn', 'send-btn', 'clear-btn']) assert.match(chat, new RegExp(`id="${id}"`));
  });

  test('footer matches the homepage: sources, repository, review date, feedback', () => {
    const footer = chat.slice(chat.indexOf('<footer'));
    assert.match(footer, /href="index.html#sources"/);
    assert.match(footer, /href="https:\/\/github.com\/AIBestPractices\/Evolve-AI"/);
    assert.match(footer, /Last reviewed: <time datetime="\d{4}-\d{2}-\d{2}">/);
    assert.match(footer, /href="https:\/\/github.com\/AIBestPractices\/Evolve-AI\/issues"/);
  });

  test('no old names', () => {
    assert.doesNotMatch(chat, /verve|think[ -]first|robot/i);
  });
});
