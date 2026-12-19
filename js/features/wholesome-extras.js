/**
 * ForYou — Wholesome Extras Plug-in (ES Module)
 * Plug-in file: add ONE line before </body> in index.html:
 *   <script type="module" src="js/features/wholesome-extras.js"></script>
 *
 * Includes (all configurable from js/data/wholesome-data.js):
 *  1. Live "time since..." counter + quiet milestones
 *  2. "Reason of the day" jar (floating button + non-repeating shuffle)
 *  3. Mood / Season switcher (Rose, Winter, Spring, Summer, Autumn + Auto)
 *  4. Voice notes player (attaches to "Open when..." letters or floating tray)
 *  5. Tiny secret easter eggs (triple-click "you.", secret word, special dates)
 *
 * Leaves all existing site content and files untouched.
 */
import { wholesomeData } from "../data/wholesome-data.js";

const STYLE_ID = "foryou-wholesome-styles";
const SEASON_STORAGE_KEY = "foryou:v1:season";
const REASON_STORAGE_KEY = "foryou:v1:reason-queue";

const SEASONS = [
  { id: "auto", label: "Auto", icon: "✦" },
  { id: "rose", label: "Rose", icon: "♡" },
  { id: "winter", label: "Winter", icon: "❄" },
  { id: "spring", label: "Spring", icon: "✿" },
  { id: "summer", label: "Summer", icon: "✧" },
  { id: "autumn", label: "Autumn", icon: "🍂" },
];

const SEASON_PALETTES = {
  rose: {
    overlay: "radial-gradient(ellipse at 18% 12%, rgba(181,46,80,0.16), transparent 45%)",
    particle: "petal",
    colors: ["rgba(255,120,159,0.55)", "rgba(240,179,191,0.48)", "rgba(181,46,80,0.45)"],
  },
  winter: {
    overlay: "radial-gradient(ellipse at 50% 0%, rgba(186,214,255,0.16), transparent 55%)",
    particle: "snow",
    colors: ["rgba(255,255,255,0.72)", "rgba(220,235,255,0.55)"],
  },
  spring: {
    overlay: "radial-gradient(ellipse at 80% 10%, rgba(255,168,200,0.18), transparent 52%)",
    particle: "petal",
    colors: ["rgba(255,182,202,0.68)", "rgba(255,220,230,0.58)", "rgba(255,140,176,0.52)"],
  },
  summer: {
    overlay: "radial-gradient(ellipse at 20% 80%, rgba(255,212,130,0.12), transparent 50%)",
    particle: "firefly",
    colors: ["rgba(255,232,163,0.72)", "rgba(255,190,150,0.55)"],
  },
  autumn: {
    overlay: "radial-gradient(ellipse at 85% 20%, rgba(201,106,68,0.16), transparent 52%)",
    particle: "leaf",
    colors: ["rgba(232,132,88,0.58)", "rgba(201,84,96,0.52)", "rgba(242,188,128,0.52)"],
  },
};

