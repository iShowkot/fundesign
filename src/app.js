(() => {
  const EMBEDDED = /*EMBEDDED*/null;
  const SHAME = [
    "“Will send tonight.” (Which night?)", "Piggy is looking at you.", "Says the bank app is down.",
    "Suddenly very busy.", "Left the group chat? Brave.", "“Isn’t it next week?”", "Last seen: 3 days ago.",
    "Wallet is in another jacket.", "Promised. Twice.", "Piggy remembers everything."
  ];
  const $ = id => document.getElementById(id);
  const hash = s => [...s].reduce((a, c) => (a * 31 + c.charCodeAt(0)) >>> 0, 7);
  const fix = n => Math.round(n * 100) / 100;
  function el(tag, cls, text) { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; }

  function sanitize(d) {
    const n = v => (isFinite(+v) && +v >= 0) ? +v : 0;
    return {
      currency: String(d.currency || '৳').slice(0, 4), due: n(d.due), spent: n(d.spent), updated: d.updated ? String(d.updated) : '',
      members: (Array.isArray(d.members) ? d.members : []).map(m => ({ name: String(m.name || '?').slice(0, 40), paid: n(m.paid) }))
    };
  }
  let S = sanitize(EMBEDDED || { members: [] });
  const money = n => S.currency + fix(n).toLocaleString('en-US');

  // ---- floating bits ----
  const EMOJI = { hearts: '💖', zzz: '💤', steam: '💢', stars: '💫', sparkle: '✨', sweat: '💦' };
  function floatBit(text, cls = '', where) {
    const f = el('span', 'float ' + cls, text);
    f.style.left = (where ? where.x : 30 + Math.random() * 40) + '%'; f.style.top = (where ? where.y : 24 + Math.random() * 30) + '%';
    f.style.setProperty('--dx', (Math.random() * 60 - 30) + 'px');
    f.addEventListener('animationend', () => f.remove()); $('stage').append(f);
  }
  function onFx(kind) { if (kind === 'grr') return floatBit('grrr…', '', { x: 40 + Math.random() * 20, y: 55 }); floatBit(EMOJI[kind] || '✨'); }
  function onSay(text) { const b = $('bubble'); b.textContent = text; b.classList.remove('pop'); void b.offsetWidth; b.classList.add('pop'); }

  let pig;
  try { pig = PigLib.createPig($('canvasHost'), { onSay, onFx, currency: S.currency }); }
  catch (err) {
    $('canvasHost').append(el('div', 'fallback', '🐷')); onSay('Oink.');
    pig = { update() {}, setCurrency() {}, react(d) { onSay(d > 0 ? 'Nom nom nom.' : 'Hey! That was MINE!'); } };
  }
  window.piggy = pig;

  // ---- confetti ----
  const cv = $('confetti'), cx = cv.getContext('2d'); let parts = [], running = false;
  function fit() { cv.width = innerWidth; cv.height = innerHeight; } fit(); addEventListener('resize', fit);
  function confetti() {
    const cols = ['#ffc21a', '#ff6fb1', '#5ad1ff', '#3ddc84', '#ffffff', '#b58cff'];
    for (let i = 0; i < 160; i++) parts.push({ x: innerWidth / 2 + (Math.random() - .5) * 120, y: innerHeight * .4, vx: (Math.random() - .5) * 14, vy: -Math.random() * 15 - 4, r: Math.random() * 6.3, w: 6 + Math.random() * 8, c: cols[i % cols.length], vr: (Math.random() - .5) * .4 });
    if (!running) { running = true; requestAnimationFrame(tick); }
  }
  function tick() {
    cx.clearRect(0, 0, cv.width, cv.height);
    parts.forEach(p => { p.vy += .35; p.x += p.vx; p.y += p.vy; p.vx *= .99; p.r += p.vr; cx.save(); cx.translate(p.x, p.y); cx.rotate(p.r); cx.fillStyle = p.c; cx.fillRect(-p.w / 2, -p.w / 4, p.w, p.w / 2); cx.restore(); });
    parts = parts.filter(p => p.y < cv.height + 30);
    if (parts.length) requestAnimationFrame(tick); else { running = false; cx.clearRect(0, 0, cv.width, cv.height); }
  }

  // ---- render ----
  let shown = 0, raf, prevAvail = null, prevRatio = 0, lastKey = '';
  function countTo(t) {
    cancelAnimationFrame(raf); const from = shown, t0 = performance.now();
    const step = now => { const p = Math.min(1, (now - t0) / 700); shown = from + (t - from) * (1 - Math.pow(1 - p, 3)); $('amount').textContent = money(shown); if (p < 1) raf = requestAnimationFrame(step); else shown = t; };
    raf = requestAnimationFrame(step);
  }
  function avatar(name) {
    const h = hash(name) % 360, a = el('div', 'av', (name.trim()[0] || '?').toUpperCase());
    a.style.background = `linear-gradient(180deg,hsl(${h},85%,68%),hsl(${(h + 30) % 360},80%,52%))`; return a;
  }
  function render() {
    const total = S.members.reduce((a, m) => a + m.paid, 0);
    const available = Math.max(0, total - S.spent), target = S.due * S.members.length;
    const ratio = target > 0 ? Math.min(available / target, 1) : 0;

    countTo(available);
    $('goal').textContent = '/ ' + money(target);
    $('meter').style.width = (ratio * 100) + '%';
    const paidN = S.members.filter(m => m.paid >= S.due).length;
    $('meta').textContent = `${paidN} of ${S.members.length} paid` + (S.spent ? ` · ${money(S.spent)} spent` : '');
    $('level').classList.toggle('show', target > 0 && available >= target);
    $('foot').textContent = S.updated ? `Last updated ${S.updated}` : '';

    const paid = $('paidList'), owing = $('owingList'); paid.replaceChildren(); owing.replaceChildren();
    const owingNames = [];
    S.members.forEach(m => {
      const owes = Math.max(0, S.due - m.paid);
      const card = el('div', 'card' + (owes > 0 ? ' miss' : ''));
      card.append(avatar(m.name), el('div', 'nm', m.name));
      if (owes <= 0) { card.append(el('div', 'am', money(m.paid)), el('div', 'quip', ' '), el('div', 'badge ok', '✓')); paid.append(card); }
      else {
        owingNames.push(m.name);
        card.append(el('div', 'am', (m.paid > 0 ? 'owes ' : 'owes ') + money(owes)), el('div', 'quip', m.paid > 0 ? `Gave ${money(m.paid)}. Rest pls.` : SHAME[hash(m.name) % SHAME.length]), el('div', 'badge no', '!'));
        owing.append(card);
      }
    });
    if (!paid.children.length) paid.append(el('div', 'empty', S.members.length ? 'Nobody yet. Piggy is shook.' : '—'));
    if (!owing.children.length) owing.append(el('div', 'empty', 'Nobody. Suspiciously perfect. ⭐'));

    pig.setCurrency(S.currency);
    pig.update({ ratio, available, members: S.members.length, owing: owingNames, due: S.due, target, currency: S.currency, fmt: money });
    if (prevAvail !== null && Math.abs(available - prevAvail) > 1e-6) {
      const delta = available - prevAvail, full = delta > 0 && prevRatio < 1 && ratio >= 1;
      pig.react(delta, { full });
      floatBit((delta > 0 ? '+' : '−') + money(Math.abs(delta)), (delta > 0 ? 'good' : 'bad') + ' big', { x: 38 + Math.random() * 12, y: 34 });
      if (full) setTimeout(confetti, 700);
    } else if (prevAvail === null && target > 0 && available >= target) setTimeout(confetti, 1200);
    prevAvail = available; prevRatio = ratio;
  }

  // ---- data: live from data.json, with the embedded copy as a fallback ----
  async function refresh(first) {
    try {
      const r = await fetch('data.json?t=' + Date.now(), { cache: 'no-store' });
      if (!r.ok) throw 0;
      const next = sanitize(await r.json()), key = JSON.stringify(next);
      if (key !== lastKey) { lastKey = key; S = next; render(); }
    } catch (e) { if (first) { lastKey = JSON.stringify(S); render(); } }
  }
  $('month').textContent = 'Design team piggy · ' + new Date().toLocaleString('en-US', { month: 'long', year: 'numeric' });
  refresh(true);
  setInterval(refresh, 45000);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) refresh(); });
})();
