// Tests for the homepage content and structure. The pages are static HTML, so these read the files.
import { test, describe } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';

const read = (f) => readFileSync(new URL(`../${f}`, import.meta.url), 'utf8');
const index = read('index.html');
const markup = index.replace(/<!--[\s\S]*?-->/g, ''); // without comments

/** The inner HTML of the element with this id (up to the matching close tag, assuming no nesting of the same tag). */
function byId(html, id, tag) {
  const start = html.search(new RegExp(`<${tag}[^>]* id="${id}"`));
  assert.notEqual(start, -1, `no <${tag} id="${id}">`);
  const end = html.indexOf(`</${tag}>`, start);
  return html.slice(start, end);
}

// The rule list agreed for the site (brief section 4, with R8/R9 settled and R6 corrected in docs/SOURCES_AUDIT.md).
const RULES = {
  R1: { title: 'Plan before prompting.', sources: ['S4'] },
  R2: { title: 'You are responsible for AI output.', sources: ['S1', 'S3'] },
  R3: { title: 'Use small steps and version control.', sources: ['S4', 'S5', 'S6'] },
  R4: { title: 'Write tests first. AI must not weaken them.', sources: ['S4'] },
  R5: { title: 'Run and verify results yourself.', sources: ['S4', 'S8'] },
  R6: { title: 'Check that packages and citations exist.', sources: ['S9', 'S10', 'S3'] },
  R7: { title: 'Check code security. Give the least access.', sources: ['S12', 'S7', 'S11'] },
  R8: { title: 'Protect private data.', sources: ['S2', 'S3', 'S12'] },
  R9: { title: 'Keep a human in charge of decisions.', sources: ['S1', 'S3'] },
  R10: { title: 'Disclose AI use. Keep it reproducible.', sources: ['S3', 'S5', 'S13'] },
  R11: { title: 'Use AI to learn, not only to delegate.', sources: ['S3', 'S14', 'S15'] },
};

describe('rules', () => {
  test('there are exactly 11 rules, R1 to R11, in order', () => {
    const ids = [...byId(index, 'rules', 'section').matchAll(/<details class="item" id="(R\d+)">/g)].map((m) => m[1]);
    assert.deepEqual(ids, Object.keys(RULES));
  });

  for (const [id, { title, sources }] of Object.entries(RULES)) {
    test(`${id}: title, why, do this, an example, and its sources`, () => {
      const rule = byId(index, id, 'details');
      assert.ok(rule.includes(`<span class="item-title">${title}</span>`), `${id} title`);
      assert.match(rule, /<h4>Why<\/h4>/);
      assert.match(rule, /<h4>Do this<\/h4>/);
      assert.match(rule, /<h4>Research example \(illustrative\)<\/h4>/);
      const row = rule.slice(rule.lastIndexOf('<div class="tag-row">'));
      const cited = [...row.matchAll(/href="#(S\d+)"/g)].map((m) => m[1]);
      assert.deepEqual(cited, sources, `${id} sources`);
    });
  }

  test('our own advice is labelled', () => {
    assert.match(byId(index, 'R9', 'details'), /<span class="tag tag-own">Our advice<\/span> This rule is our own/);
    assert.match(byId(index, 'R4', 'details'), /<span class="tag tag-own">Our advice<\/span> Tell the AI it may not change or delete tests/);
  });
});

describe('risks', () => {
  const RISKS = ['risk-insecure', 'risk-confidence', 'risk-packages', 'risk-injection', 'risk-leaks', 'risk-habits', 'risk-speed', 'risk-learning', 'risk-facts'];
  test('nine risks, each with evidence, limits and linked rules', () => {
    const ids = [...byId(index, 'risks', 'section').matchAll(/<details class="item" id="(risk-[a-z]+)">/g)].map((m) => m[1]);
    assert.deepEqual(ids, RISKS);
    for (const id of RISKS) {
      const r = byId(index, id, 'details');
      assert.match(r, /<h4>Evidence<\/h4>/, id);
      assert.match(r, /<h4>Limits/, id);
      assert.match(r, /<span class="label">Rules<\/span>(<a class="tag tag-rule" href="#R\d+">R\d+<\/a>)+/, id);
    }
  });
});