function injectStyles() {
  if (document.getElementById(STYLE_ID)) return;
  const style = document.createElement("style");
  style.id = STYLE_ID;
  style.textContent = `
    /* Season ambient layer */
    #fySeasonOverlay {
      position: fixed;
      inset: 0;
      z-index: -1;
      pointer-events: none;
      transition: background 0.9s ease;
    }
    #fySeasonCanvas {
      position: fixed;
      inset: 0;
      width: 100vw;
      height: 100vh;
      z-index: -1;
      pointer-events: none;
      opacity: 0.9;
    }

    /* Subtle time-since counter */
    .fy-counter {
      display: inline-flex;
      flex-wrap: wrap;
      align-items: center;
      justify-content: center;
      gap: 6px 10px;
      margin: 0 auto 22px;
      padding: 8px 16px;
      border: 1px solid rgba(240, 179, 191, 0.24);
      border-radius: 999px;
      background: rgba(58, 12, 28, 0.42);
      backdrop-filter: blur(10px);
      color: var(--pink-soft, #f0b3bf);
      font-size: 0.78rem;
      letter-spacing: 0.04em;
      font-variant-numeric: tabular-nums;
      animation: fyFadeUp 0.8s ease both;
    }
    .fy-counter strong {
      color: var(--text, #fff1ed);
      font-weight: 600;
    }
    .fy-counter-milestone {
      padding-left: 8px;
      border-left: 1px solid rgba(240, 179, 191, 0.25);
      color: #ff9fbb;
      font-size: 0.72rem;
    }

    /* Top-left mood / season switcher pill */
    .fy-season-pill {
      position: fixed;
      top: 16px;
      left: 16px;
      z-index: 95;
      display: flex;
      flex-direction: column;
      align-items: flex-start;
      gap: 6px;
    }
    .fy-pill-btn {
      display: inline-flex;
      align-items: center;
      gap: 7px;
      padding: 8px 13px;
      border-radius: 999px;
      border: 1px solid rgba(240, 179, 191, 0.28);
      background: rgba(25, 7, 14, 0.72);
      color: var(--text, #fff1ed);
      font: 500 0.76rem 'DM Sans', sans-serif;
      cursor: pointer;
      backdrop-filter: blur(12px);
      box-shadow: 0 8px 24px rgba(8, 0, 4, 0.35);
      transition: transform 0.2s ease, border-color 0.2s ease;
    }
    .fy-pill-btn:hover {
      transform: translateY(-1px);
      border-color: rgba(255, 120, 159, 0.58);
    }
    .fy-season-menu {
      display: grid;
      grid-template-columns: repeat(2, minmax(84px, 1fr));
      gap: 5px;
      padding: 8px;
      border-radius: 16px;
      border: 1px solid rgba(240, 179, 191, 0.26);
      background: rgba(34, 8, 18, 0.94);
      backdrop-filter: blur(18px);
      box-shadow: 0 18px 44px rgba(5, 0, 2, 0.52);
      transition: opacity 0.25s ease, transform 0.25s ease;
    }
    .fy-season-menu.is-hidden {
      opacity: 0;
      pointer-events: none;
      transform: translateY(-6px);
    }
    .fy-season-option {
      display: inline-flex;
      align-items: center;
      gap: 6px;
      padding: 7px 10px;
      border: 1px solid transparent;
      border-radius: 10px;
      background: transparent;
      color: var(--muted, #c5a5ab);
      font: 500 0.74rem 'DM Sans', sans-serif;
      cursor: pointer;
      transition: background 0.18s ease, color 0.18s ease;
    }
    .fy-season-option:hover,
    .fy-season-option.is-selected {
      background: rgba(181, 46, 80, 0.28);
      border-color: rgba(240, 179, 191, 0.35);
      color: #fff1ed;
    }

    /* Bottom-left floating Reason Jar + Voice Notes trigger */
    .fy-dock {
      position: fixed;
      left: 20px;
      bottom: 20px;
      z-index: 95;
      display: flex;
      align-items: center;
      gap: 8px;
    }
    .fy-dock-btn {
      width: 48px;
      height: 48px;
      border-radius: 50%;
      border: 1px solid rgba(255, 222, 228, 0.42);
      background: linear-gradient(145deg, #86233f, #3e0d20);
      color: #fff0f2;
      font-size: 1.2rem;
      display: grid;
      place-items: center;
      cursor: pointer;
      box-shadow: 0 8px 26px rgba(8, 0, 4, 0.45);
      transition: transform 0.2s ease, box-shadow 0.2s ease;
    }
    .fy-dock-btn:hover {
      transform: translateY(-2px);
      box-shadow: 0 12px 30px rgba(181, 46, 80, 0.38);
    }

    /* Floating card for Reason Jar / Voice Notes tray */
    .fy-card {
      position: fixed;
      left: 20px;
      bottom: 78px;
      z-index: 96;
      width: min(320px, calc(100vw - 40px));
      padding: 20px;
      border-radius: 20px;
      border: 1px solid rgba(240, 179, 191, 0.3);
      background: linear-gradient(155deg, rgba(58, 10, 27, 0.96), rgba(24, 5, 13, 0.96));
      backdrop-filter: blur(22px);
      box-shadow: 0 22px 60px rgba(5, 0, 2, 0.56);
      color: var(--text, #fff1ed);
      opacity: 1;
      transform: translateY(0);
      transition: opacity 0.32s ease, transform 0.32s cubic-bezier(0.22, 1, 0.36, 1);
    }
    .fy-card.is-hidden {
      opacity: 0;
      pointer-events: none;
      transform: translateY(10px);
    }
    .fy-card-eyebrow {
      color: #e48fa4;
      font-size: 0.62rem;
      letter-spacing: 0.16em;
      text-transform: uppercase;
      margin-bottom: 6px;
    }
    .fy-card h4 {
      font-family: 'Playfair Display', serif;
      font-size: 1.2rem;
      margin-bottom: 12px;
      color: #ffe3e7;
    }
    .fy-reason-text {
      min-height: 3.4em;
      color: var(--text, #fff1ed);
      font-size: 0.96rem;
      line-height: 1.65;
      margin-bottom: 14px;
      transition: opacity 0.25s ease;
    }
    .fy-card-actions {
      display: flex;
      gap: 8px;
      align-items: center;
    }
    .fy-soft-btn {
      flex: 1;
      padding: 9px 14px;
      border-radius: 999px;
      border: 1px solid rgba(240, 179, 191, 0.38);
      background: linear-gradient(135deg, #76203a, #4a1428);
      color: #fff1ed;
      font: 600 0.78rem 'DM Sans', sans-serif;
      cursor: pointer;
    }
    .fy-close-btn {
      width: 32px;
      height: 32px;
      border-radius: 50%;
      border: 1px solid rgba(240, 179, 191, 0.22);
      background: transparent;
      color: var(--muted, #c5a5ab);
      cursor: pointer;
      font-size: 1rem;
    }

    /* Voice note mini-player */
    .fy-vn-list {
      display: grid;
      gap: 10px;
      max-height: 220px;
      overflow-y: auto;
    }
    .fy-vn-item {
      padding: 11px 12px;
      border-radius: 14px;
      border: 1px solid rgba(240, 179, 191, 0.2);
      background: rgba(255, 230, 235, 0.05);
      display: grid;
      gap: 6px;
    }
    .fy-vn-item strong { font-size: 0.84rem; color: #ffe3e7; }
    .fy-vn-item small { font-size: 0.74rem; color: var(--muted, #c5a5ab); }
    .fy-vn-item audio { width: 100%; height: 34px; }

    /* Inline voice note slot inside an Open-When letter */
    .fy-letter-vn {
      margin-top: 18px;
      padding: 14px 16px;
      border-radius: 14px;
      border: 1px solid rgba(147, 83, 106, 0.25);
      background: rgba(207, 117, 148, 0.09);
      display: grid;
      gap: 8px;
    }
    .fy-letter-vn strong {
      font-size: 0.82rem;
      color: #6b2940;
    }
    .fy-letter-vn audio { width: 100%; height: 36px; }

    /* Soft toast for greetings & easter eggs */
    .fy-toast {
      position: fixed;
      top: 18px;
      left: 50%;
      z-index: 120;
      max-width: min(90vw, 420px);
      padding: 12px 20px;
      border-radius: 999px;
      border: 1px solid rgba(240, 179, 191, 0.4);
      background: rgba(44, 9, 22, 0.92);
      backdrop-filter: blur(16px);
      box-shadow: 0 12px 34px rgba(5, 0, 2, 0.48), 0 0 24px rgba(255, 120, 159, 0.22);
      color: #fff1ed;
      font-size: 0.84rem;
      text-align: center;
      pointer-events: none;
      opacity: 0;
      transform: translate(-50%, -12px);
      transition: opacity 0.45s ease, transform 0.45s cubic-bezier(0.22, 1, 0.36, 1);
    }
    .fy-toast.is-visible {
      opacity: 1;
      transform: translate(-50%, 0);
    }

    /* Easter egg floating heart burst */
    .fy-burst-heart {
      position: fixed;
      pointer-events: none;
      z-index: 130;
      font-size: 1.3rem;
      color: #ff789f;
      text-shadow: 0 0 12px rgba(255, 120, 159, 0.65);
      animation: fyHeartFloat 2.4s ease-out forwards;
    }
    @keyframes fyHeartFloat {
      0% { opacity: 0; transform: translate(-50%, 0) scale(0.5); }
      15% { opacity: 1; }
      100% { opacity: 0; transform: translate(calc(-50% + var(--dx, 0px)), -190px) scale(1.25); }
    }
    @keyframes fyFadeUp {
      from { opacity: 0; transform: translateY(8px); }
      to { opacity: 1; transform: translateY(0); }
    }

    @media (max-width: 600px) {
      .fy-season-pill { top: 12px; left: 12px; }
      .fy-dock { left: 14px; bottom: 14px; }
      .fy-dock-btn { width: 44px; height: 44px; font-size: 1.05rem; }
      .fy-card { left: 14px; bottom: 68px; width: calc(100vw - 28px); }
    }

    @media (prefers-reduced-motion: reduce) {
      #fySeasonCanvas { display: none !important; }
      .fy-burst-heart { animation: none !important; display: none !important; }
      .fy-counter { animation: none !important; }
    }
  `;
  document.head.appendChild(style);
}

