/* Kopi Kaki — connections to the outside world:
   storage, maps & calendar links, sharing to other apps, live weather, location,
   speech in/out, reminders, and the optional Claude AI. */
(function () {
  const KK = window.KK;

  // ---------- storage (device only) ----------
  const STORE_KEY = "kopikaki.v2";
  const store = {
    load() { try { return JSON.parse(localStorage.getItem(STORE_KEY)) || null; } catch (e) { return null; } },
    save(state) { try { localStorage.setItem(STORE_KEY, JSON.stringify(state)); } catch (e) { /* private mode: keep in memory */ } },
    clear() { try { localStorage.removeItem(STORE_KEY); } catch (e) {} },
  };

  // ---------- links ----------
  const enc = encodeURIComponent;
  const isIOS = /iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
  const digits = (phone) => (phone || "").replace(/[^\d]/g, "");

  const links = {
    maps: (act) => `https://maps.google.com/?q=${enc(act.venue + ", Singapore")}`,
    directions: (act, from) =>
      `https://www.google.com/maps/dir/?api=1&destination=${act.lat},${act.lng}&travelmode=transit` + (from ? `&origin=${from.lat},${from.lng}` : ""),
    whatsapp: (text, phone) => (digits(phone) ? `https://wa.me/${digits(phone)}?text=${enc(text)}` : `https://wa.me/?text=${enc(text)}`),
    telegram: (text) => `https://t.me/share/url?url=${enc(" ")}&text=${enc(text)}`,
    sms: (text, phone) => `sms:${phone ? phone.replace(/[^\d+]/g, "") : ""}${isIOS ? "&" : "?"}body=${enc(text)}`,
    email: (text, email, subject) => `mailto:${email || ""}?subject=${enc(subject || "Kopi Kaki")}&body=${enc(text)}`,
    gcal: (act, title, start, end, details) => {
      const f = (d) => d.toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "");
      return `https://calendar.google.com/calendar/render?action=TEMPLATE&text=${enc(title)}&dates=${f(start)}/${f(end)}` +
        `&details=${enc(details || "")}&location=${enc(act.venue + ", Singapore")}&ctz=Asia/Singapore`;
    },
  };

  function icsFile(act, title, start, end, details) {
    const f = (d) => d.toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "");
    const esc = (s) => String(s).replace(/\\/g, "\\\\").replace(/;/g, "\\;").replace(/,/g, "\\,").replace(/\n/g, "\\n");
    const ics = [
      "BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//Kopi Kaki//EN", "CALSCALE:GREGORIAN", "METHOD:PUBLISH",
      "BEGIN:VEVENT",
      `UID:${act.id}-${f(start)}@kopikaki`, `DTSTAMP:${f(new Date())}`, `DTSTART:${f(start)}`, `DTEND:${f(end)}`,
      `SUMMARY:${esc(title)}`, `LOCATION:${esc(act.venue + ", Singapore")}`, `GEO:${act.lat};${act.lng}`,
      `DESCRIPTION:${esc(details || "")}`,
      "BEGIN:VALARM", "ACTION:DISPLAY", `DESCRIPTION:${esc(title)}`, "TRIGGER:-PT1H", "END:VALARM",
      "END:VEVENT", "END:VCALENDAR",
    ].join("\r\n");
    downloadFile(`kopi-kaki-${act.id}.ics`, ics, "text/calendar");
  }

  function downloadFile(name, content, type) {
    const blob = new Blob([content], { type });
    const url = URL.createObjectURL(blob);
    const a = Object.assign(document.createElement("a"), { href: url, download: name });
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 2000);
  }

  async function nativeShare({ title, text, url }) {
    if (navigator.share) {
      try { await navigator.share({ title, text, url }); return "shared"; }
      catch (e) { if (e && e.name === "AbortError") return "cancelled"; }
    }
    return copyText([text, url].filter(Boolean).join("\n")).then((ok) => (ok ? "copied" : "failed"));
  }

  async function copyText(text) {
    try { await navigator.clipboard.writeText(text); return true; }
    catch (e) {
      const ta = Object.assign(document.createElement("textarea"), { value: text });
      ta.style.position = "fixed"; ta.style.opacity = "0";
      document.body.appendChild(ta); ta.select();
      let ok = false; try { ok = document.execCommand("copy"); } catch (_) {}
      ta.remove(); return ok;
    }
  }

  // ---------- live weather (NEA via data.gov.sg) ----------
  let weatherCache = null;
  async function weather(loc) {
    if (!loc) return null;
    if (weatherCache && Date.now() - weatherCache.at < 15 * 60e3 && weatherCache.forLat === loc.lat) return weatherCache.value;
    const res = await fetch("https://api-open.data.gov.sg/v2/real-time/api/two-hr-forecast", { cache: "no-store" });
    if (!res.ok) throw new Error("weather " + res.status);
    const json = await res.json();
    const meta = json.data.area_metadata, item = json.data.items[0];
    let best = null, bestD = Infinity;
    for (const a of meta) {
      const d = KK.engine.km(loc, { lat: a.label_location.latitude, lng: a.label_location.longitude });
      if (d < bestD) { bestD = d; best = a.name; }
    }
    const f = item.forecasts.find((x) => x.area === best);
    const forecast = f ? f.forecast : "";
    const value = { area: best, forecast, rain: /shower|rain|thunder|drizzle/i.test(forecast), period: item.valid_period && item.valid_period.text };
    weatherCache = { at: Date.now(), forLat: loc.lat, value };
    return value;
  }
  function weatherEmoji(forecast) {
    if (/thunder/i.test(forecast)) return "⛈️";
    if (/shower|rain|drizzle/i.test(forecast)) return "🌧️";
    if (/cloud|overcast/i.test(forecast)) return "☁️";
    if (/hazy|mist/i.test(forecast)) return "🌫️";
    if (/night/i.test(forecast)) return "🌙";
    return "🌤️";
  }

  // ---------- location ----------
  function locate() {
    return new Promise((resolve, reject) => {
      if (!navigator.geolocation) return reject(new Error("unsupported"));
      navigator.geolocation.getCurrentPosition(
        (pos) => resolve({ lat: pos.coords.latitude, lng: pos.coords.longitude }),
        (err) => reject(err),
        { enableHighAccuracy: false, timeout: 12000, maximumAge: 10 * 60e3 }
      );
    });
  }

  // ---------- speech ----------
  const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
  let recog = null;
  const speech = {
    canListen: !!SR,
    listening: false,
    listen(lang, { onInterim, onFinal, onEnd, onError }) {
      if (!SR) return onError && onError("unsupported");
      if (recog) { try { recog.abort(); } catch (e) {} }
      recog = new SR();
      recog.lang = KK.LANGS[lang].speech;
      recog.interimResults = true;
      recog.maxAlternatives = 1;
      recog.continuous = false;
      let finalText = "";
      recog.onresult = (e) => {
        let interim = "";
        for (let i = e.resultIndex; i < e.results.length; i++) {
          const r = e.results[i];
          if (r.isFinal) finalText += r[0].transcript; else interim += r[0].transcript;
        }
        onInterim && onInterim(finalText + interim);
      };
      recog.onerror = (e) => { speech.listening = false; onError && onError(e.error); };
      recog.onend = () => { speech.listening = false; onEnd && onEnd(); if (finalText.trim()) onFinal && onFinal(finalText.trim()); };
      speech.listening = true;
      recog.start();
    },
    stop() { if (recog) { try { recog.stop(); } catch (e) {} } speech.listening = false; },

    voiceFor(lang) {
      if (!("speechSynthesis" in window)) return null;
      const want = KK.LANGS[lang].speech.toLowerCase();
      const base = want.split("-")[0];
      const voices = speechSynthesis.getVoices();
      return voices.find((v) => v.lang.toLowerCase().replace("_", "-") === want) ||
             voices.find((v) => v.lang.toLowerCase().startsWith(base)) || null;
    },
    speak(text, lang, rate = 1) {
      if (!("speechSynthesis" in window) || !text) return false;
      speechSynthesis.cancel();
      const clean = text.replace(/[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}]/gu, "").replace(/https?:\S+/g, "");
      const u = new SpeechSynthesisUtterance(clean);
      u.lang = KK.LANGS[lang].speech;
      const v = speech.voiceFor(lang);
      if (v) u.voice = v;
      u.rate = rate;
      speechSynthesis.speak(u);
      return !!v;
    },
    hush() { if ("speechSynthesis" in window) speechSynthesis.cancel(); },
  };
  if ("speechSynthesis" in window) { speechSynthesis.getVoices(); speechSynthesis.onvoiceschanged = () => speechSynthesis.getVoices(); }

  // ---------- reminders (while the app is open; calendar files carry a 1-hour alarm too) ----------
  async function askNotify() {
    if (!("Notification" in window)) return "unsupported";
    if (Notification.permission === "granted") return "granted";
    if (Notification.permission === "denied") return "denied";
    return Notification.requestPermission();
  }
  async function notify(title, body) {
    if (!("Notification" in window) || Notification.permission !== "granted") return false;
    try {
      const reg = navigator.serviceWorker && (await navigator.serviceWorker.getRegistration());
      if (reg) { await reg.showNotification(title, { body, icon: "assets/icon.svg", badge: "assets/icon.svg" }); return true; }
    } catch (e) {}
    try { new Notification(title, { body, icon: "assets/icon.svg" }); return true; } catch (e) { return false; }
  }

  // ---------- Claude (optional) ----------
  // Anthropic TypeScript SDK, loaded from a CDN only when a key is set.
  const SDK_URL = "https://cdn.jsdelivr.net/npm/@anthropic-ai/sdk@1.14.0/+esm";
  const MODEL = "claude-opus-5-5";
  let sdkPromise = null;
  async function sdk() { if (!sdkPromise) sdkPromise = import(SDK_URL); return sdkPromise; }

  async function askJSON(apiKey, { system, user, schema, maxTokens = 2000 }) {
    const mod = await sdk();
    const Anthropic = mod.default || mod.Anthropic;
    const client = new Anthropic({ apiKey, dangerouslyAllowBrowser: true, maxRetries: 1, timeout: 60e3 });
    try {
      const res = await client.beta.messages.create({
        model: MODEL,
        max_tokens: maxTokens,
        betas: ["server-side-fallback-2026-07-01"],
        fallbacks: "default",
        output_config: { effort: "low", format: { type: "json_schema", schema } },
        system,
        messages: [{ role: "user", content: user }],
      });
      if (res.stop_reason === "refusal") throw new Error("The request was declined.");
      if (res.stop_reason === "max_tokens") throw new Error("The answer was cut off.");
      const text = res.content.filter((b) => b.type === "text").map((b) => b.text).join("");
      return JSON.parse(text);
    } catch (err) {
      if (mod.AuthenticationError && err instanceof mod.AuthenticationError) throw new Error("API key not accepted");
      if (mod.PermissionDeniedError && err instanceof mod.PermissionDeniedError) throw new Error("This key can't use that model");
      if (mod.RateLimitError && err instanceof mod.RateLimitError) throw new Error("Too many requests, try again in a minute");
      if (mod.APIConnectionError && err instanceof mod.APIConnectionError) throw new Error("No connection to Anthropic");
      if (mod.APIError && err instanceof mod.APIError) throw new Error(err.message || "API error " + err.status);
      throw err;
    }
  }

  const ai = {
    model: MODEL,

    async test(apiKey) {
      const out = await askJSON(apiKey, {
        system: "Reply with the requested JSON only.",
        user: "Say OK.",
        schema: { type: "object", properties: { ok: { type: "boolean" } }, required: ["ok"], additionalProperties: false },
        maxTokens: 200,
      });
      return !!out.ok;
    },

    // Chat: Claude reads the request and picks from real candidate sessions ranked by the local engine.
    async chat(apiKey, { lang, profile, history, text, candidates, weather, now }) {
      const ids = candidates.map((c) => c.key);
      const interestIds = KK.INTERESTS.map((i) => i.id);
      const system =
        `You are Kopi Kaki, a warm, plain-spoken helper for older adults in Singapore who want something to do outside the home.\n` +
        `Always reply in ${KK.LANGS[lang].ai}. Use short, simple sentences (2 to 4), friendly but not childish. Address the person by name if given.\n` +
        `Recommend only sessions from the candidate list, by their key, best first (1 to 3). Prefer what fits their request, interests, time, distance, mobility and the weather. ` +
        `If they ask for something the list cannot satisfy, say so kindly and offer the closest options. If they just want to chat, answer briefly and gently suggest one activity.\n` +
        `Never claim to be a human or a friend. Never mention screen time or phone usage. Never invent venues, prices or times. Do not include URLs.\n` +
        `Also list interest ids the person clearly expressed in this message (from the allowed ids), or an empty list.`;
      const lines = candidates.map((c) =>
        `${c.key} | ${c.title} | ${c.venue} | ${c.when} | ${c.km != null ? c.km.toFixed(1) + " km" : "distance unknown"} | ${c.indoor ? "indoor" : "outdoor"} | ${c.cost ? "$" + c.cost : "free"} | ${c.mobility} | tags: ${c.tags.join(", ")}`
      );
      const user =
        `Now: ${now}\nPerson: ${profile.name || "unknown"}; family calls them ${profile.familyCall || "-"}; area: ${profile.area || "unknown"}; likes: ${profile.likes || "not known yet"}\n` +
        `Weather near them: ${weather || "unknown"}\n\nRecent conversation:\n${history || "(none)"}\n\n` +
        `Candidate sessions (key | title | venue | when | distance | setting | cost | mobility | tags):\n${lines.join("\n")}\n\n` +
        `Their new message: """${text}"""`;
      return askJSON(apiKey, {
        system, user,
        schema: {
          type: "object",
          properties: {
            reply: { type: "string" },
            picks: { type: "array", items: { type: "string", enum: ids } },
            interests: { type: "array", items: { type: "string", enum: interestIds } },
          },
          required: ["reply", "picks", "interests"],
          additionalProperties: false,
        },
      });
    },

    async interestsFromTitles(apiKey, titles) {
      const interestIds = KK.INTERESTS.map((i) => i.id);
      const out = await askJSON(apiKey, {
        system: "You map video titles (in any language) to a fixed list of hobby interest ids. Choose only ids clearly supported by the titles.",
        user: `Allowed ids: ${interestIds.join(", ")}\n\nVideo titles:\n${titles}`,
        schema: {
          type: "object",
          properties: { interests: { type: "array", items: { type: "string", enum: interestIds } } },
          required: ["interests"], additionalProperties: false,
        },
        maxTokens: 500,
      });
      return out.interests;
    },

    async familyMessage(apiKey, { lang, type, to, relation, me, plan, draft }) {
      const kind = { invite: "invite them to come along", going: "let them know about the plan and invite them to ask how it went", hi: "just say hi and suggest meeting for kopi" }[type];
      const out = await askJSON(apiKey, {
        system:
          `You write short, warm messages that an older adult in Singapore sends to a family member. Write in ${KK.LANGS[lang].ai}. ` +
          `First person, as the sender. 1 to 3 sentences, natural and affectionate, maybe one emoji. ` +
          `Never mention screen time, phones, apps or being lonely. Keep any venue and time exactly as given. Do not add links or sign-offs.`,
        user:
          `Recipient: ${to || "family member"}${relation ? " (" + relation + ")" : ""}\nSender: ${me || "me"}\nGoal: ${kind}\n` +
          (plan ? `Plan: ${plan.title} at ${plan.venue}, ${plan.when}\n` : "") +
          `Current draft for reference:\n${draft}`,
        schema: { type: "object", properties: { message: { type: "string" } }, required: ["message"], additionalProperties: false },
        maxTokens: 800,
      });
      return out.message;
    },
  };

  Object.assign(KK, { store, links, icsFile, downloadFile, nativeShare, copyText, weather, weatherEmoji, locate, speech, askNotify, notify, ai, isIOS });
})();