describe('sources', () => {
  const list = byId(index, 'sources', 'section');
  test('16 sources, S1 to S16, each with an https link and a "Used in" note', () => {
    const items = [...list.matchAll(/<li id="(S\d+)">([\s\S]*?)<\/li>/g)];
    assert.deepEqual(items.map((m) => m[1]), Array.from({ length: 16 }, (_, i) => `S${i + 1}`));
    for (const [, id, body] of items) {
      assert.match(body, /<a href="https:\/\/[^"]+">/, id);
      assert.match(body, /<span class="used">Used in /, id);
    }
  });

  test('every source is cited somewhere outside the sources list, and every citation has a source', () => {
    const outside = index.replace(list, '');
    const cited = new Set([...outside.matchAll(/href="#(S\d+)"/g)].map((m) => m[1]));
    for (let i = 1; i <= 16; i += 1) assert.ok(cited.has(`S${i}`), `S${i} is never cited`);
    for (const s of cited) assert.match(list, new RegExp(`<li id="${s}">`), `${s} is cited but not listed`);
  });

  test('says the sources do not endorse us', () => {
    assert.match(list, /These organizations and authors do not endorse Evolve AI\./);
  });

  test('every source in the list is in the audit file, with its link', () => {
    const audit = read('docs/SOURCES_AUDIT.md');
    for (const m of list.matchAll(/<li id="(S\d+)">[\s\S]*?<a href="(https:\/\/[^"]+)">/g)) {
      assert.match(audit, new RegExp(`### ${m[1]}\\. `), `${m[1]} section in audit`);
      assert.ok(audit.includes(m[2].replace(/&amp;/g, '&')), `${m[1]} link ${m[2]} in audit`);
    }
  });
});