let toastTimer = null;
function showToast(message, durationMs = 4200) {
  if (!message) return;
  let toast = document.getElementById("fyToast");
  if (!toast) {
    toast = document.createElement("div");
    toast.id = "fyToast";
    toast.className = "fy-toast";
    toast.setAttribute("role", "status");
    document.body.appendChild(toast);
  }
  toast.textContent = message;
  toast.classList.add("is-visible");
  if (toastTimer) clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toast.classList.remove("is-visible"), durationMs);
}

function launchHeartBurst(count = 16) {
  if (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) return;
  const glyphs = ["♥", "♡", "✦"];
  for (let i = 0; i < count; i++) {
    const el = document.createElement("span");
    el.className = "fy-burst-heart";
    el.textContent = glyphs[i % glyphs.length];
    el.style.left = `${15 + Math.random() * 70}vw`;
    el.style.bottom = `${10 + Math.random() * 25}vh`;
    el.style.setProperty("--dx", `${(Math.random() - 0.5) * 140}px`);
    el.style.animationDelay = `${Math.random() * 0.45}s`;
    el.style.fontSize = `${0.95 + Math.random() * 0.9}rem`;
    document.body.appendChild(el);
    setTimeout(() => el.remove(), 3100);
  }
}

/* 1. Live "time since..." counter */
async function initTimeCounter() {
  let rawDate = (wholesomeData.startDate || "").trim();
  if (!rawDate) {
    try {
      const cfg = await import("../config.js");
      rawDate = (cfg?.siteConfig?.anniversaryDate || "").trim();
    } catch {
      rawDate = "";
    }
  }
  if (!rawDate) return;

  const start = new Date(rawDate);
  if (Number.isNaN(start.getTime())) return;

  const hero = document.querySelector(".hero");
  const anchor = document.querySelector(".hero .hero-subtitle");
  if (!hero) return;

  const el = document.createElement("div");
  el.className = "fy-counter";
  el.setAttribute("aria-live", "polite");
  if (anchor && anchor.parentNode === hero) {
    anchor.insertAdjacentElement("afterend", el);
  } else {
    hero.appendChild(el);
  }

  function update() {
    const diff = Date.now() - start.getTime();
    if (diff < 0) {
      const daysUntil = Math.ceil(Math.abs(diff) / 86400000);
      el.innerHTML = `counting down · <strong>${daysUntil}</strong> day${daysUntil === 1 ? "" : "s"} to go`;
      return;
    }
    const totalSeconds = Math.floor(diff / 1000);
    const days = Math.floor(totalSeconds / 86400);
    const hours = Math.floor((totalSeconds % 86400) / 3600);
    const minutes = Math.floor((totalSeconds % 3600) / 60);
    const seconds = totalSeconds % 60;

    let milestone = "";
    if (days > 0 && days % 365 === 0) milestone = `${days / 365} year${days === 365 ? "" : "s"} ♡`;
    else if (days > 0 && days % 100 === 0) milestone = `${days} days ♡`;
    else if (days === 30 || days === 50) milestone = `${days} days ♡`;

    const label = wholesomeData.counterLabel || "together for";
    el.innerHTML =
      `${label} <strong>${days}d ${String(hours).padStart(2, "0")}h ${String(minutes).padStart(2, "0")}m ${String(seconds).padStart(2, "0")}s</strong>` +
      (milestone ? `<span class="fy-counter-milestone">${milestone}</span>` : "");
  }

  update();
  setInterval(update, 1000);
}

