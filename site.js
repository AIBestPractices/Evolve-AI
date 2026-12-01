// site.js: small enhancements shared by index.html and chat.html. The pages are complete without it.
//  - the old #chat link goes to chat.html
//  - a link to a rule, risk or source opens its <details> and scrolls it into view below the header
//  - the header highlights the homepage section being read
//  - the light/dark toggle
//  - the pre-merge checklist is saved in this browser
//  - printing opens every <details>

const root = document.documentElement;

// ----- The chatbot moved to its own page: old links to #chat go there. -----
function chatRedirect() {
  if (location.hash === '#chat' && document.body.dataset.page === 'home') {
    location.replace('chat.html');
    return true;
  }
  return false;
}

// ----- Keep the scroll offset equal to the real header height (it wraps on phones). -----
const header = document.querySelector('.site-header');
if (header && 'ResizeObserver' in window) {
  const headerSize = new ResizeObserver(() => root.style.setProperty('--hdr', `${Math.ceil(header.getBoundingClientRect().height)}px`));
  headerSize.observe(header);
}

// ----- Open the <details> a link points to (or the one it sits in), then show it below the header. -----
function openTarget(scroll) {
  const id = decodeURIComponent(location.hash.slice(1));
  if (!id) return;
  const target = document.getElementById(id);
  if (!target) return;
  let el = target;
  let opened = false;
  while (el) {
    if (el.tagName === 'DETAILS' && !el.open) { el.open = true; opened = true; }
    el = el.parentElement;
  }
  if (opened || scroll) {
    // Opening changes the layout, so scroll after it has been applied.
    requestAnimationFrame(() => target.scrollIntoView({ block: 'start' }));
  }
}

window.addEventListener('hashchange', () => { if (!chatRedirect()) openTarget(true); });

// ----- Theme toggles: one in the header (wider screens), one in the footer. Hidden without JavaScript. -----
const toggles = Array.prototype.slice.call(document.querySelectorAll('.theme-toggle'));
function currentTheme() {
  const set = root.getAttribute('data-theme');
  if (set) return set;
  return matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
}
function labelToggles() {
  const next = currentTheme() === 'dark' ? 'light' : 'dark';
  toggles.forEach((t) => {
    t.setAttribute('aria-label', `Switch to ${next} mode`);
    t.title = `Switch to ${next} mode`;
    const text = t.querySelector('.toggle-text');
    if (text) text.textContent = `${next === 'dark' ? 'Dark' : 'Light'} mode`;
  });
}
toggles.forEach((t) => {
  t.hidden = false;
  t.addEventListener('click', () => {
    const next = currentTheme() === 'dark' ? 'light' : 'dark';
    root.setAttribute('data-theme', next);
    try { localStorage.setItem('evolve-theme', next); } catch (e) { /* not saved; still switches */ }
    labelToggles();
  });
});
labelToggles();

// ----- Highlight the homepage section being read. -----
const navLinks = Array.prototype.slice.call(document.querySelectorAll('.nav-list a[data-section]'));
if (document.body.dataset.page === 'home' && navLinks.length) {
  const sections = navLinks.map((a) => document.getElementById(a.dataset.section)).filter(Boolean);
  let queued = false;
  // The section that contains the line just below the header is the one being read.
  const mark = () => {
    queued = false;
    const y = (parseInt(getComputedStyle(root).getPropertyValue('--hdr'), 10) || 80) + 24;
    let id = '';
    for (const s of sections) {
      const r = s.getBoundingClientRect();
      if (r.top <= y && r.bottom > y) id = s.id;
    }
    for (const a of navLinks) {
      if (a.dataset.section === id) a.setAttribute('aria-current', 'true');
      else a.removeAttribute('aria-current');
    }
  };
  window.addEventListener('scroll', () => { if (!queued) { queued = true; requestAnimationFrame(mark); } }, { passive: true });
  mark();
}

// ----- Pre-merge checklist, saved in this browser only. -----
const KEY = 'evolve-checklist-v1';
const boxes = Array.prototype.slice.call(document.querySelectorAll('.checklist input[type="checkbox"][data-key]'));
const progress = document.getElementById('checklist-progress');
const resetBtn = document.getElementById('checklist-reset');
function readSaved() {
  try {
    const raw = localStorage.getItem(KEY);
    const obj = raw ? JSON.parse(raw) : {};
    return obj && typeof obj === 'object' ? obj : {};
  } catch (e) {
    return {};
  }
}
function save() {
  const state = {};
  boxes.forEach((b) => { if (b.checked) state[b.dataset.key] = true; });
  try { localStorage.setItem(KEY, JSON.stringify(state)); } catch (e) { /* not saved; the page still works */ }
}
function showProgress() {
  if (!progress) return;
  const done = boxes.filter((b) => b.checked).length;
  progress.textContent = `${done} of ${boxes.length} done`;
}
if (boxes.length) {
  const saved = readSaved();
  boxes.forEach((b) => {
    b.checked = saved[b.dataset.key] === true;
    b.addEventListener('change', () => { save(); showProgress(); });
  });
  showProgress();
  if (resetBtn) {
    resetBtn.hidden = false;
    resetBtn.addEventListener('click', () => {
      boxes.forEach((b) => { b.checked = false; });
      save();
      showProgress();
    });
  }
}

// ----- Print everything, including closed <details>. -----
window.addEventListener('beforeprint', () => {
  document.querySelectorAll('details').forEach((d) => { d.open = true; });
});

if (!chatRedirect()) openTarget(false);