describe('page structure', () => {
  test('sections in the agreed order', () => {
    const order = ['paths', 'best-practices', 'rules', 'guidelines', 'risks', 'adopt', 'sources', 'chat'];
    const at = order.map((id) => index.indexOf(`id="${id}"`));
    for (const [i, pos] of at.entries()) assert.ok(pos > 0, `#${order[i]} exists`);
    assert.deepEqual([...at].sort((a, b) => a - b), at);
  });

  test('old links still land: #how and #why in the best-practices section, #chat on the closing call to action', () => {
    const bp = byId(index, 'best-practices', 'section');
    assert.match(bp, /id="how"/);
    assert.match(bp, /id="why"/);
    assert.match(byId(index, 'chat', 'section'), /<a class="btn btn-primary" href="chat.html">/);
  });

  test('header: logo, four section links, and the primary button to chat.html', () => {
    const header = index.slice(index.indexOf('<header class="site-header">'), index.indexOf('</header>'));
    const links = [...header.matchAll(/<a href="#(\w+)" data-section="\1"[^>]*>([^<]+)<\/a>/g)].map((m) => m[2]);
    assert.deepEqual(links, ['Rules', 'Guidelines', 'Risks', 'Sources']);
    assert.match(header, /<a class="btn btn-primary header-cta" href="chat.html">See the rules in action<\/a>/);
  });

  test('hero: mission, headline principle, primary and secondary buttons', () => {
    assert.match(index, /<h1 id="hero-title">Teaching scientists, programmers, researchers and students to use AI for research coding, effectively and safely\.<\/h1>/);
    assert.match(index, /The easier code is to produce, the more rigor matters\./);
    assert.match(index, /Even simple research software benefits from software engineering best practices\./);
    assert.match(index, /<a class="btn btn-secondary" href="#rules">Read the rules<\/a>/);
  });

  test('four audience paths, each linking to the chat with its audience preselected', () => {
    const paths = byId(index, 'paths', 'section');
    const aud = [...paths.matchAll(/href="chat\.html\?audience=(\w+)"/g)].map((m) => m[1]);
    assert.deepEqual(aud, ['scientist', 'student', 'engineer', 'educator']);
  });

  test('every in-page link points at an element that exists', () => {
    const ids = new Set([...markup.matchAll(/\sid="([^"]+)"/g)].map((m) => m[1]));
    const missing = [...markup.matchAll(/href="#([^"]+)"/g)].map((m) => m[1]).filter((id) => !ids.has(id));
    assert.deepEqual(missing, []);
  });

  test('ids are unique', () => {
    const ids = [...markup.matchAll(/\sid="([^"]+)"/g)].map((m) => m[1]);
    assert.deepEqual(ids.filter((id, i) => ids.indexOf(id) !== i), []);
  });

  test('footer: sources, repository, last reviewed date and feedback link', () => {
    const footer = index.slice(index.indexOf('<footer'));
    assert.match(footer, /href="index.html#sources"/);
    assert.match(footer, /href="https:\/\/github.com\/AIBestPractices\/Evolve-AI"/);
    assert.match(footer, /Last reviewed: <time datetime="\d{4}-\d{2}-\d{2}">/);
    assert.match(footer, /href="https:\/\/github.com\/AIBestPractices\/Evolve-AI\/issues"/);
  });

  test('the checklist has 10 items with unique keys', () => {
    const keys = [...index.matchAll(/<input type="checkbox" data-key="([a-z]+)">/g)].map((m) => m[1]);
    assert.equal(keys.length, 10);
    assert.equal(new Set(keys).size, 10);
  });

  test('the downloadable rules file exists and covers R1 to R11', () => {
    assert.match(index, /<a class="btn btn-primary" href="downloads\/AI_CODING_RULES.md" download>/);
    const md = read('downloads/AI_CODING_RULES.md');
    for (let i = 1; i <= 11; i += 1) assert.match(md, new RegExp(`\\(R${i}\\)`), `R${i}`);
    assert.match(md, /AGENTS.md/);
    assert.match(md, /AGENTS\.md/);
  });
});

describe('safety and hygiene', () => {
  test('the Content-Security-Policy allows only this site, Google Fonts and no inline code', () => {
    assert.match(index, /<meta http-equiv="Content-Security-Policy" content="default-src 'self'; script-src 'self'; style-src 'self' https:\/\/fonts.googleapis.com; font-src https:\/\/fonts.gstatic.com; img-src 'self' data:; connect-src 'self'; object-src 'none'; base-uri 'self'; form-action 'self'">/);
  });

  test('no inline style attributes or inline scripts (the policy would block them)', () => {
    assert.doesNotMatch(index, /\sstyle="/);
    assert.doesNotMatch(index, /<script>(?!<\/script>)/);
    for (const m of index.matchAll(/<script\b([^>]*)>/g)) assert.match(m[1], /src="/);
  });

  test('every local file the page links to exists', () => {
    const refs = [...index.matchAll(/(?:href|src)="([^"#:?]+)(?:[?#][^"]*)?"/g)].map((m) => m[1]).filter((r) => !r.startsWith('//'));
    const missing = refs.filter((r) => !existsSync(new URL(`../${r}`, import.meta.url)));
    assert.deepEqual(missing, []);
  });

  test('no fill-in placeholders or old names', () => {
    for (const f of ['index.html', '404.html', 'chat.html', 'chat-ui.js', 'render.js', 'site.js', 'downloads/AI_CODING_RULES.md', 'docs/SOURCES_AUDIT.md', 'docs/CHAT_GUIDE.md', 'docs/CONTENT_GUIDE.md', 'README.md', 'LICENSE']) {
      const text = read(f);
      assert.doesNotMatch(text, /\[(?:YOUR|ADD|TODO|TBD|INSERT)[^\]]*\]/i, f);
      assert.doesNotMatch(text, /\bTODO\b|\bTBD\b|lorem ipsum/i, f);
      // The old username may appear only as the Cloudflare subdomain in the Worker's address, until
      // that subdomain is renamed (README "Rename the chatbot server address").
      assert.doesNotMatch(text.replace(/evolve-ai-chat\.[a-z0-9-]+\.workers\.dev/g, ''), /salhemamalik/i, f);
    }
  });

  test('site.js and theme.js avoid syntax that older phones and browsers cannot parse', () => {
    const rules = [
      [/\(\?<[=!]/, 'regex lookbehind'], [/\?\.[\w[(]/, 'optional chaining'], [/\?\?=?/, 'nullish coalescing'],
      [/\.at\(/, '.at()'], [/\breplaceAll\(/, 'replaceAll'], [/\bObject\.hasOwn\(/, 'Object.hasOwn'], [/\bstructuredClone\(/, 'structuredClone'],
    ];
    for (const f of ['site.js', 'theme.js']) {
      const code = read(f).split('\n').map((l) => l.replace(/^\s*\/\/.*$/, '').replace(/\s\/\/ .*$/, '')).join('\n');
      for (const [re, what] of rules) assert.doesNotMatch(code, re, `${f} uses ${what}`);
    }
  });
});

describe('docs', () => {
  test('the README, guides and license exist and link to each other', () => {
    const readme = read('README.md');
    for (const f of ['docs/CHAT_GUIDE.md', 'docs/CONTENT_GUIDE.md', 'docs/SOURCES_AUDIT.md', 'LICENSE', 'TESTING.md']) {
      assert.ok(existsSync(new URL(`../${f}`, import.meta.url)), f);
      assert.ok(readme.includes(f.replace('docs/', '')), `README links ${f}`);
    }
    assert.match(read('LICENSE'), /MIT License/);
    assert.match(read('LICENSE'), /CC BY 4\.0/);
  });

  test('the README has no angle-bracket fill-ins and covers deploy, rollback and renaming', () => {
    const readme = read('README.md');
    assert.doesNotMatch(readme, /<(?:your|subdomain|merge|worker)[^>]*>/i);
    for (const h of ['## Deploy', '### Roll back', '## Rename the chatbot server address', '## Cost', '## License']) assert.ok(readme.includes(h), h);
  });

  test('old names are gone from the README and guides', () => {
    for (const f of ['README.md', 'docs/CHAT_GUIDE.md', 'docs/CONTENT_GUIDE.md']) {
      const text = read(f).replace(/think-first-ai/g, ''); // the old Worker's name, kept in the steps that retire it
      assert.doesNotMatch(text, /verve|think[ -]first|robot/i, f);
    }
  });
});