/* 2. Mood / Season switcher with ambient canvas particles */
function resolveAutoSeason() {
  const m = new Date().getMonth(); // 0-11
  if (m === 11 || m === 0 || m === 1) return "winter";
  if (m >= 2 && m <= 4) return "spring";
  if (m >= 5 && m <= 7) return "summer";
  return "autumn";
}

function initSeasonSwitcher() {
  const overlay = document.createElement("div");
  overlay.id = "fySeasonOverlay";
  const canvas = document.createElement("canvas");
  canvas.id = "fySeasonCanvas";
  document.body.prepend(canvas);
  document.body.prepend(overlay);

  const ctx = canvas.getContext("2d");
  const reducedMotion = window.matchMedia?.("(prefers-reduced-motion: reduce)");

  let saved = "";
  try { saved = localStorage.getItem(SEASON_STORAGE_KEY) || ""; } catch {}
  let selectedMode = saved || wholesomeData.defaultSeason || "auto";
  if (!SEASONS.some((s) => s.id === selectedMode)) selectedMode = "auto";

  let activeSeason = selectedMode === "auto" ? resolveAutoSeason() : selectedMode;
  let particles = [];
  let rafId = null;

  function resize() {
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;
  }

  function makeParticles(palette) {
    const count = Math.min(36, Math.max(16, Math.floor(window.innerWidth / 42)));
    return Array.from({ length: count }, () => ({
      x: Math.random() * window.innerWidth,
      y: Math.random() * window.innerHeight,
      r: 2 + Math.random() * 4.5,
      vx: (Math.random() - 0.5) * 0.45,
      vy: 0.35 + Math.random() * 0.75,
      phase: Math.random() * Math.PI * 2,
      rot: Math.random() * Math.PI * 2,
      color: palette.colors[Math.floor(Math.random() * palette.colors.length)],
    }));
  }

  function applySeason(mode) {
    selectedMode = mode;
    try { localStorage.setItem(SEASON_STORAGE_KEY, mode); } catch {}
    activeSeason = mode === "auto" ? resolveAutoSeason() : mode;
    const palette = SEASON_PALETTES[activeSeason] || SEASON_PALETTES.rose;
    overlay.style.background = palette.overlay;
    particles = makeParticles(palette);

    pillBtn.innerHTML = `${SEASONS.find((s) => s.id === mode)?.icon || "✦"} <span>${mode === "auto" ? `Auto · ${activeSeason}` : mode[0].toUpperCase() + mode.slice(1)}</span>`;
    menu.querySelectorAll(".fy-season-option").forEach((btn) => {
      btn.classList.toggle("is-selected", btn.dataset.season === mode);
    });
  }

  function draw(ts) {
    if (reducedMotion?.matches || !ctx) return;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    const palette = SEASON_PALETTES[activeSeason] || SEASON_PALETTES.rose;
    const t = ts / 1000;

    for (const p of particles) {
      if (palette.particle === "firefly") {
        p.x += Math.sin(t * 0.7 + p.phase) * 0.35;
        p.y += Math.cos(t * 0.5 + p.phase) * 0.25;
        const glow = 0.35 + 0.65 * (Math.sin(t * 2.2 + p.phase) * 0.5 + 0.5);
        ctx.save();
        ctx.globalAlpha = glow * 0.65;
        ctx.fillStyle = p.color;
        ctx.shadowBlur = 12;
        ctx.shadowColor = p.color;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r * 0.75, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      } else if (palette.particle === "snow") {
        p.y += p.vy * 0.9;
        p.x += Math.sin(t + p.phase) * 0.35;
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r * 0.65, 0, Math.PI * 2);
        ctx.fill();
      } else {
        p.y += p.vy * 0.85;
        p.x += Math.sin(t * 0.8 + p.phase) * 0.55 + p.vx;
        p.rot += 0.01;
        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rot);
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.ellipse(0, 0, p.r, p.r * 0.55, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      if (p.y > canvas.height + 16) { p.y = -12; p.x = Math.random() * canvas.width; }
      if (p.x > canvas.width + 16) p.x = -12;
      if (p.x < -16) p.x = canvas.width + 12;
    }
    rafId = requestAnimationFrame(draw);
  }

  // UI Pill
  const wrapper = document.createElement("div");
  wrapper.className = "fy-season-pill";
  const pillBtn = document.createElement("button");
  pillBtn.type = "button";
  pillBtn.className = "fy-pill-btn";
  pillBtn.setAttribute("aria-label", "Change mood or season");
  pillBtn.setAttribute("aria-expanded", "false");

  const menu = document.createElement("div");
  menu.className = "fy-season-menu is-hidden";
  SEASONS.forEach((s) => {
    const b = document.createElement("button");
    b.type = "button";
    b.className = "fy-season-option";
    b.dataset.season = s.id;
    b.innerHTML = `<span>${s.icon}</span><span>${s.label}</span>`;
    b.addEventListener("click", () => {
      applySeason(s.id);
      menu.classList.add("is-hidden");
      pillBtn.setAttribute("aria-expanded", "false");
    });
    menu.appendChild(b);
  });

  pillBtn.addEventListener("click", () => {
    const open = menu.classList.toggle("is-hidden") === false;
    pillBtn.setAttribute("aria-expanded", String(open));
  });
  document.addEventListener("click", (e) => {
    if (!wrapper.contains(e.target)) {
      menu.classList.add("is-hidden");
      pillBtn.setAttribute("aria-expanded", "false");
    }
  });

  wrapper.appendChild(pillBtn);
  wrapper.appendChild(menu);
  document.body.appendChild(wrapper);

  resize();
  window.addEventListener("resize", resize, { passive: true });
  applySeason(selectedMode);
  if (!reducedMotion?.matches && rafId === null) rafId = requestAnimationFrame(draw);

  if (wholesomeData.showGreeting) {
    const hr = new Date().getHours();
    const greeting =
      hr < 12 ? "good morning, you. ♡" : hr < 18 ? "hope your afternoon feels gentle. ♡" : "glad you're here tonight. ♡";
    setTimeout(() => showToast(greeting, 3800), 1100);
  }
}

