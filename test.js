'use strict';
/* Run with: node test.js */
const Astro = require('./astro.js'), Guide = require('./guide.js'), DATA = require('./data.js');
const { NAMES, PLACES } = require('./names.js');

let failed = 0;
function check(label, ok, detail = '') {
  if (!ok) failed++;
  console.log(`${ok ? 'pass' : 'FAIL'}  ${label}${detail ? '  (' + detail + ')' : ''}`);
}
const DEG = Astro.DEG, dhaka = PLACES[0];
const separation = (a, b) => {
  const u = Astro.fromAltAz(a.alt, a.az), v = Astro.fromAltAz(b.alt, b.az);
  return 2 * Math.asin(Math.hypot(u[0] - v[0], u[1] - v[1], u[2] - v[2]) / 2) / DEG;
};

// Reference: NASA JPL Horizons, airless apparent altitude and azimuth.
// [UTC time, latitude, longitude, body, altitude, azimuth]
const HORIZONS = [
  ["1998-06-15 18:00",23.81,90.41,"Sun",-42.871092,0.366145],
  ["1998-06-15 18:00",23.81,90.41,"Moon",12.391088,107.960773],
  ["1998-06-15 18:00",23.81,90.41,"Mercury",-40.744929,351.61432],
  ["1998-06-15 18:00",23.81,90.41,"Venus",-36.707774,45.556307],
  ["1998-06-15 18:00",23.81,90.41,"Mars",-42.191301,11.961067],
  ["1998-06-15 18:00",23.81,90.41,"Jupiter",-3.726271,91.109354],
  ["1998-06-15 18:00",23.81,90.41,"Saturn",-26.896852,64.789621],
  ["2026-12-29 15:00",23.81,90.41,"Sun",-48.812847,261.392557],
  ["2026-12-29 15:00",23.81,90.41,"Moon",-27.666812,77.10032],
  ["2026-12-29 15:00",23.81,90.41,"Mercury",-50.756193,259.290726],
  ["2026-12-29 15:00",23.81,90.41,"Venus",-80.275413,22.750065],
  ["2026-12-29 15:00",23.81,90.41,"Mars",-12.346476,72.010485],
  ["2026-12-29 15:00",23.81,90.41,"Jupiter",0.403406,75.378012],
  ["2026-12-29 15:00",23.81,90.41,"Saturn",40.882205,249.104803],
  ["2045-03-02 13:00",24.9,91.87,"Sun",-15.465675,269.454714],
  ["2045-03-02 13:00",24.9,91.87,"Moon",25.432341,89.739626],
  ["2045-03-02 13:00",24.9,91.87,"Mercury",2.60546,270.39012],
  ["2045-03-02 13:00",24.9,91.87,"Venus",-19.571399,268.087975],
  ["2045-03-02 13:00",24.9,91.87,"Mars",-1.642284,268.32016],
  ["2045-03-02 13:00",24.9,91.87,"Jupiter",-33.165005,269.164865],
  ["2045-03-02 13:00",24.9,91.87,"Saturn",-73.346658,77.501466]
];
{
  let worst = 0, name = '';
  for (const [t, lat, lon, id, alt, az] of HORIZONS) {
    const b = Astro.bodies(new Date(t.replace(' ', 'T') + ':00Z'), { lat, lon }).find(x => x.id === id), d = separation(b, { alt, az });
    if (d > worst) { worst = d; name = `${id} ${t}`; }
  }
  check(`Sun, Moon and planets match NASA in ${HORIZONS.length} cases`, HORIZONS.length === 21 && worst < 0.02, `largest difference ${worst.toFixed(4)} degrees, ${name}`);
}

