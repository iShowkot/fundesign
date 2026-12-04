(() => {
  const EMBEDDED = /*EMBEDDED*/null;
  const $ = id => document.getElementById(id);
  const fix = n => Math.round(n * 100) / 100;
  const NS = 'http://www.w3.org/2000/svg';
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
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const anim = (node, kf, o) => reduce ? null : node.animate(kf, o);

  // ---- the pig ----
  const pig = $('pig'), coinPos = $('coinPos'), coin = $('coin'), coinSpin = $('coinSpin'), svg = document.querySelector('svg');
  [coinSpin, $('tail'), ...document.querySelectorAll('.eye')].forEach(n => { n.style.transformBox = 'fill-box'; n.style.transformOrigin = 'center'; });
  $('tail').style.transformOrigin = '0% 100%';
  let idleCoin = anim(coinPos, [{ transform: 'translateY(0)' }, { transform: 'translateY(-9px)' }], { duration: 1800, iterations: Infinity, direction: 'alternate', easing: 'ease-in-out' });
  anim($('tail'), [{ transform: 'rotate(-6deg)' }, { transform: 'rotate(7deg)' }], { duration: 1400, iterations: Infinity, direction: 'alternate', easing: 'ease-in-out' });
  anim($('shadow'), [{ transform: 'scaleX(1)' }, { transform: 'scaleX(1.03)' }], { duration: 2600, iterations: Infinity, direction: 'alternate', easing: 'ease-in-out' });
  $('shadow').style.transformBox = 'fill-box'; $('shadow').style.transformOrigin = 'center';

  (function blink() { anim($('eyes'), [{ transform: 'scaleY(1)' }, { transform: 'scaleY(.1)' }, { transform: 'scaleY(1)' }], { duration: 160 }); setTimeout(blink, 2600 + Math.random() * 3400); })();
  $('eyes').style.transformBox = 'fill-box'; $('eyes').style.transformOrigin = 'center';
  addEventListener('pointermove', e => {
    const r = svg.getBoundingClientRect(), cx = r.left + r.width * .3, cy = r.top + r.height * .6;
    const dx = Math.max(-1, Math.min(1, (e.clientX - cx) / 400)), dy = Math.max(-1, Math.min(1, (e.clientY - cy) / 400));
    $('eyes').style.translate = `${dx * 5}px ${dy * 4}px`;
  });

  const squash = (big = 1) => anim(pig, [{ transform: 'scale(1,1)' }, { transform: `scale(${1 + .05 * big},${1 - .06 * big})` }, { transform: `scale(${1 - .025 * big},${1 + .035 * big})` }, { transform: 'scale(1,1)' }], { duration: 560, easing: 'ease-out' });
  const shake = () => anim(pig, [{ transform: 'rotate(0)' }, { transform: 'rotate(-2.5deg)' }, { transform: 'rotate(2.5deg)' }, { transform: 'rotate(-1.5deg)' }, { transform: 'rotate(0)' }], { duration: 480 });

  function feedCoin() {
    if (reduce) return squash();
    idleCoin && idleCoin.cancel();
    coinSpin.animate([{ transform: 'scaleX(1)' }, { transform: 'scaleX(-1)' }, { transform: 'scaleX(1)' }, { transform: 'scaleX(-1)' }], { duration: 700 });
    coinPos.animate([{ transform: 'translateY(0)' }, { transform: 'translateY(215px)' }], { duration: 700, easing: 'cubic-bezier(.5,0,1,.65)', fill: 'forwards' }).onfinish = () => {
      squash(1.2);
      const back = coinPos.animate([{ transform: 'translateY(-36px)', opacity: 0 }, { transform: 'translateY(0)', opacity: 1 }], { duration: 600, easing: 'ease-out' });
      back.onfinish = () => { idleCoin = coinPos.animate([{ transform: 'translateY(0)' }, { transform: 'translateY(-9px)' }], { duration: 1800, iterations: Infinity, direction: 'alternate', easing: 'ease-in-out' }); };
      coinPos.getAnimations().forEach(a => { if (a !== back && a.effect.getTiming().fill === 'forwards') a.cancel(); });
    };
  }
  function spitCoin() {
    shake();
    if (reduce) return;
    const g = document.createElementNS(NS, 'g'), inner = coin.cloneNode(true);
    inner.removeAttribute('id'); g.append(inner); svg.append(g);
    g.animate([{ transform: 'translate(0,150px)', opacity: 1 }, { transform: 'translate(70px,-30px)', opacity: 1, offset: .45 }, { transform: 'translate(190px,120px)', opacity: 0 }], { duration: 1000, easing: 'ease-out' }).onfinish = () => g.remove();
  }
  function floatBit(text, cls) {
    const f = el('span', 'float ' + cls, text); f.addEventListener('animationend', () => f.remove()); $('stage').append(f);
  }

  // ---- quips ----
  let owingNames = [], ratio = 0, sayT;
  function say(t) { const s = $('say'); clearTimeout(sayT); s.textContent = t; }
  function mood() {
    if (ratio >= 1) return 'Full. Please do not shake.';
    if (ratio === 0) return 'Empty. Just echoes in here.';
    if (ratio < .5) return 'Peckish.';
    return 'Getting chubby.';
  }
  function idleLine() {
    if (owingNames.length && Math.random() < .6) { const n = owingNames[Math.floor(Math.random() * owingNames.length)]; return [`${n}, the pig is looking at you.`, `Still waiting on ${n}.`, `${n}? Hello?`][Math.floor(Math.random() * 3)]; }
    return mood();
  }
  const POKES = ['Oink.', 'Hey!', 'Tickles.', 'Is that a coin?', 'Not the snout.', 'Feed me instead.'];
  pig.addEventListener('click', () => { squash(.9); say(POKES[Math.floor(Math.random() * POKES.length)]); sayT = setTimeout(() => say(mood()), 2200); });
  setInterval(() => { if (!document.hidden) say(idleLine()); }, 9000);

  // ---- render ----
  let shown = 0, raf, prevAvail = null, lastKey = '';
  function countTo(t) {
    cancelAnimationFrame(raf); const from = shown, t0 = performance.now();
    const step = now => { const p = Math.min(1, (now - t0) / 700); shown = from + (t - from) * (1 - Math.pow(1 - p, 3)); $('amount').textContent = money(shown); if (p < 1) raf = requestAnimationFrame(step); else shown = t; };
    raf = requestAnimationFrame(step);
  }
  const hash = x => [...x].reduce((a, c) => (a * 31 + c.charCodeAt(0)) >>> 0, 7);
  const PRAISE = ['Certified legend.', 'The pig’s favorite.', 'Paid before the reminder.', 'Gold star. Frame it.', 'Reliable. Rare. Respect.', 'Hero of the fund.', 'Never late. Suspicious.'];
  const NOPAY = ['Not a single coin. Bold.', 'Says it’s “in progress.”', 'The pig is writing this down.', 'Wallet is in another jacket.', 'Last seen avoiding the group chat.', '“Will send tonight.” Which night?', 'Piggy remembers everything.'];
  const PARTIAL = n => [`Gave ${n}. The pig wanted all of it.`, `${n} is a start. Not an ending.`, `Halfway hero. Finish the job.`];
  function row(cls, name, amt, quip, icon) {
    const r = el('div', 'row ' + cls), n = el('div', 'n'), t = el('div');
    t.append(el('div', 'nm', name), el('div', 'q', quip)); n.append(el('span', 'ic', icon), t);
    r.append(n, el('span', 'a', amt)); return r;
  }
  function render() {
    const total = S.members.reduce((a, m) => a + m.paid, 0);
    const available = Math.max(0, total - S.spent), target = S.due * S.members.length;
    ratio = target > 0 ? Math.min(available / target, 1) : 0;

    countTo(available);
    $('goal').textContent = 'of ' + money(target);
    $('meter').style.width = (ratio * 100) + '%';
    $('level').style.transition = 'transform 1.4s cubic-bezier(.2,.8,.2,1)';
    $('level').style.transform = `translateY(${640 - ratio * 385}px)`;
    const paidN = S.members.filter(m => m.paid >= S.due).length;
    $('meta').textContent = `${paidN} of ${S.members.length} paid` + (S.spent ? ` · ${money(S.spent)} spent` : '');
    $('foot').textContent = S.updated ? `Last updated ${S.updated}` : '';

    const paid = $('paidList'), owing = $('owingList'); paid.replaceChildren(); owing.replaceChildren(); owingNames = [];
    S.members.forEach(m => {
      const owes = Math.max(0, S.due - m.paid);
      if (owes <= 0) paid.append(row('', m.name, money(m.paid), PRAISE[hash(m.name) % PRAISE.length], '🏅'));
      else { owingNames.push(m.name); owing.append(row('owe', m.name, money(owes), m.paid > 0 ? PARTIAL(money(m.paid))[hash(m.name) % 3] : NOPAY[hash(m.name) % NOPAY.length], '🐌')); }
    });
    if (!paid.children.length) paid.append(el('div', 'empty', 'Nobody yet. The pig is shook.'));
    if (!owing.children.length) owing.append(el('div', 'empty', 'Nobody. Suspiciously perfect.'));

    if (prevAvail !== null && Math.abs(available - prevAvail) > 1e-6) {
      const delta = available - prevAvail;
      floatBit((delta > 0 ? '+' : '−') + money(Math.abs(delta)), delta > 0 ? 'good' : 'bad');
      if (delta > 0) { feedCoin(); say('Nom.'); } else { spitCoin(); say('Hey, that was mine.'); }
      sayT = setTimeout(() => say(mood()), 3000);
    } else if (prevAvail === null) say(mood());
    prevAvail = available;
  }

  // ---- data: live from data.json, embedded copy as fallback ----
  async function refresh(first) {
    try {
      const r = await fetch('data.json?t=' + Date.now(), { cache: 'no-store' });
      if (!r.ok) throw 0;
      const next = sanitize(await r.json()), key = JSON.stringify(next);
      if (key !== lastKey) { lastKey = key; S = next; render(); }
    } catch (e) { if (first) { lastKey = JSON.stringify(S); render(); } }
  }
  $('month').textContent = new Date().toLocaleString('en-US', { month: 'long', year: 'numeric' });
  refresh(true);
  setInterval(refresh, 45000);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) refresh(); });
  window.piggy = { feed: feedCoin, spit: spitCoin };
})();
