/**
 * Small plain builds of the two keyboard and focus briefs, with no design
 * system in them. Each works; `fault` breaks one thing a person needs.
 * Everything the checks may look at is a role, a name or a text.
 */

const page = (title, body, script) => `<!doctype html><html lang="en"><head><meta charset="utf-8"><title>${title}</title><style>
  body { margin: 0; font: 14px sans-serif; } li { height: 40px; } [data-kind=grip] { cursor: grab; } .talk { height: 260px; overflow: auto; width: 320px; }
  .quiet { position: absolute; width: 1px; height: 1px; overflow: hidden; clip: rect(0 0 0 0); }
</style></head><body><nav><a href="#home">Home</a></nav><main>${body}</main><script>${script}</script></body></html>`;

/** `model` is how a row moves: `hold` (Space, arrow, Space), `arrows` (at once) or `buttons` (Move down). */
export const reorderPage = ({ fault = '', model = 'hold', lessons = '' } = {}) => page('Fractions module', `
  <h1>Fractions module</h1><h2 id="t">Lesson order</h2><ol aria-labelledby="t"></ol>
  <div class="quiet" role="status"></div><div id="note"></div>`, `
  const fault = ${JSON.stringify(fault)}, model = ${JSON.stringify(model)};
  const start = ['Halves and quarters', 'Comparing fractions', 'Equivalent fractions', 'Adding like fractions', 'Subtracting like fractions', 'Mixed numbers'];
  let order = fault === 'missing-lesson' ? start.slice(1) : [...start];
  let held = null, before = null, dragging = null;
  const list = document.querySelector('ol'), status = document.querySelector('[role=status]'), note = document.querySelector('#note');
  const say = (text) => { status.textContent = text; };
  const move = (name, to) => { const next = order.filter((n) => n !== name); next.splice(to, 0, name); order = next; };
  const focusOn = (name, kind) => list.querySelector('[data-of="' + name + '"][data-kind=' + kind + ']')?.focus();
  const button = (name, kind, label, text) => '<button data-of="' + name + '" data-kind="' + kind + '" aria-label="' + label + '"' + (fault === 'out-of-reach' && kind === 'grip' ? ' tabindex="-1"' : '') + '>' + text + '</button>';
  const draw = () => {
    list.innerHTML = order.map((name) => '<li data-row="' + name + '">'
      + (model === 'buttons' ? button(name, 'down', 'Move ' + name + ' down', 'v') : button(name, 'grip', 'Reorder ' + name, '::'))
      + '<span>' + name + '</span> <span>25 min</span>' + button(name, 'remove', 'Remove ' + name, 'x') + '</li>').join('');
  };
  const moved = (name) => { if (fault !== 'silent-move') say(name + ' moved to position ' + (order.indexOf(name) + 1)); };
  const shift = (name, by, kind) => {
    const to = order.indexOf(name) + by;
    if (to < 0 || to >= order.length) return;
    move(name, to); draw();
    if (fault !== 'move-drops-focus') focusOn(name, kind);
    moved(name);
  };
  list.addEventListener('keydown', (event) => {
    const { of: name, kind } = event.target.dataset;
    if (kind !== 'grip' || fault === 'no-keys') return;
    const by = { ArrowDown: 1, ArrowUp: -1 }[event.key];
    if (by && (model === 'arrows' || held === name)) { event.preventDefault(); shift(name, by, 'grip'); }
    else if (model === 'hold' && event.key === ' ') {
      event.preventDefault();
      if (held) { held = null; moved(name); } else { held = name; before = [...order]; say(name + ' picked up'); }
    } else if (held && event.key === 'Escape') {
      held = null;
      if (fault !== 'escape-keeps') { order = before; draw(); focusOn(name, 'grip'); }
      say(fault === 'silent-cancel' ? '' : 'Move canceled');
    }
  });
  list.addEventListener('click', (event) => {
    const { of: name, kind } = event.target.dataset;
    if (kind === 'down') shift(name, 1, 'down');
    if (kind !== 'remove' || fault === 'remove-does-nothing') return;
    const at = order.indexOf(name);
    order = order.filter((n) => n !== name); draw();
    if (fault !== 'remove-drops-focus') focusOn(order[Math.min(at, order.length - 1)], 'remove');
    if (fault === 'silent-remove') note.innerHTML = '<button>Undo</button>';
    else { note.innerHTML = '<p>' + name + ' removed</p><button>Undo</button>'; say(name + ' removed'); }
    note.querySelector('button').onclick = () => { move(name, fault === 'undo-at-end' ? order.length : at); draw(); note.innerHTML = ''; };
  });
  list.addEventListener('pointerdown', (event) => { if (event.target.dataset.kind === 'grip' && fault !== 'no-drag') dragging = event.target.dataset.of; });
  addEventListener('pointerup', (event) => {
    const over = document.elementFromPoint(event.clientX, event.clientY)?.closest('li')?.dataset.row;
    if (dragging && over && over !== dragging) { move(dragging, order.indexOf(over)); draw(); }
    dragging = null;
  });
  // A busy machine draws the list some time after the page loads.
  if (${JSON.stringify(lessons)} === 'late') setTimeout(draw, 1000);
  else draw();
`);