/* 3. Floating "Reason of the day" jar + 4. Voice Notes tray */
function initDock() {
  const reasons = Array.isArray(wholesomeData.reasons)
    ? wholesomeData.reasons.filter((r) => typeof r === "string" && r.trim())
    : [];
  const voiceNotes = Array.isArray(wholesomeData.voiceNotes)
    ? wholesomeData.voiceNotes.filter((v) => v?.title && v?.src)
    : [];

  if (!reasons.length && !voiceNotes.length) return;

  const dock = document.createElement("div");
  dock.className = "fy-dock";

  let activeCard = null;
  function closeCard() {
    if (activeCard) activeCard.classList.add("is-hidden");
  }

  // Reason Jar
  if (reasons.length) {
    const jarBtn = document.createElement("button");
    jarBtn.type = "button";
    jarBtn.className = "fy-dock-btn";
    jarBtn.title = "Reason of the day";
    jarBtn.setAttribute("aria-label", "Open reason of the day jar");
    jarBtn.textContent = "♡";

    const card = document.createElement("div");
    card.className = "fy-card is-hidden";
    card.innerHTML = `
      <p class="fy-card-eyebrow">A LITTLE JAR FOR YOU</p>
      <h4>Reason of the day</h4>
      <p class="fy-reason-text"></p>
      <div class="fy-card-actions">
        <button type="button" class="fy-soft-btn" data-fy-next>Pull another ♡</button>
        <button type="button" class="fy-close-btn" data-fy-close aria-label="Close">×</button>
      </div>
    `;
    document.body.appendChild(card);

    const textEl = card.querySelector(".fy-reason-text");
    function nextReason() {
      let queue = [];
      try { queue = JSON.parse(localStorage.getItem(REASON_STORAGE_KEY) || "[]"); } catch {}
      if (!Array.isArray(queue) || !queue.length) {
        queue = reasons.map((_, i) => i).sort(() => Math.random() - 0.5);
      }
      const idx = queue.pop();
      try { localStorage.setItem(REASON_STORAGE_KEY, JSON.stringify(queue)); } catch {}
      textEl.style.opacity = "0";
      setTimeout(() => {
        textEl.textContent = reasons[idx] || reasons[0];
        textEl.style.opacity = "1";
      }, 180);
    }

    jarBtn.addEventListener("click", () => {
      const opening = card.classList.contains("is-hidden");
      closeCard();
      if (opening) {
        if (!textEl.textContent) nextReason();
        card.classList.remove("is-hidden");
        activeCard = card;
      }
    });
    card.querySelector("[data-fy-next]").addEventListener("click", nextReason);
    card.querySelector("[data-fy-close]").addEventListener("click", closeCard);
    dock.appendChild(jarBtn);
  }

  // Voice Notes Tray
  if (voiceNotes.length) {
    const vnBtn = document.createElement("button");
    vnBtn.type = "button";
    vnBtn.className = "fy-dock-btn";
    vnBtn.title = "Voice notes";
    vnBtn.setAttribute("aria-label", "Open voice notes");
    vnBtn.textContent = "🎙";

    const card = document.createElement("div");
    card.className = "fy-card is-hidden";
    card.innerHTML = `
      <p class="fy-card-eyebrow">IN MY VOICE</p>
      <h4>Little voice notes</h4>
      <div class="fy-vn-list"></div>
      <div class="fy-card-actions" style="margin-top:12px;">
        <button type="button" class="fy-close-btn" data-fy-close aria-label="Close" style="margin-left:auto;">×</button>
      </div>
    `;
    const list = card.querySelector(".fy-vn-list");
    const mainAudio = document.getElementById("music");

    voiceNotes.forEach((vn) => {
      const item = document.createElement("div");
      item.className = "fy-vn-item";
      item.innerHTML = `<strong>${vn.title}</strong>${vn.note ? `<small>${vn.note}</small>` : ""}`;
      const audioEl = document.createElement("audio");
      audioEl.controls = true;
      audioEl.preload = "none";
      audioEl.src = vn.src;
      audioEl.addEventListener("play", () => {
        if (mainAudio && !mainAudio.paused) mainAudio.pause();
      });
      item.appendChild(audioEl);
      list.appendChild(item);
    });

    document.body.appendChild(card);
    vnBtn.addEventListener("click", () => {
      const opening = card.classList.contains("is-hidden");
      closeCard();
      if (opening) {
        card.classList.remove("is-hidden");
        activeCard = card;
      }
    });
    card.querySelector("[data-fy-close]").addEventListener("click", closeCard);
    dock.appendChild(vnBtn);

    // Also attach matching voice notes inside "Open when..." letters dynamically
    const letterReveal = document.getElementById("letterReveal");
    const letterTitle = document.getElementById("letterRevealTitle");
    if (letterReveal && letterTitle) {
      const observer = new MutationObserver(() => {
        letterReveal.querySelector(".fy-letter-vn")?.remove();
        const titleText = (letterTitle.textContent || "").toLowerCase();
        const match = voiceNotes.find(
          (vn) => vn.letterMatch && titleText.includes(vn.letterMatch.toLowerCase())
        );
        if (!match) return;
        const box = document.createElement("div");
        box.className = "fy-letter-vn";
        box.innerHTML = `<strong>🎙 Listen to this note: ${match.title}</strong>`;
        const audioEl = document.createElement("audio");
        audioEl.controls = true;
        audioEl.preload = "none";
        audioEl.src = match.src;
        audioEl.addEventListener("play", () => {
          if (mainAudio && !mainAudio.paused) mainAudio.pause();
        });
        box.appendChild(audioEl);
        letterReveal.appendChild(box);
      });
      observer.observe(letterTitle, { childList: true, characterData: true, subtree: true });
    }
  }

  document.body.appendChild(dock);
}

