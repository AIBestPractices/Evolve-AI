// Tests for the Evolve AI logo, icons and brand name in the pages. The site is plain HTML (no components),
// so these read the files and check the markup the brand spec asks for.
import { test, describe } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const read = (f) => readFileSync(new URL(`../${f}`, import.meta.url), 'utf8');
const index = read('index.html');
const notFound = read('404.html');
const css = read('evolve-logo.css');

/** Returns the first element whose opening tag matches `re`, up to its closing tag. */
function element(html, re, tag) {
  const start = html.search(re);
  assert.notEqual(start, -1, `no element matching ${re}`);
  const end = html.indexOf(`</${tag}>`, start);
  return html.slice(start, end + tag.length + 3);
}

describe('header logo (animated) and 404 page logo (static)', () => {
  const headerLogo = element(index, /<a class="evolve-logo evolve-logo--anim"/, 'a');
  const notFoundLogo = element(notFound, /<a class="evolve-logo"/, 'a');

  for (const [name, a] of [['header', headerLogo], ['404 page', notFoundLogo]]) {
    test(`${name}: the logo is a link named "Evolve AI home" with hidden inner art and the wordmark`, () => {
      assert.match(a, /aria-label="Evolve AI home"/);
      assert.match(a, /<svg class="evolve-logo__mark" viewBox="-140 -80 280 160" aria-hidden="true" focusable="false">/);
      assert.match(a, /<span class="evolve-logo__word" aria-hidden="true">evolve<span class="evolve-logo__ai">AI<\/span><\/span>/);
    });
  }

  test('the header logo links home and is marked as the current page on the homepage', () => {
    assert.match(headerLogo, /href="index.html" aria-label="Evolve AI home" aria-current="page"/);
  });

  test('the header logo has both V shapes and the ring, which form the finished "<>" at rest', () => {
    assert.equal(headerLogo.match(/<path class="evolve-v" d="M-65 -52 L0 52 L65 -52"\/>/g).length, 2);
    assert.match(headerLogo, /<g class="evolve-l">/);
    assert.match(headerLogo, /<g class="evolve-r">/);
    assert.match(headerLogo, /<circle class="evolve-ring" cx="0" cy="0" r="110"\/>/);
  });

  test('the 404 page logo is the static "<>" (no animation)', () => {
    assert.match(notFoundLogo, /<path class="evolve-v evolve-v--lt" d="M-22 -65 L-126 0 L-22 65"\/>/);
    assert.match(notFoundLogo, /<path class="evolve-v evolve-v--gt" d="M22 -65 L126 0 L22 65"\/>/);
    assert.doesNotMatch(notFound, /evolve-logo--anim/);
  });

  test('only the header logo is animated', () => {
    assert.equal(index.match(/evolve-logo--anim/g).length, 1);
  });
});

