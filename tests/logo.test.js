// Tests for the Verve AI logo and brand name in the pages. The site is plain HTML (no components),
// so these read the files and check the markup the brand spec asks for.
import { test, describe } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const read = (f) => readFileSync(new URL(`../${f}`, import.meta.url), 'utf8');
const index = read('index.html');
const notFound = read('404.html');
const css = read('verve-logo.css');

/** Returns the first element whose opening tag matches `re`, up to its closing tag. */
function element(html, re, tag) {
  const start = html.search(re);
  assert.notEqual(start, -1, `no element matching ${re}`);
  const end = html.indexOf(`</${tag}>`, start);
  return html.slice(start, end + tag.length + 3);
}

describe('header logo (animated) and 404 page logo (static)', () => {
  const headerLogo = element(index, /<a class="verve-logo[^"]*"/, 'a');
  const notFoundLogo = element(notFound, /<a class="verve-logo[^"]*"/, 'a');

  for (const [name, a] of [['index.html header', headerLogo], ['404.html', notFoundLogo]]) {
    test(`${name}: the logo is a link named "Verve AI home" with hidden inner art and the wordmark`, () => {
      assert.match(a, /aria-label="Verve AI home"/);
      assert.match(a, /<svg class="verve-logo__mark" viewBox="-140 -80 280 160" aria-hidden="true" focusable="false">/);
      assert.match(a, /<span class="verve-logo__word" aria-hidden="true">verve<span class="verve-logo__ai">AI<\/span><\/span>/);
    });
  }

  test('the header logo sits in the header, uses the dark-surface colours and is the animated version', () => {
    assert.ok(element(index, /<header class="site-header">/, 'header').includes(headerLogo));
    assert.match(headerLogo, /<a class="verve-logo verve-logo--anim verve-on-dark" href="#top" aria-label="Verve AI home">/);
  });

  test('the header logo has both V shapes and the ring, which form the finished "<>" at rest', () => {
    assert.equal(headerLogo.match(/<path class="verve-v" d="M-65 -52 L0 52 L65 -52"\/>/g).length, 2);
    assert.match(headerLogo, /<g class="verve-l">/);
    assert.match(headerLogo, /<g class="verve-r">/);
    assert.match(headerLogo, /<circle class="verve-ring" cx="0" cy="0" r="110"\/>/);
  });

  test('the 404 page logo is the static "<>" (no animation)', () => {
    assert.match(notFoundLogo, /d="M-22 -65 L-126 0 L-22 65"/);
    assert.match(notFoundLogo, /d="M22 -65 L126 0 L22 65"/);
    assert.doesNotMatch(notFound, /verve-logo--anim|verve-anim/);
  });

  test('the animated logo is only in the header: none in the hero', () => {
    assert.equal(index.match(/verve-logo--anim/g).length, 1);
    assert.doesNotMatch(index, /class="verve-anim/);
    assert.doesNotMatch(element(index, /<section class="hero wrap"/, 'section'), /verve-logo|verve-word|verve-l"/);
  });
});

describe('the Verve AI mark replaces the robot drawings', () => {
  for (const cls of ['hero-mark', 'chat-icon']) {
    test(`${cls} is the "<>" mark, hidden from screen readers`, () => {
      const svg = element(index, new RegExp(`<svg class="${cls} verve-on-dark"`), 'svg');
      assert.match(svg, /viewBox="-140 -80 280 160" aria-hidden="true" focusable="false"/);
      assert.match(svg, /<path class="verve-v verve-v--lt" d="M-22 -65 L-126 0 L-22 65"\/>/);
      assert.match(svg, /<path class="verve-v verve-v--gt" d="M22 -65 L126 0 L22 65"\/>/);
    });
  }

  test('no robot drawing is left on any page', () => {
    for (const html of [index, notFound]) {
      assert.doesNotMatch(html, /id="robot|href="#robot|hero-robot|viewBox="0 0 64 72"|viewBox="0 0 48 44"/);
    }
    assert.doesNotMatch(read('assets/favicon.svg'), /#A89888|#D6CBBE/); // the robot's taupe eyes and antenna
  });
});

describe('logo styles', () => {
  test('default palette tokens are exact', () => {
    for (const [k, v] of Object.entries({
      'verve-lt': '#1F5FD1', 'verve-gt': '#1D2F4A', 'verve-word': '#1D2F4A', 'verve-ai': '#1F5FD1',
      'verve-tile': '#1D2F4A', 'verve-tile-lt': '#C5E3FF', 'verve-tile-gt': '#BDEEEA',
      'verve-word-dark': '#F3F9FF', 'verve-ai-dark': '#C5E3FF',
    })) assert.match(css, new RegExp(`--${k}: ${v};`), k);
  });

  test('reduced motion switches the header animation off (and data-static="true" the hero one)', () => {
    assert.match(css, /\.verve-anim\[data-static="true"\] \* \{ animation: none !important; \}/);
    assert.match(css, /@media \(prefers-reduced-motion: reduce\) \{\s*\.verve-anim \*, \.verve-logo--anim, \.verve-logo--anim \* \{ animation: none !important; \}/);
  });

  test('the header logo replays "Slide and turn" on a 6.4s loop (2.9s animation + 3.5s hold)', () => {
    for (const [sel, name] of [[':is\\(\\.verve-l, \\.verve-r\\)', 'verve-loop-v'], ['\\.verve-mark', 'verve-loop-pop'],
      ['\\.verve-ring', 'verve-loop-ring'], ['\\.verve-logo__word', 'verve-loop-word']]) {
      assert.match(css, new RegExp(`\\.verve-logo--anim ${sel} \\{[^}]*animation: ${name} 6\\.4s infinite both; \\}`), name);
    }
    // The finished logo holds from the end of the animation (wordmark in at 44.53%) to the end of the cycle.
    assert.match(css, /@keyframes verve-loop-v \{[\s\S]*?31\.5%, 100% \{ transform: translate\(var\(--fx\), 0\) rotate\(var\(--rot\)\); opacity: 1; \}/);
    assert.match(css, /@keyframes verve-loop-word \{[\s\S]*?44\.53%, 100% \{ opacity: 1;/);
  });

  test('only the header logo loops; the hero lockup animations still play once', () => {
    assert.equal(css.match(/infinite/g).length, 4);
    assert.match(css, /\.verve-anim\[data-variant="a"\] :is\(\.verve-l, \.verve-r\) \{ animation: verve-ka 2\.4s both; \}/);
  });

  test('each variant has its own animation', () => {
    for (const v of ['a', 'b', 'c']) assert.match(css, new RegExp(`\\.verve-anim\\[data-variant="${v}"\\]`));
    for (const k of ['verve-ka', 'verve-kb', 'verve-kc']) assert.match(css, new RegExp(`@keyframes ${k} `));
  });

  test('the resting state is the finished "<>" logo', () => {
    assert.match(css, /\.verve-l, \.verve-r \{ transform: translate\(var\(--fx\), 0\) rotate\(var\(--rot\)\); \}/);
  });

  test('the pages load the logo styles and the Sora font', () => {
    assert.match(index, /<link rel="stylesheet" href="verve-logo.css">/);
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
    for (const f of ['assets/verve-ai-logo.png', 'assets/verve-ai-logo-dark.png']) assert.ok(pngSize(f)[0] >= 900, f);
  });

  test('favicon.ico holds 16, 32 and 48 pixel images', () => {
    const ico = file('assets/favicon.ico');
    assert.equal(ico.readUInt16LE(2), 1);
    assert.deepEqual([0, 1, 2].map((i) => ico[6 + 16 * i]), [16, 32, 48]);
  });

  test('share tags point at the live share image', () => {
    const og = 'https://aibestpractices.github.io/Verve-AI/assets/og-image.png';
    assert.match(index, new RegExp(`<meta property="og:image" content="${og}">`));
    assert.match(index, new RegExp(`<meta name="twitter:image" content="${og}">`));
    assert.match(index, /<meta property="og:site_name" content="Verve AI">/);
    assert.match(index, /<meta name="twitter:card" content="summary_large_image">/);
  });

  test('the manifest names Verve AI and its icons exist', () => {
    const m = JSON.parse(read('site.webmanifest'));
    assert.equal(m.name, 'Verve AI');
    assert.equal(m.short_name, 'Verve AI');
    assert.equal(m.theme_color, '#1D2F4A');
    assert.equal(m.background_color, '#F3F9FF');
    assert.equal(m.icons.filter((i) => i.purpose === 'maskable').length, 1);
    for (const i of m.icons) assert.ok(file(i.src).length > 0, i.src);
  });

  test('favicon.svg is the Verve AI tile, not the old robot', () => {
    const fav = read('assets/favicon.svg');
    assert.match(fav, /fill="#1D2F4A"/);
    assert.match(fav, /stroke="#C5E3FF"/);
    assert.match(fav, /stroke="#BDEEEA"/);
  });
});

describe('brand name', () => {
  test('page titles and description use Verve AI', () => {
    assert.match(index, /<title>Verve AI: an AI tutor that builds thinking<\/title>/);
    assert.match(index, /<meta name="description" content="Verve AI is /);
    assert.match(notFound, /<title>Page not found · Verve AI<\/title>/);
    assert.match(notFound, />Back to Verve AI<\/a>/);
  });

  test('"Think First" is no longer used as the brand on any page', () => {
    for (const html of [index, notFound]) assert.doesNotMatch(html, /Think First(?!-)/);
  });
});