// Stars, against an independent calculation: precession and sidereal time from Meeus, "Astronomical Algorithms".
function textbook(ra, dec, date, place) {
  const jd = date.getTime() / 864e5 + 2440587.5, T = (jd - 2451545) / 36525, sec = x => x / 3600 * DEG;
  const zeta = sec(2306.2181 * T + 0.30188 * T * T), z = sec(2306.2181 * T + 1.09468 * T * T), th = sec(2004.3109 * T - 0.42665 * T * T);
  const a0 = ra * DEG + zeta, d0 = dec * DEG;
  const A = Math.cos(d0) * Math.sin(a0), B = Math.cos(th) * Math.cos(d0) * Math.cos(a0) - Math.sin(th) * Math.sin(d0), C = Math.sin(th) * Math.cos(d0) * Math.cos(a0) + Math.cos(th) * Math.sin(d0);
  const H = (280.46061837 + 360.98564736629 * (jd - 2451545) + place.lon) * DEG - Math.atan2(A, B) - z, d = Math.asin(C), f = place.lat * DEG;
  return { alt: Math.asin(Math.sin(f) * Math.sin(d) + Math.cos(f) * Math.cos(d) * Math.cos(H)) / DEG,
    az: Math.atan2(-Math.cos(d) * Math.sin(H), Math.sin(d) * Math.cos(f) - Math.cos(d) * Math.cos(H) * Math.sin(f)) / DEG };
}
{
  let worst = 0, n = 0;
  for (const t of ['1950-03-01T00:00Z', '2004-02-10T15:00Z', '2026-12-29T15:00Z', '2090-08-20T19:00Z']) {
    const date = new Date(t), m = Astro.skyMatrix(date, dhaka);
    for (const s of DATA.stars) { worst = Math.max(worst, separation(Astro.toAltAz(Astro.apply(m, Astro.unit(s[1], s[2]))), textbook(s[1], s[2], date, dhaka))); n++; }
  }
  check(`Star positions match a separate calculation, ${n} cases`, worst < 0.02, `largest difference ${worst.toFixed(4)} degrees`);
}
{
  // Published J2000 positions of well-known stars.
  const known = { 32349: [101.287, -16.716], 91262: [279.235, 38.784], 11767: [37.955, 89.264], 27989: [88.793, 7.407], 69673: [213.915, 19.182], 80763: [247.352, -26.432] };
  check('Catalogue positions of six famous stars', Object.entries(known).every(([id, [ra, dec]]) => { const s = Guide.starById.get(+id); return Math.abs(s[1] - ra) < 0.02 && Math.abs(s[2] - dec) < 0.02; }));
}
{
  let worst = 0;
  for (const key of ['s32349', 's80763', 's69673', 's30438']) for (const dir of [1, -1]) {
    const start = new Date('2026-06-01T00:00Z'), t = Astro.riseSet(Guide.coordinates(key), dir, start, dhaka);
    const p = Guide.locate(key, t, dhaka), later = Guide.locate(key, new Date(t.getTime() + 600000), dhaka);
    worst = Math.max(worst, Math.abs(p.alt + 0.567), (later.alt - p.alt) * dir > 0 ? 0 : 99);
  }
  check('Rising and setting stars are on the horizon', worst < 0.06, `largest error ${worst.toFixed(3)} degrees`);
}
{
  const full = Astro.nextPhase(180, new Date('2026-01-01T00:00Z'));
  check('Full Moon of January 2026', Math.abs(full - new Date('2026-01-03T10:03Z')) < 120000, full.toISOString());
}
{
  // Fixed national days in the official calendar.
  const day = (y, m, d) => { const b = Astro.banglaDate(y, m, d); return b && `${b.day} ${NAMES.monthsEn[b.month]} ${b.year}`; };
  const cases = [[2026, 2, 21, '8 Falgun 1432'], [2026, 3, 26, '12 Choitro 1432'], [2026, 4, 14, '1 Boishakh 1433'], [2026, 12, 16, '1 Poush 1433'],
    [2024, 2, 21, '8 Falgun 1430'], [2024, 3, 26, '12 Choitro 1430'], [2024, 4, 13, '30 Choitro 1430'], [2015, 2, 21, '9 Falgun 1421'], [2015, 4, 13, '30 Choitro 1421']];
  const bad = cases.filter(c => day(c[0], c[1], c[2]) !== c[3]);
  check('Bangla calendar on known days', !bad.length, bad.map(c => c[3] + ' got ' + day(c[0], c[1], c[2])).join('; '));
  let steps = true;
  for (let t = Date.UTC(1988, 3, 14), last = null; t < Date.UTC(2060, 0, 1); t += 864e5) {
    const g = new Date(t), b = Astro.banglaDate(g.getUTCFullYear(), g.getUTCMonth() + 1, g.getUTCDate());
    if (last && !(b.day === last.day + 1 && b.month === last.month) && !(b.day === 1 && b.month === (last.month + 1) % 12)) steps = false;
    last = b;
  }
  check('Bangla calendar has no gaps from 1988 to 2060', steps);
  check('Earlier Bangla dates are left out', Astro.banglaDate(1975, 1, 1) === null);
}
{
  const same = (y, m, d, h, min) => { const p = Astro.localParts(Astro.fromLocal(y, m, d, h, min, dhaka), dhaka); return p.y === y && p.m === m && p.d === d && p.h === h && p.min === min; };
  check('Local time survives a round trip', same(2004, 2, 10, 21, 0) && same(1971, 12, 16, 16, 31) && same(1905, 1, 1, 0, 5));
  check('Summer time of 2009 is respected', Astro.offsetAt(new Date('2009-08-01T00:00Z'), 'Asia/Dhaka') === 420 && Astro.offsetAt(new Date('2026-08-01T00:00Z'), 'Asia/Dhaka') === 360);
}
{
  let bad = [];
  const valid = key => ({ s: () => Guide.starById.has(+key.slice(1)), c: () => !!NAMES.constellations[key.slice(1)], d: () => !!NAMES.deep[key.slice(1)], b: () => !!NAMES.bodies[key.slice(1)] })[key[0]]();
  for (const key of [...Object.keys(NAMES.stories), ...NAMES.showpieces, ...NAMES.monthStar.map(m => m[2]), ...Object.keys(NAMES.stars).map(s => 's' + s)]) if (!valid(key)) bad.push(key);
  check('Every story and name belongs to a real object', !bad.length, bad.join(' '));
  check('88 constellations and 64 districts', Object.keys(NAMES.constellations).length === 88 && PLACES.filter(p => p.tz === 'Asia/Dhaka').length === 64);
  check('Search works in both languages', Guide.search(Guide.index(), 'লুব্ধক')[0].key === 's32349' && Guide.search(Guide.index(), 'jupiter')[0].key === 'bJupiter');
}
{
  // The full Moon really stands near the star each month is named after.
  let worst = 0;
  for (let month = 0; month < 12; month++) {
    let best = 180;
    for (const y of [2025, 2026, 2027]) for (let t = Date.UTC(y, 3 + month, 14); t < Date.UTC(y, 4 + month, 15);) {
      const full = Astro.nextPhase(180, new Date(t));
      const moon = Astro.bodies(full, dhaka).find(b => b.id === 'Moon'), star = Guide.locate(NAMES.monthStar[month][2], full, dhaka);
      if (full < Date.UTC(y, 4 + month, 15)) best = Math.min(best, separation(moon, star));
      t = full.getTime() + 864e5;
    }
    worst = Math.max(worst, best);
  }
  check('Full Moons fall near the stars that name the months', worst < 32, `largest distance ${worst.toFixed(0)} degrees`);
}
{
  let bad = 0;
  for (let i = 0; i < 24; i++) {
    const date = new Date(Date.UTC(2026, i, 9, 3 + i)), g = Guide.tonight(date, PLACES[i * 2]);
    if (g.up.length < 4 || g.up.some(u => u.alt < 5) || !(g.sunset < g.viewing && g.viewing < g.sunrise) || g.later.some(l => l.time > g.sunrise)) bad++;
  }
  check('The nightly guide has sights above the horizon all year', !bad, bad ? bad + ' nights failed' : '');
}
{
  // Phone held in known ways: [alpha, beta, gamma, screen angle, expected azimuth, altitude]
  const Point = require('./point.js');
  const cases = [[0, 90, 0, 0, 0, 0], [90, 90, 0, 0, 270, 0], [270, 90, 0, 0, 90, 0], [0, 135, 0, 0, 0, 45], [180, 120, 0, 0, 180, 30], [90, 0, -90, 90, 0, 0], [270, 0, 90, 270, 0, 0]];
  const bad = cases.filter(([a, b, g, s, az, alt]) => { const v = Point.toView(Point.basis(a, b, g, s)); return separation(v, { az, alt }) > 1e-4 || Math.abs(v.roll) > 1e-4; });
  check('Phone direction in seven known positions', !bad.length, bad.map(String).join(' | '));
  const turned = Point.toView(Point.basis(0, 120, 0, 0, 25));
  check('Correcting the compass turns the view clockwise', separation(turned, { az: 25, alt: 30 }) < 1e-6 && Math.abs(turned.roll) < 1e-6);
  check('Heading of a phone lying flat', Math.abs(Point.topHeading(270, 10, 5) - 90) < 1e-6);
  const cam = Point.basis(0, 120, 0), way = (alt, az) => Point.towards(cam, Astro.fromAltAz(alt, az)).way;
  check('Arrows point the right way', way(30, 60) === 'right' && way(30, 300) === 'left' && way(70, 0) === 'up' && way(5, 0) === 'down' && way(10, 170) === 'right' && way(10, 190) === 'left');
}
console.log(failed ? `\n${failed} failed` : '\nAll checks passed');
process.exitCode = failed ? 1 : 0;
