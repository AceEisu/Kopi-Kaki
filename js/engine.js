/* Kopi Kaki — the built-in assistant.
   Understands requests in English, Mandarin, Malay and Tamil, works out the time window,
   and ranks real upcoming sessions by interests, distance, weather and the user's needs.
   Runs entirely on the device; the optional Claude mode builds on top of it. */
(function () {
  const KK = window.KK;
  const HOUR = 3600e3, DAY = 24 * HOUR;

  // ---------- text matching ----------
  const isAscii = (s) => /^[\x00-\x7F]+$/.test(s);
  const escRe = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  function hasAny(text, words) {
    return words.some((w) => {
      if (isAscii(w)) return new RegExp("\\b" + escRe(w) + "(s|es|ing|ed)?\\b", "i").test(text);
      return text.includes(w);
    });
  }

  const SIGNALS = {
    morning: ["morning", "早上", "上午", "早晨", "pagi", "காலை"],
    afternoon: ["afternoon", "after lunch", "下午", "午后", "petang", "tengah hari", "மதியம்", "பிற்பகல்"],
    evening: ["evening", "tonight", "night", "晚上", "傍晚", "今晚", "malam", "மாலை", "இரவு"],
    tomorrow: ["tomorrow", "明天", "明早", "esok", "besok", "நாளை"],
    weekend: ["weekend", "saturday", "sunday", "周末", "星期六", "星期天", "星期日", "礼拜六", "hujung minggu", "sabtu", "ahad", "வார இறுதி", "சனி", "ஞாயிறு"],
    now: ["now", "right now", "現在", "现在", "马上", "sekarang", "இப்போது"],
    today: ["today", "今天", "今日", "hari ini", "இன்று"],
    indoor: ["indoor", "inside", "aircon", "air con", "air-con", "rain", "raining", "hot", "室内", "下雨", "冷气", "dalam bangunan", "hujan", "panas", "உள்ளே", "மழை", "வெயில்"],
    social: ["friend", "people", "lonely", "alone", "bored", "chat", "company", "朋友", "聊天", "无聊", "寂寞", "一个人", "kawan", "sembang", "bosan", "sunyi", "seorang", "நண்பர்", "தனிமை", "பேச", "அரட்டை"],
    near: ["near", "nearby", "close", "walking distance", "not far", "附近", "近", "不远", "dekat", "berhampiran", "அருகில்", "பக்கத்தில்"],
    free: ["free", "no cost", "cheap", "免费", "便宜", "percuma", "murah", "இலவச", "மலிவு"],
    easy: ["easy", "knee", "knees", "tired", "slow", "gentle", "wheelchair", "walking stick", "轻松", "膝盖", "累", "慢", "轮椅", "mudah", "lutut", "penat", "perlahan", "ringan", "எளிய", "முழங்கால்", "சோர்வ", "மெதுவ"],
    greet: ["hi", "hello", "hey", "good morning", "good afternoon", "你好", "早安", "helo", "hai", "assalamualaikum", "selamat", "வணக்கம்"],
  };

  function extractInterests(text) {
    const lower = (text || "").toLowerCase();
    return KK.INTERESTS.filter((i) => hasAny(lower, i.kw)).map((i) => i.id);
  }

  function parse(text) {
    const lower = (text || "").toLowerCase();
    const p = { text, interests: extractInterests(lower) };
    for (const k of Object.keys(SIGNALS)) p[k] = hasAny(lower, SIGNALS[k]);
    p.part = p.morning ? "morning" : p.afternoon ? "afternoon" : p.evening ? "evening" : null;
    p.hasRequest = !!(p.part || p.tomorrow || p.weekend || p.now || p.today || p.indoor || p.social || p.near || p.free || p.easy || p.interests.length);
    return p;
  }

  // ---------- dates ----------
  const startOfDay = (d) => { const x = new Date(d); x.setHours(0, 0, 0, 0); return x; };
  const atHour = (d, h) => { const x = new Date(d); x.setHours(h, 0, 0, 0); return x; };

  function occurrences(act, from, to) {
    const out = [];
    for (let day = startOfDay(from); day < to; day = new Date(day.getFullYear(), day.getMonth(), day.getDate() + 1)) {
      for (const s of act.sessions) {
        if (!s.days.includes(day.getDay())) continue;
        const [h, m] = s.time.split(":").map(Number);
        const start = new Date(day.getFullYear(), day.getMonth(), day.getDate(), h, m);
        const end = new Date(start.getTime() + s.mins * 60e3);
        if (end > from && start < to) out.push({ act, start, end });
      }
    }
    return out;
  }

  function windowFor(p, now) {
    const day0 = startOfDay(now);
    const ranges = { morning: [6, 12], afternoon: [12, 18], evening: [17, 23] };
    if (p.weekend) {
      const dow = now.getDay();
      const off = dow === 6 || dow === 0 ? 0 : 6 - dow;
      const sat = new Date(day0.getFullYear(), day0.getMonth(), day0.getDate() + off);
      const end = dow === 0 ? atHour(day0, 23) : atHour(new Date(sat.getFullYear(), sat.getMonth(), sat.getDate() + 1), 23);
      return { start: new Date(Math.max(sat, now)), end, key: "weekend" };
    }
    if (p.part) {
      let offset = p.tomorrow ? 1 : 0;
      const r = ranges[p.part];
      let day = new Date(day0.getFullYear(), day0.getMonth(), day0.getDate() + offset);
      if (!p.tomorrow && atHour(day, r[1]) <= now) { offset = 1; day = new Date(day0.getFullYear(), day0.getMonth(), day0.getDate() + 1); }
      return { start: new Date(Math.max(atHour(day, r[0]), now)), end: atHour(day, r[1]), key: offset ? "tomorrow_" + p.part : p.part };
    }
    if (p.tomorrow) {
      const day = new Date(day0.getFullYear(), day0.getMonth(), day0.getDate() + 1);
      return { start: atHour(day, 6), end: atHour(day, 23), key: "tomorrow" };
    }
    if (p.now) return { start: now, end: new Date(now.getTime() + 3 * HOUR), key: "now" };
    if (p.today) return { start: now, end: atHour(day0, 23), key: "today" };
    return { start: now, end: new Date(now.getTime() + 2 * DAY), key: "soon" };
  }

  // ---------- geo ----------
  function km(a, b) {
    if (!a || !b) return null;
    const R = 6371, toR = (x) => (x * Math.PI) / 180;
    const dLat = toR(b.lat - a.lat), dLng = toR(b.lng - a.lng);
    const h = Math.sin(dLat / 2) ** 2 + Math.cos(toR(a.lat)) * Math.cos(toR(b.lat)) * Math.sin(dLng / 2) ** 2;
    return 2 * R * Math.asin(Math.sqrt(h));
  }
  function travel(distKm) {
    if (distKm == null) return null;
    if (distKm <= 1.2) return { mode: "walk", mins: Math.max(3, Math.round(distKm * 14)) };
    return { mode: "transit", mins: Math.round(10 + distKm * 3.2) };
  }
  function nearestArea(loc) {
    if (!loc) return null;
    let best = null, bestD = Infinity;
    for (const a of KK.AREAS) { const d = km(loc, a); if (d < bestD) { bestD = d; best = a; } }
    return best;
  }

  // ---------- ranking ----------
  function scoreOcc(occ, ctx, p) {
    const a = occ.act, w = ctx.interests || {};
    const d = km(ctx.loc, a);
    let s = 0;
    for (const t of a.tags) s += Math.min(3, Math.max(-2, w[t] || 0)) * 1.2;
    const asked = p.interests.filter((t) => a.tags.includes(t)).length;
    s += asked * 4;
    if (d != null) s -= d * (p.near ? 0.6 : 0.22);
    if (ctx.rain || p.indoor) s += a.indoor ? 1.5 : -2.5;
    if (p.social && a.social) s += 1;
    if (p.free) s += a.cost === 0 ? 1.5 : -3;
    if (p.easy) s += a.mobility === "easy" ? 0.6 : -2.5;
    s -= Math.max(0, (occ.start - ctx.now) / HOUR) * 0.015; // slightly prefer sooner
    if (ctx.plannedKeys && ctx.plannedKeys.has(key(occ))) s -= 6;
    return { score: s, km: d, asked };
  }

  const key = (occ) => occ.act.id + "@" + occ.start.toISOString();

  function rankIn(win, ctx, p) {
    const minStart = new Date(ctx.now.getTime() - 10 * 60e3);
    const all = [];
    for (const act of KK.ACTIVITIES) {
      for (const occ of occurrences(act, win.start, win.end)) {
        if (occ.start < minStart) continue;
        Object.assign(occ, scoreOcc(occ, ctx, p));
        all.push(occ);
      }
    }
    all.sort((x, y) => y.score - x.score);
    const seen = new Set(), out = [];
    for (const o of all) { if (seen.has(o.act.id)) continue; seen.add(o.act.id); out.push(o); }
    return out;
  }

  function recommend(text, ctx, limit = 3) {
    const p = parse(text);
    const win = windowFor(p, ctx.now);
    let list = rankIn(win, ctx, p);
    let widened = false;
    const wantsTopic = p.interests.length > 0;
    if (wantsTopic) {
      // Asked for a topic: show only matching sessions, topping up from the coming week.
      const inWindow = list.filter((o) => o.asked);
      if (inWindow.length < limit) {
        const ids = new Set(inWindow.map((o) => o.act.id));
        const more = rankIn({ start: ctx.now, end: new Date(ctx.now.getTime() + 7 * DAY) }, ctx, p).filter((o) => o.asked && !ids.has(o.act.id));
        if (!inWindow.length && more.length) widened = true;
        list = inWindow.concat(more);
      } else list = inWindow;
    } else if (!list.length) {
      list = rankIn({ start: ctx.now, end: new Date(ctx.now.getTime() + 7 * DAY) }, ctx, p);
      widened = list.length > 0;
    }
    return { parsed: p, win, widened, items: list.slice(0, limit), pool: list };
  }

  // ---------- formatting ----------
  // inline = used inside a sentence ("…at 3 pm today" style casing for English/Malay)
  function fmtWhen(start, lang, now = new Date(), inline = false) {
    const L = KK.LANGS[lang].locale;
    const sep = lang === "zh" ? " " : ", ";
    const time = new Intl.DateTimeFormat(L, { hour: "numeric", minute: "2-digit" }).format(start);
    const dayDiff = Math.round((startOfDay(start) - startOfDay(now)) / DAY);
    let day;
    if (dayDiff === 0) day = KK.t(lang, "today");
    else if (dayDiff === 1) day = KK.t(lang, "tomorrow");
    else day = new Intl.DateTimeFormat(L, { weekday: "short", day: "numeric", month: "short" }).format(start);
    if (inline && (lang === "en" || lang === "ms") && dayDiff <= 1) day = day.toLowerCase();
    return day + sep + time;
  }
  function fmtDuration(ms, lang) {
    const mins = Math.round(ms / 60e3);
    const L = KK.LANGS[lang].locale;
    try {
      if (mins < 60) return new Intl.NumberFormat(L, { style: "unit", unit: "minute", unitDisplay: "long" }).format(mins);
      if (mins < 48 * 60) return new Intl.NumberFormat(L, { style: "unit", unit: "hour", unitDisplay: "long" }).format(Math.round(mins / 60));
      return new Intl.NumberFormat(L, { style: "unit", unit: "day", unitDisplay: "long" }).format(Math.round(mins / 1440));
    } catch (e) { return mins + " min"; }
  }
  const titleOf = (act, lang) => act.title[lang] || act.title.en;

  function localReply(rec, ctx, lang) {
    const t = (k, v) => KK.t(lang, k, v);
    const p = rec.parsed;
    const whenTxt = t("when_" + rec.win.key);
    if (!rec.items.length) return t("r_none_window", { when: whenTxt });
    const parts = [];
    if (!p.hasRequest && p.greet) parts.push(t("r_hello", { name: ctx.name || "" }).replace(/\s+!/, "!"));
    if ((ctx.rain || p.indoor) && rec.items.some((o) => o.act.indoor) && ctx.rain) parts.push(t("r_rain"));
    parts.push(rec.widened ? t("r_none_window", { when: whenTxt }) : t("r_found", { when: whenTxt }));
    const top = rec.items[0];
    parts.push(t("r_best", { title: titleOf(top.act, lang), venue: top.act.venue, time: fmtWhen(top.start, lang, ctx.now, true) }));
    return parts.join(lang === "zh" ? "" : " ");
  }

  // ---------- family messages ----------
  const FAMILY = {
    en: {
      invite: "Hi {to}! I'm going to {title} at {venue}, {when}. Want to come along with me? 😊",
      going: "Hi {to}, just letting you know I'll be at {title} ({venue}), {when}. Ask me how it went! ☕",
      hi: "Hi {to}! Thinking of you. Shall we have kopi together this week? ☕",
    },
    zh: {
      invite: "{to}你好！我{when}要去{venue}参加「{title}」，你要不要跟我一起去？😊",
      going: "{to}，跟你说一声，我{when}会去{venue}参加「{title}」。之后问问我怎么样哦！☕",
      hi: "{to}你好！想你了。这个星期一起喝杯咖啡好吗？☕",
    },
    ms: {
      invite: "Hai {to}! Saya nak pergi {title} di {venue}, {when}. Nak ikut sekali? 😊",
      going: "Hai {to}, nak beritahu saya akan ke {title} ({venue}), {when}. Nanti tanya saya macam mana ya! ☕",
      hi: "Hai {to}! Teringat pada awak. Jom minum kopi sama-sama minggu ini? ☕",
    },
    ta: {
      invite: "வணக்கம் {to}! நான் {when} {venue} இல் நடக்கும் \"{title}\" க்குப் போகிறேன். என்னுடன் வருகிறீர்களா? 😊",
      going: "{to}, நான் {when} {venue} இல் \"{title}\" க்குப் போகிறேன் என்று சொல்ல விரும்பினேன். எப்படி இருந்தது என்று பிறகு கேளுங்கள்! ☕",
      hi: "வணக்கம் {to}! உங்களை நினைத்தேன். இந்த வாரம் சேர்ந்து காப்பி குடிப்போமா? ☕",
    },
  };

  function familyMessage({ type, lang, to, me, plan }) {
    const tpl = (FAMILY[lang] || FAMILY.en)[plan ? type : "hi"];
    let msg = tpl;
    if (plan) {
      const act = KK.ACTIVITIES.find((a) => a.id === plan.actId);
      msg = msg.replace("{title}", titleOf(act, lang)).replace("{venue}", act.venue).replace("{when}", fmtWhen(new Date(plan.start), lang, new Date(), true));
      msg += "\n📍 " + KK.links.maps(act);
    }
    msg = msg.replace("{to}", to || "");
    msg = msg.replace(/^(Hi|Hai|வணக்கம்) ([!,])/, "$1$2").replace(/^[,，]\s*/, "");
    if (me) msg += "\n— " + me;
    return msg;
  }

  // Which language is this message written in? Script for Chinese/Tamil, common words for Malay.
  const MALAY = ["saya", "nak", "mahu", "ada", "tak", "tidak", "hari", "petang", "esok", "boleh", "jom", "apa", "aktiviti", "dekat", "dengan", "kawan", "minggu", "masak", "pergi", "ini", "itu", "untuk", "bosan", "percuma"];
  function detectLang(text) {
    const s = text || "";
    if (/[\u0B80-\u0BFF]/.test(s)) return "ta";
    if (/[\u4E00-\u9FFF]/.test(s)) return "zh";
    const words = s.toLowerCase().match(/[a-z]+/g) || [];
    const hits = words.filter((w) => MALAY.includes(w)).length;
    if (words.length && hits >= Math.max(1, Math.ceil(words.length * 0.25))) return "ms";
    if (words.length >= 2) return "en";
    return null;
  }

  // Rank everything in the next `days` days for a given request (used to give Claude a wide candidate list).
  function rankRange(text, ctx, days) {
    return rankIn({ start: ctx.now, end: new Date(ctx.now.getTime() + days * DAY) }, ctx, parse(text));
  }

  KK.engine = { detectLang, rankRange, parse, extractInterests, recommend, occurrences, windowFor, km, travel, nearestArea, fmtWhen, fmtDuration, titleOf, localReply, familyMessage, key, HOUR, DAY };
})();
