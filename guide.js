'use strict';
/*
 * Finds objects in the sky and describes them in words.
 * No page access, so tests can run it in Node.js.
 */
const Guide = (() => {
  const inNode = typeof module !== 'undefined';
  const S = inNode ? require('./astro.js') : Astro;
  const D = inNode ? require('./data.js') : SKY_DATA;
  const N = inNode ? require('./names.js').NAMES : NAMES;
  const A = inNode ? require('./lib/astronomy.js') : globalThis.Astronomy;

  const starById = new Map(D.stars.map(s => [s[0], s]));
  const conById = new Map();
  for (const c of D.cons) if (!conById.has(c[0])) conById.set(c[0], c);

  const digits = s => String(s).replace(/\d/g, d => '০১২৩৪৫৬৭৮৯'[d]);
  const num = (n, lang) => lang === 'bn' ? digits(n) : String(n);
  const pick = (lang, bn, en) => lang === 'bn' ? bn : en;

  // Keys: s = star, c = constellation, d = deep-sky object, b = Sun, Moon or planet.
  function coordinates(key) {
    const id = key.slice(1);
    if (key[0] === 's') { const s = starById.get(+id); return [s[1], s[2]]; }
    if (key[0] === 'c') { const c = conById.get(id); return [c[2], c[3]]; }
    if (key[0] === 'd') return [N.deep[id][2], N.deep[id][3]];
    return null;
  }

  function locate(key, date, place) {
    if (key[0] === 'b') return S.bodies(date, place).find(b => b.id === key.slice(1));
    const [ra, dec] = coordinates(key);
    return S.toAltAz(S.apply(S.skyMatrix(date, place), S.unit(ra, dec)));
  }

  function name(key, lang) {
    const id = key.slice(1);
    if (key[0] === 'b') return N.bodies[id][lang === 'bn' ? 0 : 1];
    if (key[0] === 'd') return N.deep[id][lang === 'bn' ? 0 : 1];
    if (key[0] === 'c') return pick(lang, N.constellations[id], conById.get(id)[1]);
    const s = starById.get(+id);
    if (lang === 'bn') return N.stars[id] || (s[7] ? s[7] + ' ' + (N.constellations[s[5]] || '') : s[6]) || 'তারা HIP ' + id;
    return s[6] || (s[7] ? s[7] + ' ' + s[5] : 'HIP ' + id);
  }

  const DIR = [['উত্তর', 'north'], ['উত্তর-পূর্ব', 'north-east'], ['পূর্ব', 'east'], ['দক্ষিণ-পূর্ব', 'south-east'],
    ['দক্ষিণ', 'south'], ['দক্ষিণ-পশ্চিম', 'south-west'], ['পশ্চিম', 'west'], ['উত্তর-পশ্চিম', 'north-west']];
  const direction = (az, lang) => DIR[Math.round(az / 45) % 8][lang === 'bn' ? 0 : 1];

  // A fist at arm's length covers about ten degrees.
  function whereText(p, lang) {
    if (p.alt < 0) return pick(lang, 'এখন দিগন্তের নিচে', 'Below the horizon now');
    if (p.alt > 75) return pick(lang, 'প্রায় মাথার উপরে', 'Almost overhead');
    const d = direction(p.az, lang), fists = Math.round(p.alt / 10);
    if (fists < 1) return pick(lang, `${d} দিকে, একদম দিগন্তের কাছে`, `Very low in the ${d}`);
    return pick(lang, `${d} দিকে, দিগন্ত থেকে ${digits(fists)} মুঠো উপরে`, `In the ${d}, ${fists} ${fists === 1 ? 'fist' : 'fists'} above the horizon`);
  }

  function clock(date, place, lang) {
    const p = S.localParts(date, place), h = p.h % 12 || 12, mm = String(p.min).padStart(2, '0');
    if (lang === 'en') return `${h}:${mm} ${p.h < 12 ? 'am' : 'pm'}`;
    const part = p.h < 4 ? 'রাত' : p.h < 6 ? 'ভোর' : p.h < 12 ? 'সকাল' : p.h < 15 ? 'দুপুর' : p.h < 18 ? 'বিকাল' : p.h < 20 ? 'সন্ধ্যা' : 'রাত';
    return `${part} ${digits(h)}${p.min ? ':' + digits(mm) : 'টা'}`;
  }

  const MONTHS = [['জানুয়ারি', 'January'], ['ফেব্রুয়ারি', 'February'], ['মার্চ', 'March'], ['এপ্রিল', 'April'], ['মে', 'May'], ['জুন', 'June'],
    ['জুলাই', 'July'], ['আগস্ট', 'August'], ['সেপ্টেম্বর', 'September'], ['অক্টোবর', 'October'], ['নভেম্বর', 'November'], ['ডিসেম্বর', 'December']];
  function dateText(date, place, lang, withYear = true) {
    const p = S.localParts(date, place);
    return `${num(p.d, lang)} ${MONTHS[p.m - 1][lang === 'bn' ? 0 : 1]}${withYear ? ' ' + num(p.y, lang) : ''}`;
  }
  function banglaDateText(date, place, lang) {
    const p = S.localParts(date, place), b = S.banglaDate(p.y, p.m, p.d);
    if (!b) return '';
    return pick(lang, `${digits(b.day)} ${N.months[b.month]} ${digits(b.year)}`, `${b.day} ${N.monthsEn[b.month]} ${b.year}`);
  }

  function moonName(angle, lang) {
    const a = ((angle % 360) + 360) % 360;
    const row = a < 6 || a >= 354 ? ['অমাবস্যা', 'New Moon'] : a < 84 ? ['শুক্লপক্ষের কাস্তে চাঁদ', 'Waxing crescent']
      : a < 96 ? ['শুক্লপক্ষের অর্ধেক চাঁদ', 'First quarter'] : a < 174 ? ['শুক্লপক্ষের বাড়ন্ত চাঁদ', 'Waxing gibbous']
        : a < 186 ? ['পূর্ণিমা', 'Full Moon'] : a < 264 ? ['কৃষ্ণপক্ষের কমতে থাকা চাঁদ', 'Waning gibbous']
          : a < 276 ? ['কৃষ্ণপক্ষের অর্ধেক চাঁদ', 'Last quarter'] : ['কৃষ্ণপক্ষের কাস্তে চাঁদ', 'Waning crescent'];
    return row[lang === 'bn' ? 0 : 1];
  }

  // What is worth looking at tonight: up at 9 pm, then what rises later.
  function tonight(date, place) {
    const e = S.eveningOf(date, place), up = [], later = [];
    // Later in the night, describe the sky at that moment instead of at 9 pm.
    const isLate = date > e.viewing && date < new Date(e.sunrise.getTime() - 45 * 60000), at = isLate ? date : e.viewing;
    for (const b of S.bodies(at, place)) {
      if (b.id === 'Sun' || (b.id !== 'Moon' && b.mag > 2)) continue;
      const key = 'b' + b.id;
      if (b.alt > 8) { up.push({ key, alt: b.alt, az: b.az, time: at }); continue; }
      const setsAt = S.riseSet(b.id, -1, e.sunset, place);
      const dusk = new Date(e.sunset.getTime() + 40 * 60000), early = locate(key, dusk, place);
      if (!isLate && early.alt > 6 && setsAt && setsAt < at) { up.push({ key, alt: early.alt, az: early.az, time: dusk }); continue; }
      const rises = S.riseSet(b.id, 1, e.sunset, place);
      if (rises && rises > new Date(at.getTime() - 60 * 60000) && rises < new Date(e.sunrise.getTime() - 60 * 60000)) later.push({ key, time: rises });
    }
    for (const key of N.showpieces) {
      const p = locate(key, at, place);
      const low = key === 's30438' || key === 'cCru' ? 5 : 18;
      if (p.alt > low && up.length < 9) up.push({ key, alt: p.alt, az: p.az, time: at });
    }
    later.sort((a, b) => a.time - b.time);
    return { ...e, viewing: at, up, later, moonAngle: S.moonPhase(at), moon: S.bodies(at, place).find(b => b.id === 'Moon') };
  }

  // Yearly meteor showers: month, day of the best night, meteors per hour under a perfect sky.
  const SHOWERS = [[1, 3, 'কোয়াড্রান্টিড', 'Quadrantid', 80], [4, 22, 'লাইরিড', 'Lyrid', 18], [5, 6, 'ইটা অ্যাকোয়ারিড', 'Eta Aquariid', 50],
    [8, 12, 'পার্সিড', 'Perseid', 100], [10, 21, 'ওরায়নিড', 'Orionid', 20], [11, 17, 'লিওনিড', 'Leonid', 10], [12, 14, 'জেমিনিড', 'Geminid', 120]];

  function upcoming(date, place) {
    const out = [];
    for (const [angle, bn, en] of [[180, 'পূর্ণিমা', 'Full Moon'], [0, 'অমাবস্যা', 'New Moon']]) {
      const when = S.nextPhase(angle, date);
      if (when) out.push({ when, bn, en });
    }
    const p = S.localParts(date, place);
    const showers = [p.y, p.y + 1].flatMap(y => SHOWERS.map(s => ({
      when: S.fromLocal(y, s[0], s[1], 23, 0, place), bn: `${s[2]} উল্কাবৃষ্টি`, en: `${s[3]} meteor shower`, shower: true
    }))).filter(s => s.when > date);
    out.push(showers[0]);
    let eclipse = A.SearchLunarEclipse(date);
    for (let i = 0; i < 12; i++) {
      const when = eclipse.peak.date;
      if (eclipse.kind !== 'penumbral' && locate('bMoon', when, place).alt > 0) {
        const total = eclipse.kind === 'total';
        out.push({ when, bn: total ? 'পূর্ণ চন্দ্রগ্রহণ' : 'আংশিক চন্দ্রগ্রহণ', en: total ? 'Total lunar eclipse' : 'Partial lunar eclipse', exact: true });
        break;
      }
      eclipse = A.NextLunarEclipse(eclipse.peak);
    }
    return out.sort((a, b) => a.when - b.when);
  }

  // Everything the search box can find.
  function index() {
    const list = [];
    for (const id of Object.keys(N.bodies)) list.push('b' + id);
    for (const id of Object.keys(N.stars)) list.push('s' + id);
    for (const id of Object.keys(N.deep)) list.push('d' + id);
    for (const id of conById.keys()) list.push('c' + id);
    for (const s of D.stars) if (s[6] && !N.stars[s[0]]) list.push('s' + s[0]);
    return list.map(key => ({ key, bn: name(key, 'bn'), en: name(key, 'en'), alias: key[0] === 'c' ? conById.get(key.slice(1))[5].toLowerCase() : '' }));
  }
  function search(list, text) {
    const q = text.trim().toLowerCase().normalize('NFC');
    if (!q) return [];
    const rank = x => {
      const names = [x.bn.normalize('NFC'), x.en.toLowerCase(), x.alias];
      return names.some(n => n === q) ? 0 : names.some(n => n.startsWith(q)) ? 1 : names.some(n => n.includes(q)) ? 2 : 3;
    };
    return list.map(x => [rank(x), x]).filter(r => r[0] < 3).sort((a, b) => a[0] - b[0]).slice(0, 12).map(r => r[1]);
  }

  return { starById, conById, digits, num, coordinates, locate, name, direction, whereText, clock, dateText, banglaDateText, moonName, tonight, upcoming, index, search };
})();

if (typeof module !== 'undefined') module.exports = Guide;
