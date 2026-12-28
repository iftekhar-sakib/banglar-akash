'use strict';
/* Draws the sky on a canvas, using a stereographic projection (the same kind planetarium software uses). */
const Renderer = (() => {
  const { DEG } = Astro;
  const FONT = '"Hind Siliguri", system-ui, sans-serif';

  const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
  const mix = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
  const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
  const css = (c, a = 1) => `rgba(${c[0] | 0},${c[1] | 0},${c[2] | 0},${a})`;

  const stars = SKY_DATA.stars.map(s => {
    const steps = [[-0.3, [155, 184, 255]], [0, [207, 220, 255]], [0.4, [247, 245, 255]], [0.65, [255, 242, 223]], [1, [255, 220, 174]], [1.5, [255, 191, 125]], [2, [255, 157, 92]]];
    let i = 0;
    while (i < steps.length - 2 && s[4] > steps[i + 1][0]) i++;
    const c = mix(steps[i][1], steps[i + 1][1], clamp((s[4] - steps[i][0]) / (steps[i + 1][0] - steps[i][0]), 0, 1));
    return { key: 's' + s[0], v: Astro.unit(s[1], s[2]), mag: s[3], rgb: c, color: css(c), named: !!NAMES.stars[s[0]], phase: (s[0] * 7.13) % 6.28 };
  });
  const milky = SKY_DATA.milkyWay.map(m => ({ v: Astro.unit(m[0], m[1]), level: m[2] }));
  const lines = Object.entries(SKY_DATA.lines).map(([id, parts]) => ({ id, parts: parts.map(p => p.map(q => Astro.unit(q[0], q[1]))) }));
  const cons = [...Guide.conById.values()].map(c => ({ key: 'c' + c[0], v: Astro.unit(c[2], c[3]), rank: c[4] }));
  const deep = Object.entries(NAMES.deep).map(([id, d]) => ({ key: 'd' + id, v: Astro.unit(d[2], d[3]), size: d[4], mag: d[5] }));

  function sprite(rgb, size, power) {
    const c = document.createElement('canvas');
    c.width = c.height = size;
    const g = c.getContext('2d'), grad = g.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
    for (let i = 0; i <= 8; i++) grad.addColorStop(i / 8, css(rgb, Math.pow(1 - i / 8, power)));
    g.fillStyle = grad;
    g.fillRect(0, 0, size, size);
    return c;
  }
  const mist = sprite([176, 190, 232], 64, 1.6);
  const cloud = [[150, 172, 230], [168, 180, 226], [196, 192, 220], [226, 206, 204], [246, 218, 186]].map(c => sprite(c, 64, 1.9));
  const glows = new Map();
  const glow = s => { if (!glows.has(s.color)) glows.set(s.color, sprite(s.rgb, 64, 3)); return glows.get(s.color); };
  const buffer = () => document.createElement('canvas');
  const skyBuf = buffer(), mistBuf = buffer();

  function camera(view, w, h) {
    const f = Astro.fromAltAz(view.alt, view.az), a = view.az * DEG;
    const r0 = [Math.cos(a), -Math.sin(a), 0], roll = (view.roll || 0) * DEG, c = Math.cos(roll), n = Math.sin(roll);
    const u0 = [r0[1] * f[2] - r0[2] * f[1], r0[2] * f[0] - r0[0] * f[2], r0[0] * f[1] - r0[1] * f[0]];
    const r = r0.map((v, i) => c * v + n * u0[i]), u = r0.map((v, i) => c * u0[i] - n * v);
    const s = (view.radius || h / 2) / (2 * Math.tan(view.fov * DEG / 4)), cx = w / 2, cy = view.cy || h / 2;
    return {
      f, r, u, s, cx, cy,
      project(v) {
        const z = v[0] * f[0] + v[1] * f[1] + v[2] * f[2], k = 2 * s / Math.max(1e-4, 1 + z);
        return [cx + k * (v[0] * r[0] + v[1] * r[1] + v[2] * r[2]), cy - k * (v[0] * u[0] + v[1] * u[1] + v[2] * u[2]), z];
      },
      unproject(px, py) {
        const x = (px - cx) / s, y = (cy - py) / s, q = x * x + y * y, z = (4 - q) / (4 + q), k = (1 + z) / 2;
        return [0, 1, 2].map(i => k * x * r[i] + k * y * u[i] + z * f[i]);
      },
      perDegree: s * DEG
    };
  }

  // Colour of the sky from the height of the Sun, brighter and warmer near it at dusk and dawn.
  function paintSky(ctx, cam, w, h, sun, sunAlt, moon, moonLight) {
    const bw = 96, bh = Math.max(24, Math.round(96 * h / w));
    skyBuf.width = bw; skyBuf.height = bh;
    const g = skyBuf.getContext('2d'), img = g.createImageData(bw, bh), day = smooth(-14, 6, sunAlt);
    const zenith = mix([5, 9, 24], [52, 112, 182], day), low = mix([19, 30, 58], [176, 208, 230], day);
    const dusk = Math.exp(-(((sunAlt + 3) / 6.5) ** 2));
    for (let y = 0, i = 0; y < bh; y++) for (let x = 0; x < bw; x++, i += 4) {
      const v = cam.unproject((x + 0.5) * w / bw, (y + 0.5) * h / bh), up = Math.max(0, v[2]);
      const toSun = (1 + v[0] * sun[0] + v[1] * sun[1] + v[2] * sun[2]) / 2;
      const c = mix(low, zenith, 1 - Math.exp(-up * 3.2));
      const warm = dusk * Math.exp(-up * 5) * (0.18 + 0.82 * toSun ** 3), bright = day * toSun ** 60 * 0.6;
      const near = moonLight * Math.max(0, v[0] * moon[0] + v[1] * moon[1] + v[2] * moon[2]) ** 24 * 26 + moonLight * 5;
      img.data[i] = c[0] + warm * 215 + bright * 90 + near * 0.8;
      img.data[i + 1] = c[1] + warm * 92 + bright * 80 + near * 0.9;
      img.data[i + 2] = c[2] + warm * 28 + bright * 50 + near * 1.15;
      img.data[i + 3] = 255;
    }
    g.putImageData(img, 0, 0);
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(skyBuf, 0, 0, w, h);
  }

  function paintMilkyWay(ctx, cam, m, w, h, strength) {
    if (strength < 0.03) return;
    const q = 4;
    mistBuf.width = Math.ceil(w / q); mistBuf.height = Math.ceil(h / q);
    const g = mistBuf.getContext('2d');
    g.globalCompositeOperation = 'lighter';
    for (const p of milky) {
      const [x, y, z] = cam.project(Astro.apply(m, p.v));
      const size = cam.perDegree * (7.4 - p.level * 0.5) * 2 / (1 + Math.max(z, -0.5)) / q;
      if (z < -0.4 || x < -200 || x > w + 200 || y < -200 || y > h + 200) continue;
      g.globalAlpha = [0.022, 0.05, 0.075, 0.1, 0.13][p.level - 1];
      g.drawImage(cloud[p.level - 1], x / q - size / 2, y / q - size / 2, size, size);
    }
    ctx.globalAlpha = strength;
    ctx.globalCompositeOperation = 'lighter';
    ctx.drawImage(mistBuf, 0, 0, w, h);
    ctx.globalCompositeOperation = 'source-over';
    ctx.globalAlpha = 1;
  }

  function moonDisc(ctx, x, y, r, lit, angle) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(angle); // the bright side points along +x, towards the Sun
    ctx.fillStyle = '#2a3147';
    ctx.beginPath(); ctx.arc(0, 0, r, 0, 7); ctx.fill();
    ctx.fillStyle = '#fbf3dc';
    ctx.beginPath();
    ctx.arc(0, 0, r, -Math.PI / 2, Math.PI / 2);
    const k = 1 - 2 * lit;
    ctx.ellipse(0, 0, Math.abs(k) * r, r, 0, Math.PI / 2, -Math.PI / 2, k > 0);
    ctx.fill();
    ctx.restore();
  }

  // ---------- The village on the horizon ----------
  const wave = (a, seed) => Math.sin(a * 7 + seed) * 0.5 + Math.sin(a * 17 + seed * 2.3) * 0.3 + Math.sin(a * 41 + seed * 1.7) * 0.2;
  const river = az => smooth(150, 166, az) * (1 - smooth(204, 220, az));
  const treeLine = az => (1.5 + 0.8 * wave(az * DEG, 1.3) + 0.22 * Math.sin(az * 2.9) + 0.14 * Math.sin(az * 7.7)) * (1 - 0.86 * river(az));

  const palm = (c, lean) => {
    const top = -5.4;
    c.beginPath(); c.moveTo(-0.13, 0); c.quadraticCurveTo(lean * 0.1 - 0.08, top * 0.55, lean - 0.05, top); c.lineTo(lean + 0.05, top); c.quadraticCurveTo(lean * 0.1 + 0.1, top * 0.55, 0.13, 0); c.fill();
    // Each frond is a drooping leaf, narrow at both ends.
    for (const [dx, dy, droop] of [[-1.7, 0.75, 0.9], [-1.9, -0.05, 0.85], [-1.45, -0.85, 0.6], [-0.6, -1.35, 0.3], [0.5, -1.4, 0.3], [1.4, -0.9, 0.6], [1.9, -0.1, 0.85], [1.65, 0.7, 0.9], [0.55, 0.95, 0.4], [-0.6, 1, 0.4]]) {
      const x = lean + dx, y = top + dy, mx = lean + dx * 0.55, my = top + dy * 0.5 - droop;
      c.beginPath(); c.moveTo(lean, top); c.quadraticCurveTo(mx, my, x, y); c.quadraticCurveTo(mx - dx * 0.06, my + 0.42, lean, top); c.fill();
    }
  };
  const hut = c => {
    c.fillRect(-0.9, -0.85, 1.8, 0.9);
    c.beginPath(); c.moveTo(-1.25, -0.75); c.quadraticCurveTo(0, -1.05, 1.25, -0.75); c.lineTo(0.75, -1.65); c.quadraticCurveTo(0, -1.8, -0.75, -1.65); c.fill();
    c.fillStyle = 'rgba(242,176,74,.9)'; c.fillRect(-0.18, -0.58, 0.3, 0.32);
  };
  const boat = c => {
    c.beginPath(); c.moveTo(-1.9, -0.62); c.quadraticCurveTo(0, 0.42, 1.9, -0.72); c.quadraticCurveTo(0, 0.05, -1.9, -0.62); c.fill();
    c.beginPath(); c.moveTo(-0.75, -0.1); c.quadraticCurveTo(-0.7, -0.85, 0, -0.85); c.quadraticCurveTo(0.7, -0.85, 0.75, -0.1); c.fill();
    c.lineWidth = 0.06; c.beginPath(); c.moveTo(1.25, -0.3); c.lineTo(1.3, -1.15); c.moveTo(1.3, -0.9); c.lineTo(0.95, 0.25); c.stroke();
    c.beginPath(); c.arc(1.3, -1.25, 0.12, 0, 7); c.fill();
  };
  const SCENERY = [[palm, 22, 0.3], [palm, 26, -0.35], [hut, 31], [palm, 66, 0.4], [hut, 98], [palm, 103, 0.25], [palm, 106, -0.3], [palm, 141, 0.5],
    [boat, 187], [palm, 226, -0.4], [hut, 251], [palm, 256, 0.35], [palm, 290, -0.25], [palm, 294, 0.3], [hut, 338], [palm, 333, -0.4]];

  function paintGround(ctx, cam, w, h, view, day, lang) {
    const dark = css(mix([4, 7, 15], [38, 56, 44], day)), ridge = [];
    for (let d = -180; d < 180; d += 0.4) ridge.push(cam.project(Astro.fromAltAz(treeLine((view.az + d + 360) % 360), view.az + d)));
    ctx.fillStyle = dark;
    ctx.beginPath();
    // Fill outside the ridge, or inside it when a phone points at the ground.
    if (-view.alt < treeLine((view.az + 180) % 360)) ctx.rect(-10, -10, w + 20, h + 20);
    ridge.forEach((p, i) => i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1]));
    ctx.closePath();
    ctx.fill('evenodd');

    // River to the south
    const strip = (from, to, alt1, alt2) => {
      const pts = [];
      for (let a = from; a <= to; a += 2) pts.push(cam.project(Astro.fromAltAz(alt1(a), a)));
      for (let a = to; a >= from; a -= 2) pts.push(cam.project(Astro.fromAltAz(alt2(a), a)));
      if (pts.some(p => p[2] < -0.2)) return;
      ctx.beginPath(); pts.forEach((p, i) => i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1])); ctx.fill();
    };
    ctx.fillStyle = css(mix([20, 32, 60], [120, 160, 180], day));
    strip(150, 220, () => -0.1, a => -0.1 - 4.2 * river(a));

    for (const [draw, az, lean] of SCENERY) {
      const base = draw === boat ? -1.5 : draw === hut ? 0.7 : 0, p = cam.project(Astro.fromAltAz(base, az)), q = cam.project(Astro.fromAltAz(base + 1, az));
      if (p[2] < 0 || p[0] < -200 || p[0] > w + 200) continue;
      const size = Math.hypot(q[0] - p[0], q[1] - p[1]) * (draw === palm ? 1 : 1.9);
      ctx.save();
      ctx.translate(p[0], p[1]); ctx.rotate(Math.atan2(q[0] - p[0], p[1] - q[1])); ctx.scale(size, size);
      ctx.fillStyle = ctx.strokeStyle = dark; ctx.lineCap = 'round';
      draw(ctx, lean);
      ctx.restore();
    }

    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    for (let i = 0; i < 8; i++) {
      const p = cam.project(Astro.fromAltAz(-2.6, i * 45));
      if (p[2] < 0.1) continue;
      ctx.font = `600 ${i % 2 ? 13 : 17}px ${FONT}`;
      ctx.fillStyle = i % 2 ? 'rgba(243,234,215,.55)' : '#f2b04a';
      const label = Guide.direction(i * 45, lang);
      ctx.fillText(lang === 'en' ? label[0].toUpperCase() + label.slice(1) : label, p[0], p[1]);
    }
  }

  /*
   * opt: view {az, alt, fov}, date, place, lang, lines, names, milky,
   *      ground, alwaysDark, night (dark background for alwaysDark), selected, clock (seconds, for twinkling)
   * Returns the objects drawn, so a tap can be matched to one of them.
   */
  function draw(ctx, w, h, opt) {
    const cam = camera(opt.view, w, h), m = Astro.skyMatrix(opt.date, opt.place), hits = [], labels = [];
    const planets = opt.bodies || Astro.bodies(opt.date, opt.place);
    const sun = planets[0], moon = planets[1], sunAlt = opt.alwaysDark ? -40 : sun.alt;
    const moonLight = opt.alwaysDark || moon.alt < 0 ? 0 : moon.lit ** 1.5 * smooth(0, 15, moon.alt);
    const dark = 1 - smooth(-16, -5, sunAlt), unit = clamp(Math.min(w, h) / 760, 0.8, 1.35) * (opt.starScale || 1);
    const skyLimit = sunAlt < -15 ? 6.2 : sunAlt < -6 ? 1.6 + (-6 - sunAlt) / 9 * 4.6 : sunAlt < 2 ? 1.6 - (sunAlt + 6) * 0.75 : -4.4;
    const limit = Math.min(skyLimit, clamp(7.1 - opt.view.fov / 58, 4.9, 6.2)) - moonLight * 0.7;
    const inside = (p, pad) => p[2] > -0.6 && p[0] > -pad && p[0] < w + pad && p[1] > -pad && p[1] < h + pad;
    const up = v => !opt.ground || v[2] > -0.03;

    if (opt.night) { ctx.fillStyle = '#0a1024'; ctx.fillRect(0, 0, w, h); }
    if (!opt.alwaysDark) paintSky(ctx, cam, w, h, sun.v, sunAlt, moon.v, moonLight);
    if (opt.milky) paintMilkyWay(ctx, cam, m, w, h, dark * (1 - 0.75 * moonLight));

    if (opt.lines && dark > 0.05) {
      ctx.lineCap = 'round';
      for (const c of lines) {
        const chosen = opt.selected === 'c' + c.id;
        ctx.strokeStyle = chosen ? 'rgba(242,176,74,.95)' : `rgba(150,176,226,${0.34 * dark})`;
        ctx.lineWidth = (chosen ? 1.8 : 1) * unit;
        ctx.beginPath();
        for (const part of c.parts) {
          let last = null;
          for (const q of part) {
            const p = cam.project(Astro.lift(Astro.apply(m, q)));
            if (last && inside(p, 900) && inside(last, 900)) {
              // Leave a small gap so that lines do not touch the stars.
              const len = Math.hypot(p[0] - last[0], p[1] - last[1]), g = Math.min(5 * unit, len / 4) / (len || 1);
              ctx.moveTo(last[0] + (p[0] - last[0]) * g, last[1] + (p[1] - last[1]) * g);
              ctx.lineTo(p[0] - (p[0] - last[0]) * g, p[1] - (p[1] - last[1]) * g);
            }
            last = p;
          }
        }
        ctx.stroke();
      }
    }

    for (const d of deep) {
      const v = Astro.apply(m, d.v), p = cam.project(v);
      if (!up(v) || !inside(p, 0) || dark < 0.5) continue;
      if (d.key !== 'dM45' && d.key !== 'dGC') {
        const r = Math.max(7, d.size * cam.perDegree * 1.4);
        ctx.globalAlpha = 0.5 * dark; ctx.drawImage(mist, p[0] - r, p[1] - r, r * 2, r * 2); ctx.globalAlpha = 1;
      }
      hits.push({ key: d.key, x: p[0], y: p[1], weight: 1 });
      labels.push({ key: d.key, x: p[0], y: p[1], gap: 9, order: d.key === 'dM45' ? 2 : 6, tone: 'deep' });
    }

    const labelLimit = opt.view.fov > 70 ? 1.7 : opt.view.fov > 40 ? 2.6 : 4;
    for (const s of stars) {
      if (s.mag > limit) break; // sorted by brightness
      let v = Astro.apply(m, s.v);
      if (!up(v)) continue;
      v = Astro.lift(v);
      const p = cam.project(v);
      if (!inside(p, 20)) continue;
      let r = Math.max(0.62, 4 * 10 ** (-0.128 * (s.mag + 1.4))) * unit, alpha = clamp((limit - s.mag) * 0.6 + 0.42, 0, 1);
      if (opt.clock && s.mag < 4) { // stars low in the sky twinkle more
        const amount = 0.05 + 0.25 * Math.exp(-Math.max(0, v[2]) * 5);
        alpha *= 1 - amount * (0.5 + 0.5 * Math.sin(opt.clock * (5 + s.phase) + s.phase * 9));
      }
      ctx.globalAlpha = alpha;
      if (s.mag < 3.2) { const g = r * (s.mag < 1.5 ? 7 : 5); ctx.drawImage(glow(s), p[0] - g, p[1] - g, g * 2, g * 2); }
      ctx.fillStyle = s.color;
      if (r < 0.9) ctx.fillRect(p[0] - r, p[1] - r, r * 2, r * 2);
      else { ctx.beginPath(); ctx.arc(p[0], p[1], r, 0, 7); ctx.fill(); }
      hits.push({ key: s.key, x: p[0], y: p[1], weight: s.mag < 2 ? 1.5 : s.mag < 4 ? 1 : 0.6 });
      if (s.mag < labelLimit || (s.named && opt.view.fov < 62)) labels.push({ key: s.key, x: p[0], y: p[1], gap: r + 5, order: s.named ? 1 + s.mag / 10 : 5 + s.mag / 10, tone: 'star' });
    }
    ctx.globalAlpha = 1;

    if (dark > 0.3) for (const c of cons) {
      const v = Astro.apply(m, c.v), p = cam.project(v);
      if (up(v) && inside(p, 0) && (c.rank < 3 || opt.view.fov < 70)) labels.push({ key: c.key, x: p[0], y: p[1], gap: 0, order: 3 + c.rank / 10, tone: 'con' });
    }

    for (const b of [...planets].reverse()) {
      const v = Astro.lift(b.v), p = cam.project(v), isMoon = b.id === 'Moon', isSun = b.id === 'Sun';
      if (!up(v) || !inside(p, 40) || (isSun && opt.alwaysDark) || (!isMoon && !isSun && b.mag > limit + 0.3)) continue;
      let r;
      if (isSun) {
        r = Math.max(11 * unit, 0.27 * cam.perDegree);
        ctx.fillStyle = '#fff6da'; ctx.shadowColor = '#ffd98a'; ctx.shadowBlur = 50;
        ctx.beginPath(); ctx.arc(p[0], p[1], r, 0, 7); ctx.fill(); ctx.shadowBlur = 0;
      } else if (isMoon) {
        r = Math.max(10 * unit, 0.27 * cam.perDegree);
        // Step from the Moon towards the Sun to find which side is lit.
        const s = sun.v, step = v.map((x, i) => x + 0.02 * (s[i] - x)), len = Math.hypot(...step), q = cam.project(step.map(x => x / len));
        ctx.globalAlpha = b.lit * 0.5 * dark + 0.05; ctx.drawImage(mist, p[0] - r * 5, p[1] - r * 5, r * 10, r * 10); ctx.globalAlpha = 1;
        moonDisc(ctx, p[0], p[1], r, b.lit, Math.atan2(q[1] - p[1], q[0] - p[0]));
      } else {
        const rgb = { Mercury: [214, 205, 196], Venus: [255, 250, 232], Mars: [255, 142, 92], Jupiter: [255, 232, 196], Saturn: [244, 216, 158] }[b.id];
        r = clamp(3.6 - b.mag * 0.55, 2.6, 5.4) * unit;
        ctx.drawImage(glow({ color: css(rgb), rgb }), p[0] - r * 5, p[1] - r * 5, r * 10, r * 10);
        ctx.fillStyle = css(rgb); ctx.beginPath(); ctx.arc(p[0], p[1], r, 0, 7); ctx.fill();
      }
      hits.push({ key: 'b' + b.id, x: p[0], y: p[1], weight: 2.2, r });
      labels.push({ key: 'b' + b.id, x: p[0], y: p[1], gap: r + 6, order: 0, tone: 'planet' });
    }

    if (opt.names) paintLabels(ctx, labels, opt, unit, hits);

    if (opt.selected && opt.selected[0] !== 'c') {
      const s = hits.find(x => x.key === opt.selected);
      if (s) {
        ctx.strokeStyle = '#f2b04a'; ctx.lineWidth = 1.6;
        ctx.beginPath(); ctx.arc(s.x, s.y, Math.max(15, (s.r || 0) + 8), 0, 7); ctx.stroke();
      }
    }
    if (opt.ground) paintGround(ctx, cam, w, h, opt.view, smooth(-12, 8, sunAlt), opt.lang);
    return { hits, cam };
  }

  function paintLabels(ctx, labels, opt, unit, hits) {
    const taken = [], k = opt.labelScale || 1;
    const TONE = { planet: [600, 15, '#f7cf8b'], star: [400, 14, 'rgba(243,234,215,.92)'], con: [400, 14, 'rgba(158,184,235,.78)'], deep: [400, 13, 'rgba(180,205,220,.85)'] };
    ctx.textBaseline = 'middle';
    labels.sort((a, b) => (b.key === opt.selected) - (a.key === opt.selected) || a.order - b.order);
    for (const l of labels) {
      const [weight, size, color] = TONE[l.tone], text = Guide.name(l.key, opt.lang), px = size * k;
      ctx.font = `${weight} ${px}px ${FONT}`;
      const tw = ctx.measureText(text).width, x = l.tone === 'con' ? l.x - tw / 2 : l.x + l.gap * (l.tone === 'planet' ? 1 : unit), y = l.y;
      const box = [x - 3, y - px * 0.65, x + tw + 3, y + px * 0.65];
      // On the round birthday map, keep names inside the circle.
      if (opt.view.radius && [box[0], box[2]].some(bx => Math.hypot(bx - opt.center[0], y - opt.center[1]) > opt.view.radius)) continue;
      if (taken.some(t => box[0] < t[2] && box[2] > t[0] && box[1] < t[3] && box[3] > t[1])) continue;
      taken.push(box);
      ctx.textAlign = 'left';
      ctx.fillStyle = l.key === opt.selected ? '#f2b04a' : color;
      ctx.fillText(text, x, y);
      if (l.tone === 'con') hits.push({ key: l.key, x: l.x, y: l.y, weight: 0.9 });
    }
  }

  function pick(hits, x, y) {
    let best = null, score = 30;
    for (const h of hits) {
      const d = Math.max(0, Math.hypot(h.x - x, h.y - y) - (h.r || 0)) / h.weight;
      if (d < score) { score = d; best = h.key; }
    }
    return best;
  }

  // Middle and size of a constellation, from its lines (J2000).
  function extent(id) {
    const points = lines.find(l => l.id === id).parts.flat(), sum = [0, 1, 2].map(i => points.reduce((t, p) => t + p[i], 0)), len = Math.hypot(...sum), v = sum.map(x => x / len);
    return { v, radius: Math.max(...points.map(p => Math.acos(Math.min(1, p[0] * v[0] + p[1] * v[1] + p[2] * v[2])))) / DEG };
  }

  return { draw, camera, pick, moonDisc, extent };
})();
