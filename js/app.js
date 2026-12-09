/* Kopi Kaki — the app: state, screens and interactions. */
(function () {
  const KK = window.KK, E = KK.engine;

  // ================= state =================
  const DEFAULT = {
    v: 2, onboarded: false, lang: "en", name: "", familyCall: "",
    interests: {}, loc: null,
    settings: { textScale: 1, speak: true, rate: 0.95, aiKey: "" },
    plans: [], contacts: [], consent: false, sentLog: [], chat: [],
  };
  const saved = KK.store.load();
  const S = Object.assign(JSON.parse(JSON.stringify(DEFAULT)), saved || {});
  S.settings = Object.assign({}, DEFAULT.settings, S.settings || {});
  const save = () => KK.store.save(S);

  // UI-only state (not stored)
  const U = {
    route: "chat", ob: 0, busy: false, listening: false, interim: "",
    weather: null, weatherErr: false,
    ex: { q: "", day: "week", indoor: false, free: false, tag: null },
    compose: { to: null, planId: null, type: "invite", text: "", dirty: false, aiBusy: false },
    editing: null, aiStatus: null, aiBusy: false, resetArmed: false, installEvt: null, obVideoMsg: "",
  };

  const t = (k, v) => KK.t(S.lang, k, v);
  const esc = (s) => String(s == null ? "" : s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const $ = (sel) => document.querySelector(sel);
  const uid = () => Math.random().toString(36).slice(2, 10);
  const actById = (id) => KK.ACTIVITIES.find((a) => a.id === id);
  const interestById = (id) => KK.INTERESTS.find((i) => i.id === id);
  const iname = (id) => { const i = interestById(id); return i ? i.name[S.lang] || i.name.en : id; };

  // ================= icons =================
  const ICONS = {
    mic: '<path d="M12 2a3 3 0 0 0-3 3v7a3 3 0 0 0 6 0V5a3 3 0 0 0-3-3Z"/><path d="M19 10v2a7 7 0 0 1-14 0v-2"/><line x1="12" x2="12" y1="19" y2="22"/>',
    stop: '<rect x="6" y="6" width="12" height="12" rx="2"/>',
    send: '<path d="m22 2-7 20-4-9-9-4Z"/><path d="M22 2 11 13"/>',
    pin: '<path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z"/><circle cx="12" cy="10" r="3"/>',
    nav: '<polygon points="3 11 22 2 13 21 11 13 3 11"/>',
    share: '<circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><line x1="8.59" x2="15.42" y1="13.51" y2="17.49"/><line x1="15.41" x2="8.59" y1="6.51" y2="10.49"/>',
    cal: '<rect width="18" height="18" x="3" y="4" rx="2"/><line x1="16" x2="16" y1="2" y2="6"/><line x1="8" x2="8" y1="2" y2="6"/><line x1="3" x2="21" y1="10" y2="10"/>',
    bell: '<path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9"/><path d="M10.3 21a1.94 1.94 0 0 0 3.4 0"/>',
    trash: '<path d="M3 6h18"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6"/><path d="M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/>',
    plus: '<path d="M5 12h14"/><path d="M12 5v14"/>',
    check: '<path d="M20 6 9 17l-5-5"/>',
    vol: '<polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><path d="M15.54 8.46a5 5 0 0 1 0 7.07"/><path d="M19.07 4.93a10 10 0 0 1 0 14.14"/>',
    chat: '<path d="M7.9 20A9 9 0 1 0 4 16.1L2 22Z"/>',
    compass: '<circle cx="12" cy="12" r="10"/><polygon points="16.24 7.76 14.12 14.12 7.76 16.24 9.88 9.88 16.24 7.76"/>',
    plans: '<rect width="18" height="18" x="3" y="4" rx="2"/><line x1="16" x2="16" y1="2" y2="6"/><line x1="8" x2="8" y1="2" y2="6"/><line x1="3" x2="21" y1="10" y2="10"/><path d="m9 16 2 2 4-4"/>',
    users: '<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/>',
    user: '<path d="M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/>',
    spark: '<path d="M12 3l1.9 5.8L20 10.5l-6.1 1.7L12 18l-1.9-5.8L4 10.5l6.1-1.7Z"/>',
    copy: '<rect width="14" height="14" x="8" y="8" rx="2"/><path d="M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2"/>',
    mail: '<rect width="20" height="16" x="2" y="4" rx="2"/><path d="m22 7-10 5L2 7"/>',
    sms: '<path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/>',
    wa: '<path d="M3 21l1.65-3.8a9 9 0 1 1 3.4 2.9L3 21"/><path d="M9 10a.5.5 0 0 0 1 0V9a.5.5 0 0 0-1 0v1a5 5 0 0 0 5 5h1a.5.5 0 0 0 0-1h-1a.5.5 0 0 0 0 1"/>',
    x: '<path d="M18 6 6 18"/><path d="m6 6 12 12"/>',
    edit: '<path d="M17 3a2.85 2.83 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5Z"/>',
    locate: '<circle cx="12" cy="12" r="10"/><line x1="22" x2="18" y1="12" y2="12"/><line x1="6" x2="2" y1="12" y2="12"/><line x1="12" x2="12" y1="6" y2="2"/><line x1="12" x2="12" y1="22" y2="18"/>',
    download: '<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" x2="12" y1="15" y2="3"/>',
    search: '<circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/>',
    clock: '<circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/>',
    more: '<circle cx="12" cy="12" r="1"/><circle cx="19" cy="12" r="1"/><circle cx="5" cy="12" r="1"/>',
    globe: '<circle cx="12" cy="12" r="10"/><path d="M12 2a14.5 14.5 0 0 0 0 20 14.5 14.5 0 0 0 0-20"/><path d="M2 12h20"/>',
    info: '<circle cx="12" cy="12" r="10"/><path d="M12 16v-4"/><path d="M12 8h.01"/>',
  };
  const ic = (name, cls = "") => `<svg class="ic ${cls}" viewBox="0 0 24 24" aria-hidden="true">${ICONS[name]}</svg>`;

  // ================= helpers =================
  function ctx() {
    return {
      now: new Date(), loc: S.loc, interests: S.interests, name: S.name,
      rain: !!(U.weather && U.weather.rain),
      plannedKeys: new Set(S.plans.filter((p) => p.status === "upcoming").map((p) => p.actId + "@" + p.start)),
    };
  }
  function occFrom(actId, startISO, endISO) {
    const act = actById(actId); if (!act) return null;
    const start = new Date(startISO);
    const end = endISO ? new Date(endISO) : new Date(start.getTime() + 90 * 60e3);
    return { act, start, end, km: E.km(S.loc, act) };
  }
  const isPlanned = (occ) => S.plans.some((p) => p.status === "upcoming" && p.actId === occ.act.id && p.start === occ.start.toISOString());
  function learn(tags, amount) {
    for (const tag of tags) S.interests[tag] = Math.max(-2, Math.min(5, Math.round(((S.interests[tag] || 0) + amount) * 10) / 10));
  }
  function greeting() {
    const h = new Date().getHours();
    return h < 12 ? t("hi_morning") : h < 18 ? t("hi_afternoon") : t("hi_evening");
  }
  function displayName() { return S.name || ""; }
  function areaName() { return (S.loc && S.loc.area) || (E.nearestArea(S.loc) || {}).name || ""; }

  let toastTimer = null;
  function toast(msg) {
    const el = $("#toast");
    el.textContent = msg; el.hidden = false; el.classList.add("show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => { el.classList.remove("show"); setTimeout(() => (el.hidden = true), 250); }, 2400);
  }

  function speak(text) { if (S.settings.speak) KK.speech.speak(text, S.lang, S.settings.rate); }

  // ================= components =================
  function badges(act) {
    const b = [];
    b.push(act.cost === 0 ? `<span class="badge good">${t("free")}</span>` : `<span class="badge">$${act.cost}</span>`);
    b.push(`<span class="badge">${act.indoor ? "🏠 " + t("indoor") : "🌳 " + t("outdoor")}</span>`);
    if (act.mobility === "easy") b.push(`<span class="badge">${t("easy")}</span>`);
    return b.join("");
  }
  function travelText(distKm) {
    const tr = E.travel(distKm);
    if (!tr) return "";
    return (tr.mode === "walk" ? "🚶 " + t("min_walk", { n: tr.mins }) : "🚌 " + t("min_transit", { n: tr.mins })) + ` · ${distKm.toFixed(1)} km`;
  }

  function actCard(occ, { compact = false } = {}) {
    const a = occ.act, k = a.id + "@" + occ.start.toISOString(), planned = isPlanned(occ);
    const soon = occ.start - new Date() < 90 * 60e3 && occ.start > new Date();
    return `
    <article class="card act ${compact ? "compact" : ""}">
      <div class="act-top">
        <div class="act-emoji" aria-hidden="true">${a.emoji}</div>
        <div class="act-body">
          <div class="act-when">${ic("clock")} ${esc(E.fmtWhen(occ.start, S.lang))}${soon ? ` <span class="badge hot">${t("now_on")}</span>` : ""}</div>
          <h3 class="act-title">${esc(E.titleOf(a, S.lang))}</h3>
          <div class="act-venue">${ic("pin")} ${esc(a.venue)}</div>
          ${occ.km != null ? `<div class="act-travel">${esc(travelText(occ.km))}</div>` : ""}
          <div class="badges">${badges(a)}${compact ? "" : a.tags.slice(0, 2).map((tg) => `<span class="badge soft">${interestById(tg).emoji} ${esc(iname(tg))}</span>`).join("")}</div>
        </div>
      </div>
      <div class="act-actions">
        ${planned
          ? `<button class="btn ok" disabled>${ic("check")} ${t("going")}</button>`
          : `<button class="btn primary" data-act="plan" data-arg="${esc(k)}" data-end="${occ.end.toISOString()}">${ic("check")} ${t("go")}</button>`}
        <a class="btn soft" href="${KK.links.directions(a, S.loc)}" target="_blank" rel="noopener">${ic("nav")} ${t("directions")}</a>
        <button class="btn soft icon-only" data-act="shareAct" data-arg="${esc(k)}" aria-label="${t("share")}" title="${t("share")}">${ic("share")}</button>
      </div>
    </article>`;
  }

  // ================= screens =================
  function viewOnboarding() {
    const step = U.ob;
    const dots = [0, 1, 2, 3].map((i) => `<span class="dot ${i === step ? "on" : ""} ${i < step ? "done" : ""}"></span>`).join("");
    let body = "";
    if (step === 0) {
      body = `
        <div class="ob-hero">
          <div class="logo-big">${logoSVG(84)}</div>
          <p class="ob-hellos">Hello · 你好 · Helo · வணக்கம்</p>
          <h1>${t("ob_lang_title")}</h1>
          <p class="muted">${t("ob_lang_body")}</p>
        </div>
        <div class="lang-grid">
          ${Object.entries(KK.LANGS).map(([code, L]) => `
            <button class="lang-btn ${S.lang === code ? "on" : ""}" data-act="obLang" data-arg="${code}">
              <span class="lang-native">${L.native}</span>${code !== "en" ? `<span class="lang-en">${L.label}</span>` : ""}
            </button>`).join("")}
        </div>
        <button class="btn primary big block" data-act="obNext">${t("ob_start")}</button>
        <button class="link-btn center-btn" data-act="demo">${ic("spark")} ${t("ob_demo")}</button>`;
    } else if (step === 1) {
      body = `
        <div class="ob-hero">
          <div class="logo-big">${logoSVG(72)}</div>
          <h1>${t("ob_welcome_title")}</h1>
          <p class="lead">${t("ob_welcome_body")}</p>
        </div>
        <label class="field"><span>${t("ob_name_title")}</span>
          <input id="obName" type="text" autocomplete="name" value="${esc(S.name)}" placeholder="${esc(t("ob_name_ph"))}"></label>
        <label class="field"><span>${t("ob_family_call")}</span>
          <input id="obFam" type="text" value="${esc(S.familyCall)}" placeholder="${esc(t("ob_family_call_ph"))}"></label>
        <div class="row-2"><button class="btn ghost big" data-act="obBack">${t("ob_back")}</button><button class="btn primary big" data-act="obNext">${t("ob_next")}</button></div>`;
    } else if (step === 2) {
      body = `
        <h1>${t("ob_interests_title")}</h1>
        <p class="muted">${t("ob_interests_body")}</p>
        <div class="interest-grid">
          ${KK.INTERESTS.map((i) => `
            <button class="interest ${(S.interests[i.id] || 0) > 0 ? "on" : ""}" data-act="toggleInterest" data-arg="${i.id}" aria-pressed="${(S.interests[i.id] || 0) > 0}">
              <span class="i-emoji">${i.emoji}</span><span>${esc(i.name[S.lang] || i.name.en)}</span>
            </button>`).join("")}
        </div>
        <details class="videos" ${U.obVideoMsg ? "open" : ""}>
          <summary>${t("ob_videos_label")}</summary>
          <textarea id="obVideos" rows="3" placeholder="${esc(t("ob_videos_ph"))}"></textarea>
          <button class="btn soft" data-act="obVideos">${ic("spark")} ${t("ob_videos_btn")}</button>
          ${U.obVideoMsg ? `<p class="hint">${esc(U.obVideoMsg)}</p>` : ""}
        </details>
        <div class="row-2"><button class="btn ghost big" data-act="obBack">${t("ob_back")}</button><button class="btn primary big" data-act="obNext">${t("ob_next")}</button></div>`;
    } else {
      body = `
        <h1>${t("ob_where_title")}</h1>
        <p class="muted">${t("ob_where_body")}</p>
        <button class="btn soft big block" data-act="useLocation">${ic("locate")} ${t("ob_use_location")}</button>
        ${S.loc ? `<p class="hint ok-text">${ic("check")} ${t("ob_loc_ok", { area: esc(areaName()) })}</p>` : ""}
        <label class="field"><span>${t("ob_or_pick")}</span>${areaSelect("obArea")}</label>
        <div class="row-2"><button class="btn ghost big" data-act="obBack">${t("ob_back")}</button><button class="btn primary big" data-act="obFinish">${t("ob_done")}</button></div>`;
    }
    return `<section class="ob"><div class="dots">${dots}</div>${body}</section>`;
  }

  function areaSelect(id) {
    const cur = S.loc && S.loc.source === "area" ? S.loc.area : "";
    return `<select id="${id}" data-change="pickArea"><option value="">—</option>${KK.AREAS.map((a) => `<option ${a.name === cur ? "selected" : ""}>${esc(a.name)}</option>`).join("")}</select>`;
  }

  function viewChat() {
    const empty = S.chat.length === 0;
    let html = "";
    if (empty) {
      const rec = E.recommend("", ctx(), 3);
      html += `
        <section class="hero">
          <p class="hello">${greeting()}${displayName() ? ", " + esc(displayName()) : ""} 👋</p>
          <h1>${t("home_ask")}</h1>
          <button class="mic-big ${U.listening ? "on" : ""}" data-act="mic" aria-label="${t("mic_tap")}">
            <span class="ring"></span>${ic(U.listening ? "stop" : "mic")}
          </button>
          <p class="mic-label">${U.listening ? t("mic_listening") : t("mic_tap")}</p>
          ${U.interim ? `<p class="interim">“${esc(U.interim)}”</p>` : ""}
          <div class="chips">${suggestionChips()}</div>
        </section>
        ${rec.items.length ? `
        <section>
          <h2 class="section-title">${ic("spark")} ${t("picked")}</h2>
          <div class="stack">${rec.items.map((o) => actCard(o)).join("")}</div>
          <p class="note">${ic("info")} ${t("sample_note")}</p>
        </section>` : ""}`;
    } else {
      html += `<div class="chat-tools"><button class="link-btn" data-act="clearChat">${ic("trash")} ${t("clear_chat")}</button></div><div class="thread" id="thread">`;
      for (const m of S.chat) html += msgHTML(m);
      if (U.busy) html += `<div class="msg bot"><div class="avatar">${logoSVG(30)}</div><div class="bubble typing"><span></span><span></span><span></span></div></div>`;
      html += `</div><div class="chips scroll after-thread">${suggestionChips()}</div>`;
    }
    return html;
  }

  function suggestionChips() {
    const chips = [["chip_afternoon", "🌤️"], ["chip_tomorrow", "🌅"], ["chip_indoor", "☔"], ["chip_friends", "🤝"], ["chip_free", "🎟️"], ["chip_weekend", "📅"]];
    return chips.map(([k, e]) => `<button class="chip" data-act="askChip" data-arg="${k}">${e} ${t(k)}</button>`).join("");
  }

  function msgHTML(m) {
    if (m.role === "user") return `<div class="msg user"><div class="bubble">${esc(m.text).replace(/\n/g, "<br>")}</div></div>`;
    const cards = (m.picks || []).map((p) => occFrom(p.actId, p.start, p.end)).filter(Boolean);
    const actions = (m.actions || []).map((a) => `<button class="btn soft sm" data-act="${a.act}" data-arg="${esc(a.arg || "")}">${a.icon ? ic(a.icon) : ""} ${esc(t(a.label))}</button>`).join("");
    return `
      <div class="msg bot">
        <div class="avatar">${logoSVG(30)}</div>
        <div class="bot-col">
          <div class="bubble"><button class="speak-btn" data-act="replay" data-arg="${esc(m.id)}" aria-label="Read aloud">${ic("vol")}</button>${esc(m.text).replace(/\n/g, "<br>")}</div>
          ${m.ai ? `<div class="via">${ic("spark")} Claude</div>` : ""}
          ${actions ? `<div class="msg-actions">${actions}</div>` : ""}
          ${cards.length ? `<div class="carousel">${cards.map((o) => actCard(o, { compact: true })).join("")}</div>` : ""}
        </div>
      </div>`;
  }

  function viewExplore() {
    const c = ctx(), now = c.now;
    const f = U.ex;
    const days = f.day === "today" ? 0 : f.day === "tomorrow" ? 1 : 7;
    let start = now, end;
    if (f.day === "today") end = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 23, 59);
    else if (f.day === "tomorrow") { start = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1, 0, 0); end = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1, 23, 59); }
    else end = new Date(now.getTime() + days * E.DAY);
    const q = f.q.trim().toLowerCase();
    const qTags = q ? E.extractInterests(q) : [];
    let list = [];
    for (const act of KK.ACTIVITIES) {
      if (f.indoor && !act.indoor) continue;
      if (f.free && act.cost !== 0) continue;
      if (f.tag && !act.tags.includes(f.tag)) continue;
      if (q) {
        const hay = [act.venue, ...Object.values(act.title), ...act.tags.map((tg) => Object.values(interestById(tg).name).join(" "))].join(" ").toLowerCase();
        if (!hay.includes(q) && !qTags.some((tg) => act.tags.includes(tg))) continue;
      }
      const occ = E.occurrences(act, start, end).find((o) => o.start > new Date(now.getTime() - 10 * 60e3));
      if (!occ) continue;
      occ.km = E.km(S.loc, act);
      let s = 0;
      for (const tg of act.tags) s += (S.interests[tg] || 0) * 1.2;
      if (occ.km != null) s -= occ.km * 0.25;
      occ.score = s;
      list.push(occ);
    }
    list.sort((a, b) => b.score - a.score || a.start - b.start);
    const dayChip = (v, k) => `<button class="chip ${f.day === v ? "on" : ""}" data-act="exDay" data-arg="${v}">${t(k)}</button>`;
    return `
      <h1 class="page-title">${t("ex_title")}</h1>
      <div class="search">${ic("search")}<input id="exQ" type="search" value="${esc(f.q)}" placeholder="${esc(t("ex_search"))}" data-input="exQ"></div>
      <div class="chips scroll">
        ${dayChip("today", "f_today")}${dayChip("tomorrow", "f_tomorrow")}${dayChip("week", "f_week")}
        <button class="chip ${f.indoor ? "on" : ""}" data-act="exToggle" data-arg="indoor">🏠 ${t("f_indoor")}</button>
        <button class="chip ${f.free ? "on" : ""}" data-act="exToggle" data-arg="free">🎟️ ${t("f_free")}</button>
      </div>
      <div class="chips scroll">
        ${KK.INTERESTS.map((i) => `<button class="chip ${f.tag === i.id ? "on" : ""}" data-act="exTag" data-arg="${i.id}">${i.emoji} ${esc(i.name[S.lang] || i.name.en)}</button>`).join("")}
      </div>
      <p class="muted small">${t("ex_count", { n: list.length })} · ${t("ex_sort_note")}</p>
      <div class="stack">${list.length ? list.map((o) => actCard(o)).join("") : `<div class="empty">${t("ex_none")}</div>`}</div>
      <p class="note">${ic("info")} ${t("sample_note")}</p>`;
  }

  function viewPlans() {
    const now = new Date();
    const plans = S.plans.slice().sort((a, b) => new Date(a.start) - new Date(b.start));
    const upcoming = plans.filter((p) => p.status === "upcoming" && new Date(p.end) > now);
    const past = plans.filter((p) => !(p.status === "upcoming" && new Date(p.end) > now)).reverse();
    if (!plans.length) return `
      <h1 class="page-title">${t("pl_title")}</h1>
      <div class="empty big-empty"><div class="empty-emoji">🗓️</div><p>${t("pl_empty")}</p>
      <button class="btn primary big" data-act="go" data-arg="explore">${ic("compass")} ${t("pl_find")}</button></div>`;
    const L = KK.LANGS[S.lang].locale;
    const planCard = (p) => {
      const occ = occFrom(p.actId, p.start, p.end); if (!occ) return "";
      const a = occ.act, start = occ.start;
      const live = start <= now && occ.end > now;
      const details = `${a.venue}\n${KK.links.maps(a)}`;
      return `
      <article class="card plan">
        <div class="datebox"><span class="dmon">${new Intl.DateTimeFormat(L, { month: "short" }).format(start)}</span><span class="dday">${start.getDate()}</span><span class="dwk">${new Intl.DateTimeFormat(L, { weekday: "short" }).format(start)}</span></div>
        <div class="plan-body">
          <div class="act-when">${live ? `<span class="badge hot">${t("started")}</span>` : esc(t("in_time", { t: E.fmtDuration(start - now, S.lang) }))}</div>
          <h3 class="act-title">${a.emoji} ${esc(E.titleOf(a, S.lang))}</h3>
          <div class="act-venue">${ic("clock")} ${esc(E.fmtWhen(start, S.lang))}</div>
          <div class="act-venue">${ic("pin")} ${esc(a.venue)}${occ.km != null ? " · " + esc(travelText(occ.km)) : ""}</div>
          <div class="act-actions wrap">
            <a class="btn primary sm" href="${KK.links.directions(a, S.loc)}" target="_blank" rel="noopener">${ic("nav")} ${t("directions")}</a>
            <button class="btn soft sm" data-act="tellFamily" data-arg="${p.id}">${ic("users")} ${t("tell_family")}</button>
            <a class="btn soft sm" href="${KK.links.gcal(a, E.titleOf(a, S.lang), start, occ.end, details)}" target="_blank" rel="noopener">${ic("cal")} ${t("add_gcal")}</a>
            <button class="btn soft sm" data-act="ics" data-arg="${p.id}">${ic("download")} ${t("add_ics")}</button>
            <button class="btn ${p.remind ? "ok" : "soft"} sm" data-act="remind" data-arg="${p.id}">${ic("bell")} ${p.remind ? t("reminder_set") : t("remind_me")}</button>
            <button class="btn ghost sm" data-act="removePlan" data-arg="${p.id}">${ic("trash")} ${t("remove")}</button>
          </div>
        </div>
      </article>`;
    };
    const pastCard = (p) => {
      const occ = occFrom(p.actId, p.start, p.end); if (!occ) return "";
      const a = occ.act;
      const fbLabel = { loved: "😍 " + t("loved"), ok: "🙂 " + t("ok_fb"), no: "🙁 " + t("not_for_me"), skipped: "⏭️ " + t("skipped") }[p.feedback];
      return `
      <article class="card plan past">
        <div class="plan-body">
          <h3 class="act-title">${a.emoji} ${esc(E.titleOf(a, S.lang))}</h3>
          <div class="act-venue">${esc(E.fmtWhen(occ.start, S.lang))} · ${esc(a.venue)}</div>
          ${p.feedback ? `<p class="fb-done">${fbLabel}</p>` : `
          <p class="fb-q">${t("went_q")}</p>
          <div class="fb-row">
            <button class="btn soft sm" data-act="feedback" data-arg="${p.id}|loved">😍 ${t("loved")}</button>
            <button class="btn soft sm" data-act="feedback" data-arg="${p.id}|ok">🙂 ${t("ok_fb")}</button>
            <button class="btn soft sm" data-act="feedback" data-arg="${p.id}|no">🙁 ${t("not_for_me")}</button>
            <button class="btn ghost sm" data-act="feedback" data-arg="${p.id}|skipped">${t("skipped")}</button>
          </div>`}
        </div>
      </article>`;
    };
    return `
      <h1 class="page-title">${t("pl_title")}</h1>
      ${upcoming.length ? `<h2 class="section-title">${t("pl_upcoming")}</h2><div class="stack">${upcoming.map(planCard).join("")}</div>` : `<div class="empty">${t("pl_empty")}</div>`}
      ${past.length ? `<h2 class="section-title">${t("pl_past")}</h2><div class="stack">${past.map(pastCard).join("")}</div>` : ""}`;
  }

  function viewFamily() {
    const c = U.compose;
    const upcoming = S.plans.filter((p) => p.status === "upcoming" && new Date(p.end) > new Date()).sort((a, b) => new Date(a.start) - new Date(b.start));
    if (c.planId && !upcoming.some((p) => p.id === c.planId)) c.planId = null;
    if (c.planId === null && upcoming.length && !c.touchedPlan) c.planId = upcoming[0].id;
    if (c.to && !S.contacts.some((x) => x.id === c.to)) c.to = null;
    if (!c.to && !c.touchedTo && S.contacts.length) c.to = S.contacts[0].id;
    const contact = S.contacts.find((x) => x.id === c.to) || null;
    if (!c.dirty) c.text = draftMessage();

    const contactRow = (p) => U.editing === p.id ? contactForm(p) : `
      <div class="contact">
        <div class="cav">${esc((p.name || "?").trim().charAt(0).toUpperCase())}</div>
        <div class="cbody"><strong>${esc(p.name)}</strong><span class="muted small">${esc([p.relation, p.phone, KK.LANGS[p.lang].native].filter(Boolean).join(" · "))}</span></div>
        <button class="icon-btn" data-act="editContact" data-arg="${p.id}" aria-label="Edit">${ic("edit")}</button>
      </div>`;

    const langOf = contact ? contact.lang : S.lang;
    return `
      <h1 class="page-title">${t("fa_title")}</h1>
      <section class="card pad">
        <label class="switch-row">
          <span><strong>${t("fa_consent")}</strong><span class="muted small block">${t("fa_consent_body")}</span></span>
          <input type="checkbox" class="switch" data-change="consent" ${S.consent ? "checked" : ""}>
        </label>
      </section>

      <h2 class="section-title">${ic("users")} ${t("fa_contacts")}</h2>
      <section class="card pad">
        ${S.contacts.map(contactRow).join("")}
        ${U.editing === "new" ? contactForm(null) : `<button class="btn soft block" data-act="addContact">${ic("plus")} ${t("fa_add")}</button>`}
      </section>

      <h2 class="section-title">${ic("chat")} ${t("fa_compose")}</h2>
      ${!S.consent ? `<div class="empty">${t("fa_off")}</div>` : `
      <section class="card pad compose">
        <div class="field"><span>${t("fa_to")}</span>
          <div class="chips">
            ${S.contacts.map((p) => `<button class="chip ${c.to === p.id ? "on" : ""}" data-act="composeTo" data-arg="${p.id}">${esc(p.name)}</button>`).join("")}
            <button class="chip ${!c.to ? "on" : ""}" data-act="composeTo" data-arg="">${t("fa_anyone")}</button>
          </div>
          ${!S.contacts.length ? `<p class="hint">${t("fa_nobody")}</p>` : ""}
        </div>
        <label class="field"><span>${t("fa_about")}</span>
          <select data-change="composePlan">
            ${upcoming.map((p) => { const a = actById(p.actId); return `<option value="${p.id}" ${c.planId === p.id ? "selected" : ""}>${a.emoji} ${esc(E.titleOf(a, S.lang))} · ${esc(E.fmtWhen(new Date(p.start), S.lang))}</option>`; }).join("")}
            <option value="" ${!c.planId ? "selected" : ""}>${t("fa_no_plan")}</option>
          </select>
        </label>
        ${c.planId ? `<div class="seg">
          <button class="${c.type === "invite" ? "on" : ""}" data-act="composeType" data-arg="invite">${t("fa_type_invite")}</button>
          <button class="${c.type === "going" ? "on" : ""}" data-act="composeType" data-arg="going">${t("fa_type_going")}</button>
        </div>` : ""}
        <label class="field"><span>${t("fa_preview")} · ${KK.LANGS[langOf].native}</span>
          <textarea id="composeText" rows="6" data-input="composeText">${esc(c.text)}</textarea></label>
        ${S.settings.aiKey ? `<button class="btn soft sm" data-act="aiRewrite" ${c.aiBusy ? "disabled" : ""}>${ic("spark")} ${c.aiBusy ? t("thinking") : t("write_ai")}</button>` : ""}
        <p class="field-label">${t("fa_send_via")}</p>
        <div class="send-grid">
          <button class="send-btn wa" data-act="send" data-arg="whatsapp">${ic("wa")}<span>${t("whatsapp")}</span></button>
          <button class="send-btn tg" data-act="send" data-arg="telegram">${ic("send")}<span>${t("telegram")}</span></button>
          <button class="send-btn sms" data-act="send" data-arg="sms">${ic("sms")}<span>${t("sms")}</span></button>
          <button class="send-btn mail" data-act="send" data-arg="email">${ic("mail")}<span>${t("email")}</span></button>
          <button class="send-btn more" data-act="send" data-arg="share">${ic("share")}<span>${t("more_apps")}</span></button>
          <button class="send-btn copy" data-act="send" data-arg="copy">${ic("copy")}<span>${t("copy")}</span></button>
        </div>
      </section>`}

      ${S.sentLog.length ? `
      <h2 class="section-title">${t("fa_log")}</h2>
      <section class="card pad log">
        ${S.sentLog.slice(0, 8).map((l) => `<div class="log-row"><span>${esc(t("fa_sent_log", { channel: l.channel, name: l.to }))}</span><span class="muted small">${esc(new Intl.DateTimeFormat(KK.LANGS[S.lang].locale, { day: "numeric", month: "short", hour: "numeric", minute: "2-digit" }).format(new Date(l.at)))}</span></div>`).join("")}
      </section>` : ""}`;
  }

  function contactForm(p) {
    const v = p || { name: "", relation: "", phone: "+65 ", email: "", lang: S.lang };
    return `
      <form class="contact-form" data-submit="saveContact" data-id="${p ? p.id : "new"}">
        <label class="field"><span>${t("fa_name")}</span><input name="name" required value="${esc(v.name)}" autocomplete="off"></label>
        <label class="field"><span>${t("fa_relation")}</span><input name="relation" value="${esc(v.relation)}"></label>
        <label class="field"><span>${t("fa_phone")}</span><input name="phone" type="tel" inputmode="tel" value="${esc(v.phone)}"></label>
        <label class="field"><span>${t("fa_email")}</span><input name="email" type="email" value="${esc(v.email)}"></label>
        <label class="field"><span>${t("fa_lang")}</span><select name="lang">${Object.entries(KK.LANGS).map(([k, L]) => `<option value="${k}" ${v.lang === k ? "selected" : ""}>${L.native}</option>`).join("")}</select></label>
        <div class="row-2">
          ${p ? `<button type="button" class="btn ghost" data-act="deleteContact" data-arg="${p.id}">${ic("trash")} ${t("fa_delete")}</button>` : `<button type="button" class="btn ghost" data-act="cancelContact">${t("fa_cancel")}</button>`}
          <button type="submit" class="btn primary">${t("fa_save")}</button>
        </div>
      </form>`;
  }

  function draftMessage() {
    const c = U.compose;
    const contact = S.contacts.find((x) => x.id === c.to);
    const plan = S.plans.find((p) => p.id === c.planId);
    const lang = contact ? contact.lang : S.lang;
    return E.familyMessage({ type: plan ? c.type : "hi", lang, to: contact ? contact.name : "", me: S.familyCall || S.name, plan });
  }

  function viewMe() {
    const sz = S.settings.textScale;
    const ranked = KK.INTERESTS.map((i) => ({ i, w: S.interests[i.id] || 0 })).sort((a, b) => b.w - a.w);
    const hasVoice = !!KK.speech.voiceFor(S.lang);
    return `
      <h1 class="page-title">${t("me_title")}</h1>

      <section class="card pad">
        <label class="field"><span>${t("me_name")}</span><input value="${esc(S.name)}" data-input="name" placeholder="${esc(t("ob_name_ph"))}"></label>
        <label class="field"><span>${t("me_family_call")}</span><input value="${esc(S.familyCall)}" data-input="familyCall" placeholder="${esc(t("ob_family_call_ph"))}"></label>
      </section>

      <h2 class="section-title">${ic("globe")} ${t("me_lang")}</h2>
      <div class="lang-grid small">
        ${Object.entries(KK.LANGS).map(([code, L]) => `<button class="lang-btn ${S.lang === code ? "on" : ""}" data-act="setLang" data-arg="${code}"><span class="lang-native">${L.native}</span></button>`).join("")}
      </div>

      <h2 class="section-title">${t("me_text")}</h2>
      <div class="seg">
        ${[[1, "size_s"], [1.15, "size_m"], [1.3, "size_l"]].map(([v, k]) => `<button class="${sz === v ? "on" : ""}" data-act="textSize" data-arg="${v}" style="font-size:${v}em">${t(k)}</button>`).join("")}
      </div>

      <section class="card pad">
        <label class="switch-row"><span><strong>${ic("vol")} ${t("me_voice")}</strong></span>
          <input type="checkbox" class="switch" data-change="speakToggle" ${S.settings.speak ? "checked" : ""}></label>
        <label class="field"><span>${t("me_rate")}</span><input type="range" min="0.6" max="1.3" step="0.05" value="${S.settings.rate}" data-change="rate"></label>
        <button class="btn soft sm" data-act="testVoice">${ic("vol")} ${t("me_test_voice")}</button>
        ${!hasVoice ? `<p class="hint">${t("me_no_voice")}</p>` : ""}
      </section>

      <h2 class="section-title">${t("me_interests")}</h2>
      <section class="card pad">
        <div class="interest-grid compact">
          ${ranked.map(({ i, w }) => `
            <button class="interest ${w > 0 ? "on" : ""}" data-act="toggleInterest" data-arg="${i.id}" aria-pressed="${w > 0}">
              <span class="i-emoji">${i.emoji}</span><span>${esc(i.name[S.lang] || i.name.en)}</span>
              ${w > 0 ? `<span class="meter"><span style="width:${Math.min(100, w * 20)}%"></span></span>` : ""}
            </button>`).join("")}
        </div>
        <p class="hint">${t("me_interests_note")}</p>
      </section>

      <h2 class="section-title">${ic("pin")} ${t("me_location")}</h2>
      <section class="card pad">
        ${S.loc ? `<p class="ok-text">${ic("check")} ${t("ob_loc_ok", { area: esc(areaName()) })}</p>` : ""}
        <button class="btn soft block" data-act="useLocation">${ic("locate")} ${t("ob_use_location")}</button>
        <label class="field"><span>${t("ob_or_pick")}</span>${areaSelect("meArea")}</label>
      </section>

      <h2 class="section-title">${ic("spark")} ${t("me_ai")}</h2>
      <section class="card pad">
        <p class="muted small">${t("me_ai_body")}</p>
        <label class="field"><span>${t("me_ai_key")}</span><input id="aiKey" type="password" autocomplete="off" spellcheck="false" placeholder="sk-ant-…" value="${esc(S.settings.aiKey)}"></label>
        <div class="row-2">
          <button class="btn primary" data-act="aiSave" ${U.aiBusy ? "disabled" : ""}>${U.aiBusy ? t("thinking") : t("me_ai_test")}</button>
          ${S.settings.aiKey ? `<button class="btn ghost" data-act="aiClear">${t("me_ai_clear")}</button>` : ""}
        </div>
        ${U.aiStatus ? `<p class="hint ${U.aiStatus.ok ? "ok-text" : "bad-text"}">${esc(U.aiStatus.msg)}</p>` : ""}
        <p class="hint">${t("me_ai_note")} Model: ${KK.ai.model}</p>
      </section>

      ${!window.matchMedia("(display-mode: standalone)").matches ? `
      <h2 class="section-title">${t("me_install")}</h2>
      <section class="card pad">
        <p class="muted small">${t("me_install_body")}</p>
        ${U.installEvt ? `<button class="btn primary" data-act="install">${ic("download")} ${t("me_install_btn")}</button>` : `<p class="hint">${KK.isIOS ? t("me_install_ios") : "Chrome / Edge: ⋮ → Install app"}</p>`}
      </section>` : ""}

      <h2 class="section-title">${t("me_privacy")}</h2>
      <section class="card pad">
        <p class="muted small">${t("fa_consent_body")}</p>
        <div class="row-2">
          <button class="btn soft" data-act="exportData">${ic("download")} ${t("me_export")}</button>
          <button class="btn ${U.resetArmed ? "danger" : "ghost"}" data-act="reset">${ic("trash")} ${U.resetArmed ? t("me_reset_confirm") : t("me_reset")}</button>
        </div>
      </section>
      <p class="note center">Kopi Kaki · ${t("tagline")}</p>`;
  }

  // ================= frame =================
  function logoSVG(size) {
    return `<svg width="${size}" height="${size}" viewBox="0 0 64 64" aria-hidden="true"><circle cx="32" cy="32" r="32" fill="var(--brand)"/><path d="M17 26h26v10a13 13 0 0 1-26 0Z" fill="var(--cream)"/><path d="M43 29h3a5 5 0 0 1 0 10h-4" fill="none" stroke="var(--cream)" stroke-width="3.5"/><path d="M24 34q6 5 12 0" fill="none" stroke="var(--brand)" stroke-width="2.8" stroke-linecap="round"/><circle cx="25" cy="30" r="1.8" fill="var(--brand)"/><circle cx="35" cy="30" r="1.8" fill="var(--brand)"/><path d="M26 15q-2 3 0 6M32 13q-2 4 0 8M38 15q-2 3 0 6" fill="none" stroke="var(--accent)" stroke-width="2.4" stroke-linecap="round"/></svg>`;
  }

  function topbar() {
    const w = U.weather;
    const wx = !S.loc ? "" : w ? `<span class="wx ${w.rain ? "rain" : ""}" title="${esc(w.period || "")}">${KK.weatherEmoji(w.forecast)} ${esc(w.rain ? t("w_rain", { area: w.area }) : t("w_fine", { f: w.forecast, area: w.area }))}</span>`
      : U.weatherErr ? "" : `<span class="wx muted">${t("w_loading")}</span>`;
    return `
      <div class="brand" data-act="go" data-arg="chat" role="button" tabindex="0">${logoSVG(36)}<span><b>Kopi Kaki</b><small>${t("tagline")}</small></span></div>
      <div class="top-right">${wx}<button class="ai-pill ${S.settings.aiKey ? "on" : ""}" data-act="go" data-arg="me">${S.settings.aiKey ? ic("spark") + " " + t("ai_on") : t("ai_off")}</button></div>`;
  }

  function tabbar() {
    const tabs = [["chat", "chat", "tab_home"], ["explore", "compass", "tab_explore"], ["plans", "plans", "tab_plans"], ["family", "users", "tab_family"], ["me", "user", "tab_me"]];
    const upcoming = S.plans.filter((p) => p.status === "upcoming" && new Date(p.end) > new Date()).length;
    return tabs.map(([r, i, k]) => `
      <button class="tab ${U.route === r ? "on" : ""}" data-act="go" data-arg="${r}" aria-current="${U.route === r ? "page" : "false"}">
        ${ic(i)}<span>${t(k)}</span>${r === "plans" && upcoming ? `<b class="count">${upcoming}</b>` : ""}
      </button>`).join("");
  }

  function composer() {
    return `
      <form class="composer" data-submit="ask">
        <button type="button" class="mic-sm ${U.listening ? "on" : ""}" data-act="mic" aria-label="${t("mic_tap")}">${ic(U.listening ? "stop" : "mic")}</button>
        <input id="askInput" type="text" autocomplete="off" enterkeyhint="send" placeholder="${esc(U.listening ? t("mic_listening") : t("type_ph"))}" value="${esc(U.interim)}">
        <button type="submit" class="send" aria-label="${t("send")}" ${U.busy ? "disabled" : ""}>${ic("send")}</button>
      </form>`;
  }

  function render() {
    document.documentElement.lang = S.lang === "zh" ? "zh-Hans" : S.lang;
    document.documentElement.style.setProperty("--scale", S.settings.textScale);
    const app = $("#app");
    if (!S.onboarded) {
      app.className = "app onboarding";
      $("#topbar").innerHTML = ""; $("#tabbar").innerHTML = ""; $("#composerSlot").innerHTML = "";
      $("#view").innerHTML = viewOnboarding();
      return;
    }
    app.className = "app route-" + U.route;
    $("#topbar").innerHTML = topbar();
    $("#tabbar").innerHTML = tabbar();
    $("#composerSlot").innerHTML = U.route === "chat" ? composer() : "";
    const views = { chat: viewChat, explore: viewExplore, plans: viewPlans, family: viewFamily, me: viewMe };
    $("#view").innerHTML = (views[U.route] || viewChat)();
    if (U.route === "chat" && S.chat.length) {
      const v = $("#view");
      requestAnimationFrame(() => (v.scrollTop = v.scrollHeight));
    }
  }

  // keep focus + caret when a re-render happens while typing
  function renderKeepFocus() {
    const a = document.activeElement;
    const id = a && a.id, pos = a && a.selectionStart;
    render();
    if (id) { const el = document.getElementById(id); if (el) { el.focus(); try { el.setSelectionRange(pos, pos); } catch (e) {} } }
  }

  // ================= chat =================
  async function ask(text) {
    text = (text || "").trim();
    if (!text || U.busy) return;
    KK.speech.hush();
    S.chat.push({ id: uid(), role: "user", text, ts: Date.now() });
    U.busy = true; U.interim = "";
    save(); render();

    const c = ctx();
    const rl = E.detectLang(text) || S.lang; // reply in the language they just used
    const rec = E.recommend(text, c, 3);
    if (rec.parsed.interests.length) learn(rec.parsed.interests, 0.3);
    let reply = "", picks = rec.items, usedAI = false;

    if (S.settings.aiKey && navigator.onLine) {
      try {
        const pool = [...rec.pool.slice(0, 10), ...E.rankRange(text, c, 7).slice(0, 12)];
        const seen = new Set(), cands = [];
        for (const o of pool) { const k = E.key(o); if (seen.has(k)) continue; seen.add(k); cands.push(o); if (cands.length >= 16) break; }
        const byKey = Object.fromEntries(cands.map((o) => [E.key(o), o]));
        const history = S.chat.slice(-7, -1).map((m) => (m.role === "user" ? "Person: " : "Kopi Kaki: ") + m.text).join("\n");
        const likes = Object.entries(S.interests).filter(([, w]) => w > 0).sort((a, b) => b[1] - a[1]).map(([k]) => k).join(", ");
        const out = await KK.ai.chat(S.settings.aiKey, {
          lang: rl, text, history,
          profile: { name: S.name, familyCall: S.familyCall, area: areaName(), likes },
          weather: U.weather ? `${U.weather.forecast} (${U.weather.area})` : "",
          now: new Intl.DateTimeFormat("en-SG", { dateStyle: "full", timeStyle: "short" }).format(c.now),
          candidates: cands.map((o) => ({
            key: E.key(o), title: E.titleOf(o.act, "en"), venue: o.act.venue, when: E.fmtWhen(o.start, "en", c.now),
            km: o.km, indoor: o.act.indoor, cost: o.act.cost, mobility: o.act.mobility, tags: o.act.tags,
          })),
        });
        reply = out.reply;
        picks = (out.picks || []).map((k) => byKey[k]).filter(Boolean).slice(0, 3);
        if (out.interests && out.interests.length) learn(out.interests, 0.3);
        usedAI = true;
      } catch (e) {
        console.warn("Claude failed, using built-in assistant:", e);
        reply = E.localReply(rec, c, rl) + " " + KK.t(rl, "r_offline_ai");
      }
    } else {
      reply = E.localReply(rec, c, rl);
    }

    const msg = { id: uid(), role: "bot", text: reply, lang: rl, ai: usedAI, ts: Date.now(),
      picks: picks.map((o) => ({ actId: o.act.id, start: o.start.toISOString(), end: o.end.toISOString() })) };
    S.chat.push(msg);
    if (S.chat.length > 60) S.chat = S.chat.slice(-60);
    U.busy = false;
    save();
    if (U.route === "chat") render();
    if (S.settings.speak) KK.speech.speak(reply, rl, S.settings.rate);
  }

  function toggleMic() {
    if (U.listening) { KK.speech.stop(); U.listening = false; render(); return; }
    if (!KK.speech.canListen) { toast(t("voice_unsupported")); return; }
    KK.speech.hush();
    U.listening = true; U.interim = "";
    render();
    KK.speech.listen(S.lang, {
      onInterim: (txt) => {
        U.interim = txt;
        const inp = $("#askInput"); if (inp) inp.value = txt;
        const it = $(".interim"); if (it) it.textContent = "“" + txt + "”"; else if (!S.chat.length && U.route === "chat") render();
      },
      onFinal: (txt) => { U.listening = false; ask(txt); },
      onEnd: () => { U.listening = false; if (!U.busy) render(); },
      onError: (err) => {
        U.listening = false; render();
        toast(err === "not-allowed" || err === "service-not-allowed" ? t("voice_denied") : err === "unsupported" ? t("voice_unsupported") : t("voice_error"));
      },
    });
  }

  // ================= plans =================
  function addPlan(k, endISO) {
    const [actId, start] = k.split("@");
    if (S.plans.some((p) => p.actId === actId && p.start === start && p.status === "upcoming")) return;
    const act = actById(actId);
    const plan = { id: uid(), actId, start, end: endISO, status: "upcoming", remind: false, notified: false, createdAt: Date.now() };
    S.plans.push(plan);
    learn(act.tags, 0.5);
    if (U.route === "chat") {
      S.chat.push({ id: uid(), role: "bot", text: t("r_saved"), ts: Date.now(),
        actions: [{ act: "tellFamily", arg: plan.id, label: "tell_family", icon: "users" }, { act: "go", arg: "plans", label: "pl_title", icon: "plans" }] });
      speak(t("r_saved"));
    } else toast("✓ " + t("going"));
    save(); render();
  }

  function checkReminders() {
    const now = Date.now();
    let changed = false;
    for (const p of S.plans) {
      const start = new Date(p.start).getTime();
      if (p.status !== "upcoming" || !p.remind || p.notified) continue;
      if (start - now <= 60 * 60e3 && start > now) {
        const a = actById(p.actId);
        KK.notify(t("reminder_title"), t("reminder_body", { title: E.titleOf(a, S.lang), venue: a.venue, time: E.fmtWhen(new Date(p.start), S.lang) }));
        p.notified = true; changed = true;
      }
    }
    if (changed) save();
  }

  // ================= family =================
  function logSent(channel) {
    const contact = S.contacts.find((x) => x.id === U.compose.to);
    S.sentLog.unshift({ to: contact ? contact.name : t("fa_anyone"), channel, at: Date.now(), planId: U.compose.planId });
    S.sentLog = S.sentLog.slice(0, 30);
    save();
  }

  async function send(channel) {
    const c = U.compose;
    const text = ($("#composeText") || {}).value || c.text;
    const contact = S.contacts.find((x) => x.id === c.to);
    const open = (url) => window.open(url, "_blank", "noopener");
    if (channel === "whatsapp") { open(KK.links.whatsapp(text, contact && contact.phone)); logSent("WhatsApp"); }
    else if (channel === "telegram") { open(KK.links.telegram(text)); logSent("Telegram"); }
    else if (channel === "sms") {
      if (contact && !contact.phone) { toast(t("fa_need_phone", { name: contact.name })); return; }
      location.href = KK.links.sms(text, contact && contact.phone); logSent("SMS");
    }
    else if (channel === "email") { location.href = KK.links.email(text, contact && contact.email, "Kopi Kaki ☕"); logSent("Email"); }
    else if (channel === "share") {
      const r = await KK.nativeShare({ title: "Kopi Kaki", text });
      if (r === "shared") logSent(t("more_apps")); else if (r === "copied") toast(t("copied"));
    } else if (channel === "copy") { if (await KK.copyText(text)) { toast(t("copied")); logSent(t("copy")); } }
    if (U.route === "family") render();
  }

  // ================= actions =================
  const A = {
    go(r) { location.hash = "#/" + r; },
    // onboarding
    obLang(code) { S.lang = code; save(); render(); },
    obNext() { captureOb(); U.ob = Math.min(3, U.ob + 1); render(); window.scrollTo(0, 0); },
    obBack() { captureOb(); U.ob = Math.max(0, U.ob - 1); render(); },
    async obVideos() {
      const text = ($("#obVideos") || {}).value || "";
      if (!text.trim()) return;
      let found = E.extractInterests(text);
      if (S.settings.aiKey) { try { found = [...new Set([...found, ...(await KK.ai.interestsFromTitles(S.settings.aiKey, text))])]; } catch (e) {} }
      found.forEach((id) => (S.interests[id] = Math.max(1, S.interests[id] || 0)));
      U.obVideoMsg = found.length ? t("ob_videos_found", { list: found.map(iname).join(", ") }) : t("ob_videos_none");
      save(); render();
    },
    obFinish() {
      S.onboarded = true;
      if (!S.chat.length) S.chat = [];
      save(); location.hash = "#/chat"; render(); refreshWeather();
      speak(t("r_hello", { name: S.name }));
    },
    demo() { seedDemo(); location.hash = "#/chat"; render(); refreshWeather(); },
    toggleInterest(id) {
      const w = S.interests[id] || 0;
      S.interests[id] = w > 0 ? 0 : 1;
      save(); render();
    },
    async useLocation() {
      try {
        const loc = await KK.locate();
        const area = E.nearestArea(loc);
        S.loc = { ...loc, area: area ? area.name : "", source: "gps" };
        save(); render(); refreshWeather(true);
      } catch (e) { toast(t("ob_loc_fail")); }
    },
    // chat
    mic() { toggleMic(); },
    askChip(k) { if (U.route !== "chat") location.hash = "#/chat"; ask(t(k)); },
    replay(id) { const m = S.chat.find((x) => x.id === id); if (m) KK.speech.speak(m.text, m.lang || S.lang, S.settings.rate); },
    clearChat() { S.chat = []; KK.speech.hush(); save(); render(); },
    plan(k, el) { addPlan(k, el.dataset.end); },
    async shareAct(k) {
      const [actId, start] = k.split("@"); const a = actById(actId);
      const text = `${a.emoji} ${E.titleOf(a, S.lang)}\n${E.fmtWhen(new Date(start), S.lang)}\n📍 ${a.venue}`;
      const r = await KK.nativeShare({ title: E.titleOf(a, S.lang), text, url: KK.links.maps(a) });
      if (r === "copied") toast(t("copied"));
    },
    // explore
    exDay(v) { U.ex.day = v; render(); },
    exToggle(k) { U.ex[k] = !U.ex[k]; render(); },
    exTag(id) { U.ex.tag = U.ex.tag === id ? null : id; render(); },
    // plans
    removePlan(id) { S.plans = S.plans.filter((p) => p.id !== id); save(); render(); toast(t("removed")); },
    ics(id) {
      const p = S.plans.find((x) => x.id === id); const a = actById(p.actId);
      KK.icsFile(a, E.titleOf(a, S.lang), new Date(p.start), new Date(p.end), `${a.venue}\n${KK.links.maps(a)}\n\n${t("sample_note")}`);
    },
    async remind(id) {
      const p = S.plans.find((x) => x.id === id);
      if (p.remind) { p.remind = false; save(); render(); return; }
      const perm = await KK.askNotify();
      if (perm !== "granted") { toast(t("notif_blocked")); return; }
      p.remind = true; p.notified = false; save(); render(); toast(t("reminder_set"));
    },
    feedback(arg) {
      const [id, fb] = arg.split("|");
      const p = S.plans.find((x) => x.id === id); const a = actById(p.actId);
      p.feedback = fb; p.status = fb === "skipped" ? "skipped" : "went";
      learn(a.tags, { loved: 1, ok: 0.2, no: -0.8, skipped: 0 }[fb]);
      save(); render(); toast(t("fb_thanks"));
    },
    tellFamily(planId) { U.compose.planId = planId; U.compose.touchedPlan = true; U.compose.dirty = false; location.hash = "#/family"; },
    // family
    addContact() { U.editing = "new"; render(); },
    editContact(id) { U.editing = id; render(); },
    cancelContact() { U.editing = null; render(); },
    deleteContact(id) { S.contacts = S.contacts.filter((c) => c.id !== id); if (U.compose.to === id) U.compose.to = null; U.editing = null; U.compose.dirty = false; save(); render(); },
    composeTo(id) { U.compose.to = id || null; U.compose.touchedTo = true; U.compose.dirty = false; render(); },
    composeType(tp) { U.compose.type = tp; U.compose.dirty = false; render(); },
    send(ch) { send(ch); },
    async aiRewrite() {
      const c = U.compose; const contact = S.contacts.find((x) => x.id === c.to);
      const plan = S.plans.find((p) => p.id === c.planId);
      const lang = contact ? contact.lang : S.lang;
      c.aiBusy = true; render();
      try {
        const a = plan && actById(plan.actId);
        let msg = await KK.ai.familyMessage(S.settings.aiKey, {
          lang, type: plan ? c.type : "hi", to: contact && contact.name, relation: contact && contact.relation, me: S.familyCall || S.name,
          plan: plan && { title: E.titleOf(a, lang), venue: a.venue, when: E.fmtWhen(new Date(plan.start), lang, new Date(), true) },
          draft: ($("#composeText") || {}).value || c.text,
        });
        if (plan) msg += "\n📍 " + KK.links.maps(a);
        if (S.familyCall || S.name) msg += "\n— " + (S.familyCall || S.name);
        c.text = msg; c.dirty = true;
      } catch (e) { toast(t("me_ai_fail", { e: e.message })); }
      c.aiBusy = false; render();
    },
    // settings
    setLang(code) { S.lang = code; U.compose.dirty = false; save(); render(); },
    textSize(v) { S.settings.textScale = Number(v); save(); render(); },
    testVoice() { const ok = KK.speech.speak(t("r_hello", { name: S.name }), S.lang, S.settings.rate); if (!ok) toast(t("me_no_voice")); },
    async aiSave() {
      const key = ($("#aiKey") || {}).value.trim();
      if (!key) return;
      S.settings.aiKey = key; save();
      U.aiBusy = true; U.aiStatus = null; render();
      try { await KK.ai.test(key); U.aiStatus = { ok: true, msg: t("me_ai_ok") }; }
      catch (e) { U.aiStatus = { ok: false, msg: t("me_ai_fail", { e: e.message }) }; }
      U.aiBusy = false; render();
    },
    aiClear() { S.settings.aiKey = ""; U.aiStatus = null; save(); render(); },
    async install() { if (!U.installEvt) return; U.installEvt.prompt(); await U.installEvt.userChoice; U.installEvt = null; render(); },
    exportData() {
      const copy = JSON.parse(JSON.stringify(S)); copy.settings.aiKey = copy.settings.aiKey ? "(hidden)" : "";
      KK.downloadFile("kopi-kaki-my-data.json", JSON.stringify(copy, null, 2), "application/json");
    },
    reset() {
      if (!U.resetArmed) { U.resetArmed = true; render(); setTimeout(() => { U.resetArmed = false; if (U.route === "me") render(); }, 4000); return; }
      KK.store.clear(); location.hash = ""; location.reload();
    },
  };

  // A ready-made profile so judges and testers can try everything in one tap.
  function seedDemo() {
    const a = KK.AREAS.find((x) => x.name === "Toa Payoh");
    Object.assign(S, {
      onboarded: true, name: S.name || "Mdm Tan", familyCall: S.familyCall || "Mum",
      loc: { lat: a.lat, lng: a.lng, area: a.name, source: "area" },
    });
    for (const id of ["cooking", "music", "opera", "gardening"]) S.interests[id] = Math.max(1, S.interests[id] || 0);
    if (!S.contacts.length) S.contacts.push({ id: uid(), name: "Wei Ling", relation: "Daughter", phone: "", email: "", lang: "en" });
    S.consent = true;
    save();
  }

  function captureOb() {
    const n = $("#obName"), f = $("#obFam");
    if (n) S.name = n.value.trim();
    if (f) S.familyCall = f.value.trim();
    save();
  }

  // inputs that should update state without a full re-render
  const INPUTS = {
    exQ(v) { U.ex.q = v; clearTimeout(INPUTS._t); INPUTS._t = setTimeout(renderKeepFocus, 250); },
    composeText(v) { U.compose.text = v; U.compose.dirty = true; },
    name(v) { S.name = v.trim(); save(); },
    familyCall(v) { S.familyCall = v.trim(); U.compose.dirty = false; save(); },
  };
  const CHANGES = {
    pickArea(v) {
      const a = KK.AREAS.find((x) => x.name === v);
      S.loc = a ? { lat: a.lat, lng: a.lng, area: a.name, source: "area" } : null;
      save(); render(); refreshWeather(true);
    },
    consent(_, el) { S.consent = el.checked; save(); render(); },
    composePlan(v) { U.compose.planId = v || null; U.compose.touchedPlan = true; U.compose.dirty = false; render(); },
    speakToggle(_, el) { S.settings.speak = el.checked; if (!el.checked) KK.speech.hush(); save(); },
    rate(v) { S.settings.rate = Number(v); save(); },
  };
  const SUBMITS = {
    ask(form) { const inp = form.querySelector("#askInput"); const v = inp.value; inp.value = ""; if (U.listening) KK.speech.stop(); U.listening = false; ask(v); },
    saveContact(form) {
      const fd = new FormData(form); const id = form.dataset.id;
      const data = { name: fd.get("name").trim(), relation: fd.get("relation").trim(), phone: fd.get("phone").trim().replace(/^\+65\s*$/, ""), email: fd.get("email").trim(), lang: fd.get("lang") };
      if (!data.name) return;
      if (id === "new") { const c = { id: uid(), ...data }; S.contacts.push(c); U.compose.to = c.id; }
      else Object.assign(S.contacts.find((c) => c.id === id), data);
      U.editing = null; U.compose.dirty = false; save(); render(); toast(t("fa_saved"));
    },
  };

  document.addEventListener("click", (e) => {
    const el = e.target.closest("[data-act]");
    if (!el || el.disabled) return;
    const fn = A[el.dataset.act];
    if (fn) { e.preventDefault(); fn(el.dataset.arg, el, e); }
  });
  document.addEventListener("keydown", (e) => {
    if ((e.key === "Enter" || e.key === " ") && e.target.matches('[role="button"][data-act]')) { e.preventDefault(); e.target.click(); }
  });
  document.addEventListener("input", (e) => { const k = e.target.dataset && e.target.dataset.input; if (k && INPUTS[k]) INPUTS[k](e.target.value, e.target); });
  document.addEventListener("change", (e) => { const k = e.target.dataset && e.target.dataset.change; if (k && CHANGES[k]) CHANGES[k](e.target.value, e.target); });
  document.addEventListener("submit", (e) => { const k = e.target.dataset && e.target.dataset.submit; if (k && SUBMITS[k]) { e.preventDefault(); SUBMITS[k](e.target); } });

  // ================= routing, weather, lifecycle =================
  function onRoute() {
    const r = (location.hash.match(/^#\/(\w+)/) || [])[1] || "chat";
    U.route = ["chat", "explore", "plans", "family", "me"].includes(r) ? r : "chat";
    if (U.listening && U.route !== "chat") { KK.speech.stop(); U.listening = false; }
    U.resetArmed = false;
    render();
    $("#view").scrollTop = 0; window.scrollTo(0, 0);
  }
  window.addEventListener("hashchange", onRoute);

  async function refreshWeather(force) {
    if (!S.loc || !S.onboarded) return;
    if (force) U.weather = null;
    try { U.weather = await KK.weather(S.loc); U.weatherErr = false; }
    catch (e) { U.weatherErr = true; }
    if (S.onboarded) { const tb = $("#topbar"); if (tb) tb.innerHTML = topbar(); }
  }

  window.addEventListener("beforeinstallprompt", (e) => { e.preventDefault(); U.installEvt = e; if (U.route === "me") render(); });
  window.addEventListener("online", () => refreshWeather());

  if ("serviceWorker" in navigator && /^https?:$/.test(location.protocol)) {
    navigator.serviceWorker.register("sw.js").catch(() => {});
  }

  if (location.hash === "#/demo" && !S.onboarded) { seedDemo(); location.replace("#/chat"); }
  onRoute();
  refreshWeather();
  setInterval(() => { refreshWeather(); }, 15 * 60e3);
  setInterval(checkReminders, 30e3);
  checkReminders();

  // small debug hook for testing in the console
  window.KK.app = { state: S, ui: U, ask, render };
})();
