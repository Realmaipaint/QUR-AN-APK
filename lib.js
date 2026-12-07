/* Pure helpers: qibla, distance, prayer times, Arabic text utils. No DOM here so it can be tested in Node. */
(function (root) {
  'use strict';
  var R = Math.PI / 180;
  var KAABA = { lat: 21.4225241, lng: 39.8261818 };

  function qiblaBearing(lat, lng) {
    var p1 = lat * R, p2 = KAABA.lat * R, dl = (KAABA.lng - lng) * R;
    var y = Math.sin(dl) * Math.cos(p2);
    var x = Math.cos(p1) * Math.sin(p2) - Math.sin(p1) * Math.cos(p2) * Math.cos(dl);
    return (Math.atan2(y, x) / R + 360) % 360;
  }

  function distanceKm(lat, lng) {
    var p1 = lat * R, p2 = KAABA.lat * R;
    var dp = p2 - p1, dl = (KAABA.lng - lng) * R;
    var a = Math.sin(dp / 2) * Math.sin(dp / 2) + Math.cos(p1) * Math.cos(p2) * Math.sin(dl / 2) * Math.sin(dl / 2);
    return 6371 * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  }

  /* ---------- Prayer times (same astronomy as the well-known PrayTimes algorithm) ---------- */
  var METHODS = {
    MWL: { n: 'Muslim World League', fajr: 18, isha: 17 },
    Egypt: { n: 'Egyptian General Authority', fajr: 19.5, isha: 17.5 },
    Makkah: { n: 'Umm al-Qura (Makkah)', fajr: 18.5, ishaMin: 90 },
    Karachi: { n: 'Karachi', fajr: 18, isha: 18 },
    ISNA: { n: 'ISNA (North America)', fajr: 15, isha: 15 }
  };

  function fix(a, b) { a = a - b * Math.floor(a / b); return a < 0 ? a + b : a; }
  function dsin(d) { return Math.sin(d * R); }
  function dcos(d) { return Math.cos(d * R); }
  function dtan(d) { return Math.tan(d * R); }
  function darcsin(x) { return Math.asin(x) / R; }
  function darccos(x) { return Math.acos(x) / R; }
  function darctan2(y, x) { return Math.atan2(y, x) / R; }
  function darccot(x) { return Math.atan(1 / x) / R; }

  function julian(y, m, d) {
    if (m <= 2) { y -= 1; m += 12; }
    var A = Math.floor(y / 100), B = 2 - A + Math.floor(A / 4);
    return Math.floor(365.25 * (y + 4716)) + Math.floor(30.6001 * (m + 1)) + d + B - 1524.5;
  }

  function sunPosition(jd) {
    var D = jd - 2451545.0;
    var g = fix(357.529 + 0.98560028 * D, 360);
    var q = fix(280.459 + 0.98564736 * D, 360);
    var L = fix(q + 1.915 * dsin(g) + 0.020 * dsin(2 * g), 360);
    var e = 23.439 - 0.00000036 * D;
    var RA = fix(darctan2(dcos(e) * dsin(L), dcos(L)) / 15, 24);
    return { decl: darcsin(dsin(e) * dsin(L)), eqt: q / 15 - RA };
  }

  /* returns {fajr,sunrise,dhuhr,asr,maghrib,isha} as Date objects (device time zone); NaN dates if sun never reaches the angle */
  function prayerTimes(date, lat, lng, methodKey, asrFactor) {
    var m = METHODS[methodKey] || METHODS.MWL;
    asrFactor = asrFactor || 1;
    var tz = -date.getTimezoneOffset() / 60;
    var jd = julian(date.getFullYear(), date.getMonth() + 1, date.getDate()) - lng / (15 * 24);

    function midDay(t) { return fix(12 - sunPosition(jd + t).eqt, 24); }
    function angleTime(angle, t, ccw) {
      var decl = sunPosition(jd + t).decl;
      var v = (-dsin(angle) - dsin(decl) * dsin(lat)) / (dcos(decl) * dcos(lat));
      if (v > 1 || v < -1) return NaN;
      var tt = darccos(v) / 15;
      return midDay(t) + (ccw ? -tt : tt);
    }
    function asrTime(t) {
      var decl = sunPosition(jd + t).decl;
      var angle = -darccot(asrFactor + dtan(Math.abs(lat - decl)));
      return angleTime(angle, t, false);
    }

    var p = { fajr: 5 / 24, sunrise: 6 / 24, dhuhr: 12 / 24, asr: 13 / 24, maghrib: 18 / 24, isha: 18 / 24 };
    var h;
    for (var i = 0; i < 2; i++) {
      h = {
        fajr: angleTime(m.fajr, p.fajr, true),
        sunrise: angleTime(0.833, p.sunrise, true),
        dhuhr: midDay(p.dhuhr),
        asr: asrTime(p.asr),
        maghrib: angleTime(0.833, p.maghrib, false),
        isha: m.ishaMin ? 0 : angleTime(m.isha, p.isha, false)
      };
      for (var k in h) p[k] = h[k] / 24;
    }
    var adj = tz - lng / 15;
    for (var key in h) h[key] += adj;
    h.dhuhr += 1 / 60;
    if (m.ishaMin) h.isha = h.maghrib + m.ishaMin / 60;

    var base = new Date(date.getFullYear(), date.getMonth(), date.getDate()).getTime();
    var out = {};
    for (var name in h) out[name] = new Date(base + h[name] * 3600000);
    return out;
  }

  var ORDER = ['fajr', 'sunrise', 'dhuhr', 'asr', 'maghrib', 'isha'];

  /* next prayer (sunrise is not a prayer, skipped) */
  function nextPrayer(now, lat, lng, methodKey) {
    var today = prayerTimes(now, lat, lng, methodKey);
    var names = ['fajr', 'dhuhr', 'asr', 'maghrib', 'isha'];
    for (var i = 0; i < names.length; i++) {
      if (today[names[i]] > now) return { name: names[i], time: today[names[i]] };
    }
    var tmr = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1, 12);
    var t2 = prayerTimes(tmr, lat, lng, methodKey);
    return { name: 'fajr', time: t2.fajr };
  }

  /* ---------- Arabic helpers ---------- */
  function normalizeArabic(s) {
    return String(s)
      .replace(/[ً-ٰٟۖ-ۭـ࣓-ࣿ]/g, '')
      .replace(/[آأإٱ]/g, 'ا')
      .replace(/ى/g, 'ي')
      .replace(/ة/g, 'ه')
      .replace(/ؤ/g, 'و')
      .replace(/ئ/g, 'ي')
      .replace(/\s+/g, ' ')
      .trim();
  }

  var BSM = 'بسم الله الرحمن الرحيم';

  /* In the Uthmani text the first ayah of every surah (except 1 and 9) starts with the Basmala. We show it on its own line. */
  function stripBismillah(text, surah, ayah) {
    if (ayah !== 1 || surah === 1 || surah === 9) return text;
    var words = text.split(' ');
    if (words.length > 4 && normalizeArabic(words.slice(0, 4).join(' ')) === BSM) return words.slice(4).join(' ');
    return text;
  }

  function toAr(n) {
    return String(n).replace(/\d/g, function (d) { return '٠١٢٣٤٥٦٧٨٩'[d]; });
  }

  function hizbInfo(hq) { return { hizb: Math.ceil(hq / 4), part: ((hq - 1) % 4) + 1 }; }

  function pad(n) { return (n < 10 ? '0' : '') + n; }
  function dayKey(d) { d = d || new Date(); return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); }

  var api = {
    KAABA: KAABA, METHODS: METHODS, ORDER: ORDER,
    qiblaBearing: qiblaBearing, distanceKm: distanceKm,
    prayerTimes: prayerTimes, nextPrayer: nextPrayer,
    normalizeArabic: normalizeArabic, stripBismillah: stripBismillah,
    toAr: toAr, hizbInfo: hizbInfo, dayKey: dayKey
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.QLib = api;
})(typeof window !== 'undefined' ? window : this);