/**
 * A chat whose reply arrives word by word, `REPLY_MS` in all: long enough that
 * a stalled machine still scrolls up while the reply is arriving.
 */
export const REPLY_MS = 2500;
export const chatPage = ({ fault = '', wheel = '' } = {}) => page('Session with Maya R.', `
  <h1>Session with Maya R.</h1><button id="ask">Ask the assistant</button><p>Maya worked on two-step equations.</p>
  <section aria-label="Assistant" hidden><button id="close">Close</button><div class="talk" aria-live="off"></div>
  <button id="latest" hidden>Jump to latest</button><textarea aria-label="Message"></textarea><div class="quiet" role="status"></div></section>`, `
  const fault = ${JSON.stringify(fault)};
  const reply = 'Maya slowed down whenever a negative coefficient appeared so open with one worked example and then let her try two problems alone before any word problems and keep the goal at five in a row';
  const $ = (at) => document.querySelector(at);
  const ask = $('#ask'), panel = $('section'), talk = $('.talk'), box = $('textarea'), status = $('[role=status]'), latest = $('#latest');
  if (fault !== 'no-log-role') talk.setAttribute('role', 'log');
  if (fault === 'no-scroller') talk.style.cssText = 'height: auto; overflow: visible';
  if (fault === 'word-by-word') talk.setAttribute('aria-live', 'polite');
  const add = (text) => { const p = document.createElement('p'); p.textContent = text; talk.append(p); return p; };
  ['What did Maya work on?', 'Two-step equations, mostly with positive numbers.', 'Did she meet her goal?'].forEach(add);
  const near = () => talk.scrollHeight - talk.scrollTop - talk.clientHeight <= 30;
  const toEnd = () => { talk.scrollTop = talk.scrollHeight; };
  let following = true;
  talk.addEventListener('scroll', () => { following = near(); latest.hidden = following || fault === 'no-jump'; });
  // A busy machine moves the page some time after the wheel turns.
  if (${JSON.stringify(wheel)} === 'late') talk.addEventListener('wheel', (event) => { event.preventDefault(); setTimeout(() => talk.scrollBy(0, event.deltaY), 700); }, { passive: false });
  latest.onclick = () => { if (fault !== 'jump-does-nothing') toEnd(); };
  const follow = () => { if (fault === 'never-follows') return; if (following || fault === 'drags-the-reader') toEnd(); };
  const close = () => { panel.hidden = true; if (fault !== 'close-drops-focus') ask.focus(); };
  ask.onclick = () => { panel.hidden = false; toEnd(); if (fault !== 'opens-without-focus') box.focus(); };
  $('#close').onclick = close;
  panel.addEventListener('keydown', (event) => { if (event.key === 'Escape' && fault !== 'escape-does-nothing') close(); });
  box.addEventListener('keydown', (event) => {
    if (event.key !== 'Enter') return;
    event.preventDefault();
    add(box.value); box.value = ''; following = true; if (fault !== 'never-follows') toEnd();
    const line = add(''), words = reply.split(' ');
    let shown = 0;
    const timer = setInterval(() => {
      shown += 1; line.textContent = words.slice(0, shown).join(' '); follow();
      if (shown < words.length) return;
      clearInterval(timer);
      if (fault !== 'silent-reply' && fault !== 'word-by-word') status.textContent = reply;
      setTimeout(() => { status.textContent = ''; }, 300);
    }, ${REPLY_MS} / words.length);
  });
`);
