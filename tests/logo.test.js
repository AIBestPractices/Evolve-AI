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

describe('static logo (navbar and 404 page)', () => {
  for (const [name, html] of [['index.html', index], ['404.html', notFound]]) {
    test(`${name}: the logo is a link named "Verve AI home" with hidden inner art`, () => {
      const a = element(html, /<a class="verve-logo[^"]*"/, 'a');
      assert.match(a, /aria-label="Verve AI home"/);
      assert.match(a, /<svg class="verve-logo__mark" viewBox="-140 -80 280 160" aria-hidden="true" focusable="false">/);
      assert.match(a, /d="M-22 -65 L-126 0 L-22 65"/);
      assert.match(a, /d="M22 -65 L126 0 L22 65"/);
      assert.match(a, /<span class="verve-logo__word" aria-hidden="true">verve<span class="verve-logo__ai">AI<\/span><\/span>/);
    });
  }

  test('the navbar logo sits in the header and uses the dark-surface colours', () => {
    const header = element(index, /<header class="site-header">/, 'header');
    assert.match(header, /<a class="verve-logo verve-on-dark" href="#top" aria-label="Verve AI home">/);
  });
});

describe('animated hero logo', () => {
  const svg = element(index, /<svg class="verve-anim/, 'svg');

  test('is an image named "Verve AI" in the hero, above the headline', () => {
    assert.match(svg, /role="img" aria-label="Verve AI"/);
    assert.match(svg, /viewBox="-200 -96 400 260"/);
    const hero = index.indexOf('<div class="hero-copy">');
    assert.ok(hero !== -1 && hero < index.indexOf(svg) && index.indexOf(svg) < index.indexOf('<h1'));
  });

  test('plays variant a on load (data-variant="a", data-static="false")', () => {
    assert.match(svg, /data-variant="a"/);
    assert.match(svg, /data-static="false"/);
  });

  test('has both V shapes, the ring and the wordmark', () => {
    assert.equal(svg.match(/<path class="verve-v" d="M-65 -52 L0 52 L65 -52"\/>/g).length, 2);
    assert.match(svg, /<g class="verve-l">/);
    assert.match(svg, /<g class="verve-r">/);
    assert.match(svg, /<circle class="verve-ring" cx="0" cy="0" r="110"\/>/);
    assert.match(svg, /verve<tspan class="verve-ai" dx="14">AI<\/tspan>/);
  });

  test('appears only once, on the landing page', () => {
    assert.equal(index.match(/class="verve-anim/g).length, 1);
    assert.doesNotMatch(notFound, /verve-anim/);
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

  test('data-static="true" and reduced motion switch the animation off', () => {
    assert.match(css, /\.verve-anim\[data-static="true"\] \* \{ animation: none !important; \}/);
    assert.match(css, /@media \(prefers-reduced-motion: reduce\) \{\s*\.verve-anim \* \{ animation: none !important; \}/);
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