/* 5. Tiny secret easter eggs */
function initEasterEggs() {
  const cfg = wholesomeData.easterEggs || {};

  // Triple-click "you." in hero title
  const heroSpan = document.querySelector(".hero-title span");
  if (heroSpan && cfg.heroClickMessage) {
    let clicks = 0;
    let timer = null;
    heroSpan.style.cursor = "pointer";
    heroSpan.addEventListener("click", () => {
      clicks++;
      if (timer) clearTimeout(timer);
      timer = setTimeout(() => { clicks = 0; }, 700);
      if (clicks >= 3) {
        clicks = 0;
        launchHeartBurst(20);
        showToast(cfg.heroClickMessage, 4600);
      }
    });
  }

  // Secret word typed anywhere outside form fields
  const secret = (cfg.secretWord || "").trim().toLowerCase();
  if (secret && cfg.secretWordMessage) {
    let buffer = "";
    window.addEventListener("keydown", (e) => {
      const tag = e.target?.tagName;
      if (tag === "INPUT" || tag === "TEXTAREA" || e.target?.isContentEditable) return;
      if (e.key.length !== 1) return;
      buffer = (buffer + e.key.toLowerCase()).slice(-secret.length);
      if (buffer === secret) {
        buffer = "";
        launchHeartBurst(24);
        showToast(cfg.secretWordMessage, 5000);
      }
    });
  }

  // Special date celebration
  const now = new Date();
  const mmdd = `${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;
  const dates = Array.isArray(cfg.specialDates) ? cfg.specialDates : [];
  const todaySpecial = dates.find((d) => d?.monthDay === mmdd && d?.message);
  if (todaySpecial) {
    setTimeout(() => {
      launchHeartBurst(18);
      showToast(todaySpecial.message, 6000);
    }, 1800);
  }
}

function init() {
  injectStyles();
  initSeasonSwitcher();
  initTimeCounter();
  initDock();
  initEasterEggs();
}

if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", init, { once: true });
} else {
  init();
}
