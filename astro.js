'use strict';
/*
 * Sky mathematics: positions, times and the Bangla calendar.
 * No page access, so tests can run it in Node.js.
 * Horizontal vectors use x = east, y = north, z = up.
 */
const Astro = (() => {
  const A = typeof module !== 'undefined' ? require('./lib/astronomy.js') : globalThis.Astronomy;
  const DEG = Math.PI / 180;
  const BODIES = ['Sun', 'Moon', 'Mercury', 'Venus', 'Mars', 'Jupiter', 'Saturn'];
  const DAY = 86400000;

  const observer = place => new A.Observer(place.lat, place.lon, 10);

  function unit(raDeg, decDeg) {
    const a = raDeg * DEG, d = decDeg * DEG;
    return [Math.cos(d) * Math.cos(a), Math.cos(d) * Math.sin(a), Math.sin(d)];
  }

  // 3x3 matrix from J2000 star coordinates to (east, north, up).
  // Includes precession, nutation and the rotation of the Earth.
  function skyMatrix(date, place) {
    const r = A.Rotation_EQJ_HOR(A.MakeTime(date), observer(place)).rot; // gives north, west, up
    return [
      [-r[0][1], -r[1][1], -r[2][1]],
      [r[0][0], r[1][0], r[2][0]],
      [r[0][2], r[1][2], r[2][2]]
    ];
  }

  const apply = (m, v) => [
    m[0][0] * v[0] + m[0][1] * v[1] + m[0][2] * v[2],
    m[1][0] * v[0] + m[1][1] * v[1] + m[1][2] * v[2],
    m[2][0] * v[0] + m[2][1] * v[1] + m[2][2] * v[2]
  ];

  function toAltAz(v) {
    return { alt: Math.asin(Math.max(-1, Math.min(1, v[2]))) / DEG, az: (Math.atan2(v[0], v[1]) / DEG + 360) % 360 };
  }
  function fromAltAz(alt, az) {
    const h = alt * DEG, a = az * DEG;
    return [Math.cos(h) * Math.sin(a), Math.cos(h) * Math.cos(a), Math.sin(h)];
  }

  // Air bends light, lifting objects near the horizon by up to half a degree.
  function refract(alt) {
    if (alt < -1) return alt;
    return alt + 1.02 / Math.tan((alt + 10.3 / (alt + 5.11)) * DEG) / 60;
  }
  function lift(v) {
    if (v[2] < -0.02 || v[2] > 0.5) return v;
    const p = toAltAz(v);
    return fromAltAz(refract(p.alt), p.az);
  }

  // Sun, Moon and planets as seen from this place.
  function bodies(date, place) {
    const time = A.MakeTime(date), o = observer(place);
    return BODIES.map(id => {
      const e = A.Equator(id, time, o, true, true);
      const h = A.Horizon(time, o, e.ra, e.dec);
      const ill = id === 'Sun' ? { mag: -26.7, phase_fraction: 1 } : A.Illumination(id, time);
      return { id, alt: h.altitude, az: h.azimuth, v: fromAltAz(h.altitude, h.azimuth), mag: ill.mag, lit: ill.phase_fraction, au: e.dist };
    });
  }

  const moonPhase = date => A.MoonPhase(date); // 0 new, 90 first quarter, 180 full, 270 last quarter

  function nextPhase(quarterAngle, date) {
    const t = A.SearchMoonPhase(quarterAngle, date, 40);
    return t && t.date;
  }

  // Next rise (+1) or set (-1) within a day. `target` is a body name or [ra, dec] in J2000 degrees.
  function riseSet(target, direction, date, place) {
    let body = target;
    if (Array.isArray(target)) {
      const j = A.EquatorFromVector(A.VectorFromSphere(new A.Spherical(target[1], target[0], 1), A.MakeTime(date)));
      A.DefineStar('Star1', j.ra, j.dec, 1000);
      body = 'Star1';
    }
    const t = A.SearchRiseSet(body, observer(place), direction, date, 1.1);
    return t && t.date;
  }

  // ---------- Local time ----------
  // Uses the real history of each time zone, such as Bangladesh's summer time in 2009.
  const formatters = {};
  function offsetAt(date, tz) {
    if (!tz) return -date.getTimezoneOffset();
    const f = formatters[tz] || (formatters[tz] = new Intl.DateTimeFormat('en-US', {
      timeZone: tz, hourCycle: 'h23', year: 'numeric', month: 'numeric', day: 'numeric', hour: 'numeric', minute: 'numeric', second: 'numeric'
    }));
    const p = {};
    for (const x of f.formatToParts(date)) p[x.type] = +x.value;
    return Math.round((Date.UTC(p.year, p.month - 1, p.day, p.hour, p.minute, p.second) - Math.floor(date.getTime() / 1000) * 1000) / 60000);
  }
  function localParts(date, place) {
    const d = new Date(date.getTime() + offsetAt(date, place.tz) * 60000);
    return { y: d.getUTCFullYear(), m: d.getUTCMonth() + 1, d: d.getUTCDate(), h: d.getUTCHours(), min: d.getUTCMinutes(), weekday: d.getUTCDay() };
  }
  function fromLocal(y, m, d, h, min, place) {
    const t = new Date(0);
    t.setUTCFullYear(y, m - 1, d);
    t.setUTCHours(h, min, 0, 0);
    const guess = new Date(t.getTime() - offsetAt(t, place.tz) * 60000);
    return new Date(t.getTime() - offsetAt(guess, place.tz) * 60000);
  }

  // The evening to describe: before 5 am it is still "last night".
  function eveningOf(date, place) {
    const p = localParts(new Date(date.getTime() - 5 * 3600000), place);
    const noon = fromLocal(p.y, p.m, p.d, 12, 0, place);
    const sunset = riseSet('Sun', -1, noon, place) || new Date(noon.getTime() + DAY / 4);
    const sunrise = riseSet('Sun', 1, sunset, place) || new Date(noon.getTime() + DAY * 0.75);
    return { sunset, sunrise, viewing: fromLocal(p.y, p.m, p.d, 21, 0, place) };
  }

  // Official Bangladesh calendar. Two versions: the one used until 2019, and
  // the revision since then. Older dates return null because practice varied.
  function banglaDate(y, m, d) {
    const leap = y % 4 === 0 && (y % 100 !== 0 || y % 400 === 0);
    const beforeNewYear = m < 4 || (m === 4 && d < 14);
    const startYear = beforeNewYear ? y - 1 : y;
    if (startYear < 1988) return null;
    const extra = leap && beforeNewYear ? 1 : 0; // the leap day falls in Falgun
    const lengths = startYear >= 2019
      ? [31, 31, 31, 31, 31, 31, 30, 30, 30, 30, 29 + extra, 30]
      : [31, 31, 31, 31, 31, 30, 30, 30, 30, 30, 30 + extra, 30];
    let days = Math.round((Date.UTC(y, m - 1, d) - Date.UTC(startYear, 3, 14)) / DAY), month = 0;
    while (days >= lengths[month]) { days -= lengths[month]; month++; }
    return { year: startYear - 593, month, day: days + 1 };
  }

  return { DEG, BODIES, unit, skyMatrix, apply, toAltAz, fromAltAz, refract, lift, bodies, moonPhase, nextPhase, riseSet, offsetAt, localParts, fromLocal, eveningOf, banglaDate };
})();

if (typeof module !== 'undefined') module.exports = Astro;