describe('logo styles (option A: indigo "<", teal ">")', () => {
  test('palette tokens are exact', () => {
    const tokens = {
      'evolve-lt': '#4338CA', 'evolve-gt': '#0F766E', 'evolve-word': '#1A1733', 'evolve-ai': '#4338CA',
      'evolve-tile': '#1E1B4B', 'evolve-lt-dark': '#A5B4FC', 'evolve-gt-dark': '#5EEAD4',
      'evolve-word-dark': '#EEEDFB', 'evolve-ai-dark': '#A5B4FC',
    };
    for (const [k, v] of Object.entries(tokens)) assert.match(css, new RegExp(`--${k}: ${v};`), k);
  });

  test('the logo switches to its dark colours with the dark theme, from the device or the toggle', () => {
    assert.match(css, /@media \(prefers-color-scheme: dark\) \{\s*:root:not\(\[data-theme="light"\]\) \{ --evolve-lt: var\(--evolve-lt-dark\)/);
    assert.match(css, /:root\[data-theme="dark"\] \{ --evolve-lt: var\(--evolve-lt-dark\)/);
  });

  test('reduced motion switches the header animation off', () => {
    assert.match(css, /@media \(prefers-reduced-motion: reduce\) \{\s*\.evolve-logo--anim, \.evolve-logo--anim \* \{ animation: none !important; \}/);
  });

  test('the header logo replays "Slide and turn" on a 6.4s loop (2.9s animation + 3.5s hold)', () => {
    for (const [sel, name] of [[':is\\(\\.evolve-l, \\.evolve-r\\)', 'evolve-loop-v'], ['\\.evolve-mark', 'evolve-loop-pop'],
      ['\\.evolve-ring', 'evolve-loop-ring'], ['\\.evolve-logo__word', 'evolve-loop-word']]) {
      assert.match(css, new RegExp(`\\.evolve-logo--anim ${sel} \\{[^}]*animation: ${name} 6\\.4s infinite both; \\}`), name);
    }
    assert.match(css, /@keyframes evolve-loop-v \{[\s\S]*?31\.5%, 100% \{ transform: translate\(var\(--fx\), 0\) rotate\(var\(--rot\)\); opacity: 1; \}/);
    assert.match(css, /@keyframes evolve-loop-word \{[\s\S]*?44\.53%, 100% \{ opacity: 1;/);
  });

  test('the resting state is the finished "<>" logo', () => {
    assert.match(css, /\.evolve-l, \.evolve-r \{ transform: translate\(var\(--fx\), 0\) rotate\(var\(--rot\)\); \}/);
  });

  test('the pages load the logo styles and the Sora font', () => {
    assert.match(index, /<link rel="stylesheet" href="evolve-logo.css">/);
    assert.match(index, /family=Sora:wght@600;700/);
    assert.match(notFound, /family=Sora:wght@600;700/);
  });
});

describe('icons, share image and manifest', () => {
  const file = (f) => readFileSync(new URL(`../${f}`, import.meta.url));
  /** Width and height from a PNG's IHDR chunk. */
  const pngSize = (f) => { const b = file(f); return [b.readUInt32BE(16), b.readUInt32BE(20)]; };

  test('every icon and share-image file the page links to exists, at a relative path', () => {
    const refs = [...index.matchAll(/<link rel="(?:icon|apple-touch-icon|manifest)" href="([^"]+)"/g)].map((m) => m[1]);
    assert.deepEqual(refs, ['assets/favicon.svg', 'assets/favicon.ico', 'assets/apple-touch-icon.png', 'site.webmanifest']);
    for (const r of refs) assert.ok(file(r).length > 0, r);
  });

  test('PNG exports have the sizes in the brand spec', () => {
    assert.deepEqual(pngSize('assets/apple-touch-icon.png'), [180, 180]);
    assert.deepEqual(pngSize('assets/icon-192.png'), [192, 192]);
    assert.deepEqual(pngSize('assets/icon-512.png'), [512, 512]);
    assert.deepEqual(pngSize('assets/icon-maskable-512.png'), [512, 512]);
    assert.deepEqual(pngSize('assets/og-image.png'), [1200, 630]);
    assert.ok(file('assets/og-image.png').length < 300 * 1024, 'og-image.png is under 300 KB');
    for (const f of ['assets/evolve-ai-logo.png', 'assets/evolve-ai-logo-dark.png']) assert.ok(pngSize(f)[0] >= 900, f);
  });

  test('favicon.ico holds 16, 32 and 48 pixel images', () => {
    const ico = file('assets/favicon.ico');
    assert.equal(ico.readUInt16LE(2), 1);
    assert.deepEqual([0, 1, 2].map((i) => ico[6 + 16 * i]), [16, 32, 48]);
  });

  test('share tags point at the live share image', () => {
    const og = 'https://aibestpractices.github.io/Evolve-AI/assets/og-image.png';
    assert.match(index, new RegExp(`<meta property="og:image" content="${og}">`));
    assert.match(index, new RegExp(`<meta name="twitter:image" content="${og}">`));
    assert.match(index, /<meta property="og:site_name" content="Evolve AI">/);
    assert.match(index, /<meta name="twitter:card" content="summary_large_image">/);
  });

  test('the manifest names Evolve AI, uses the option A colours, and its icons exist', () => {
    const m = JSON.parse(read('site.webmanifest'));
    assert.equal(m.name, 'Evolve AI');
    assert.equal(m.short_name, 'Evolve AI');
    assert.equal(m.theme_color, '#1E1B4B');
    assert.equal(m.background_color, '#F6F5FF');
    assert.equal(m.icons.filter((i) => i.purpose === 'maskable').length, 1);
    for (const i of m.icons) assert.ok(file(i.src).length > 0, i.src);
  });

  test('favicon.svg is the option A tile: deep indigo with periwinkle "<" and mint ">"', () => {
    const fav = read('assets/favicon.svg');
    assert.match(fav, /fill="#1E1B4B"/);
    assert.match(fav, /stroke="#A5B4FC"/);
    assert.match(fav, /stroke="#5EEAD4"/);
  });
});

describe('brand name', () => {
  test('page titles and description use Evolve AI', () => {
    assert.match(index, /<title>Evolve AI: best practices for AI-assisted research code<\/title>/);
    assert.match(index, /<meta name="description" content="Evolve AI teaches /);
    assert.match(notFound, /<title>Page not found · Evolve AI<\/title>/);
    assert.match(notFound, />Back to Evolve AI<\/a>/);
  });

  test('old names are gone from the pages: Verve, Think First', () => {
    for (const html of [index, notFound]) {
      assert.doesNotMatch(html, /verve/i);
      assert.doesNotMatch(html, /Think[ -]First/i);
    }
  });
});
