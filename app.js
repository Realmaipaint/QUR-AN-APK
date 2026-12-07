/* Alƙur'ani — offline Qur'an PWA. All text/audio is stored in IndexedDB after the first download. */
'use strict';
(function () {
  var Q = window.QLib;
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var esc = function (s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); };
  var sleep = function (ms) { return new Promise(function (r) { setTimeout(r, ms); }); };
  var ar = Q.toAr;

  /* ---------- icons ---------- */
  var IC = {
    home: '<path d="M4 11l8-7 8 7v9h-5v-6H9v6H4z"/>',
    book: '<path d="M5 4h11a3 3 0 013 3v13H8a3 3 0 01-3-3z"/><path d="M5 17a3 3 0 013-3h11"/>',
    compass: '<circle cx="12" cy="12" r="9"/><path d="M15.5 8.5l-2 5-5 2 2-5z"/>',
    grid: '<path d="M4 4h6v6H4z M14 4h6v6h-6z M4 14h6v6H4z M14 14h6v6h-6z"/>',
    sliders: '<path d="M4 7h9 M17 7h3 M4 17h3 M11 17h9 M13 5v4 M7 15v4"/>',
    play: '<path d="M8 5l11 7-11 7z" fill="currentColor" stroke="none"/>',
    pause: '<path d="M7 5h3.5v14H7z M13.5 5H17v14h-3.5z" fill="currentColor" stroke="none"/>',
    next: '<path d="M6 5l9 7-9 7z M18 5v14"/>',
    prev: '<path d="M18 5l-9 7 9 7z M6 5v14"/>',
    back: '<path d="M15 5l-7 7 7 7"/>',
    down: '<path d="M12 4v11 M7 11l5 5 5-5 M5 20h14"/>',
    check: '<path d="M5 12.5l4.5 4.5L19 7.5"/>',
    bm: '<path d="M7 4h10v16l-5-4-5 4z"/>',
    search: '<circle cx="11" cy="11" r="6"/><path d="M16 16l4 4"/>',
    close: '<path d="M6 6l12 12 M18 6L6 18"/>',
    eye: '<path d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>',
    text: '<path d="M4 19l5-13 5 13 M6 14h6 M15 19l3.5-8.5L22 19 M16.3 16.5h4.4"/>',
    repeat: '<path d="M17 3l3 3-3 3 M20 6H8a4 4 0 00-4 4v1 M7 21l-3-3 3-3 M4 18h12a4 4 0 004-4v-1"/>',
    share: '<path d="M12 4v11 M8 8l4-4 4 4 M5 13v6h14v-6"/>',
    copy: '<path d="M9 9h10v11H9z M5 15V4h10"/>',
    trash: '<path d="M5 7h14 M9 7V4h6v3 M7 7l1 13h8l1-13"/>',
    clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
    beads: '<circle cx="12" cy="5" r="2"/><circle cx="18" cy="10" r="2"/><circle cx="16" cy="17" r="2"/><circle cx="8" cy="17" r="2"/><circle cx="6" cy="10" r="2"/>',
    target: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1"/>',
    pin: '<path d="M12 21s-7-6.2-7-11a7 7 0 0114 0c0 4.8-7 11-7 11z"/><circle cx="12" cy="10" r="2.5"/>',
    star: '<path d="M12 3l2.5 6.5L21 12l-6.5 2.5L12 21l-2.5-6.5L3 12l6.5-2.5z"/>',
    gear: '<circle cx="12" cy="12" r="3"/><path d="M12 3v3 M12 18v3 M3 12h3 M18 12h3 M5.6 5.6l2.1 2.1 M16.3 16.3l2.1 2.1 M18.4 5.6l-2.1 2.1 M7.7 16.3l-2.1 2.1"/>',
    head: '<path d="M4 15v-3a8 8 0 0116 0v3"/><path d="M4 14h3v6H5a1 1 0 01-1-1z M20 14h-3v6h2a1 1 0 001-1z"/>',
    send: '<path d="M4 11l16-7-7 16-2-7z"/>',
    info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v6 M12 7.5v.5"/>',
    right: '<path d="M9 5l7 7-7 7"/>',
    arR: '<path d="M5 12h14 M13 6l6 6-6 6"/>',
    arL: '<path d="M19 12H5 M11 6l-6 6 6 6"/>',
    reset: '<path d="M4 12a8 8 0 108-8 M4 4v5h5"/>',
    lock: '<path d="M6 11h12v9H6z M8.5 11V8a3.5 3.5 0 017 0v3"/>',
    globe: '<circle cx="12" cy="12" r="9"/><path d="M3 12h18 M12 3c3 3.2 3 14.8 0 18 M12 3c-3 3.2-3 14.8 0 18"/>'
  };
  function ic(n, s) { s = s || 22; return '<svg class="ic" width="' + s + '" height="' + s + '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + IC[n] + '</svg>'; }

  /* ---------- storage ---------- */
  var LS = {
    get: function (k, d) { try { var v = JSON.parse(localStorage.getItem(k)); return v == null ? d : v; } catch (e) { return d; } },
    set: function (k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* ignore */ } }
  };
  var S = Object.assign({ lang: 'en', reciter: 'ar.alafasy', quality: 'high', tr: 'off', theme: 'light', fs: 24, rate: 1, repeat: 1, loop: false, next: true, method: 'MWL', goal: 2 }, LS.get('nq.s', {}));
  var saveS = function () { LS.set('nq.s', S); };
  if (!S.v2) { S.fs = 24; S.v2 = 1; saveS(); }
  /* UI language: English by default; source strings are Hausa, looked up in window.QI18N. */
  var EN = window.QI18N || {};
  function tt(s) {
    var r = S.lang === 'ha' ? s : (EN[s] != null ? EN[s] : s);
    for (var i = 1; i < arguments.length; i++) r = r.split('{' + (i - 1) + '}').join(arguments[i]);
    return r;
  }
  function applyLang() {
    document.documentElement.lang = S.lang === 'ha' ? 'ha' : 'en';
    $$('[data-i18n]').forEach(function (e) { e.textContent = tt(e.dataset.i18n); });
    $$('[data-i18n-aria]').forEach(function (e) { e.setAttribute('aria-label', tt(e.dataset.i18nAria)); });
  }
  var LOC = LS.get('nq.loc', null);
  var BM = LS.get('nq.bm', []);
  var LAST = LS.get('nq.last', { n: 1 });
  var READ = LS.get('nq.read', { days: {}, all: [] });
  var TAS = LS.get('nq.tas', { k: 0, count: 0, day: {} });
  var BRMEM = LS.get('nq.br', {});

  var DB = {
    db: null,
    open: function () {
      return new Promise(function (ok, no) {
        var r = indexedDB.open('alquran', 1);
        r.onupgradeneeded = function () { r.result.createObjectStore('kv'); r.result.createObjectStore('audio'); };
        r.onsuccess = function () { DB.db = r.result; ok(); };
        r.onerror = function () { no(r.error); };
      });
    },
    req: function (store, mode, fn) {
      return new Promise(function (ok, no) {
        var t = DB.db.transaction(store, mode), r = fn(t.objectStore(store));
        t.oncomplete = function () { ok(r && r.result); };
        t.onerror = t.onabort = function () { no(t.error); };
      });
    },
    get: function (s, k) { return DB.req(s, 'readonly', function (o) { return o.get(k); }); },
    set: function (s, k, v) { return DB.req(s, 'readwrite', function (o) { return o.put(v, k); }); },
    del: function (s, k) { return DB.req(s, 'readwrite', function (o) { return o.delete(k); }); },
    keys: function (s, range) { return DB.req(s, 'readonly', function (o) { return o.getAllKeys(range); }); }
  };

  /* ---------- data ---------- */
  var RECITERS = [
    { id: 'ar.alafasy', ar: 'مشاري راشد العفاسي', en: 'Mishary Rashid Alafasy' },
    { id: 'ar.abdurrahmaansudais', ar: 'عبد الرحمن السديس', en: 'Abdurrahman As-Sudais' },
    { id: 'ar.saoodshuraym', ar: 'سعود الشريم', en: 'Saud Ash-Shuraim' },
    { id: 'ar.abdulbasitmurattal', ar: 'عبد الباسط عبد الصمد', en: 'Abdul Basit Abdus-Samad' },
    { id: 'ar.husary', ar: 'محمود خليل الحصري', en: 'Mahmoud Khalil Al-Husary' },
    { id: 'ar.minshawi', ar: 'محمد صديق المنشاوي', en: 'Muhammad Siddiq Al-Minshawi' },
    { id: 'ar.mahermuaiqly', ar: 'ماهر المعيقلي', en: 'Maher Al-Muaiqly' },
    { id: 'ar.hudhaify', ar: 'علي الحذيفي', en: 'Ali Al-Hudhaify' },
    { id: 'ar.ahmedajamy', ar: 'أحمد بن علي العجمي', en: 'Ahmed Al-Ajamy' },
    { id: 'ar.muhammadayyoub', ar: 'محمد أيوب', en: 'Muhammad Ayyoub' }
  ];
  var recOf = function (id) { return RECITERS.filter(function (r) { return r.id === id; })[0] || RECITERS[0]; };
  var TR_ED = { ha: 'ha.gumi', en: 'en.sahih' };
  var TR_NAME = { off: 'Babu', ha: 'Hausa (Abubakar Gumi)', en: 'English (Sahih Int.)' };
  var NAMES_HA = { fajr: 'Asuba', sunrise: 'Fitowar rana', dhuhr: 'Azahar', asr: "La'asar", maghrib: 'Magariba', isha: "Isha'i" };
  var NAMES_EN = { fajr: 'Fajr', sunrise: 'Sunrise', dhuhr: 'Dhuhr', asr: 'Asr', maghrib: 'Maghrib', isha: 'Isha' };
  var PN = function (k) { return (S.lang === 'ha' ? NAMES_HA : NAMES_EN)[k]; };
  var NAMES_AR = { fajr: 'الفجر', sunrise: 'الشروق', dhuhr: 'الظهر', asr: 'العصر', maghrib: 'المغرب', isha: 'العشاء' };
  var CITIES = [
    ['Kano', 12.0022, 8.5920], ['Abuja', 9.0765, 7.3986], ['Lagos', 6.5244, 3.3792], ['Kaduna', 10.5105, 7.4165],
    ['Sokoto', 13.0059, 5.2476], ['Katsina', 12.9908, 7.6018], ['Zaria', 11.0855, 7.7199], ['Maiduguri', 11.8311, 13.1510],
    ['Bauchi', 10.3158, 9.8442], ['Gombe', 10.2897, 11.1673], ['Jos', 9.8965, 8.8583], ['Ibadan', 7.3775, 3.9470],
    ['Ilorin', 8.4966, 4.5421], ['Minna', 9.6139, 6.5569], ['Birnin Kebbi', 12.4539, 4.1975], ['Dutse', 11.7594, 9.3389],
    ['Yola', 9.2035, 12.4954], ['Makkah', 21.4225, 39.8262], ['Madinah', 24.4672, 39.6111], ['Niamey', 13.5116, 2.1254], ['Accra', 5.6037, -0.1870]
  ];
  var SURAHS = [], AY = [], PAGES = [], JUZ = [], HZ = [], TR = null, TRKEY = null;

  function build(q) {
    SURAHS = q.surahs; AY = q.ayahs;
    AY.forEach(function (y) { y.x = Q.stripBismillah(y.t, y.s, y.a); });
    PAGES = []; JUZ = []; HZ = [];
    for (var i = 0; i < AY.length; i++) {
      var p = AY[i].p;
      if (!PAGES[p]) PAGES[p] = [i, i]; else PAGES[p][1] = i;
      if (!JUZ[AY[i].j]) JUZ[AY[i].j] = i;
      if (!HZ[AY[i].h]) HZ[AY[i].h] = i;
    }
  }
  var surahEnd = function (s) { var x = SURAHS[s - 1]; return x.start + x.count - 1; };
  var shortName = function (s) {
    var w = s.name.split(' ');
    return (w.length > 1 && Q.normalizeArabic(w[0]) === 'سوره') ? w.slice(1).join(' ') : s.name;
  };

  function fetchJSON(url, tries) {
    tries = tries || 3;
    var i = 0;
    var go = function () {
      return fetch(url).then(function (r) { if (!r.ok) throw new Error('HTTP ' + r.status); return r.json(); })
        .catch(function (e) { if (++i >= tries) throw e; return sleep(700 * i).then(go); });
    };
    return go();
  }

  function downloadQuran() {
    return fetchJSON('https://api.alquran.cloud/v1/quran/quran-uthmani').then(function (j) {
      var surahs = [], ayahs = [];
      j.data.surahs.forEach(function (s) {
        surahs.push({ n: s.number, name: s.name, en: s.englishName, tr: s.englishNameTranslation, type: s.revelationType, count: s.ayahs.length, start: s.ayahs[0].number });
        s.ayahs.forEach(function (a) { ayahs.push({ n: a.number, s: s.number, a: a.numberInSurah, t: a.text, j: a.juz, p: a.page, h: a.hizbQuarter, sj: !!a.sajda }); });
      });
      if (ayahs.length !== 6236 || surahs.length !== 114) throw new Error('Bayanan ba su cika ba');
      return { v: 1, surahs: surahs, ayahs: ayahs };
    });
  }

  /* translation: array of 6236 strings, index = ayah number - 1 */
  function loadTranslation(code, silent) {
    if (code === 'off') { TR = null; TRKEY = null; return Promise.resolve(true); }
    return DB.get('kv', 'tr:' + code).then(function (c) {
      if (c) { TR = c; TRKEY = code; return true; }
      if (!navigator.onLine) { if (!silent) toast(tt('Sai ka haɗa intanet sau ɗaya don sauke tarjama')); return false; }
      if (!silent) toast(tt('Ana sauke tarjama…'));
      var p = fetchJSON('https://api.alquran.cloud/v1/quran/' + TR_ED[code]).then(function (j) {
        var arr = [];
        j.data.surahs.forEach(function (s) { s.ayahs.forEach(function (a) { arr.push(a.text); }); });
        if (arr.length !== 6236) throw new Error('short');
        return arr;
      });
      if (code === 'ha') p = p.catch(hausaFallback);
      return p.then(function (arr) { return DB.set('kv', 'tr:' + code, arr).then(function () { TR = arr; TRKEY = code; if (!silent) toast(tt('An sauke tarjama')); return true; }); })
        .catch(function () { if (!silent) toast(tt('Ba a iya sauke tarjama ba. Gwada daga baya.')); return false; });
    });
  }
  function hausaFallback() {
    var arr = new Array(6236).fill(''), s = 1;
    var worker = function () {
      if (s > 114) return Promise.resolve();
      var n = s++;
      return fetchJSON('https://quranenc.com/api/v1/translation/sura/hausa_gummi/' + n).then(function (j) {
        j.result.forEach(function (r) { arr[SURAHS[n - 1].start - 1 + (+r.aya) - 1] = r.translation; });
      }).then(worker);
    };
    return Promise.all([worker(), worker(), worker(), worker(), worker(), worker()]).then(function () {
      if (arr.some(function (x) { return !x; })) throw new Error('incomplete');
      return arr;
    });
  }

  /* ---------- small UI helpers ---------- */
  var toastT;
  function toast(m) { var t = $('#toast'); t.textContent = m; t.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(function () { t.classList.remove('on'); }, 2800); }

  /* ---------- motion helpers ---------- */
  var T0 = Date.now();
  var reduced = function () { return !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches); };
  /* replay the staggered entrance animation on a screen */
  function enter(el) {
    if (!el) return;
    el.classList.remove('enter'); void el.offsetWidth; el.classList.add('enter');
    clearTimeout(el._et); el._et = setTimeout(function () { el.classList.remove('enter'); }, 1500);
  }
  /* animate an overlay/sheet out: show a throw-away copy that slides away while the real element hides instantly */
  function leave(el) {
    if (!el || el.hidden || reduced()) return;
    var g = el.cloneNode(true);
    g.classList.add('ghost'); g.hidden = false; g.setAttribute('aria-hidden', 'true'); g.inert = true;
    el.parentNode.appendChild(g);
    setTimeout(function () { if (g.parentNode) g.parentNode.removeChild(g); }, 320);
  }
  function pageAnim(cls) {
    var pg = $('#page'); if (!pg) return;
    pg.classList.remove('pg-l', 'pg-r', 'pg-f'); void pg.offsetWidth; pg.classList.add(cls);
  }
  /* splash: split the title into letters and sprinkle golden dust */
  (function initSplash() {
    var h = $('.sp-name');
    if (h) { var txt = h.textContent; h.textContent = ''; txt.split('').forEach(function (c, i) { var sp = document.createElement('span'); sp.textContent = c; sp.style.animationDelay = (1.05 + i * 0.07).toFixed(2) + 's'; h.appendChild(sp); }); }
    var d = $('.sp-dust');
    if (d) for (var i = 0; i < 16; i++) {
      var e = document.createElement('i'), z = 3 + Math.random() * 5;
      e.style.cssText = 'left:' + (Math.random() * 100).toFixed(1) + '%;width:' + z.toFixed(1) + 'px;height:' + z.toFixed(1) + 'px;animation-delay:' + (Math.random() * 5).toFixed(2) + 's;animation-duration:' + (4 + Math.random() * 4).toFixed(2) + 's';
      d.appendChild(e);
    }
  })();

  var OV = [];
  function pushOv(el, onclose) { OV.push({ el: el, onclose: onclose }); el.hidden = false; history.pushState({ ov: OV.length }, ''); }
  function closeOv(el) {
    if (OV.length && OV[OV.length - 1].el === el) { history.back(); return; }
    OV = OV.filter(function (o) { if (o.el === el) { leave(el); el.hidden = true; if (o.onclose) o.onclose(); return false; } return true; });
  }
  window.addEventListener('popstate', function () {
    var o = OV.pop();
    if (o) { leave(o.el); o.el.hidden = true; if (o.onclose) o.onclose(); }
  });

  function openSheet(html, mount) {
    var sh = $('#sheet');
    sh.innerHTML = html;
    $('#sheet-bg').hidden = false;
    if (!OV.some(function (o) { return o.el === sh; })) pushOv(sh, function () { leave($('#sheet-bg')); $('#sheet-bg').hidden = true; });
    sh.scrollTop = 0;
    if (mount) mount(sh);
    return sh;
  }
  var closeSheet = function () { closeOv($('#sheet')); };
  $('#sheet-bg').addEventListener('click', closeSheet);

  function openSub(title, build_, right) {
    var sub = $('#sub');
    sub.innerHTML = '<div class="sub-top"><button class="ib" data-x aria-label="' + tt('Koma baya') + '">' + ic('back') + '</button><h2>' + esc(title) + '</h2>' + (right ? '<button class="ib" data-r aria-label="' + esc(right.label) + '">' + ic(right.icon) + '</button>' : '<span class="sp"></span>') + '</div><div class="sub-in"></div>';
    $('[data-x]', sub).onclick = function () { closeOv(sub); };
    if (right) $('[data-r]', sub).onclick = right.fn;
    if (!OV.some(function (o) { return o.el === sub; })) pushOv(sub, function () { Sub.cleanup && Sub.cleanup(); Sub.cleanup = null; Sub.redraw = null; });
    Sub.redraw = null;
    build_($('.sub-in', sub));
    enter(sub);
  }
  var Sub = { cleanup: null, redraw: null };

  function applyTheme() {
    document.documentElement.dataset.theme = S.theme;
    document.documentElement.style.setProperty('--fs', S.fs + 'px');
    var m = $('meta[name=theme-color]');
    if (m) m.content = { light: '#1B8A22', sepia: '#2F7A35', dark: '#1A6B22' }[S.theme];
  }

  /* ---------- reading progress ---------- */
  function markRead(page) {
    var k = Q.dayKey(), d = READ.days[k] || (READ.days[k] = []);
    if (d.indexOf(page) < 0) d.push(page);
    if (READ.all.indexOf(page) < 0) READ.all.push(page);
    if (READ.all.length >= 604) { READ.all = []; READ.khatma = (READ.khatma || 0) + 1; toast(tt('Masha Allah! Ka kammala khatmah ɗaya 🎉')); }
    LS.set('nq.read', READ);
  }
  function streak() {
    var n = 0, d = new Date();
    if (!(READ.days[Q.dayKey(d)] || []).length) d.setDate(d.getDate() - 1);
    while ((READ.days[Q.dayKey(d)] || []).length) { n++; d.setDate(d.getDate() - 1); }
    return n;
  }

  /* ---------- downloads ---------- */
  var BRS = [128, 64, 192, 48, 40, 32];
  var netUrl = function (rid, n, b) { return 'https://cdn.islamic.network/quran/audio/' + b + '/' + rid + '/' + n + '.mp3'; };
  var brFor = function (rid) { return BRS[BRMEM[rid] || 0]; };

  var DL = {
    have: {}, job: null, wl: null,
    load: function (rid) {
      if (DL.have[rid]) return Promise.resolve(DL.have[rid]);
      return DB.keys('audio', IDBKeyRange.bound(rid + ':', rid + ':￿')).then(function (ks) {
        DL.have[rid] = new Set(ks.map(function (k) { return +k.slice(rid.length + 1); }));
        return DL.have[rid];
      });
    },
    surahCount: function (rid, s) {
      var set = DL.have[rid]; if (!set) return 0;
      var x = SURAHS[s - 1], c = 0;
      for (var n = x.start; n < x.start + x.count; n++) if (set.has(n)) c++;
      return c;
    },
    total: function (rid) { return DL.have[rid] ? DL.have[rid].size : 0; }
  };

  function pickBitrate(rid) {
    var key = 'br:' + rid + ':' + S.quality;
    return DB.get('kv', key).then(function (v) {
      if (v) return v;
      var order = S.quality === 'low' ? [64, 48, 128, 40, 32, 192] : [128, 64, 192, 48, 40, 32];
      var i = 0;
      var tryNext = function () {
        if (i >= order.length) throw new Error('no-audio');
        var b = order[i++];
        return fetch(netUrl(rid, 1, b)).then(function (r) { if (!r.ok) throw 0; return r.blob(); })
          .then(function () { return DB.set('kv', key, b).then(function () { return b; }); })
          .catch(function () { return tryNext(); });
      };
      return tryNext();
    });
  }

  function startDownload(rid, nums, label) {
    if (DL.job) { toast(tt('Ana sauke wani. Jira ya kare ko ka dakatar.')); return Promise.resolve(); }
    if (!navigator.onLine) { toast(tt('Babu intanet')); return Promise.resolve(); }
    return DL.load(rid).then(function (have) {
      var todo = nums.filter(function (n) { return !have.has(n); });
      if (!todo.length) { toast(tt('Duka an riga an sauke')); return; }
      return pickBitrate(rid).then(function (br) {
        var job = DL.job = { rid: rid, label: label, total: nums.length, done: nums.length - todo.length, cancel: false, err: null, failed: 0 };
        UI.dl(true);
        try { if (navigator.storage && navigator.storage.persist) navigator.storage.persist(); } catch (e) { /* ignore */ }
        try { if (navigator.wakeLock) navigator.wakeLock.request('screen').then(function (w) { DL.wl = w; }, function () { }); } catch (e) { /* ignore */ }
        var idx = 0;
        var worker = function () {
          if (job.cancel) return Promise.resolve();
          var n = todo[idx++];
          if (n === undefined) return Promise.resolve();
          var attempt = function (t) {
            return fetch(netUrl(rid, n, br)).then(function (r) { if (!r.ok) throw new Error('HTTP ' + r.status); return r.blob(); })
              .then(function (b) { return DB.set('audio', rid + ':' + n, b).then(function () { have.add(n); job.done++; UI.dl(); }); })
              .catch(function (e) {
                if (e && (e.name === 'QuotaExceededError' || /quota/i.test(e.message || ''))) { job.err = 'quota'; job.cancel = true; return; }
                if (job.cancel) return;
                if (t < 2) return sleep(700 * (t + 1)).then(function () { return attempt(t + 1); });
                if (++job.failed > 25) { job.err = 'net'; job.cancel = true; }
              });
          };
          return attempt(0).then(worker);
        };
        return Promise.all([worker(), worker(), worker(), worker()]).then(function () {
          DL.job = null;
          if (DL.wl) { try { DL.wl.release(); } catch (e) { /* ignore */ } DL.wl = null; }
          UI.dl(true); UI.refresh(); if (Sub.redraw) Sub.redraw();
          if (job.err === 'quota') toast(tt('Wayarka ta cika. A share wasu fayiloli sai a sake gwadawa.'));
          else if (job.err === 'net') toast(tt('Intanet ya katse. Za a ci gaba daga inda ya tsaya idan ka sake.'));
          else if (job.cancel) toast(tt('An dakatar. Abin da aka sauke yana nan.'));
          else toast(tt('An gama saukewa: ') + label);
        });
      }, function () { toast(tt('Ba a iya haɗawa da sabar sauti ba')); });
    });
  }
  function deleteReciterAudio(rid) {
    return DB.del('audio', IDBKeyRange.bound(rid + ':', rid + ':￿')).then(function () { DL.have[rid] = new Set(); UI.refresh(); if (Sub.redraw) Sub.redraw(); toast(tt('An share')); });
  }
  var surahNums = function (s) { var x = SURAHS[s - 1], a = []; for (var i = 0; i < x.count; i++) a.push(x.start + i); return a; };
  var allNums = function () { var a = []; for (var i = 1; i <= 6236; i++) a.push(i); return a; };

  /* ---------- player ---------- */
  var P = { a: new Audio(), cur: 0, start: 0, end: 0, playing: false, rep: 0, tk: 0, obj: null, local: false, sleepT: null, pre: null };
  P.a.preload = 'auto';
  P.a.addEventListener('ended', function () { P.ended(); });
  P.a.addEventListener('play', function () { P.playing = true; UI.player(); });
  P.a.addEventListener('pause', function () { if (!P.a.ended) { P.playing = false; UI.player(); } });
  P.a.addEventListener('error', function () { P.fail(); });
  P.a.addEventListener('playing', function () {
    P.ready = true;
    if (!P.local && BRMEM[S.reciter]) LS.set('nq.br', BRMEM);
    if (!P.counted) { P.counted = true; var pg = AY[P.cur - 1].p; markRead(pg); }
  });

  P.playFrom = function (n, end) {
    P.start = n; P.end = end || surahEnd(AY[n - 1].s); P.rep = 0;
    return P.playN(n);
  };
  P.playN = function (n) {
    var tk = ++P.tk;
    P.cur = n; P.counted = false; P.ready = false;
    UI.ayah(n);
    return DB.get('audio', S.reciter + ':' + n).catch(function () { return null; }).then(function (blob) {
      if (tk !== P.tk) return;
      if (P.obj) { URL.revokeObjectURL(P.obj); P.obj = null; }
      var url;
      if (blob) { url = P.obj = URL.createObjectURL(blob); P.local = true; }
      else {
        if (!navigator.onLine) { toast(tt('Babu intanet. Wannan ayar ba ta cikin wayarka ba tukuna: sauke ta.')); P.a.pause(); return; }
        url = netUrl(S.reciter, n, brFor(S.reciter)); P.local = false;
      }
      P.a.src = url; P.a.defaultPlaybackRate = S.rate; P.a.playbackRate = S.rate;
      var pr = P.a.play();
      if (pr && pr.catch) pr.catch(function (e) { if (e && e.name === 'NotAllowedError') { P.playing = false; UI.player(); } });
      P.meta(n); P.preload(n + 1);
    });
  };
  P.preload = function (n) {
    if (n > 6236 || n > P.end + 1) return;
    DL.load(S.reciter).then(function (set) {
      if (set.has(n) || !navigator.onLine) return;
      P.pre = new Audio(); P.pre.preload = 'auto'; P.pre.src = netUrl(S.reciter, n, brFor(S.reciter));
    });
  };
  P.fail = function () {
    if (P.local || !P.a.getAttribute('src')) return;
    var rid = S.reciter; BRMEM[rid] = (BRMEM[rid] || 0) + 1;
    if (BRMEM[rid] >= BRS.length) { BRMEM[rid] = 0; toast(tt('Ba a samu sautin ba. Duba intanet ɗinka.')); P.a.pause(); return; }
    P.a.src = netUrl(rid, P.cur, brFor(rid));
    var pr = P.a.play(); if (pr && pr.catch) pr.catch(function () { });
  };
  P.ended = function () {
    if (S.repeat === 0 || P.rep + 1 < S.repeat) { P.rep++; P.a.currentTime = 0; P.a.play(); return; }
    P.rep = 0;
    if (P.cur < P.end) { P.playN(P.cur + 1); return; }
    if (S.loop) { P.playN(P.start); return; }
    var s = AY[P.cur - 1].s;
    if (S.next && s < 114) { P.start = P.cur + 1; P.end = surahEnd(s + 1); P.playN(P.cur + 1); return; }
    P.playing = false; P.ready = false; UI.player();
  };
  P.toggle = function () {
    var inReader = !$('#reader').hidden, onPage = P.cur && AY[P.cur - 1].p === R.page;
    if (P.ready && !P.a.ended && (P.playing || onPage || !inReader)) {
      if (P.a.paused) { var pr = P.a.play(); if (pr && pr.catch) pr.catch(function () { }); } else P.a.pause();
      return;
    }
    if (inReader && !onPage) { UI.playHere(); return; }
    if (P.cur) P.playN(P.cur); else UI.playHere();
  };
  P.next = function () { if (P.cur && P.cur < 6236) { P.rep = 0; if (P.cur >= P.end) P.end = surahEnd(AY[P.cur].s); P.playN(P.cur + 1); } };
  P.prev = function () { if (P.cur > 1) { P.rep = 0; P.playN(P.cur - 1); } };
  P.stop = function () { P.tk++; P.ready = false; P.a.pause(); P.playing = false; UI.player(); };
  P.sleep = function (min) {
    clearTimeout(P.sleepT); P.sleepAt = 0;
    if (min) { P.sleepAt = Date.now() + min * 60000; P.sleepT = setTimeout(function () { P.a.pause(); P.sleepAt = 0; toast(tt('Mai ƙidayar barci ya dakatar da sauti')); }, min * 60000); }
  };
  P.meta = function (n) {
    if (!('mediaSession' in navigator) || typeof MediaMetadata === 'undefined') return;
    var y = AY[n - 1], s = SURAHS[y.s - 1];
    navigator.mediaSession.metadata = new MediaMetadata({ title: s.en + ' · ' + y.a, artist: recOf(S.reciter).en, album: 'Alƙur\'ani' });
    navigator.mediaSession.setActionHandler('play', function () { P.toggle(); });
    navigator.mediaSession.setActionHandler('pause', function () { P.toggle(); });
    navigator.mediaSession.setActionHandler('nexttrack', P.next);
    navigator.mediaSession.setActionHandler('previoustrack', P.prev);
  };

  /* ---------- UI facade ---------- */
  var R = { page: 1, hifz: false, t: null };
  var UI = {};
  var TABS = [['home', 'Gida', 'home'], ['index', 'Fihirisa', 'book'], ['qibla', 'Qibla', 'compass'], ['more', 'Ƙari', 'grid']];
  var CUR = 'home';

  var prevTab = null;
  function show(tab) {
    var changed = tab !== prevTab; prevTab = tab;
    CUR = tab;
    $$('.view').forEach(function (v) { v.hidden = v.id !== 'v-' + tab; });
    $$('#nav button').forEach(function (b) { b.classList.toggle('on', b.dataset.t === tab); });
    ({ home: renderHome, index: renderIndex, qibla: renderQibla, more: renderMore })[tab]();
    if (tab !== 'qibla') stopCompass();
    if (changed) enter($('#v-' + tab));
  }
  UI.refresh = function () { if (CUR) { var keep = $('#v-' + CUR).scrollTop; show(CUR); $('#v-' + CUR).scrollTop = keep; } };

  function nav() {
    $('#nav').innerHTML = TABS.map(function (t) { return '<button data-t="' + t[0] + '">' + ic(t[2]) + '<span>' + tt(t[1]) + '</span></button>'; }).join('');
    $$('#nav button').forEach(function (b) { b.onclick = function () { show(b.dataset.t); }; });
  }

  /* download banner + live progress bits */
  var dlRaf = 0;
  UI.dl = function (force) {
    if (!force && dlRaf) return;
    var run = function () {
      dlRaf = 0;
      var j = DL.job, bar = $('#dlbar');
      if (!j) { bar.hidden = true; return; }
      bar.hidden = false;
      bar.innerHTML = '<div class="grow"><b>' + tt('Ana sauke: ') + esc(j.label) + '</b><div class="prog" style="margin-top:6px"><i style="width:' + (100 * j.done / j.total).toFixed(1) + '%"></i></div></div><span class="sm muted">' + j.done + '/' + j.total + '</span><button class="btn sm ghost" id="dl-cancel">' + tt('Dakata') + '</button>';
      $('#dl-cancel').onclick = function () { j.cancel = true; };
      $$('[data-prog="' + j.rid + '"]').forEach(function (e) { e.querySelector('i').style.width = (100 * DL.total(j.rid) / 6236).toFixed(1) + '%'; var s = e.parentNode.querySelector('.cnt'); if (s) s.textContent = DL.total(j.rid) + ' / 6236'; });
    };
    if (force) run(); else dlRaf = requestAnimationFrame(run);
  };

  /* player bars */
  UI.player = function () {
    var pb = $('#pbar');
    if (pb.dataset.ready) $('#p-play').innerHTML = ic(P.playing ? 'pause' : 'play', 26);
    var mini = $('#mini');
    if (P.cur && $('#reader').hidden) {
      var y = AY[P.cur - 1], s = SURAHS[y.s - 1];
      mini.hidden = false;
      mini.innerHTML = '<button class="grow" id="mini-open" style="text-align:left;color:inherit"><b>' + esc(s.en) + ' · ' + y.a + '</b><div class="sm" style="opacity:.8">' + esc(recOf(S.reciter).en) + '</div></button><button class="ib" id="mini-play">' + ic(P.playing ? 'pause' : 'play', 24) + '</button><button class="ib" id="mini-stop">' + ic('close', 20) + '</button>';
      $('#mini-open').onclick = function () { openReader(AY[P.cur - 1].p, P.cur); };
      $('#mini-play').onclick = P.toggle;
      $('#mini-stop').onclick = function () { P.stop(); P.cur = 0; mini.hidden = true; };
    } else mini.hidden = true;
  };

  UI.ayah = function (n) {
    LAST = { n: n }; LS.set('nq.last', LAST);
    if ($('#reader').hidden) { UI.player(); return; }
    var y = AY[n - 1];
    if (y.p !== R.page) { R.page = y.p; renderPage(n); } else highlight(n, true);
    UI.player();
  };
  UI.playHere = function () {
    var a = PAGES[R.page][0] + 1;
    P.playFrom(a);
  };

  /* ---------- reader ---------- */
  function openReader(page, n) {
    R.page = page;
    var rd = $('#reader');
    if (rd.hidden) pushOv(rd, function () { clearTimeout(R.t); UI.player(); });
    renderPage(n);
    setupPbar();
    UI.player();
  }
  function setupPbar() {
    var pb = $('#pbar');
    pb.dataset.ready = '1';
    pb.innerHTML = '<button class="ib" id="p-prev" aria-label="' + tt('Ayar baya') + '">' + ic('prev') + '</button><button class="ib main" id="p-play" aria-label="' + tt('Kunna/dakata') + '">' + ic('play', 26) + '</button><button class="ib" id="p-next" aria-label="' + tt('Aya ta gaba') + '">' + ic('next') + '</button><button class="rec" id="p-rec"><b>' + esc(recOf(S.reciter).en) + '</b><small>' + tt('Danna don canza malami') + '</small></button><button class="ib" id="p-opt" aria-label="' + tt('Zaɓuɓɓukan sauti') + '">' + ic('repeat') + '</button>';
    $('#p-prev').onclick = P.prev; $('#p-next').onclick = P.next; $('#p-play').onclick = P.toggle;
    $('#p-rec').onclick = reciterSheet; $('#p-opt').onclick = audioOptsSheet;
    $('#p-play').innerHTML = ic(P.playing ? 'pause' : 'play', 26);
  }
  function renderPage(hn) {
    var pr = PAGES[R.page], first = AY[pr[0]], s = SURAHS[first.s - 1];
    var hz = Q.hizbInfo(first.h);
    $('#rd-title').textContent = s.name;
    $('#rd-info').innerHTML = '<span>' + tt('Juzu\'i ') + first.j + '</span><span>Hizb ' + hz.hizb + ' · ' + hz.part + '/4</span><span>' + tt('Shafi ') + R.page + '</span>';
    $('#pg-jump').textContent = R.page + ' / 604';
    var h = '', open = false, tr = !!TR;
    for (var i = pr[0]; i <= pr[1]; i++) {
      var y = AY[i];
      if (y.a === 1) {
        if (open) { h += '</p>'; open = false; }
        var ss = SURAHS[y.s - 1];
        if (i !== pr[0]) h += '<div class="shead"><div class="sname">' + ss.name + '</div><div class="smeta">' + (ss.type === 'Meccan' ? tt('Makka') : tt('Madina')) + ' · ' + ss.count + tt(' ayoyi') + '</div></div>';
        if (y.s !== 1 && y.s !== 9) h += '<div class="bsm">بِسْمِ ٱللَّهِ ٱلرَّحْمَٰنِ ٱلرَّحِيمِ</div>';
      }
      var end = '<span class="end">' + ar(y.a) + '</span>' + (y.sj ? '<span class="end" title="' + tt('Sujada') + '">۩</span>' : '');
      if (tr) h += '<div class="rowa"><p class="ay" data-n="' + y.n + '">' + y.x + end + '</p><p class="tr">' + esc(TR[i] || '') + '</p></div>';
      else { if (!open) { h += '<p class="flow">'; open = true; } h += '<span class="ay" data-n="' + y.n + '">' + y.x + end + '</span> '; }
    }
    if (open) h += '</p>';
    var pg = $('#page'); pg.innerHTML = h;
    $('#rd-body').classList.toggle('hifz', R.hifz);
    $('#rd-hifz').classList.toggle('on', R.hifz);
    BM.forEach(function (n) { var e = $('.ay[data-n="' + n + '"]', pg); if (e) e.classList.add('bm'); });
    if (hn) highlight(hn, true); else if (P.cur) highlight(P.cur, false);
    if (!hn) $('#rd-body').scrollTop = 0;
    LAST = { n: hn || first.n }; if (!P.cur) LS.set('nq.last', LAST);
    clearTimeout(R.t); var page = R.page; R.t = setTimeout(function () { markRead(page); }, 6000);
  }
  function highlight(n, scroll) {
    $$('#page .ay.playing').forEach(function (e) { e.classList.remove('playing'); });
    var e = $('#page .ay[data-n="' + n + '"]');
    if (!e) return;
    if (P.playing || scroll) e.classList.add('playing');
    if (scroll) { var b = $('#rd-body'), r = e.getBoundingClientRect(), br = b.getBoundingClientRect(); if (r.top < br.top + 20 || r.bottom > br.bottom - 20) e.scrollIntoView({ block: 'center', behavior: 'smooth' }); }
  }
  function turn(d) {
    var p = Math.min(604, Math.max(1, R.page + d));
    if (p === R.page) return;
    R.page = p; renderPage(); pageAnim(d > 0 ? 'pg-l' : 'pg-r');
  }
  function ayahSheet(n) {
    var y = AY[n - 1], s = SURAHS[y.s - 1], bm = BM.indexOf(n) >= 0;
    openSheet('<div class="sh-t" dir="rtl" lang="ar">' + esc(s.name) + ' · ' + ar(y.a) + '</div><div class="sh-ar" dir="rtl" lang="ar">' + y.x + '</div>' + (TR ? '<p class="sh-tr">' + esc(TR[n - 1] || '') + '</p>' : '') +
      '<div class="sh-act"><button class="btn" id="a-play">' + ic('play', 18) + ' ' + tt('Saurara daga nan') + '</button><button class="btn ghost" id="a-bm">' + ic('bm', 18) + (' ' + tt(bm ? 'Cire alama' : 'Saka alama')) + '</button><button class="btn ghost" id="a-copy">' + ic('copy', 18) + ' ' + tt('Kwafi') + '</button><button class="btn ghost" id="a-share">' + ic('share', 18) + ' ' + tt('Raba') + '</button></div>' +
      '<div class="sh-act"><button class="btn ghost" id="a-rng">' + ic('repeat', 18) + ' ' + tt('Maimaita wannan aya') + '</button><button class="btn ghost" id="a-dl">' + ic('down', 18) + ' ' + tt('Sauke sura') + '</button></div>',
      function (sh) {
        $('#a-play').onclick = function () { closeSheet(); P.playFrom(n); };
        $('#a-bm').onclick = function () { toggleBm(n); closeSheet(); };
        var text = y.x + ' ﴿' + ar(y.a) + '﴾ [' + s.en + ' ' + y.s + ':' + y.a + ']' + (TR ? '\n' + TR[n - 1] : '');
        $('#a-copy').onclick = function () { (navigator.clipboard ? navigator.clipboard.writeText(text) : Promise.reject()).then(function () { toast(tt('An kwafi')); }, function () { toast(tt('Ba a iya kwafi ba')); }); closeSheet(); };
        $('#a-share').onclick = function () { if (navigator.share) navigator.share({ text: text }).catch(function () { }); else toast(tt('Wannan na’ura ba ta tallafa wa raba ba')); closeSheet(); };
        $('#a-rng').onclick = function () { S.repeat = 0; saveS(); closeSheet(); P.playFrom(n, n); toast(tt('Ana maimaita aya ɗaya. Ka canza a zaɓuɓɓukan sauti.')); };
        $('#a-dl').onclick = function () { closeSheet(); startDownload(S.reciter, surahNums(y.s), s.en + ' · ' + recOf(S.reciter).en); };
      });
  }
  function toggleBm(n) {
    var i = BM.indexOf(n);
    if (i >= 0) BM.splice(i, 1); else BM.unshift(n);
    LS.set('nq.bm', BM);
    var e = $('#page .ay[data-n="' + n + '"]'); if (e) e.classList.toggle('bm', i < 0);
    toast(i < 0 ? tt('An saka alama') : tt('An cire alama'));
  }

  function reciterSheet() {
    Promise.all(RECITERS.map(function (r) { return DL.load(r.id); })).then(function () {
      openSheet('<div class="sh-t">' + tt('Zaɓi malami') + '</div>' + RECITERS.map(function (r) {
        var c = DL.total(r.id);
        return '<button class="opt' + (r.id === S.reciter ? ' on' : '') + '" data-r="' + r.id + '"><span class="radio"></span><span class="grow"><b>' + esc(r.en) + '</b><div class="sm muted ar" dir="rtl" style="text-align:left">' + r.ar + '</div></span>' + (c ? '<span class="chip' + (c >= 6236 ? '' : ' off') + '">' + (c >= 6236 ? tt('An sauke') : Math.round(100 * c / 6236) + '%') + '</span>' : '') + '</button>';
      }).join(''), function (sh) {
        $$('[data-r]', sh).forEach(function (b) { b.onclick = function () { setReciter(b.dataset.r); closeSheet(); }; });
      });
    });
  }
  function setReciter(id) {
    S.reciter = id; saveS();
    var b = $('#p-rec b'); if (b) b.textContent = recOf(id).en;
    if (P.cur && P.playing) P.playN(P.cur);
    if (Sub.redraw) Sub.redraw();
  }

  function audioOptsSheet() {
    var y = AY[(P.cur || PAGES[R.page][0] + 1) - 1], sno = y.s;
    DL.load(S.reciter).then(function () {
      var done = DL.surahCount(S.reciter, sno), tot = SURAHS[sno - 1].count;
      var seg = function (key, vals, lab) { return '<div class="seg" data-k="' + key + '">' + vals.map(function (v, i) { return '<button data-v="' + v + '"' + (String(S[key]) === String(v) ? ' class="on"' : '') + '>' + lab[i] + '</button>'; }).join('') + '</div>'; };
      var sw = function (id, on, t) { return '<div class="row" style="min-height:52px"><span class="grow">' + t + '</span><button class="switch' + (on ? ' on' : '') + '" id="' + id + '" role="switch" aria-checked="' + on + '"></button></div>'; };
      openSheet('<div class="sh-t">' + tt('Zaɓuɓɓukan sauti') + '</div>' +
        '<div class="h2" style="margin-top:6px">' + tt('Gudu') + '</div>' + seg('rate', [0.75, 1, 1.25, 1.5], ['0.75×', '1×', '1.25×', '1.5×']) +
        '<div class="h2">' + tt('Maimaita kowace aya') + '</div>' + seg('repeat', [1, 2, 3, 5, 0], ['1', '2', '3', '5', '∞']) +
        '<div style="margin-top:6px">' + sw('o-loop', S.loop, tt('Maimaita jerin (daga farkon inda ka fara)')) + sw('o-next', S.next, tt('Ci gaba zuwa sura ta gaba')) + '</div>' +
        '<div class="h2">' + tt('Mai ƙidayar barci') + '</div>' +
        '<div class="seg" data-sl>' + [[0, 'Babu'], [15, '15m'], [30, '30m'], [60, '60m']].map(function (v) { return '<button data-m="' + v[0] + '">' + tt(v[1]) + '</button>'; }).join('') + '</div>' +
        '<div class="h2">' + tt('Wannan sura a wayarka') + '</div>' +
        '<div class="card line"><div class="row"><span class="grow"><b>' + esc(SURAHS[sno - 1].en) + '</b><div class="sm muted">' + esc(recOf(S.reciter).en) + ' · ' + done + '/' + tot + tt(' ayoyi') + '</div></span>' +
        (done >= tot ? '<span class="chip">' + tt('An sauke') + '</span>' : '<button class="btn sm" id="o-dl">' + ic('down', 16) + ' ' + tt('Sauke') + '</button>') + '</div></div>',
        function (sh) {
          $$('.seg[data-k]', sh).forEach(function (g) { $$('button', g).forEach(function (b) { b.onclick = function () { var v = parseFloat(b.dataset.v); S[g.dataset.k] = v; saveS(); $$('button', g).forEach(function (x) { x.classList.toggle('on', x === b); }); if (g.dataset.k === 'rate') { P.a.playbackRate = v; P.a.defaultPlaybackRate = v; } }; }); });
          $('#o-loop').onclick = function () { S.loop = !S.loop; saveS(); this.classList.toggle('on', S.loop); };
          $('#o-next').onclick = function () { S.next = !S.next; saveS(); this.classList.toggle('on', S.next); };
          $$('[data-sl] button', sh).forEach(function (b) { b.onclick = function () { P.sleep(+b.dataset.m); $$('[data-sl] button', sh).forEach(function (x) { x.classList.toggle('on', x === b); }); toast(+b.dataset.m ? tt('Zai dakata bayan mintuna {0}', b.dataset.m) : tt('An kashe mai ƙidayar barci')); }; });
          var d = $('#o-dl'); if (d) d.onclick = function () { closeSheet(); startDownload(S.reciter, surahNums(sno), SURAHS[sno - 1].en + ' · ' + recOf(S.reciter).en); };
        });
    });
  }

  function readerCfgSheet() {
    openSheet('<div class="sh-t">' + tt('Saitunan karatu') + '</div>' +
      '<div class="h2" style="margin-top:4px">' + tt('Girman rubutu') + '</div><input type="range" id="c-fs" min="18" max="40" step="1" value="' + S.fs + '">' +
      '<div class="h2">' + tt('Tarjama') + '</div><div class="seg" id="c-tr">' + ['off', 'ha', 'en'].map(function (k) { return '<button data-v="' + k + '"' + (S.tr === k ? ' class="on"' : '') + '>' + tt(({ off: 'Babu', ha: 'Hausa', en: 'English' })[k]) + '</button>'; }).join('') + '</div>' +
      '<div class="h2">' + tt('Launi') + '</div><div class="seg" id="c-th">' + [['light', 'Haske'], ['sepia', 'Sepia'], ['dark', 'Duhu']].map(function (k) { return '<button data-v="' + k[0] + '"' + (S.theme === k[0] ? ' class="on"' : '') + '>' + tt(k[1]) + '</button>'; }).join('') + '</div>',
      function (sh) {
        $('#c-fs').oninput = function () { S.fs = +this.value; document.documentElement.style.setProperty('--fs', S.fs + 'px'); };
        $('#c-fs').onchange = saveS;
        $$('#c-tr button', sh).forEach(function (b) { b.onclick = function () { S.tr = b.dataset.v; saveS(); $$('#c-tr button', sh).forEach(function (x) { x.classList.toggle('on', x === b); }); loadTranslation(S.tr).then(function (ok) { if (!ok) { S.tr = 'off'; saveS(); } renderPage(P.cur && AY[P.cur - 1].p === R.page ? P.cur : 0); }); }; });
        $$('#c-th button', sh).forEach(function (b) { b.onclick = function () { S.theme = b.dataset.v; saveS(); applyTheme(); $$('#c-th button', sh).forEach(function (x) { x.classList.toggle('on', x === b); }); }; });
      });
  }

  function pageJump() {
    openSheet('<div class="sh-t">' + tt('Tafi shafi (١–٦٠٤)') + '</div><div class="row"><input class="inp" id="pj" type="number" inputmode="numeric" min="1" max="604" value="' + R.page + '"><button class="btn" id="pj-go">' + tt('Tafi') + '</button></div>', function () {
      var go = function () { var v = Math.min(604, Math.max(1, +$('#pj').value || 1)); closeSheet(); R.page = v; renderPage(); pageAnim('pg-f'); };
      $('#pj-go').onclick = go; $('#pj').onkeydown = function (e) { if (e.key === 'Enter') go(); };
    });
  }

  function bindReader() {
    $('#rd-back').innerHTML = ic('back'); $('#rd-hifz').innerHTML = ic('eye'); $('#rd-cfg').innerHTML = ic('text');
    $('#pg-next').innerHTML = ic('arL', 20); $('#pg-prev').innerHTML = ic('arR', 20);
    $('#rd-back').onclick = function () { closeOv($('#reader')); };
    $('#rd-hifz').onclick = function () { R.hifz = !R.hifz; $('#rd-body').classList.toggle('hifz', R.hifz); this.classList.toggle('on', R.hifz); toast(R.hifz ? tt('Yanayin haddace: rubutu a ɓoye. Danna aya don nuna ta.') : tt('An kashe yanayin haddace')); };
    $('#rd-cfg').onclick = readerCfgSheet;
    $('#pg-next').onclick = function () { turn(1); }; $('#pg-prev').onclick = function () { turn(-1); }; $('#pg-jump').onclick = pageJump;
    $('#page').addEventListener('click', function (e) {
      var a = e.target.closest('.ay'); if (!a) return;
      var n = +a.dataset.n;
      if (R.hifz && !a.classList.contains('show') && !a.classList.contains('playing')) { a.classList.add('show'); return; }
      ayahSheet(n);
    });
    var sx = 0, sy = 0, st = 0;
    var body = $('#rd-body');
    body.addEventListener('touchstart', function (e) { sx = e.touches[0].clientX; sy = e.touches[0].clientY; st = Date.now(); }, { passive: true });
    body.addEventListener('touchend', function (e) {
      var dx = e.changedTouches[0].clientX - sx, dy = e.changedTouches[0].clientY - sy;
      if (Math.abs(dx) > 70 && Math.abs(dx) > Math.abs(dy) * 2 && Date.now() - st < 600) turn(dx > 0 ? 1 : -1);
    }, { passive: true });
  }

  /* ---------- location & prayer ---------- */
  function locSheet(after) {
    openSheet('<div class="sh-t">' + tt('Saita wurinka') + '</div><button class="btn" id="l-gps" style="width:100%">' + ic('pin', 18) + ' ' + tt('Yi amfani da GPS') + '</button>' +
      '<div class="h2">' + tt('Ko zaɓi birni') + '</div><select id="l-city"><option value="">' + tt('Zaɓi birni…') + '</option>' + CITIES.map(function (c, i) { return '<option value="' + i + '">' + c[0] + '</option>'; }).join('') + '</select>' +
      '<div class="h2">' + tt('Ko shigar da latitude / longitude') + '</div><div class="row"><input class="inp" id="l-lat" inputmode="decimal" placeholder="' + tt('Lat, misali 12.00') + '"><input class="inp" id="l-lng" inputmode="decimal" placeholder="' + tt('Lng, misali 8.59') + '"></div><button class="btn ghost" id="l-man" style="width:100%;margin-top:8px">' + tt('Ajiye') + '</button>',
      function () {
        var done = function (l) { LOC = l; LS.set('nq.loc', LOC); closeSheet(); if (after) after(); UI.refresh(); };
        $('#l-gps').onclick = function () {
          var b = this; b.disabled = true; b.textContent = tt('Ana nemo wuri…');
          if (!navigator.geolocation) { toast(tt('Wannan na’ura ba ta da GPS')); b.disabled = false; return; }
          navigator.geolocation.getCurrentPosition(function (p) { done({ lat: p.coords.latitude, lng: p.coords.longitude, name: 'GPS' }); },
            function () { toast(tt('Ba a samu wuri ba. Zaɓi birni ko shigar da hannu.')); b.disabled = false; b.textContent = tt('Yi amfani da GPS'); }, { timeout: 12000, maximumAge: 600000 });
        };
        $('#l-city').onchange = function () { var c = CITIES[+this.value]; if (c) done({ lat: c[1], lng: c[2], name: c[0] }); };
        $('#l-man').onclick = function () {
          var la = parseFloat($('#l-lat').value), ln = parseFloat($('#l-lng').value);
          if (isFinite(la) && isFinite(ln) && Math.abs(la) <= 90 && Math.abs(ln) <= 180) done({ lat: la, lng: ln, name: la.toFixed(2) + ', ' + ln.toFixed(2) }); else toast(tt('Lamba ba daidai ba'));
        };
      });
  }
  var hhmm = function (d) { return isFinite(d) ? d.getHours().toString().padStart(2, '0') + ':' + d.getMinutes().toString().padStart(2, '0') : '--:--'; };
  function countdown(t) {
    var m = Math.max(0, Math.round((t - new Date()) / 60000)), h = Math.floor(m / 60);
    return (h ? h + tt(' awa ') : '') + (m % 60) + ' min';
  }

  /* ---------- Home ---------- */
  function dayAyah() {
    var d = new Date(), seed = d.getFullYear() * 400 + d.getMonth() * 31 + d.getDate();
    return ((seed * 2654435761) >>> 0) % 6236 + 1;
  }
  function bookSvg(w) {
    return '<svg width="' + w + '" height="' + Math.round(w * 0.62) + '" viewBox="0 0 120 74" aria-hidden="true"><path d="M60 62L16 70 40 60h40l24 10z" fill="#8A5A2B"/><path d="M60 14C48 6 28 6 12 12v44c16-6 36-6 48 2z" fill="#FCF8E3" stroke="#C69B2C" stroke-width="2"/><path d="M60 14C72 6 92 6 108 12v44c-16-6-36-6-48 2z" fill="#FCF8E3" stroke="#C69B2C" stroke-width="2"/><path d="M60 14v44" stroke="#C69B2C" stroke-width="2"/><path d="M22 22c10-2 22-1 32 3M22 31c10-2 22-1 32 3M22 40c10-2 22-1 32 3M98 22c-10-2-22-1-32 3M98 31c-10-2-22-1-32 3M98 40c-10-2-22-1-32 3" stroke="#1B8A22" stroke-width="2" fill="none" stroke-linecap="round"/></svg>';
  }
  function weekHtml() {
    var wk = '', dnames = S.lang === 'ha' ? ['A', 'L', 'T', 'L', 'A', 'J', 'S'] : ['S', 'M', 'T', 'W', 'T', 'F', 'S'];
    for (var i = 6; i >= 0; i--) {
      var d = new Date(); d.setDate(d.getDate() - i);
      var c = (READ.days[Q.dayKey(d)] || []).length;
      wk += '<div><i class="' + (c >= S.goal ? 'full' : c ? 'part' : '') + (i === 0 ? ' today' : '') + '">' + (c >= S.goal ? ic('check', 14) : c || '') + '</i>' + dnames[d.getDay()] + '</div>';
    }
    return '<div class="week">' + wk + '</div>';
  }
  function renderHome() {
    var v = $('#v-home');
    var np = LOC ? Q.nextPrayer(new Date(), LOC.lat, LOC.lng, S.method) : null;
    var pt = LOC ? Q.prayerTimes(new Date(), LOC.lat, LOC.lng, S.method) : null;
    var l = AY[(LAST.n || 1) - 1], ls = SURAHS[l.s - 1];
    var pct = Math.min(100, Math.round(100 * READ.all.length / 604));
    var da = dayAyah(), dy = AY[da - 1], ds = SURAHS[dy.s - 1];
    var prayers = ['fajr', 'dhuhr', 'asr', 'maghrib', 'isha'];
    v.innerHTML =
      '<div class="home-top"><div class="ttl"><div class="arn" lang="ar" dir="rtl"><img src="logo.svg" alt="القرآن الكريم" style="height:46px;width:auto;display:block"></div></div><button class="ib" id="h-set" aria-label="' + tt('Saituna') + '">' + ic('gear', 24) + '</button></div>' +
      '<div class="home-in"><div class="welcome"><b>' + tt('Barka da zuwa') + '</b><div>' + tt('Karanta Alƙur\'ani mai girma') + '</div></div>' +
      '<div class="hero">' + bookSvg(130) + '<button class="go" id="h-cont"><span>' + tt('Ci gaba da karatu') + '</span>' + ic('arR', 18) + '</button><div class="hl" style="margin-top:8px">' + esc(ls.en) + tt(' · Aya ') + l.a + tt(' · Shafi ') + l.p + '</div><div class="hp"><i style="width:' + pct + '%"></i></div><div class="hl">' + tt('Karuwa: ') + pct + '%</div></div>' +
      '<div class="quick"><button data-q="read"><span class="qi">' + ic('book', 20) + '</span>' + tt('Alƙur\'ani') + '</button><button data-q="audio"><span class="qi">' + ic('head', 20) + '</span>' + tt('Sauti') + '</button><button data-q="qibla"><span class="qi">' + ic('send', 20) + '</span>Qibla</button><button data-q="tasbih"><span class="qi">' + ic('beads', 20) + '</span>' + tt('Tasbihi') + '</button></div>' +
      '<div class="ptitle"><span>' + tt('Lokutan Sallah') + '</span><a id="h-all">' + tt('Duba Duka ›') + '</a></div>' +
      (pt ? '<div class="ptimes">' + prayers.map(function (k) { return '<div class="' + (k === np.name ? 'nx' : '') + '">' + PN(k) + '<b>' + hhmm(pt[k]) + '</b></div>'; }).join('') + '</div><div class="pnext">' + tt('Sallah ta gaba: ') + PN(np.name) + ' · ' + hhmm(np.time) + tt(' (cikin ') + countdown(np.time) + ') · ' + esc(LOC.name) + '</div>'
        : '<button class="btn" id="h-loc" style="width:100%">' + ic('pin', 18) + ' ' + tt('Saita wurinka don ganin lokutan sallah') + '</button>') +
      '<div class="ptitle"><span>' + tt('Aya ta yau') + '</span></div><div class="card"><div class="ayah-day" dir="rtl" lang="ar">' + dy.x + ' <span class="end">' + ar(dy.a) + '</span></div><div class="sm muted" style="text-align:center">' + esc(ds.en) + ' ' + dy.s + ':' + dy.a + '</div><div class="row" style="justify-content:center;margin-top:12px"><button class="btn sm" id="h-dplay">' + ic('play', 16) + ' ' + tt('Saurara') + '</button><button class="btn sm ghost" id="h-dopen">' + tt('Buɗe a shafi') + '</button></div></div></div>';
    $('#h-set').onclick = settingsPage;
    $('#h-cont').onclick = function () { openReader(l.p, l.n); };
    $('#h-all').onclick = function () { prayerPage(); };
    var hl = $('#h-loc'); if (hl) hl.onclick = function () { locSheet(); };
    $('#h-dplay').onclick = function () { openReader(dy.p, dy.n); P.playFrom(dy.n, dy.n); };
    $('#h-dopen').onclick = function () { openReader(dy.p, dy.n); };
    $$('[data-q]', v).forEach(function (b) {
      b.onclick = function () {
        ({ read: function () { openReader(l.p, l.n); }, audio: function () { openReader(l.p, l.n); P.playFrom(l.n); }, qibla: function () { show('qibla'); }, tasbih: tasbihPage })[b.dataset.q]();
      };
    });
  }

  /* ---------- Index ---------- */
  var IDX = { tab: 'sura', q: '' };
  function renderIndex() {
    var v = $('#v-index');
    var tabs = [['sura', 'Surori'], ['juz', 'Juz\'ui'], ['hizb', 'Hizb']];
    var title = tt({ sura: 'Fihirisar Alƙur\'ani', juz: 'Fihirisar Alƙur\'ani', hizb: 'Fihirisar Alƙur\'ani', bm: 'Alamomi', find: 'Bincike' }[IDX.tab]);
    v.innerHTML = '<div class="hd"><button class="ib" id="ix-home" aria-label="' + tt('Koma Gida') + '">' + ic('back') + '</button><h1>' + title + '</h1><button class="ib" id="ix-find" aria-label="' + tt('Bincike') + '">' + ic('search') + '</button></div><div class="pane">' +
      (tabs.some(function (t) { return t[0] === IDX.tab; }) ? '<div class="pills" id="ix-seg">' + tabs.map(function (t) { return '<button data-t="' + t[0] + '"' + (IDX.tab === t[0] ? ' class="on"' : '') + '>' + tt(t[1]) + '</button>'; }).join('') + '</div>' : '') +
      '<div id="ix-body"></div></div>';
    $('#ix-home').onclick = function () { IDX.tab = 'sura'; show('home'); };
    $('#ix-find').onclick = function () { IDX.tab = 'find'; renderIndex(); enter($('#v-index')); };
    $$('#ix-seg button', v).forEach(function (b) { b.onclick = function () { IDX.tab = b.dataset.t; renderIndex(); enter($('#v-index')); }; });
    ({ sura: ixSura, juz: ixJuz, hizb: ixHizb, bm: ixBm, find: ixFind })[IDX.tab]($('#ix-body'));
  }
  function ixHizb(el) {
    var h = '<div class="list">';
    for (var n = 1; n <= 60; n++) {
      var a = AY[HZ[(n - 1) * 4 + 1]], s = SURAHS[a.s - 1];
      h += '<button class="srow" data-h="' + n + '"><span class="bd"><span>' + n + '</span></span><span class="grow"><div class="nm">Hizb ' + n + '</div><div class="sub">' + tt('Daga ') + esc(s.en) + ' ' + a.s + ':' + a.a + tt(' · shafi ') + a.p + '</div></span><span class="arn" lang="ar" dir="rtl">الحزب ' + ar(n) + '</span></button>';
    }
    el.innerHTML = h + '</div>';
    $$('[data-h]', el).forEach(function (b) { b.onclick = function () { var a = AY[HZ[(+b.dataset.h - 1) * 4 + 1]]; openReader(a.p, a.n); }; });
  }
  function ixSura(el) {
    DL.load(S.reciter).then(function () {
      el.innerHTML = '<div class="list">' + SURAHS.map(function (s) {
        var c = DL.surahCount(S.reciter, s.n), st = c >= s.count ? 'done' : c ? 'part' : '';
        return '<div class="row"><button class="srow grow" data-s="' + s.n + '"><span class="bd"><span>' + s.n + '</span></span><span class="grow"><div class="nm">' + esc(s.en) + '</div><div class="sub">' + esc(s.tr) + ' · ' + s.count + tt(' ayoyi') + ' · ' + (s.type === 'Meccan' ? tt('Makka') : tt('Madina')) + '</div></span><span class="arn" lang="ar" dir="rtl">' + esc(shortName(s)) + '</span></button><button class="dlb ' + st + '" data-d="' + s.n + '" aria-label="' + tt('Sauke ') + esc(s.en) + '">' + ic(st === 'done' ? 'check' : 'down', 20) + '</button></div>';
      }).join('') + '</div>';
      $$('[data-s]', el).forEach(function (b) { b.onclick = function () { var s = +b.dataset.s; openReader(AY[SURAHS[s - 1].start - 1].p, SURAHS[s - 1].start); }; });
      $$('[data-d]', el).forEach(function (b) { b.onclick = function () { var s = +b.dataset.d; if (DL.surahCount(S.reciter, s) >= SURAHS[s - 1].count) { toast(tt('Wannan sura tana wayarka (') + recOf(S.reciter).en + ')'); return; } startDownload(S.reciter, surahNums(s), SURAHS[s - 1].en + ' · ' + recOf(S.reciter).en); }; });
    });
  }
  function ixJuz(el) {
    var h = '<div class="list">';
    for (var j = 1; j <= 30; j++) {
      var a = AY[JUZ[j]], s = SURAHS[a.s - 1];
      h += '<button class="srow" data-j="' + j + '"><span class="bd"><span>' + j + '</span></span><span class="grow"><div class="nm">' + tt('Juzu\'i ') + j + '</div><div class="sub">' + tt('Daga ') + esc(s.en) + ' ' + a.s + ':' + a.a + tt(' · shafi ') + a.p + '</div></span><span class="arn" lang="ar" dir="rtl">الجزء ' + ar(j) + '</span></button>';
    }
    el.innerHTML = h + '</div>';
    $$('[data-j]', el).forEach(function (b) { b.onclick = function () { var a = AY[JUZ[+b.dataset.j]]; openReader(a.p, a.n); }; });
  }
  function ixBm(el) {
    if (!BM.length) { el.innerHTML = '<div class="empty">' + tt('Babu alamomi tukuna.<br>Danna kowace aya a cikin karatu sannan “Saka alama”.') + '</div>'; return; }
    el.innerHTML = '<div class="list">' + BM.map(function (n) {
      var y = AY[n - 1], s = SURAHS[y.s - 1];
      return '<div class="row"><button class="res grow" data-n="' + n + '"><b>' + esc(s.en) + ' · ' + y.s + ':' + y.a + '</b><div class="ra" lang="ar">' + y.x.split(' ').slice(0, 9).join(' ') + (y.x.split(' ').length > 9 ? '…' : '') + '</div></button><button class="dlb" data-rm="' + n + '" aria-label="' + tt('Cire') + '">' + ic('trash', 18) + '</button></div>';
    }).join('') + '</div>';
    $$('[data-n]', el).forEach(function (b) { b.onclick = function () { var y = AY[+b.dataset.n - 1]; openReader(y.p, y.n); }; });
    $$('[data-rm]', el).forEach(function (b) { b.onclick = function () { BM = BM.filter(function (x) { return x !== +b.dataset.rm; }); LS.set('nq.bm', BM); renderIndex(); }; });
  }
  var NORM = null;
  function ixFind(el) {
    el.innerHTML = '<div class="search"><input class="inp" id="q-in" placeholder="' + tt('Bincika kalma (Larabci ko Hausa)…') + '" value="' + esc(IDX.q) + '" enterkeyhint="search"></div><div id="q-res"></div>';
    var run = function () {
      IDX.q = $('#q-in').value.trim();
      var out = $('#q-res');
      if (IDX.q.length < 2) { out.innerHTML = '<div class="empty">' + tt('Rubuta aƙalla haruffa biyu.') + '</div>'; return; }
      var isAr = /[؀-ۿ]/.test(IDX.q), res = [];
      if (isAr) {
        if (!NORM) NORM = AY.map(function (y) { return Q.normalizeArabic(y.x); });
        var qn = Q.normalizeArabic(IDX.q);
        for (var i = 0; i < NORM.length && res.length < 60; i++) if (NORM[i].indexOf(qn) >= 0) res.push(i);
      } else {
        if (!TR) { out.innerHTML = '<div class="empty">' + tt('Don bincike da Hausa/English, kunna tarjama a “Saitunan karatu” ko Saituna.') + '</div>'; return; }
        var ql = IDX.q.toLowerCase();
        for (var j = 0; j < TR.length && res.length < 60; j++) if ((TR[j] || '').toLowerCase().indexOf(ql) >= 0) res.push(j);
      }
      out.innerHTML = res.length ? '<div class="sm muted" style="margin:6px 2px">' + res.length + (res.length >= 60 ? '+' : '') + tt(' sakamako') + '</div><div class="list">' + res.map(function (i) {
        var y = AY[i], s = SURAHS[y.s - 1];
        return '<button class="res" data-n="' + y.n + '"><b>' + esc(s.en) + ' · ' + y.s + ':' + y.a + '</b><div class="ra" lang="ar">' + y.x + '</div>' + (TR && !isAr ? '<div class="sm muted">' + esc(TR[i]) + '</div>' : '') + '</button>';
      }).join('') + '</div>' : '<div class="empty">' + tt('Ba a samu komai ba.') + '</div>';
      $$('[data-n]', out).forEach(function (b) { b.onclick = function () { var y = AY[+b.dataset.n - 1]; openReader(y.p, y.n); }; });
    };
    var tm; $('#q-in').oninput = function () { clearTimeout(tm); tm = setTimeout(run, 250); };
    run();
  }

  /* ---------- Qibla ---------- */
  var CMP = { on: false, heading: null, handler: null, timer: 0, aligned: false };
  var DIRS = ['Arewa', 'Arewa maso gabas', 'Gabas', 'Kudu maso gabas', 'Kudu', 'Kudu maso yamma', 'Yamma', 'Arewa maso yamma'];
  var dirName = function (b) { return tt(DIRS[Math.round(b / 45) % 8]); };
  function dialSvg(b) {
    var t = '';
    for (var a = 0; a < 360; a += 10) { var big = a % 90 === 0, mid = a % 30 === 0; t += '<line x1="150" y1="14" x2="150" y2="' + (big ? 32 : mid ? 28 : 22) + '" stroke="' + (big ? 'var(--green)' : 'var(--mute)') + '" stroke-width="' + (big ? 2.5 : 1.2) + '" transform="rotate(' + a + ' 150 150)"/>'; }
    var letters = [['N', 0], ['E', 90], ['S', 180], ['W', 270]].map(function (l) { return '<text x="150" y="60" text-anchor="middle" font-size="18" font-weight="600" fill="' + (l[0] === 'N' ? 'var(--danger)' : 'var(--ink)') + '" transform="rotate(' + l[1] + ' 150 150)">' + l[0] + '</text>'; }).join('');
    var k = '<g transform="rotate(' + b + ' 150 150)"><line x1="150" y1="130" x2="150" y2="84" stroke="var(--gold)" stroke-width="2"/><rect x="140" y="66" width="20" height="20" rx="2" fill="#1E1E1E" stroke="var(--gold)" stroke-width="2.5"/><line x1="140" y1="73" x2="160" y2="73" stroke="var(--gold)" stroke-width="2"/></g>';
    var center = '<rect x="136" y="136" width="28" height="28" rx="2" fill="#1E1E1E"/><rect x="136" y="144" width="28" height="5" fill="var(--gold)"/>';
    return '<svg class="dial" id="dial" viewBox="0 0 300 300" aria-label="' + tt('Compass na Qibla') + '"><circle cx="150" cy="150" r="144" fill="var(--paper)" stroke="var(--gold)" stroke-width="5"/><circle cx="150" cy="150" r="100" fill="none" stroke="var(--line)" stroke-width="1"/><g id="dial-rot">' + t + letters + k + '</g>' + center + '<path class="ptr" d="M150 0l-10 18h20z" fill="var(--gold)"/></svg>';
  }
  function renderQibla() {
    var v = $('#v-qibla');
    var head = '<div class="hd"><button class="ib" id="q-back" aria-label="' + tt('Koma Gida') + '">' + ic('back') + '</button><h1>Qibla</h1><span class="sp"></span></div>';
    if (!LOC) {
      v.innerHTML = head + '<div class="pane skyline"><div class="empty">' + ic('pin', 40) + '<p style="margin:12px 0 18px">' + tt('Ka saita wurinka don ganin alƙiblar Ka\'abah.') + '</p><button class="btn" id="q-loc">' + ic('pin', 18) + ' ' + tt('Samo wuri') + '</button></div></div>';
      $('#q-loc').onclick = function () { locSheet(renderQibla); };
      $('#q-back').onclick = function () { show('home'); };
      return;
    }
    var b = Q.qiblaBearing(LOC.lat, LOC.lng), km = Math.round(Q.distanceKm(LOC.lat, LOC.lng));
    v.innerHTML = head + '<div class="pane skyline"><div class="dial-wrap">' + dialSvg(b) +
      '<div class="q-card"><div class="l">' + tt('Alƙiblar Qibla') + '</div><div class="q-deg">' + Math.round(b) + '°</div><div class="l">' + dirName(b) + '</div></div>' +
      '<div class="q-state" id="q-st">' + esc(LOC.name) + ' · ' + km.toLocaleString() + tt(' km zuwa Ka\'abah') + '</div></div>' +
      '<div class="row" style="margin-top:14px"><button class="btn grow" id="q-chg">' + ic('pin', 18) + ' ' + tt('Samo wuri') + '</button><button class="btn ghost grow" id="q-on">' + ic('compass', 18) + ' Compass</button></div>' +
      '<p class="sm muted" style="margin-top:12px">' + tt('Riƙe wayarka a kwance, nesa da ƙarfe ko magnet. Idan alamar zinari ta haɗu da kibiyar sama, kana fuskantar Alƙibla. Idan wayarka ba ta da compass, yi amfani da digiri da ke sama daga arewa.') + '</p></div>';
    $('#q-back').onclick = function () { show('home'); };
    $('#q-chg').onclick = function () { locSheet(renderQibla); };
    $('#q-on').onclick = function () { startCompass(b); };
    if (CMP.on) { CMP.on = false; startCompass(b); }
  }
  function startCompass(b) {
    var st = $('#q-st');
    var enable = function () {
      stopCompass();
      CMP.on = true; CMP.heading = null;
      CMP.handler = function (e) {
        var hd = null;
        if (typeof e.webkitCompassHeading === 'number' && !isNaN(e.webkitCompassHeading)) hd = e.webkitCompassHeading;
        else if (e.alpha != null && (e.absolute === true || e.type === 'deviceorientationabsolute')) hd = (360 - e.alpha) % 360;
        if (hd == null) return;
        var ang = (screen.orientation && screen.orientation.angle) || 0; hd = (hd + ang) % 360;
        if (CMP.heading == null) CMP.heading = hd;
        else { var d = ((hd - CMP.heading + 540) % 360) - 180; CMP.heading = (CMP.heading + d * 0.25 + 360) % 360; }
        var rot = $('#dial-rot'); if (!rot) return;
        rot.setAttribute('transform', 'rotate(' + (-CMP.heading).toFixed(1) + ' 150 150)');
        var diff = Math.abs(((b - CMP.heading + 540) % 360) - 180);
        var ok = diff < 4, s2 = $('#q-st'), dial = $('#dial');
        if (dial) dial.classList.toggle('ok', ok);
        if (s2) { s2.className = 'q-state' + (ok ? ' ok' : ''); s2.textContent = ok ? tt('Kana fuskantar Alƙibla ✓') : tt('Juya {0} ({1}° ya rage)', tt(((b - CMP.heading + 360) % 360) > 180 ? 'hagu' : 'dama'), Math.round(diff)); }
        if (ok && !CMP.aligned && navigator.vibrate) navigator.vibrate(40);
        CMP.aligned = ok;
      };
      window.addEventListener('deviceorientationabsolute', CMP.handler, true);
      window.addEventListener('deviceorientation', CMP.handler, true);
      if (st) st.textContent = tt('Ana neman compass…');
      CMP.timer = setTimeout(function () { if (CMP.heading == null && $('#q-st')) { $('#q-st').textContent = tt('Ba a samu compass a wannan na’ura ba. Yi amfani da digiri {0}° daga arewa.', Math.round(b)); } }, 3000);
    };
    if (typeof DeviceOrientationEvent !== 'undefined' && typeof DeviceOrientationEvent.requestPermission === 'function') {
      DeviceOrientationEvent.requestPermission().then(function (r) { if (r === 'granted') enable(); else toast(tt('An hana izinin compass')); }, function () { toast(tt('Ba a iya kunna compass ba')); });
    } else enable();
  }
  function stopCompass() {
    if (CMP.handler) { window.removeEventListener('deviceorientationabsolute', CMP.handler, true); window.removeEventListener('deviceorientation', CMP.handler, true); CMP.handler = null; }
    clearTimeout(CMP.timer); CMP.on = false;
  }

  /* ---------- More ---------- */
  function lrows(items) {
    return '<div class="lcard">' + items.map(function (i) {
      return '<button class="lrow" data-m="' + i[0] + '"><span class="li">' + ic(i[1], 20) + '</span><span class="grow">' + tt(i[2]) + '</span>' + (i[3] ? '<span class="lv">' + esc(i[3]) + '</span>' : '') + '<span class="lc">' + ic('right', 16) + '</span></button>';
    }).join('') + '</div>';
  }
  function bindRows(root, map) { $$('[data-m]', root).forEach(function (b) { b.onclick = function () { map[b.dataset.m](); }; }); }
  function goBm() { IDX.tab = 'bm'; if (!$('#sub').hidden) closeOv($('#sub')); show('index'); }
  function renderMore() {
    var v = $('#v-more');
    v.innerHTML = '<div class="hd"><button class="ib" id="m-back" aria-label="' + tt('Koma Gida') + '">' + ic('back') + '</button><h1>' + tt('Ƙari') + '</h1><span class="sp"></span></div><div class="pane skyline">' + lrows([
      ['audio', 'down', 'Sauke sautin Alƙur\'ani'], ['bmk', 'bm', 'Alamomi', BM.length ? String(BM.length) : ''], ['set', 'gear', 'Saituna'], ['prayer', 'clock', 'Lokutan sallah'], ['tasbih', 'beads', 'Tasbihi'],
      ['wird', 'target', 'Burin karatu da ci gaba'], ['sajda', 'star', 'Ayoyin sujada'], ['about', 'info', 'Game da app'], ['share', 'share', 'Raba app'], ['priv', 'lock', 'Manufar sirri']]) + '</div>';
    $('#m-back').onclick = function () { show('home'); };
    bindRows(v, { audio: audioDlPage, bmk: goBm, set: settingsPage, prayer: prayerPage, tasbih: tasbihPage, wird: wirdPage, sajda: sajdaPage, about: aboutSheet, share: shareApp, priv: privSheet });
  }
  function aboutSheet() {
    openSheet('<div class="sh-t">' + tt('Game da app') + '</div><p class="muted">' + tt('Alƙur\'ani: cikakken Alƙur\'ani mai karatu, sauti na malamai 10, Qibla, lokutan sallah da tasbihi. Bayan saukewa ta farko, komai yana aiki ba tare da intanet ba.') + '</p><p class="sm muted" style="margin-top:10px">' + tt('Rubutu da sauti: api.alquran.cloud, cdn.islamic.network.') + '</p>');
  }
  function privSheet() {
    openSheet('<div class="sh-t">' + tt('Manufar sirri') + '</div><p class="muted">' + tt('Duk bayananka (alamomi, ci gaban karatu, wuri, saituna) suna ajiye a wayarka kawai. App ba ya aika wani bayani game da kai zuwa kowace sabar; yana haɗa intanet ne kawai don sauke rubutu, tarjama da sauti.') + '</p>');
  }
  function shareApp() {
    var url = location.href.split('#')[0];
    if (navigator.share) navigator.share({ title: 'Alƙur\'ani', text: tt('Alƙur\'ani mai girma'), url: url }).catch(function () { });
    else if (navigator.clipboard) navigator.clipboard.writeText(url).then(function () { toast(tt('An kwafi mahaɗin app')); }, function () { toast(tt('Ba a iya kwafi ba')); });
    else toast(tt('Wannan na’ura ba ta tallafa wa raba ba'));
  }
  function prayerPage() {

    openSub(tt('Lokutan sallah'), function (el) {
      var draw = function () {
        if (!LOC) { el.innerHTML = '<div class="empty">' + ic('pin', 40) + '<p style="margin:12px 0 18px">' + tt('Ka saita wurinka da farko.') + '</p><button class="btn" id="pp-loc">' + tt('Saita wuri') + '</button></div>'; $('#pp-loc').onclick = function () { locSheet(draw); }; return; }
        var now = new Date(), t = Q.prayerTimes(now, LOC.lat, LOC.lng, S.method), nx = Q.nextPrayer(now, LOC.lat, LOC.lng, S.method);
        el.innerHTML = '<div class="card line row" style="margin:10px 0"><span class="grow">' + ic('pin', 18) + ' <b>' + esc(LOC.name) + '</b><div class="sm muted">' + now.toLocaleDateString(S.lang === 'ha' ? 'ha' : 'en', { weekday: 'long', day: 'numeric', month: 'long' }) + '</div></span><button class="btn sm ghost" id="pp-chg">' + tt('Canja') + '</button></div>' +
          Q.ORDER.map(function (k) { return '<div class="pt' + (k === nx.name && nx.time.getDate() === now.getDate() ? ' nx' : '') + '"><span>' + PN(k) + ' <span class="ar muted" lang="ar" style="font-size:18px">' + NAMES_AR[k] + '</span></span><b>' + hhmm(t[k]) + '</b></div>'; }).join('') +
          '<div class="h2">' + tt('Hanyar lissafi') + '</div><select id="pp-m">' + Object.keys(Q.METHODS).map(function (k) { return '<option value="' + k + '"' + (k === S.method ? ' selected' : '') + '>' + Q.METHODS[k].n + '</option>'; }).join('') + '</select>' +
          '<p class="sm muted" style="margin-top:12px">' + tt('Ana lissafa lokutan ne a wayarka daga wurinka da kwanan wata, don haka suna aiki ba tare da intanet ba. Bambanci na mintuna kaɗan da masallacin yankinka na iya kasancewa; ka bi lokacin masallacinka.') + '</p>';
        $('#pp-chg').onclick = function () { locSheet(draw); };
        $('#pp-m').onchange = function () { S.method = this.value; saveS(); draw(); };
      };
      draw();
    });
  }
  var TASBIH = [['سُبْحَانَ ٱللَّهِ', 'SubhanAllah', 33], ['ٱلْحَمْدُ لِلَّهِ', 'Alhamdulillah', 33], ['ٱللَّهُ أَكْبَرُ', 'Allahu Akbar', 34], ['لَا إِلَٰهَ إِلَّا ٱللَّهُ', 'La ilaha illallah', 100], ['أَسْتَغْفِرُ ٱللَّهَ', 'Astaghfirullah', 100], ['ٱللَّهُمَّ صَلِّ عَلَىٰ مُحَمَّدٍ', 'Salati ga Annabi ﷺ', 100]];
  function beadsSvg(count, target) {
    var N = 33, r = 126, on = count > 0 && count % target === 0 ? N : Math.round((count % target) / target * N), h = '';
    for (var i = 0; i < N; i++) {
      var a = (i / N) * 2 * Math.PI - Math.PI / 2;
      h += '<circle class="bead' + (i < on ? ' on' : '') + '" cx="' + (150 + r * Math.cos(a)).toFixed(1) + '" cy="' + (150 + r * Math.sin(a)).toFixed(1) + '" r="12"/>';
    }
    return h + '<path d="M150 276v10l-7 18h14l-7-18" fill="var(--gold)"/>';
  }
  function tasbihPage() {
    openSub(tt('Tasbihi'), function (el) {
      var draw = function () {
        var z = TASBIH[TAS.k], tk = Q.dayKey();
        el.innerHTML = '<div class="ayah-day" lang="ar" dir="rtl" style="margin-top:0">' + z[0] + '</div><div class="sm muted" style="text-align:center">' + tt(z[1]) + tt(' · burin ') + z[2] + '</div>' +
          '<div class="tas-wrap"><svg id="t-beads" viewBox="0 0 300 310" aria-hidden="true">' + beadsSvg(TAS.count, z[2]) + '</svg><button class="tas-btn" id="t-tap" aria-label="' + tt('Ƙirga') + '"><b>' + TAS.count + '</b><span id="t-lap">' + tt('Da\'ira ') + Math.floor(TAS.count / z[2]) + '</span></button></div>' +
          '<div class="row" style="justify-content:center;margin-top:8px"><button class="btn" id="t-reset">' + ic('reset', 18) + ' ' + tt('Sake farawa') + '</button></div><p class="sm muted" style="text-align:center;margin-top:12px">' + tt('Jimillar ƙirgan yau: ') + '<b id="t-total">' + (TAS.day[tk] || 0) + '</b></p>';
        $('#t-reset').onclick = function () { TAS.count = 0; LS.set('nq.tas', TAS); draw(); };
        $('#t-tap').onclick = function () {
          TAS.count++; TAS.day = (function (d) { var o = {}; o[tk] = (d[tk] || 0) + 1; return o; })(TAS.day);
          LS.set('nq.tas', TAS);
          var bb = this.querySelector('b'); bb.textContent = TAS.count; bb.classList.remove('bump'); void bb.offsetWidth; bb.classList.add('bump');
          $('#t-lap', el).textContent = tt('Da\'ira ') + Math.floor(TAS.count / z[2]);
          $('#t-beads', el).innerHTML = beadsSvg(TAS.count, z[2]);
          $('#t-total', el).textContent = TAS.day[tk];
          if (TAS.count % z[2] === 0) { this.classList.remove('ping'); void this.offsetWidth; this.classList.add('ping'); if (navigator.vibrate) navigator.vibrate([60, 40, 60]); toast(tt('Ka cika ') + z[2] + ' ✓'); }
          else if (navigator.vibrate) navigator.vibrate(8);
        };
      };
      draw();
      Sub.redraw = draw;
    }, {
      icon: 'gear', label: tt('Zaɓi zikiri'), fn: function () {
        openSheet('<div class="sh-t">' + tt('Zaɓi zikiri') + '</div>' + TASBIH.map(function (t, i) {
          return '<button class="opt' + (i === TAS.k ? ' on' : '') + '" data-k="' + i + '"><span class="radio"></span><span class="grow">' + tt(t[1]) + ' <span class="ar muted" lang="ar" style="font-size:18px">' + t[0] + '</span></span><span class="chip off">' + t[2] + '</span></button>';
        }).join(''), function (sh) {
          $$('[data-k]', sh).forEach(function (b) { b.onclick = function () { TAS.k = +b.dataset.k; TAS.count = 0; LS.set('nq.tas', TAS); closeSheet(); if (Sub.redraw) Sub.redraw(); }; });
        });
      }
    });
  }
  function wirdPage() {
    openSub(tt('Burin karatu'), function (el) {
      var draw = function () {
        var k = Q.dayKey(), today = (READ.days[k] || []).length, tot = READ.all.length;
        el.innerHTML = '<div class="card" style="margin:12px 0"><div class="row"><b class="grow">' + tt('Yau') + '</b><span class="chip">' + today + ' / ' + S.goal + tt(' shafuka') + '</span></div><div class="prog" style="margin-top:10px"><i style="width:' + Math.min(100, 100 * today / S.goal) + '%"></i></div></div>' +
          '<div class="card line"><div class="row"><b class="grow">' + tt('Kwanaki a jere') + '</b><b style="font-size:22px;color:var(--green)">' + streak() + '</b></div></div>' +
          '<div class="card line" style="margin-top:10px"><div class="row"><b class="grow">' + tt('Ci gaban khatmah') + '</b><b>' + tot + ' / 604</b></div><div class="prog" style="margin-top:10px"><i style="width:' + (100 * tot / 604).toFixed(1) + '%"></i></div><div class="sm muted" style="margin-top:8px">' + tt('Khatmah da aka kammala: ') + (READ.khatma || 0) + '</div></div>' +
          weekHtml() + '<div class="h2">' + tt('Burin yau (shafuka)') + '</div><input type="range" id="w-g" min="1" max="20" value="' + S.goal + '"><div class="sm muted" id="w-gv">' + tt('{0} shafuka a rana ≈ khatmah cikin {1} kwana', S.goal, Math.ceil(604 / S.goal)) + '</div>' +
          '<p class="sm muted" style="margin-top:14px">' + tt('Ana ƙirga shafi idan ka tsaya a kansa na daƙiƙa 6 ko ka saurari aya a cikinsa.') + '</p>';
        $('#w-g').oninput = function () { S.goal = +this.value; saveS(); $('#w-gv').textContent = tt('{0} shafuka a rana ≈ khatmah cikin {1} kwana', S.goal, Math.ceil(604 / S.goal)); };
      };
      draw();
    });
  }
  function sajdaPage() {
    openSub(tt('Ayoyin sujada'), function (el) {
      el.innerHTML = '<div class="list">' + AY.filter(function (y) { return y.sj; }).map(function (y) {
        var s = SURAHS[y.s - 1];
        return '<button class="res" data-n="' + y.n + '"><b>' + esc(s.en) + ' · ' + y.s + ':' + y.a + '</b><div class="ra" lang="ar">' + y.x + '</div></button>';
      }).join('') + '</div>';
      $$('[data-n]', el).forEach(function (b) { b.onclick = function () { var y = AY[+b.dataset.n - 1]; openReader(y.p, y.n); }; });
    });
  }

  /* ---------- Settings ---------- */
  var deferredInstall = null;
  window.addEventListener('beforeinstallprompt', function (e) { e.preventDefault(); deferredInstall = e; });
  function fmtMB(b) { return b > 1e9 ? (b / 1e9).toFixed(2) + ' GB' : Math.round(b / 1e6) + ' MB'; }
  var THEME_N = { light: 'Haske', sepia: 'Sepia', dark: 'Duhu' }, TR_N = { off: 'Babu', ha: 'Hausa', en: 'English' };

  function choiceSheet(title, opts, cur, pick) {
    openSheet('<div class="sh-t">' + tt(title) + '</div>' + opts.map(function (o) { return '<button class="opt' + (String(o[0]) === String(cur) ? ' on' : '') + '" data-v="' + o[0] + '"><span class="radio"></span><span class="grow">' + tt(o[1]) + '</span></button>'; }).join(''), function (sh) {
      $$('[data-v]', sh).forEach(function (b) { b.onclick = function () { closeSheet(); pick(b.dataset.v); }; });
    });
  }
  function fontSheet(after) {
    openSheet('<div class="sh-t">' + tt('Girman rubutun Larabci') + '</div><input type="range" id="f-fs" min="18" max="40" step="1" value="' + S.fs + '"><div class="sh-ar" style="text-align:center;font-size:var(--fs)">بِسْمِ ٱللَّهِ ٱلرَّحْمَٰنِ ٱلرَّحِيمِ</div>', function () {
      $('#f-fs').oninput = function () { S.fs = +this.value; document.documentElement.style.setProperty('--fs', S.fs + 'px'); };
      $('#f-fs').onchange = function () { saveS(); if (after) after(); };
    });
  }
  function clearCache() {
    openSheet('<div class="sh-t">' + tt('Share ajiyar wucin gadi?') + '</div><p class="muted">' + tt('Za a share tarjamar da aka sauke. Rubutun Alƙur\'ani da sautin da aka sauke ba za su shafu ba.') + '</p><div class="sh-act"><button class="btn ghost" id="x-no">' + tt('A\'a') + '</button><button class="btn danger" id="x-yes">' + tt('Share') + '</button></div>', function () {
      $('#x-no').onclick = closeSheet;
      $('#x-yes').onclick = function () {
        closeSheet();
        DB.keys('kv').then(function (ks) { return Promise.all(ks.filter(function (k) { return /^(tr:|br:)/.test(k); }).map(function (k) { return DB.del('kv', k); })); })
          .then(function () { TR = null; TRKEY = null; if (S.tr !== 'off') { S.tr = 'off'; saveS(); } toast(tt('An share ajiya')); if (Sub.redraw) Sub.redraw(); }, function () { toast(tt('Ba a iya sharewa ba')); });
      };
    });
  }
  function settingsPage() {
    openSub(tt('Saituna'), function (el) {
      var draw = function () {
        el.innerHTML = lrows([
          ['rec', 'down', 'Zaɓi malami', recOf(S.reciter).en], ['audio', 'head', 'Sauke sautin Alƙur\'ani'], ['fs', 'text', 'Girman rubutu', S.fs + 'px'], ['th', 'star', 'Launi', tt(THEME_N[S.theme])],
          ['tr', 'book', 'Tarjama', tt(TR_N[S.tr])], ['q', 'repeat', 'Ingancin sauti', S.quality === 'low' ? '64 kbps' : '128 kbps'], ['loc', 'pin', 'Wuri', LOC ? LOC.name : tt('Ba a saita ba')], ['pray', 'clock', 'Lokutan sallah'],
          ['lang', 'globe', 'Harshe', S.lang === 'ha' ? 'Hausa' : 'English'], ['clr', 'trash', 'Share ajiyar wucin gadi'], ['about', 'info', 'Game da app']]) +
          (deferredInstall ? '<button class="btn" id="s-inst" style="width:100%;margin-top:14px">' + tt('Saka app a Home screen') + '</button>' : '<p class="sm muted" style="margin-top:14px">' + tt('Don saka app a wayarka: a Chrome, danna ⋮ → “Install app”. A iPhone (Safari): Share → “Add to Home Screen”.') + '</p>') +
          '<div class="card line sm" id="s-store" style="margin-top:14px">' + tt('Ana duba ajiya…') + '</div>';
        bindRows(el, {
          lang: function () { choiceSheet('Harshe', [['en', 'English'], ['ha', 'Hausa']], S.lang, function (v) { S.lang = v; saveS(); applyLang(); nav(); var h2 = $('#sub h2'); if (h2) h2.textContent = tt('Saituna'); UI.refresh(); draw(); }); },
          rec: reciterSheet, audio: audioDlPage, fs: function () { fontSheet(draw); }, loc: function () { locSheet(draw); }, pray: prayerPage, clr: clearCache, about: aboutSheet,
          th: function () { choiceSheet('Launi', [['light', 'Haske'], ['sepia', 'Sepia'], ['dark', 'Duhu']], S.theme, function (v) { S.theme = v; saveS(); applyTheme(); draw(); }); },
          tr: function () { choiceSheet('Tarjama', [['off', 'Babu'], ['ha', 'Hausa (Abubakar Gumi)'], ['en', 'English (Sahih Int.)']], S.tr, function (v) { S.tr = v; saveS(); loadTranslation(v).then(function (ok) { if (!ok) { S.tr = 'off'; saveS(); } draw(); }); }); },
          q: function () { choiceSheet('Ingancin sauti da za a sauke', [['low', 'Mai sauƙi (64 kbps)'], ['high', 'Mai kyau (128 kbps)']], S.quality, function (v) { S.quality = v; saveS(); draw(); }); }
        });
        var inst = $('#s-inst'); if (inst) inst.onclick = function () { deferredInstall.prompt(); deferredInstall = null; draw(); };
        if (navigator.storage && navigator.storage.estimate) navigator.storage.estimate().then(function (e) { var s = $('#s-store'); if (s) s.innerHTML = tt('An yi amfani da <b>{0}</b> daga kimanin {1} da ke akwai.', fmtMB(e.usage || 0), fmtMB(e.quota || 0)); }); else $('#s-store').textContent = '';
      };
      draw();
      Sub.redraw = draw;
    });
  }
  function audioDlPage() {
    openSub(tt('Sauke sautin Alƙur\'ani'), function (el) {
      var draw = function () {
        Promise.all(RECITERS.map(function (r) { return DL.load(r.id); })).then(function () {
          var rec = RECITERS.map(function (r) {
            var c = DL.total(r.id), busy = DL.job && DL.job.rid === r.id, cur = r.id === S.reciter;
            return '<div class="card' + (cur ? '' : ' line') + '" style="margin-bottom:10px"><button class="row" data-pick="' + r.id + '" style="width:100%;text-align:left"><span class="radio' + (cur ? ' on' : '') + '"></span><span class="grow"><b>' + esc(r.en) + '</b><div class="sm muted ar" lang="ar" dir="rtl" style="text-align:left;font-size:16px">' + r.ar + '</div></span>' + (cur ? '<span class="chip">' + tt('Na yanzu') + '</span>' : '') + '</button>' +
              '<div class="prog" data-prog="' + r.id + '" style="margin-top:10px"><i style="width:' + (100 * c / 6236).toFixed(1) + '%"></i></div>' +
              '<div class="row" style="margin-top:8px"><span class="sm muted grow"><span class="cnt">' + c + ' / 6236</span>' + tt(' ayoyi a wayarka') + '</span>' +
              (c ? '<button class="btn sm danger" data-del="' + r.id + '" aria-label="' + tt('Share') + '">' + ic('trash', 14) + '</button>' : '') +
              (busy ? '<button class="btn sm ghost" data-stop>' + tt('Dakata') + '</button>' : '<button class="btn sm" data-full="' + r.id + '"' + (c >= 6236 ? ' disabled' : '') + '>' + ic(c >= 6236 ? 'check' : 'down', 15) + (' ' + tt(c >= 6236 ? 'An sauke' : c ? 'Ci gaba' : 'Sauke cikakke')) + '</button>') + '</div></div>';
          }).join('');
          el.innerHTML = rec + '<p class="sm muted">' + tt('Kowane malami: sauke cikakken Qur\'ani (≈ {0}) ko sura-sura daga Fihirisa. Ka bar app a buɗe yayin saukewa; idan ya katse, za ka ci gaba daga inda ya tsaya.', S.quality === 'low' ? '250–300 MB' : '500–600 MB') + '</p>';
          $$('[data-pick]', el).forEach(function (b) { b.onclick = function () { setReciter(b.dataset.pick); }; });
          $$('[data-full]', el).forEach(function (b) { b.onclick = function () { var r = recOf(b.dataset.full); startDownload(r.id, allNums(), r.en + tt(' · Qur\'ani cikakke')); setTimeout(draw, 400); }; });
          $$('[data-stop]', el).forEach(function (b) { b.onclick = function () { if (DL.job) DL.job.cancel = true; }; });
          $$('[data-del]', el).forEach(function (b) { b.onclick = function () { var r = recOf(b.dataset.del); openSheet('<div class="sh-t">' + tt('Share sautin {0}?', esc(r.en)) + '</div><p class="muted">' + tt('Za a share dukan sautin da aka sauke na wannan malami daga wayarka. Za ka iya sake sauke shi daga baya.') + '</p><div class="sh-act"><button class="btn ghost" id="x-no">' + tt('A\'a') + '</button><button class="btn danger" id="x-yes">' + tt('Share') + '</button></div>', function () { $('#x-no').onclick = closeSheet; $('#x-yes').onclick = function () { closeSheet(); deleteReciterAudio(r.id); }; }); }; });
        });
      };
      draw();
      Sub.redraw = draw;
    });
  }

  /* ---------- boot ---------- */
  function splash(msg, busy, retry) {
    $('#sp-msg').textContent = tt(msg);
    $('.bar').classList.toggle('ind', !!busy);
    $('.bar').hidden = !busy;
    $('#sp-retry').hidden = !retry;
  }
  function boot() {
    applyTheme(); applyLang(); bindReader(); nav();
    document.body.classList.toggle('offline', !navigator.onLine);
    window.addEventListener('online', function () { document.body.classList.remove('offline'); });
    window.addEventListener('offline', function () { document.body.classList.add('offline'); });
    if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(function () { });
    splash('Ana shiryawa…', true);
    return DB.open().then(function () { return DB.get('kv', 'quran.v1'); }).then(function (q) {
      if (q) return q;
      if (!navigator.onLine) throw new Error('offline');
      splash('Ana sauke rubutun Alƙur\'ani sau ɗaya kawai (≈ 1.5 MB). Bayan haka app zai yi aiki ba tare da intanet ba.', true);
      return downloadQuran().then(function (d) { return DB.set('kv', 'quran.v1', d).then(function () { return d; }); });
    }).then(function (q) {
      build(q);
      return S.tr !== 'off' ? loadTranslation(S.tr, true).then(function (ok) { if (!ok) S.tr = 'off'; }) : null;
    }).then(function () {
      /* let the splash animation play out (at least ~3s in total), then reveal the app underneath */
      return sleep(Math.max(0, 3000 - (Date.now() - T0)));
    }).then(function () {
      var sp = $('#splash');
      show('home');
      sp.classList.add('out');
      setTimeout(function () { sp.hidden = true; sp.classList.remove('out'); }, 700);
      setInterval(function () { if (CUR === 'home' && $('#reader').hidden && $('#sub').hidden) renderHome(); }, 60000);
    }).catch(function (e) {
      splash(e && e.message === 'offline' ? 'A farkon amfani sai ka haɗa intanet sau ɗaya don sauke rubutun Alƙur\'ani.' : 'Ba a iya sauke rubutun ba. Duba intanet ɗinka sannan ka sake gwadawa.', false, true);
    });
  }
  $('#sp-retry').onclick = boot;
  window.addEventListener('DOMContentLoaded', boot);
})();
