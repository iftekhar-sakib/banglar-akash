'use strict';
(() => {
  const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
  const canvas = $('#sky'), ctx = canvas.getContext('2d');
  const calm = matchMedia('(prefers-reduced-motion: reduce)');
  const store = {
    get(k) { try { return localStorage.getItem('akash.' + k); } catch { return null; } },
    set(k, v) { try { localStorage.setItem('akash.' + k, v); } catch { /* private window */ } }
  };
  const state = {
    lang: store.get('lang') === 'en' ? 'en' : 'bn',
    place: PLACES.find(p => p.en === store.get('place')) || PLACES[0],
    date: new Date(), live: true, playing: false, pointing: false, locked: false, selected: null, panel: null,
    view: { az: 135, alt: 24, fov: 72 },
    layers: { lines: true, names: true, milky: true, ground: true }
  };
  const T = (bn, en) => state.lang === 'bn' ? bn : en;
  const searchList = Guide.index();
  const phone = () => innerWidth <= 820;
  let homeFov = 0;
  let dirty = true, frame = null, flight = null, bodyCache = {}, birth = null, noticeTimer = 0;

  function el(tag, props = {}, ...children) {
    const e = Object.assign(document.createElement(tag), props);
    e.append(...children);
    return e;
  }

  // ---------- Drawing ----------
  function resize() {
    const ratio = Math.min(devicePixelRatio || 1, 2);
    canvas.width = Math.round(innerWidth * ratio);
    canvas.height = Math.round(innerHeight * ratio);
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    dirty = true;
  }
  function bodies() {
    const id = state.date.getTime() + state.place.en;
    if (bodyCache.id !== id) bodyCache = { id, list: Astro.bodies(state.date, state.place) };
    return bodyCache.list;
  }
  function render(now) {
    // Pointing at the sky by day still shows the stars that are up there.
    const reveal = state.pointing && state.live && bodies()[0].alt > -12;
    frame = Renderer.draw(ctx, innerWidth, innerHeight, {
      alwaysDark: reveal, night: reveal,
      view: state.view, date: state.date, place: state.place, lang: state.lang, bodies: bodies(),
      ...state.layers, selected: state.selected, clock: calm.matches ? 0 : now / 1000
    });
    if (following()) paintFinder();
  }
  let previous = 0, drawn = 0, ticked = 0;
  function loop(now) {
    const dt = Math.min(100, now - previous);
    previous = now;
    if (state.playing) { setDate(new Date(state.date.getTime() + dt * 600), true); }
    else if (state.live && now - ticked > 1000) { ticked = now; state.date = new Date(); dirty = true; showTime(); }
    if (following()) followPhone(dt);
    // Keep the chosen object in the middle as the real sky turns.
    if (state.locked && state.live && !flight && state.selected) { const p = aim(state.selected); if (p.alt > 2) { state.view.az = p.az; state.view.alt = p.alt; } }
    if (flight) {
      const t = calm.matches ? 1 : Math.min(1, (now - flight.start) / 1100), k = t * t * (3 - 2 * t);
      state.view.az = (flight.from.az + flight.turn * k + 360) % 360;
      state.view.alt = flight.from.alt + (flight.to.alt - flight.from.alt) * k;
      state.view.fov = flight.from.fov * (flight.to.fov / flight.from.fov) ** k;
      state.view.roll = flight.from.roll * (1 - k);
      state.view.cy = flight.from.cy + (flight.to.cy - flight.from.cy) * k;
      if (t === 1) flight = null;
      dirty = true;
    }
    if (dirty || (!calm.matches && now - drawn > 70)) { dirty = false; drawn = now; render(now); }
    requestAnimationFrame(loop);
  }

  // ---------- Time ----------
  // The slider runs from noon to noon, so that one night is in one piece.
  function noonBefore(date) {
    const p = Astro.localParts(new Date(date.getTime() - 12 * 3600000), state.place);
    return Astro.fromLocal(p.y, p.m, p.d, 12, 0, state.place);
  }
  function showTime() {
    $('#clock').textContent = Guide.clock(state.date, state.place, state.lang);
    $('#date').textContent = [Guide.dateText(state.date, state.place, state.lang), Guide.banglaDateText(state.date, state.place, state.lang)].filter(Boolean).join(T(' । ', ' | '));
    const slider = $('#slider');
    slider.value = Math.round((state.date - noonBefore(state.date)) / 60000);
    slider.setAttribute('aria-valuetext', $('#clock').textContent);
    const p = Astro.localParts(state.date, state.place);
    if (document.activeElement !== $('#pickDate')) $('#pickDate').value = `${p.y}-${String(p.m).padStart(2, '0')}-${String(p.d).padStart(2, '0')}`;
  }
  function setDate(date, keepPlaying) {
    state.date = date;
    state.live = false;
    if (!keepPlaying) setPlaying(false);
    dirty = true;
    showTime();
  }
  function setPlaying(on) {
    state.playing = on;
    $('#play').textContent = on ? T('থামাও', 'Pause') : T('চালাও', 'Play');
  }
  function notice(text) {
    clearTimeout(noticeTimer);
    $('#notice').textContent = text;
    $('#notice').hidden = false;
    noticeTimer = setTimeout(() => { $('#notice').hidden = true; }, 7000);
  }
  function goNow() {
    setPlaying(false);
    state.live = true;
    state.date = new Date();
    dirty = true;
    showTime();
  }
  // In daylight there are no stars to show, so open on tonight's sky instead.
  function openingView() {
    if (bodies()[0].alt > -6) openAtNight();
    // Face the best constellation or star that is up.
    const best = Guide.tonight(state.date, state.place).up.find(u => u.key[0] !== 'b' && u.alt < 70);
    if (best) state.view.az = best.az;
    if (innerWidth < innerHeight) Object.assign(state.view, { alt: 34, fov: 100 });
  }
  function openAtNight() {
    setDate(Astro.eveningOf(state.date, state.place).viewing);
    notice(T('এখন দিনের আলো, তাই রাত ৯টার আকাশ দেখাচ্ছি।', 'It is light outside now, so this is the sky at 9 pm.'));
  }

  // ---------- Looking around ----------
  const LOW = 2, limitView = v => { v.alt = Math.max(LOW, Math.min(90, v.alt)); v.fov = Math.max(12, Math.min(130, v.fov)); };
  // The part of the screen that is free. On a phone the panel covers the lower part.
  function freeArea() {
    const top = phone() && state.panel ? 62 : 0, bottom = phone() && state.panel ? $('#panel').getBoundingClientRect().top : innerHeight;
    return { middle: (top + bottom) / 2, height: bottom - top };
  }
  function flyTo(p, fov) {
    const from = { roll: 0, cy: innerHeight / 2, ...state.view }, to = { az: p.az, alt: p.alt, fov, cy: freeArea().middle };
    from.roll = Point.wrap(from.roll);
    limitView(to);
    flight = { from, to, start: performance.now(), turn: Point.wrap(to.az - from.az) };
  }
  // Where to look for an object: the middle of a constellation's lines, or the object itself.
  function aim(key) {
    if (key[0] !== 'c') return Guide.locate(key, state.date, state.place);
    const e = Renderer.extent(key.slice(1));
    return { ...Astro.toAltAz(Astro.apply(Astro.skyMatrix(state.date, state.place), e.v)), radius: e.radius };
  }
  // Choosing something stops all movement, brings it to the middle and zooms in.
  function select(key) {
    setPlaying(false);
    state.selected = key;
    state.locked = false;
    dirty = true;
    openPanel('info');
    const p = aim(key);
    if (p.alt < 0 && Guide.locate(key, state.date, state.place).alt < 0) return;
    if (!homeFov) homeFov = state.view.fov;
    const fov = p.radius ? Math.max(18, Math.min(110, innerHeight * p.radius / (0.42 * Math.min(innerWidth, freeArea().height)))) : key[0] === 'd' ? 18 : 26;
    flyTo(p, fov);
    state.locked = true;
  }

  // ---------- Pointing the phone at the sky ----------
  const sensor = { target: null, shown: null, turn: 0, compass: null, kind: '', found: false, timer: 0, lock: null };
  const following = () => state.pointing && !state.panel;
  const screenAngle = () => (screen.orientation ? screen.orientation.angle : window.orientation) || 0;
  function onSensor(e) {
    if (e.alpha === null || e.beta === null) return;
    const absolute = e.type === 'deviceorientationabsolute' || e.absolute === true, apple = typeof e.webkitCompassHeading === 'number';
    if (sensor.kind === 'absolute' && !absolute) return;
    sensor.kind = absolute ? 'absolute' : apple ? 'apple' : 'relative';
    let turn = sensor.turn;
    if (apple && !absolute) {
      // iPhones give the compass apart from the angles, and it is only reliable while the phone lies flat.
      if (Point.isFlat(e.beta, e.gamma) && e.webkitCompassHeading >= 0) {
        const c = Point.wrap(e.webkitCompassHeading - Point.topHeading(e.alpha, e.beta, e.gamma));
        sensor.compass = sensor.compass === null ? c : sensor.compass + Point.wrap(c - sensor.compass) * 0.1;
      }
      if (sensor.compass === null) return;
      turn += sensor.compass;
    }
    sensor.target = Point.basis(e.alpha, e.beta, e.gamma, screenAngle(), turn);
  }
  function followPhone(dt) {
    if (!sensor.target) return;
    sensor.shown = Point.blend(sensor.shown, sensor.target, 1 - Math.exp(-dt / 110));
    Object.assign(state.view, Point.toView(sensor.shown), { cy: innerHeight / 2 });
    dirty = true;
  }
  function hint(text) { if ($('#pointHint').textContent !== text) $('#pointHint').textContent = text; }
  function paintFinder() {
    if (!sensor.target) {
      hint(sensor.kind === 'apple' ? T('ফোনটা একবার শুইয়ে ধরো, তারপর আকাশের দিকে তোলো।', 'Hold the phone flat for a moment, then raise it to the sky.') : T('কম্পাস খুঁজছি…', 'Looking for the compass…'));
      return;
    }
    if (!state.selected) {
      hint(sensor.kind === 'relative' ? T('এই ফোনে কম্পাস নেই। চাঁদ বা চেনা তারা টেনে আসল জায়গায় মেলাও।', 'No compass here. Drag the Moon or a star you know to its real place.')
        : T(`${Guide.direction(state.view.az, 'bn')} দিকে তাকিয়ে আছ। না মিললে পাশে টেনে মেলাও।`, `Facing ${Guide.direction(state.view.az, 'en')}. Drag sideways if it is off.`));
      return;
    }
    const p = aim(state.selected), name = Guide.name(state.selected, state.lang), t = Point.towards(frame.cam, Astro.fromAltAz(p.alt, p.az));
    const near = t.away < (p.radius ? Math.max(8, p.radius * 0.6) : 7);
    if (near) {
      if (!sensor.found && navigator.vibrate) navigator.vibrate(80);
      hint(T(`পেয়ে গেছ! এটাই ${name}।`, `Found it! This is ${name}.`));
    } else {
      const way = { left: ['বাঁ দিকে ঘোরো', 'turn left'], right: ['ডান দিকে ঘোরো', 'turn right'], up: ['আরও উপরে তোলো', 'aim higher'], down: ['একটু নিচে নামাও', 'aim lower'] }[t.way];
      hint(name + ': ' + T(...way));
      const angle = Math.atan2(-t.y, t.x), R = Math.min(innerWidth, innerHeight) * 0.3;
      ctx.save();
      ctx.translate(innerWidth / 2, innerHeight / 2);
      ctx.rotate(angle);
      ctx.fillStyle = '#f2b04a';
      ctx.beginPath(); ctx.moveTo(R + 26, 0); ctx.lineTo(R - 8, -19); ctx.lineTo(R, 0); ctx.lineTo(R - 8, 19); ctx.fill();
      ctx.restore();
    }
    sensor.found = near;
  }
  async function startPointing(key = null) {
    if (!state.pointing) {
      const D = window.DeviceOrientationEvent;
      let refused = false;
      if (D && D.requestPermission) { // iPhones and some newer browsers ask the owner first
        // Even after a refusal, wait for the sensor: some browsers report it anyway.
        try { refused = await D.requestPermission(true) !== 'granted'; } catch { refused = true; }
      }
      Object.assign(sensor, { target: null, shown: null, turn: 0, compass: null, kind: '' });
      addEventListener('deviceorientationabsolute', onSensor);
      addEventListener('deviceorientation', onSensor);
      clearTimeout(sensor.timer);
      sensor.timer = setTimeout(() => {
        if (sensor.kind) return;
        stopPointing();
        notice(refused ? T('অনুমতি না দিলে ফোনের দিক জানা যায় না। আবার চাপ দিয়ে Allow বাছো।', 'The phone needs your permission to know where it points. Try again and choose Allow.') : T('এই ফোন বা ব্রাউজার দিক জানাচ্ছে না, তাই আঙুল দিয়ে টেনে দেখো।', 'This phone or browser does not report its direction. Drag the sky instead.'));
      }, 4000);
      state.pointing = true;
      state.view.fov = 62;
      if (navigator.wakeLock) navigator.wakeLock.request('screen').then(l => { if (state.pointing) sensor.lock = l; else l.release(); }).catch(() => {});
    }
    closePanel();
    flight = null;
    homeFov = 0;
    goNow();
    state.selected = key;
    state.locked = false;
    sensor.found = false;
    state.view.fov = 62;
    document.body.classList.add('pointing');
    $('#pointBar').hidden = false;
  }
  function stopPointing() {
    if (!state.pointing) return;
    state.pointing = false;
    clearTimeout(sensor.timer);
    removeEventListener('deviceorientationabsolute', onSensor);
    removeEventListener('deviceorientation', onSensor);
    if (sensor.lock) { sensor.lock.release().catch(() => {}); sensor.lock = null; }
    document.body.classList.remove('pointing');
    $('#pointBar').hidden = true;
    state.selected = null;
    flyTo({ az: state.view.az, alt: Math.max(20, state.view.alt) }, state.view.fov);
    if (bodies()[0].alt > -6) openAtNight();
  }
  const canPoint = 'DeviceOrientationEvent' in window && matchMedia('(pointer: coarse)').matches;

  const pointers = new Map();
  let moved = 0, pinch = 0;
  function turn(dx, dy) {
    const degrees = 1 / frame.cam.perDegree;
    if (following()) { // dragging corrects the compass
      sensor.turn -= dx * degrees / Math.max(0.25, Math.cos(state.view.alt * Astro.DEG));
      return;
    }
    state.locked = false;
    state.view.az = (state.view.az - dx * degrees / Math.max(0.25, Math.cos(state.view.alt * Astro.DEG)) + 360) % 360;
    state.view.alt += dy * degrees;
    limitView(state.view);
    flight = null;
    dirty = true;
  }
  function zoom(factor) { homeFov = 0; state.view.fov *= factor; limitView(state.view); flight = null; dirty = true; }
  canvas.addEventListener('pointerdown', e => {
    try { canvas.setPointerCapture(e.pointerId); } catch { /* pointer already gone */ }
    if (!pointers.size) moved = 0;
    pointers.set(e.pointerId, [e.clientX, e.clientY]);
    pinch = 0;
  });
  canvas.addEventListener('pointermove', e => {
    const last = pointers.get(e.pointerId);
    if (!last) return;
    pointers.set(e.pointerId, [e.clientX, e.clientY]);
    if (pointers.size === 1) {
      moved += Math.hypot(e.clientX - last[0], e.clientY - last[1]);
      if (moved > 5) turn(e.clientX - last[0], e.clientY - last[1]);
    } else {
      const [a, b] = [...pointers.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]);
      if (pinch) zoom(pinch / d);
      pinch = d;
      moved = 99;
    }
  });
  const release = e => {
    if (!pointers.delete(e.pointerId)) return;
    pinch = 0;
    if (e.type === 'pointerup' && moved <= 5 && !pointers.size) {
      const key = Renderer.pick(frame.hits, e.clientX, e.clientY);
      if (key) select(key); else closePanel();
    }
  };
  canvas.addEventListener('pointerup', release);
  canvas.addEventListener('pointercancel', release);
  canvas.addEventListener('wheel', e => { e.preventDefault(); zoom(Math.exp(Math.max(-120, Math.min(120, e.deltaY)) * 0.0016)); }, { passive: false });
  canvas.addEventListener('keydown', e => {
    const step = { ArrowLeft: [60, 0], ArrowRight: [-60, 0], ArrowUp: [0, 60], ArrowDown: [0, -60] }[e.key];
    if (step) turn(...step);
    else if (e.key === '+' || e.key === '=') zoom(0.85);
    else if (e.key === '-') zoom(1.18);
    else return;
    e.preventDefault();
  });

  // ---------- Panels ----------
  const TITLES = {
    tonight: ['আজ রাতে কী দেখব', 'What to see tonight'], search: ['খুঁজি', 'Search'], birthday: ['জন্মদিনের আকাশ', 'Birthday sky'],
    settings: ['জায়গা আর সাজ', 'Place and view'], info: ['', '']
  };
  let opener = null;
  function openPanel(id) {
    if (!state.panel) opener = document.activeElement;
    state.panel = id;
    for (const s of $$('#panel section')) s.hidden = s.id !== 'p-' + id;
    $('#panel').hidden = false;
    fillPanel();
    $('.panel-body').scrollTop = 0;
    if (id === 'search') $('#searchText').focus();
  }
  function fillPanel() {
    const id = state.panel;
    if (!id) return;
    $('#panelTitle').textContent = id === 'info' ? Guide.name(state.selected, state.lang) : T(...TITLES[id]);
    if (id === 'tonight') fillTonight();
    if (id === 'info') fillInfo();
    if (id === 'search') fillSearch();
  }
  function closePanel() {
    if (!state.panel) return;
    const inside = $('#panel').contains(document.activeElement);
    state.panel = null;
    state.selected = null;
    state.locked = false;
    $('#panel').hidden = true;
    if (state.pointing) { if (!state.live) goNow(); state.view.fov = 62; homeFov = 0; flight = null; }
    else if (homeFov || (state.view.cy && state.view.cy !== innerHeight / 2) || flight) { flyTo(state.view, homeFov || state.view.fov); homeFov = 0; }
    if (inside && opener && opener.isConnected) opener.focus();
    dirty = true;
  }

  function moonIcon(lit, angle) {
    const c = el('canvas', { width: 116, height: 116 }), g = c.getContext('2d');
    // In Bangladesh's evening sky a growing moon is lit on the right.
    Renderer.moonDisc(g, 58, 58, 50, lit, angle < 180 ? 0 : Math.PI);
    c.setAttribute('aria-hidden', 'true');
    return c;
  }
  function sight(key, note, time) {
    const b = el('button', { type: 'button' }, el('b', { textContent: Guide.name(key, state.lang) }), el('span', { textContent: note }));
    b.onclick = () => { setDate(time); select(key); };
    return el('li', {}, b);
  }
  function fillTonight() {
    const L = state.lang, place = state.place, g = Guide.tonight(state.date, place), box = $('#p-tonight');
    const lit = Guide.num(Math.round(g.moon.lit * 100), L);
    box.replaceChildren(
      el('p', { textContent: T(`${Guide.dateText(g.viewing, place, L, false)}, ${Guide.clock(g.viewing, place, L)}। এই সময়ে বাইরে গিয়ে তাকাও। হাত সামনে সোজা করে মুঠো ধরলে এক মুঠো মানে আকাশের ১০ ডিগ্রি।`,
        `Go outside at ${Guide.clock(g.viewing, place, L)} on ${Guide.dateText(g.viewing, place, L, false)}. A fist held at arm's length covers 10 degrees of sky.`) }),
      el('div', { className: 'moonrow' }, moonIcon(g.moon.lit, g.moonAngle), el('div', {},
        el('strong', { textContent: Guide.moonName(g.moonAngle, L) }),
        el('div', { className: 'meta', textContent: T(`চাঁদের ${lit}% আলোকিত। সূর্যাস্ত ${Guide.clock(g.sunset, place, L)}, সূর্যোদয় ${Guide.clock(g.sunrise, place, L)}।`,
          `${lit}% lit. Sunset ${Guide.clock(g.sunset, place, L)}, sunrise ${Guide.clock(g.sunrise, place, L)}.`) }))),
      el('ul', { className: 'list' }, ...g.up.map(u => sight(u.key,
        (u.time < g.viewing ? T('সন্ধ্যার পরপর, ', 'Just after dusk. ') : '') + Guide.whereText(u, L), u.time)))
    );
    if (g.later.length) box.append(el('h3', { textContent: T('আরও রাতে উঠবে', 'Rising later') }), el('ul', { className: 'list' },
      ...g.later.map(u => sight(u.key, T(`ওঠে ${Guide.clock(u.time, place, L)}, ঘণ্টাখানেক পরে ভালো দেখা যায়`, `Rises at ${Guide.clock(u.time, place, L)}, best an hour later`), new Date(u.time.getTime() + 3600000)))));
    const p = Astro.localParts(g.viewing, place), b = Astro.banglaDate(p.y, p.m, p.d);
    if (b) {
      const [bn, en, key] = NAMES.monthStar[b.month], button = el('button', { type: 'button', className: 'wide', textContent: T(`আকাশে ${bn} দেখাও`, `Show ${en} in the sky`) });
      button.onclick = () => { setDate(bestTime(key, g)); select(key); };
      box.append(el('h3', { textContent: T('মাসের তারা', 'Star of the month') }),
        el('p', { textContent: T(`এখন ${NAMES.months[b.month]} মাস। নামটা এসেছে ${bn} নক্ষত্র থেকে, কারণ এই মাসের পূর্ণিমায় চাঁদ থাকে আকাশের ওই দিকটায়।`,
          `It is the month of ${NAMES.monthsEn[b.month]}, named after the nakshatra ${en}, the part of the sky where this month's full Moon stands.`) }), button);
    }
    const dates = el('dl', { className: 'dates' });
    for (const u of Guide.upcoming(state.date, place)) dates.append(
      el('dt', { textContent: Guide.dateText(u.when, place, L) }),
      el('dd', { textContent: T(u.bn, u.en) + (u.exact ? ', ' + Guide.clock(u.when, place, L) : '') }));
    box.append(el('h3', { textContent: T('সামনে যা আসছে', 'Coming up') }), dates);
  }
  // The dark hour of this night when an object stands highest.
  function bestTime(key, night) {
    let best = night.viewing, top = -90;
    for (let t = night.sunset.getTime() + 3600000; t < night.sunrise.getTime() - 3600000; t += 1800000) {
      const p = Guide.locate(key, new Date(t), state.place);
      if (p.alt > top) { top = p.alt; best = new Date(t); }
    }
    return best;
  }

  function fillInfo() {
    const key = state.selected, L = state.lang, box = $('#p-info'), id = key.slice(1), place = state.place;
    const p = Guide.locate(key, state.date, place), other = Guide.name(key, L === 'bn' ? 'en' : 'bn'), facts = el('dl', { className: 'dates' });
    const fact = (bn, en, value) => value && facts.append(el('dt', { textContent: T(bn, en) }), el('dd', { textContent: value }));
    box.replaceChildren(el('p', { className: 'latin', textContent: other }));
    const story = NAMES.stories[key];
    if (story) box.append(el('p', { textContent: T(...story) }));
    if (key[0] === 's') {
      const s = Guide.starById.get(+id), far = NAMES.distance[id];
      fact('তারামণ্ডল', 'Constellation', s[5] && Guide.name('c' + s[5], L));
      fact('উজ্জ্বলতা', 'Magnitude', Guide.num(s[3].toFixed(1), L));
      if (far) fact('দূরত্ব', 'Distance', T(`প্রায় ${Guide.digits(far)} আলোকবর্ষ`, `about ${far} light years`));
    }
    if (key[0] === 'b') {
      if (id === 'Moon') { fact('কলা', 'Phase', Guide.moonName(Astro.moonPhase(state.date), L)); fact('আলোকিত', 'Lit', Guide.num(Math.round(p.lit * 100), L) + '%'); }
      const km = p.au * 149597870.7;
      fact('দূরত্ব', 'Distance', id === 'Moon' ? T(`${Guide.digits(Math.round(km / 1000))} হাজার কিলোমিটার`, `${Math.round(km / 1000)},000 km`)
        : T(`${Guide.digits((km / 1e7).toFixed(1))} কোটি কিলোমিটার`, `${Math.round(km / 1e6)} million km`));
    }
    fact('কোথায়', 'Where', Guide.whereText(p, L));
    const target = key[0] === 'b' ? id : Guide.coordinates(key), rise = Astro.riseSet(target, 1, state.date, place), set = Astro.riseSet(target, -1, state.date, place);
    if (rise && set) { fact('উদয়', 'Rises', Guide.clock(rise, place, L)); fact('অস্ত', 'Sets', Guide.clock(set, place, L)); }
    else fact('উদয় ও অস্ত', 'Rising', p.alt > 0 ? T('কখনো ডোবে না', 'Never sets here') : T('এখান থেকে দেখা যায় না', 'Never rises here'));
    box.append(facts);
    if (canPoint && Guide.locate(key, new Date(), place).alt > 0) {
      const b = el('button', { type: 'button', className: 'wide primary', textContent: T('ফোন ঘুরিয়ে আকাশে খোঁজো', 'Find it by pointing the phone') });
      b.onclick = () => startPointing(key);
      box.append(b);
    }
    if (p.alt < 0 && rise) {
      const b = el('button', { type: 'button', className: 'wide', textContent: T('যখন দেখা যাবে, সেই সময়ে যাও', 'Go to when it is up') });
      b.onclick = () => { setDate(new Date(rise.getTime() + 2 * 3600000)); select(key); };
      box.append(b);
    }
  }

  function fillSearch() {
    const text = $('#searchText').value;
    const found = text.trim() ? Guide.search(searchList, text) : ['s32349', 'cUMa', 'cOri', 's11767', 'bJupiter', 'dM45'].map(key => ({ key }));
    $('#results').replaceChildren(...found.map(x => {
      const p = Guide.locate(x.key, state.date, state.place);
      const b = el('button', { type: 'button' }, el('b', { textContent: Guide.name(x.key, state.lang) }), el('span', { textContent: Guide.name(x.key, state.lang === 'bn' ? 'en' : 'bn') + ' । ' + Guide.whereText(p, state.lang) }));
      b.onclick = () => select(x.key);
      return el('li', {}, b);
    }));
    if (!found.length) $('#results').append(el('li', { textContent: T('এই নামে কিছু পেলাম না। বাংলা বা ইংরেজি, দুইভাবেই লিখে দেখো।', 'Nothing found. Try the name in Bangla or English.') }));
  }

  // ---------- Birthday ----------
  function makePoster() {
    if (!birth) return;
    birth.name = $('#birthName').value.trim();
    Poster.draw($('#poster'), { ...birth, lang: state.lang });
    $('#posterBox').hidden = false;
  }
  $('#birthForm').onsubmit = async e => {
    e.preventDefault();
    const [y, m, d] = $('#birthDate').value.split('-').map(Number), [h, min] = ($('#birthTime').value || '21:00').split(':').map(Number);
    const place = PLACES[+$('#birthPlace').value];
    birth = { place, exact: !!$('#birthTime').value, date: Astro.fromLocal(y, m, d, h, min, place) };
    await fontsReady;
    makePoster();
    $('#posterBox').scrollIntoView({ behavior: calm.matches ? 'auto' : 'smooth', block: 'start' });
  };
  $('#savePoster').onclick = () => $('#poster').toBlob(blob => {
    const a = el('a', { href: URL.createObjectURL(blob), download: 'jonmodiner-akash.png' });
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 10000);
  }, 'image/png');
  $('#visitNight').onclick = () => {
    state.place = birth.place;
    $('#place').value = PLACES.indexOf(state.place);
    setDate(birth.date);
    applyLanguage();
    if (bodies()[0].alt > -6) notice(T('তখন দিনের আলো ছিল, তাই তারা ঢাকা। স্লাইডার টেনে রাতে যাও।', 'It was daylight then, so the stars are hidden. Drag the slider to night.'));
    closePanel();
  };

  // ---------- Controls ----------
  function applyLanguage() {
    const L = state.lang;
    document.documentElement.lang = L;
    document.title = T('বাংলার আকাশ', 'Banglar Akash: the night sky in Bangla');
    for (const e of $$('[data-en]')) {
      if (!e.dataset.bn) e.dataset.bn = e.textContent;
      e.textContent = T(e.dataset.bn, e.dataset.en);
    }
    $('#lang').textContent = T('English', 'বাংলা');
    $('#lang').lang = L === 'bn' ? 'en' : 'bn';
    $('#placeButton').textContent = T(state.place.bn, state.place.en);
    $('#searchText').placeholder = T('লুব্ধক', 'Sirius');
    $('#slider').setAttribute('aria-label', T('সময়', 'Time'));
    $('#pickDate').setAttribute('aria-label', T('তারিখ', 'Date'));
    canvas.setAttribute('aria-label', T('রাতের আকাশের মানচিত্র। তীর চিহ্ন দিয়ে ঘোরাও, + আর - দিয়ে জুম।', 'Map of the night sky. Turn with the arrow keys, zoom with + and -.'));
    for (const s of $$('.places')) [...s.options].forEach(o => { o.textContent = T(PLACES[o.value].bn, PLACES[o.value].en); });
    setPlaying(state.playing);
    showTime();
    fillPanel();
    if (birth && !$('#posterBox').hidden) makePoster();
    dirty = true;
  }

  for (const s of $$('.places')) { PLACES.forEach((p, i) => s.append(el('option', { value: i }))); s.value = PLACES.indexOf(state.place); }
  $('#place').onchange = e => { state.place = PLACES[+e.target.value]; store.set('place', state.place.en); applyLanguage(); };
  for (const b of $$('[data-panel]')) b.onclick = () => state.panel === b.dataset.panel ? closePanel() : openPanel(b.dataset.panel);
  for (const c of $$('[data-layer]')) c.onchange = () => { state.layers[c.dataset.layer] = c.checked; dirty = true; };
  $('#red').onchange = e => document.body.classList.toggle('red', e.target.checked);
  $('#point').hidden = !canPoint;
  $('#point').onclick = () => startPointing();
  $('#stopPoint').onclick = stopPointing;
  $('#closePanel').onclick = closePanel;
  $('#lang').onclick = () => { state.lang = state.lang === 'bn' ? 'en' : 'bn'; store.set('lang', state.lang); applyLanguage(); };
  $('#searchText').oninput = fillSearch;
  $('#slider').oninput = e => setDate(new Date(noonBefore(state.date).getTime() + e.target.value * 60000));
  $('#play').onclick = () => { state.live = false; setPlaying(!state.playing); };
  $('#now').onclick = () => { goNow(); if (bodies()[0].alt > -6) notice(T('এখন দিনের আলো, তাই তারা দেখা যাচ্ছে না।', 'It is light outside now, so no stars are visible.')); };
  $('#pickDate').onchange = e => {
    const [y, m, d] = e.target.value.split('-').map(Number), p = Astro.localParts(state.date, state.place);
    if (y >= 1900 && y <= 2100) setDate(Astro.fromLocal(y, m, d, p.h, p.min, state.place));
  };
  addEventListener('keydown', e => { if (e.key === 'Escape') closePanel(); });
  addEventListener('resize', () => { state.view.cy = freeArea().middle; resize(); });

  // Canvas text does not trigger font loading, so ask for the fonts here.
  const fontsReady = Promise.all(['400 16px "Hind Siliguri"', '600 16px "Hind Siliguri"', '400 16px "Tiro Bangla"']
    .flatMap(f => [document.fonts.load(f, 'আকাশ'), document.fonts.load(f, 'Sky')])).catch(() => {}).then(() => { dirty = true; });

  resize();
  openingView();
  applyLanguage();
  requestAnimationFrame(loop);
})();
