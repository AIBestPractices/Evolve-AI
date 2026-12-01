// render.js: turns the coach's markdown into page elements, safely.
// parseMarkdown() is a pure function (tested in Node) that returns plain data; toDom() builds elements
// with createElement and textContent only. Nothing from the model is ever inserted as HTML, and links
// are shown as text (a model can invent URLs, so they are not made clickable).
//
// Supported: fenced code blocks (``` with an optional language), headings (# to ####), bullet and
// numbered lists, paragraphs (single newlines become line breaks), and inline `code`, **bold**, *italic*
// (not __bold__ or _italic_, so underscores in names survive).
// An unclosed code fence (while a reply is still streaming) runs to the end of the text.

const FENCE = /^\s*```\s*([\w+#.-]*)\s*$/;
const HEADING = /^(#{1,4})\s+(.*)$/;
const BULLET = /^\s*[-*+]\s+(.*)$/;
const NUMBERED = /^\s*(\d{1,3})[.)]\s+(.*)$/;

/** Inline markdown to [{type: 'text'|'code'|'strong'|'em', text}]. */
export function parseInline(text) {
  const out = [];
  // Underscores are left alone: in code-heavy answers they are part of names like __init__ or my_var.
  const re = /`([^`]+)`|\*\*([^*]+)\*\*|\*([^*\s][^*]*?)\*/g;
  let last = 0;
  let m;
  while ((m = re.exec(text)) !== null) {
    if (m.index > last) out.push({ type: 'text', text: text.slice(last, m.index) });
    if (m[1] !== undefined) out.push({ type: 'code', text: m[1] });
    else if (m[2] !== undefined) out.push({ type: 'strong', text: m[2] });
    else out.push({ type: 'em', text: m[3] });
    last = re.lastIndex;
  }
  if (last < text.length) out.push({ type: 'text', text: text.slice(last) });
  return out;
}

/** Markdown to blocks: {type: 'p'|'h'|'ul'|'ol'|'code', ...}. */
export function parseMarkdown(source) {
  const lines = String(source || '').replace(/\r\n?/g, '\n').split('\n');
  const blocks = [];
  let para = [];
  let list = null;
  const flushPara = () => {
    if (para.length) blocks.push({ type: 'p', lines: para.map(parseInline) });
    para = [];
  };
  const flushList = () => {
    if (list) blocks.push(list);
    list = null;
  };
  for (let i = 0; i < lines.length; i += 1) {
    const line = lines[i];
    const fence = line.match(FENCE);
    if (fence) {
      flushPara();
      flushList();
      const code = [];
      let closed = false;
      for (i += 1; i < lines.length; i += 1) {
        if (FENCE.test(lines[i]) && lines[i].trim() === '```') { closed = true; break; }
        code.push(lines[i]);
      }
      blocks.push({ type: 'code', lang: fence[1] || '', text: code.join('\n'), closed });
      continue;
    }
    if (!line.trim()) { flushPara(); flushList(); continue; }
    const h = line.match(HEADING);
    if (h) { flushPara(); flushList(); blocks.push({ type: 'h', level: h[1].length, inline: parseInline(h[2].trim()) }); continue; }
    const b = line.match(BULLET);
    const n = b ? null : line.match(NUMBERED);
    if (b || n) {
      flushPara();
      const type = b ? 'ul' : 'ol';
      if (!list || list.type !== type) {
        flushList();
        list = { type, items: [] };
        if (n) list.start = Number(n[1]);
      }
      list.items.push(parseInline(b ? b[1] : n[2]));
      continue;
    }
    if (list && /^\s{2,}\S/.test(line)) {
      // An indented continuation of the last list item.
      list.items[list.items.length - 1].push({ type: 'text', text: ` ${line.trim()}` });
      continue;
    }
    flushList();
    para.push(line);
  }
  flushPara();
  flushList();
  return blocks;
}

function appendInline(doc, parent, inline) {
  for (const part of inline) {
    if (part.type === 'text') { parent.appendChild(doc.createTextNode(part.text)); continue; }
    const tag = part.type === 'code' ? 'code' : part.type === 'strong' ? 'strong' : 'em';
    const el = doc.createElement(tag);
    el.textContent = part.text;
    parent.appendChild(el);
  }
}

/** Builds the blocks into a DocumentFragment using only createElement, createTextNode and textContent. */
export function toDom(blocks, doc) {
  const frag = doc.createDocumentFragment();
  for (const block of blocks) {
    if (block.type === 'code') {
      const pre = doc.createElement('pre');
      const code = doc.createElement('code');
      if (/^[\w+#.-]{1,20}$/.test(block.lang)) code.setAttribute('data-lang', block.lang);
      code.textContent = block.text;
      pre.appendChild(code);
      frag.appendChild(pre);
    } else if (block.type === 'h') {
      const el = doc.createElement(block.level <= 2 ? 'h3' : 'h4');
      appendInline(doc, el, block.inline);
      frag.appendChild(el);
    } else if (block.type === 'ul' || block.type === 'ol') {
      const el = doc.createElement(block.type);
      if (block.type === 'ol' && block.start && block.start !== 1) el.setAttribute('start', String(block.start));
      for (const item of block.items) {
        const li = doc.createElement('li');
        appendInline(doc, li, item);
        el.appendChild(li);
      }
      frag.appendChild(el);
    } else {
      const p = doc.createElement('p');
      block.lines.forEach((inline, i) => {
        if (i) p.appendChild(doc.createElement('br'));
        appendInline(doc, p, inline);
      });
      frag.appendChild(p);
    }
  }
  return frag;
}
