'use strict';
/* The birthday picture: the whole sky as a circle, 1080 x 1440. */
const Poster = (() => {
  const W = 1080, H = 1440;

  function line(ctx, text, y, size, color, font, weight = 400) {
    let px = size;
    do { ctx.font = `${weight} ${px}px ${font}`; px -= 2; } while (ctx.measureText(text).width > W - 140 && px > 20);
    ctx.fillStyle = color;
    ctx.fillText(text, W / 2, y);
  }

  function draw(canvas, { name, date, place, lang, exact }) {
    const bn = lang === 'bn', T = (a, b) => bn ? a : b;
    const title = '"Tiro Bangla", "Hind Siliguri", serif', body = '"Hind Siliguri", sans-serif';
    canvas.width = W; canvas.height = H;
    const ctx = canvas.getContext('2d'), cx = W / 2, cy = 560, R = 452;
    ctx.fillStyle = '#0a1024'; ctx.fillRect(0, 0, W, H);

    ctx.save();
    ctx.beginPath(); ctx.arc(cx, cy, R, 0, 7); ctx.clip();
    const g = ctx.createRadialGradient(cx, cy, 0, cx, cy, R);
    g.addColorStop(0, '#0b1430'); g.addColorStop(0.75, '#101c40'); g.addColorStop(1, '#1b2b57');
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    const bodies = Astro.bodies(date, place);
    Renderer.draw(ctx, W, H, {
      view: { az: 180, alt: 90, fov: 180, radius: R, cy }, date, place, lang, bodies,
      lines: true, names: true, milky: true, ground: false, center: [cx, cy], alwaysDark: true, starScale: 1.15, labelScale: 1.45
    });
    ctx.restore();

    ctx.strokeStyle = '#f2b04a'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(cx, cy, R + 10, 0, 7); ctx.stroke();
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    // Looking up with north at the top, east is on the left.
    for (const [az, x, y] of [[0, cx, cy - R - 40], [180, cx, cy + R + 42], [90, cx - R - 43, cy], [270, cx + R + 43, cy]]) {
      ctx.save(); ctx.translate(x, y); if (az === 90 || az === 270) ctx.rotate(az === 90 ? -Math.PI / 2 : Math.PI / 2);
      ctx.font = `600 27px ${body}`; ctx.fillStyle = '#f2b04a';
      const d = Guide.direction(az, lang); ctx.fillText(bn ? d : d[0].toUpperCase() + d.slice(1), 0, 0); ctx.restore();
    }

    line(ctx, name || T('সেই রাতের আকাশ', 'The sky that night'), 1138, 84, '#f3ead7', title);
    if (name) line(ctx, exact ? T('জন্মের মুহূর্তের আকাশ', 'The sky at the moment of birth') : T('জন্মের রাতের আকাশ', 'The sky on the night of birth'), 1212, 34, '#b3bdd6', body);
    const placeName = bn ? place.bn : place.en, bangla = Guide.banglaDateText(date, place, lang);
    line(ctx, `${Guide.dateText(date, place, lang)}, ${Guide.clock(date, place, lang)}, ${placeName}`, 1274, 37, '#f3ead7', body, 600);
    const moon = `${T('চাঁদ', 'Moon')}: ${Guide.moonName(Astro.moonPhase(date), lang)}`;
    line(ctx, bangla ? `${bangla}  |  ${moon}` : moon, 1328, 32, '#f7cf8b', body);
    line(ctx, T('বাংলার আকাশ', 'Banglar Akash'), 1395, 28, '#8492b8', title);
    return bodies;
  }
  return { draw };
})();
