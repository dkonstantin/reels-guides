/* ==========================================================================
   Визуальная галерея гайдов (@alexeev.reels)
   - Карточки: только кастомная студийная обложка + короткий заголовок
   - Никаких внутренних номеров роликов в интерфейсе (deep-link #01 сохранен)
   - Скрытый поиск в шапке
   - Все 14 интерактивных разборов с UI-макетами и копированием в 1 клик
   ========================================================================== */

(function () {
  "use strict";

  const CONFIG = window.SITE_CONFIG || {};
  const RAW_GUIDES = window.GUIDES_DATA || [];

  // Order most popular guides first (01, 03, 02, 08, 09, 10, 20, 27, 24, 19, 26, 23, 22, 28)
  const DISPLAY_ORDER = ["01", "03", "02", "08", "09", "10", "20", "27", "24", "19", "26", "23", "22", "28"];
  const GUIDES = DISPLAY_ORDER
    .map((id) => RAW_GUIDES.find((g) => g.id === id))
    .filter(Boolean);

  // DOM References
  const guidesGrid = document.getElementById("guidesGrid");
  const searchStatusBar = document.getElementById("searchStatusBar");
  const searchResultsTitle = document.getElementById("searchResultsTitle");
  const emptyState = document.getElementById("emptyState");
  const resetFilterBtn = document.getElementById("resetFilterBtn");

  // Search Drawer DOM
  const toggleSearchBtn = document.getElementById("toggleSearchBtn");
  const searchDrawer = document.getElementById("searchDrawer");
  const searchInput = document.getElementById("searchInput");
  const searchClearBtn = document.getElementById("searchClearBtn");
  const closeSearchBtn = document.getElementById("closeSearchBtn");

  // Modal DOM
  const guideModal = document.getElementById("guideModal");
  const modalCat = document.getElementById("modalCat");
  const modalBody = document.getElementById("modalBody");
  const closeModalBtn = document.getElementById("closeModalBtn");
  const copyGuideLinkBtn = document.getElementById("copyGuideLinkBtn");
  const prevGuideBtn = document.getElementById("prevGuideBtn");
  const nextGuideBtn = document.getElementById("nextGuideBtn");

  // Toast DOM
  const toastEl = document.getElementById("toast");
  const toastText = document.getElementById("toastText");

  // State
  let searchQuery = "";
  let activeGuideId = null;
  let toastTimer = null;
  let lastFocusedEl = null;

  // Interactive widget states
  const igSettingsState = [true, true, true, true, true];
  const algoJunkState = {
    "Случайные мемы": true,
    "Футбол": true,
    "Гороскопы": false,
    "Светские сплетни": true
  };
  const algoTargetState = {
    "Алгоритмы Reels": true,
    "Нейросети и ИИ": true,
    "Маркетинг и воронки": true,
    "Монтаж и дизайн": false,
    "Бизнес и продажи": false
  };
  const trafficState = [true, true, false];
  let activeNicheIndex = 0;
  let activeSystemNode = 0;

  const WARMUP_STORAGE_KEY = "alexeev_warmup_days_v1";
  let warmupChecked = loadWarmupState();

  function loadWarmupState() {
    try {
      const raw = localStorage.getItem(WARMUP_STORAGE_KEY);
      if (raw) return JSON.parse(raw);
    } catch (_) {}
    return [true, true, false, false, false, false, false];
  }

  function saveWarmupState() {
    try {
      localStorage.setItem(WARMUP_STORAGE_KEY, JSON.stringify(warmupChecked));
    } catch (_) {}
  }

  function initConfigLinks() {
    document.querySelectorAll(".js-tg-channel").forEach((el) => {
      el.href = CONFIG.telegramChannelUrl || "#";
    });
    document.querySelectorAll(".js-tg-dm").forEach((el) => {
      el.href = CONFIG.telegramDmUrl || CONFIG.telegramChannelUrl || "#";
    });
  }

  function showToast(message) {
    if (!toastEl || !toastText) return;
    toastText.textContent = message;
    toastEl.hidden = false;
    requestAnimationFrame(() => {
      toastEl.classList.add("is-visible");
    });
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      toastEl.classList.remove("is-visible");
      setTimeout(() => {
        if (!toastEl.classList.contains("is-visible")) {
          toastEl.hidden = true;
        }
      }, 220);
    }, 2200);
  }

  async function copyText(text, btnEl, successMsg) {
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(text);
      } else {
        throw new Error("fallback");
      }
    } catch (_) {
      const ta = document.createElement("textarea");
      ta.value = text;
      ta.setAttribute("readonly", "");
      ta.style.position = "fixed";
      ta.style.opacity = "0";
      document.body.appendChild(ta);
      ta.select();
      document.execCommand("copy");
      document.body.removeChild(ta);
    }

    showToast(successMsg || "Скопировано в буфер");

    if (btnEl) {
      const original = btnEl.innerHTML;
      btnEl.classList.add("is-copied");
      btnEl.innerHTML =
        '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M20 6 9 17l-5-5"/></svg><span>Скопировано</span>';
      setTimeout(() => {
        btnEl.classList.remove("is-copied");
        btnEl.innerHTML = original;
      }, 1700);
    }
  }

  function esc(str) {
    return String(str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  /* ========================================================================
     14 Bespoke Dark-Studio Editorial Cover Artworks (Crisp 16:9.5 SVG)
     Zero clutter, strong visual metaphor per guide, cohesive luxury lighting
     ======================================================================== */
  function buildCoverArt(id) {
    switch (id) {
      case "01": // 5 настроек охвата Instagram — glowing iOS toggles
        return `
          <svg viewBox="0 0 320 190" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
            <defs>
              <radialGradient id="g01" cx="50%" cy="50%" r="58%">
                <stop offset="0%" stop-color="#22C55E" stop-opacity="0.28"/>
                <stop offset="65%" stop-color="#0D1017" stop-opacity="0"/>
              </radialGradient>
            </defs>
            <rect width="320" height="190" fill="#0B0D12"/>
            <rect width="320" height="190" fill="url(#g01)"/>
            <rect x="52" y="30" width="216" height="38" rx="12" fill="#151923" stroke="rgba(255,255,255,0.1)"/>
            <rect x="68" y="45" width="96" height="8" rx="4" fill="rgba(255,255,255,0.22)"/>
            <rect x="214" y="39" width="40" height="20" rx="10" fill="#22C55E"/>
            <circle cx="244" cy="49" r="7" fill="#FFFFFF"/>

            <rect x="42" y="76" width="236" height="44" rx="14" fill="#181D29" stroke="rgba(34,197,94,0.48)" stroke-width="1.3"/>
            <rect x="60" y="90" width="116" height="9" rx="4.5" fill="#FFFFFF" fill-opacity="0.9"/>
            <rect x="60" y="105" width="70" height="5" rx="2.5" fill="#22C55E" fill-opacity="0.65"/>
            <rect x="216" y="86" width="46" height="24" rx="12" fill="#22C55E"/>
            <circle cx="250" cy="98" r="8.5" fill="#FFFFFF"/>

            <rect x="58" y="128" width="204" height="34" rx="11" fill="#141821" stroke="rgba(255,255,255,0.08)"/>
            <rect x="74" y="142" width="84" height="7" rx="3.5" fill="rgba(255,255,255,0.2)"/>
            <rect x="210" y="136" width="38" height="18" rx="9" fill="#22C55E" fill-opacity="0.85"/>
            <circle cx="239" cy="145" r="6.5" fill="#FFFFFF"/>
          </svg>`;

      case "03": // 10 готовых промптов — ChatGPT prompt cards + coral 10x
        return `
          <svg viewBox="0 0 320 190" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
            <defs>
              <radialGradient id="g03" cx="55%" cy="48%" r="58%">
                <stop offset="0%" stop-color="#F04E37" stop-opacity="0.32"/>
                <stop offset="68%" stop-color="#0B0D12" stop-opacity="0"/>
              </radialGradient>
            </defs>
            <rect width="320" height="190" fill="#0B0D12"/>
            <rect width="320" height="190" fill="url(#g03)"/>
            <rect x="52" y="34" width="176" height="50" rx="14" fill="#161A24" stroke="rgba(255,255,255,0.12)"/>
            <rect x="68" y="50" width="96" height="8" rx="4" fill="#FFFFFF" fill-opacity="0.82"/>
            <rect x="68" y="64" width="132" height="6" rx="3" fill="rgba(255,255,255,0.24)"/>
            <rect x="92" y="98" width="176" height="56" rx="14" fill="#191D29" stroke="rgba(240,78,55,0.52)" stroke-width="1.3"/>
            <rect x="108" y="114" width="110" height="8" rx="4" fill="#FFFFFF" fill-opacity="0.9"/>
            <rect x="108" y="128" width="84" height="6" rx="3" fill="rgba(255,255,255,0.32)"/>
            <rect x="206" y="42" width="64" height="40" rx="12" fill="#F04E37"/>
            <text x="238" y="69" text-anchor="middle" fill="#FFFFFF" font-family="Manrope,sans-serif" font-weight="800" font-size="22">10</text>
          </svg>`;

      case "02": // 3D-мультики с телефона через Dot — phone -> cloud 3D cube
        return `
          <svg viewBox="0 0 320 190" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
            <defs>
              <radialGradient id="g02" cx="62%" cy="48%" r="55%">
                <stop offset="0%" stop-color="#F04E37" stop-opacity="0.28"/>
                <stop offset="70%" stop-color="#0B0D12" stop-opacity="0"/>
              </radialGradient>
            </defs>
            <rect width="320" height="190" fill="#0B0D12"/>
            <rect width="320" height="190" fill="url(#g02)"/>
            <!-- Phone -->
            <rect x="64" y="42" width="64" height="106" rx="14" fill="#151923" stroke="rgba(255,255,255,0.24)" stroke-width="1.5"/>
            <rect x="86" y="50" width="20" height="3.5" rx="1.75" fill="rgba(255,255,255,0.25)"/>
            <circle cx="96" cy="95" r="14" fill="rgba(240,78,55,0.2)" stroke="#F04E37" stroke-width="1.5"/>
            <polygon points="93,89 103,95 93,101" fill="#F04E37"/>
            <!-- Connection beam -->
            <path d="M134 95 H172" stroke="#F04E37" stroke-width="2" stroke-dasharray="4 4" stroke-linecap="round"/>
            <!-- 3D Isometric Cube -->
            <polygon points="216,46 258,70 216,94 174,70" fill="#23293A" stroke="#FF7B68" stroke-width="1.4"/>
            <polygon points="174,70 216,94 216,142 174,118" fill="#161A25" stroke="rgba(255,255,255,0.2)" stroke-width="1.2"/>
            <polygon points="258,70 216,94 216,142 258,118" fill="#1D2231" stroke="rgba(240,78,55,0.55)" stroke-width="1.2"/>
            <text x="216" y="76" text-anchor="middle" fill="#FFFFFF" font-family="Manrope,sans-serif" font-weight="800" font-size="14">3D</text>
          </svg>`;

      case "08": // Ручная настройка алгоритмов — radar + clean chips
        return `
          <svg viewBox="0 0 320 190" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
            <defs>
              <radialGradient id="g08" cx="50%" cy="50%" r="55%">
                <stop offset="0%" stop-color="#38BDF8" stop-opacity="0.22"/>
                <stop offset="70%" stop-color="#0B0D12" stop-opacity="0"/>
              </radialGradient>
            </defs>
            <rect width="320" height="190" fill="#0B0D12"/>
            <rect width="320" height="190" fill="url(#g08)"/>
            <circle cx="160" cy="95" r="72" stroke="rgba(255,255,255,0.07)" stroke-width="1.2"/>
            <circle cx="160" cy="95" r="46" stroke="rgba(255,255,255,0.1)" stroke-width="1.2"/>
            <rect x="60" y="54" width="90" height="30" rx="15" fill="rgba(34,197,94,0.18)" stroke="#22C55E" stroke-width="1.3"/>
            <text x="105" y="73" text-anchor="middle" fill="#8AF0B8" font-family="Manrope,sans-serif" font-weight="700" font-size="12">Reels</text>
            <rect x="166" y="48" width="96" height="30" rx="15" fill="rgba(34,197,94,0.18)" stroke="#22C55E" stroke-width="1.3"/>
            <text x="214" y="67" text-anchor="middle" fill="#8AF0B8" font-family="Manrope,sans-serif" font-weight="700" font-size="12">Нейросети</text>
            <rect x="78" y="106" width="84" height="30" rx="15" fill="#161922" stroke="rgba(255,255,255,0.1)"/>
            <line x1="94" y1="121" x2="146" y2="121" stroke="#F04E37" stroke-width="2" stroke-linecap="round"/>
            <rect x="176" y="104" width="88" height="30" rx="15" fill="rgba(56,189,248,0.18)" stroke="#38BDF8" stroke-width="1.3"/>
            <text x="220" y="123" text-anchor="middle" fill="#BAE6FD" font-family="Manrope,sans-serif" font-weight="700" font-size="12">Ниша</text>
          </svg>`;

      case "09": // Альт-текст и 10 ключевых слов — Reels safe zone frame
        return `
          <svg viewBox="0 0 320 190" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
            <defs>
              <radialGradient id="g09" cx="50%" cy="52%" r="55%">
                <stop offset="0%" stop-color="#F59E0B" stop-opacity="0.25"/>
                <stop offset="70%" stop-color="#0B0D12" stop-opacity="0"/>
              </radialGradient>
            </defs>
            <rect width="320" height="190" fill="#0B0D12"/>
            <rect width="320" height="190" fill="url(#g09)"/>
            <rect x="116" y="20" width="88" height="150" rx="16" fill="#141822" stroke="rgba(255,255,255,0.22)" stroke-width="1.4"/>
            <rect x="125" y="30" width="70" height="106" rx="8" stroke="#F59E0B" stroke-width="1.5" stroke-dasharray="4 4"/>
            <text x="160" y="88" text-anchor="middle" fill="#FFFFFF" font-family="Manrope,sans-serif" font-weight="800" font-size="16">ALT</text>
            <rect x="126" y="143" width="68" height="16" rx="5" fill="rgba(240,78,55,0.25)" stroke="#F04E37" stroke-width="1"/>
            <rect x="134" y="149" width="52" height="4" rx="2" fill="#FFB2A6"/>
          </svg>`;

      case "10": // Анти-робот промпт — Robot flat vs Live human audio wave
        return `
          <svg viewBox="0 0 320 190" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
            <defs>
              <radialGradient id="g10" cx="65%" cy="50%" r="55%">
                <stop offset="0%" stop-color="#22C55E" stop-opacity="0.24"/>
                <stop offset="70%" stop-color="#0B0D12" stop-opacity="0"/>
              </radialGradient>
            </defs>
            <rect width="320" height="190" fill="#0B0D12"/>
            <rect width="320" height="190" fill="url(#g10)"/>
            <!-- Left dimmed bot -->
            <rect x="38" y="46" width="112" height="98" rx="14" fill="#141720" stroke="rgba(240,78,55,0.32)"/>
            <path d="M56 95 H74 V80 H92 V110 H110 V95 H132" stroke="#F04E37" stroke-opacity="0.6" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/>
            <line x1="56" y1="62" x2="132" y2="128" stroke="#F04E37" stroke-width="2" stroke-opacity="0.7" stroke-linecap="round"/>
            <!-- Right crisp live voice wave -->
            <rect x="170" y="46" width="112" height="98" rx="14" fill="#151D22" stroke="rgba(34,197,94,0.55)" stroke-width="1.3"/>
            <rect x="190" y="83" width="6" height="24" rx="3" fill="#22C55E"/>
            <rect x="204" y="68" width="6" height="54" rx="3" fill="#22C55E"/>
            <rect x="218" y="58" width="6" height="74" rx="3" fill="#4ADE80"/>
            <rect x="232" y="72" width="6" height="46" rx="3" fill="#22C55E"/>
            <rect x="246" y="79" width="6" height="32" rx="3" fill="#22C55E"/>
            <rect x="260" y="88" width="6" height="14" rx="3" fill="#22C55E" fill-opacity="0.7"/>
          </svg>`;

      case "19": // 3 источника вирусных идей — Outlier x5 bar chart
        return `
          <svg viewBox="0 0 320 190" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
            <defs>
              <radialGradient id="g19" cx="65%" cy="40%" r="55%">
                <stop offset="0%" stop-color="#F04E37" stop-opacity="0.32"/>
                <stop offset="70%" stop-color="#0B0D12" stop-opacity="0"/>
              </radialGradient>
            </defs>
            <rect width="320" height="190" fill="#0B0D12"/>
            <rect width="320" height="190" fill="url(#g19)"/>
            <line x1="52" y1="150" x2="268" y2="150" stroke="rgba(255,255,255,0.12)" stroke-width="1.5"/>
            <rect x="66" y="116" width="32" height="34" rx="8" fill="#1D212D"/>
            <rect x="112" y="106" width="32" height="44" rx="8" fill="#1D212D"/>
            <rect x="158" y="122" width="32" height="28" rx="8" fill="#1D212D"/>
            <rect x="204" y="42" width="42" height="108" rx="10" fill="#F04E37"/>
            <text x="225" y="74" text-anchor="middle" fill="#FFFFFF" font-family="Manrope,sans-serif" font-weight="800" font-size="16">x5</text>
          </svg>`;

      case "20": // Светофор проверки идеи — Sculpted 3D-lit Traffic Light
        return `
          <svg viewBox="0 0 320 190" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
            <defs>
              <radialGradient id="g20" cx="50%" cy="68%" r="52%">
                <stop offset="0%" stop-color="#22C55E" stop-opacity="0.3"/>
                <stop offset="70%" stop-color="#0B0D12" stop-opacity="0"/>
              </radialGradient>
            </defs>
            <rect width="320" height="190" fill="#0B0D12"/>
            <rect width="320" height="190" fill="url(#g20)"/>
            <rect x="128" y="24" width="64" height="142" rx="32" fill="#151822" stroke="rgba(255,255,255,0.18)" stroke-width="1.5"/>
            <circle cx="160" cy="56" r="15" fill="#F04E37" fill-opacity="0.32" stroke="#F04E37" stroke-width="1.5"/>
            <circle cx="160" cy="95" r="15" fill="#F59E0B" fill-opacity="0.32" stroke="#F59E0B" stroke-width="1.5"/>
            <circle cx="160" cy="134" r="16" fill="#22C55E"/>
            <circle cx="160" cy="134" r="24" stroke="#22C55E" stroke-opacity="0.3" stroke-width="2"/>
          </svg>`;

      case "22": // Работа с ИИ без банов — Matte Security Shield
        return `
          <svg viewBox="0 0 320 190" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
            <defs>
              <radialGradient id="g22" cx="50%" cy="50%" r="55%">
                <stop offset="0%" stop-color="#22C55E" stop-opacity="0.24"/>
                <stop offset="70%" stop-color="#0B0D12" stop-opacity="0"/>
              </radialGradient>
            </defs>
            <rect width="320" height="190" fill="#0B0D12"/>
            <rect width="320" height="190" fill="url(#g22)"/>
            <path d="M160 30 L214 52 V96 C214 132 190 154 160 164 C130 154 106 132 106 96 V52 L160 30 Z" fill="#151923" stroke="rgba(34,197,94,0.6)" stroke-width="1.6"/>
            <path d="M140 97 L154 111 L182 81" stroke="#22C55E" stroke-width="4.5" stroke-linecap="round" stroke-linejoin="round"/>
          </svg>`;

      case "23": // Минимальный стек нейросетей — Crossed high cost -> 1 clean tile
        return `
          <svg viewBox="0 0 320 190" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
            <defs>
              <radialGradient id="g23" cx="62%" cy="55%" r="55%">
                <stop offset="0%" stop-color="#F04E37" stop-opacity="0.26"/>
                <stop offset="70%" stop-color="#0B0D12" stop-opacity="0"/>
              </radialGradient>
            </defs>
            <rect width="320" height="190" fill="#0B0D12"/>
            <rect width="320" height="190" fill="url(#g23)"/>
            <rect x="48" y="42" width="128" height="44" rx="12" fill="#151822" stroke="rgba(255,255,255,0.1)"/>
            <text x="112" y="69" text-anchor="middle" fill="#6E7584" font-family="JetBrains Mono,monospace" font-weight="600" font-size="16">15 000 ₽</text>
            <line x1="68" y1="64" x2="156" y2="64" stroke="#F04E37" stroke-width="2.5" stroke-linecap="round"/>
            <rect x="132" y="102" width="140" height="50" rx="14" fill="#1A1F2B" stroke="#22C55E" stroke-width="1.4"/>
            <text x="202" y="133" text-anchor="middle" fill="#FFFFFF" font-family="Manrope,sans-serif" font-weight="800" font-size="17">1 стек</text>
          </svg>`;

      case "24": // Прогрев нового аккаунта (1–7 дней) — 7-day ascending curve
        return `
          <svg viewBox="0 0 320 190" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
            <defs>
              <radialGradient id="g24" cx="65%" cy="45%" r="55%">
                <stop offset="0%" stop-color="#22C55E" stop-opacity="0.28"/>
                <stop offset="70%" stop-color="#0B0D12" stop-opacity="0"/>
              </radialGradient>
            </defs>
            <rect width="320" height="190" fill="#0B0D12"/>
            <rect width="320" height="190" fill="url(#g24)"/>
            <path d="M52 138 L92 128 L132 116 L172 96 L212 78 L264 52" stroke="#22C55E" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"/>
            <circle cx="52" cy="138" r="5" fill="#1F2937" stroke="#22C55E" stroke-width="2"/>
            <circle cx="132" cy="116" r="5" fill="#1F2937" stroke="#22C55E" stroke-width="2"/>
            <circle cx="212" cy="78" r="5" fill="#1F2937" stroke="#22C55E" stroke-width="2"/>
            <circle cx="264" cy="52" r="8" fill="#22C55E"/>
            <rect x="52" y="42" width="76" height="28" rx="9" fill="#151B22" stroke="rgba(34,197,94,0.4)"/>
            <text x="90" y="60" text-anchor="middle" fill="#8AF0B8" font-family="JetBrains Mono,monospace" font-weight="600" font-size="12">1 → 7 ДН</text>
          </svg>`;

      case "26": // 15 идей 3D-разборов — Isometric Cutaway Core
        return `
          <svg viewBox="0 0 320 190" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
            <defs>
              <radialGradient id="g26" cx="50%" cy="50%" r="55%">
                <stop offset="0%" stop-color="#F04E37" stop-opacity="0.3"/>
                <stop offset="70%" stop-color="#0B0D12" stop-opacity="0"/>
              </radialGradient>
            </defs>
            <rect width="320" height="190" fill="#0B0D12"/>
            <rect width="320" height="190" fill="url(#g26)"/>
            <!-- Outer wireframe cube -->
            <polygon points="160,28 226,64 160,100 94,64" stroke="rgba(255,255,255,0.28)" stroke-width="1.3" fill="rgba(255,255,255,0.03)"/>
            <polygon points="94,64 160,100 160,162 94,126" stroke="rgba(255,255,255,0.2)" stroke-width="1.3" fill="#141822"/>
            <polygon points="226,64 160,100 160,162 226,126" stroke="rgba(255,255,255,0.24)" stroke-width="1.3" fill="#191E2B"/>
            <!-- Glowing inner cutaway cube -->
            <polygon points="160,64 192,82 160,100 128,82" fill="#FF7966"/>
            <polygon points="128,82 160,100 160,132 128,114" fill="#D93F2B"/>
            <polygon points="192,82 160,100 160,132 192,114" fill="#F04E37"/>
          </svg>`;

      case "27": // Воронка Reels -> Telegram — 3-step glowing arc
        return `
          <svg viewBox="0 0 320 190" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
            <defs>
              <radialGradient id="g27" cx="50%" cy="50%" r="58%">
                <stop offset="0%" stop-color="#F04E37" stop-opacity="0.28"/>
                <stop offset="70%" stop-color="#0B0D12" stop-opacity="0"/>
              </radialGradient>
            </defs>
            <rect width="320" height="190" fill="#0B0D12"/>
            <rect width="320" height="190" fill="url(#g27)"/>
            <path d="M96 95 H224" stroke="rgba(255,255,255,0.2)" stroke-width="2" stroke-dasharray="5 5"/>
            <!-- Reels Play Node -->
            <rect x="44" y="69" width="52" height="52" rx="15" fill="#161A24" stroke="rgba(255,255,255,0.2)"/>
            <polygon points="65,86 80,95 65,104" fill="#FFFFFF"/>
            <!-- Center CTA Node -->
            <rect x="128" y="75" width="64" height="40" rx="12" fill="#F04E37"/>
            <text x="160" y="99" text-anchor="middle" fill="#FFFFFF" font-family="JetBrains Mono,monospace" font-weight="600" font-size="12">СТАРТ</text>
            <!-- Telegram Node -->
            <rect x="224" y="69" width="52" height="52" rx="15" fill="#161A24" stroke="#38BDF8" stroke-width="1.5"/>
            <path d="M261 84 L238 94 L247 97 L251 106 L261 84 Z" fill="#38BDF8"/>
          </svg>`;

      case "28": // Вся система контента на 1 схеме — 2x2 connected circuit
        return `
          <svg viewBox="0 0 320 190" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
            <defs>
              <radialGradient id="g28" cx="50%" cy="50%" r="56%">
                <stop offset="0%" stop-color="#F04E37" stop-opacity="0.24"/>
                <stop offset="70%" stop-color="#0B0D12" stop-opacity="0"/>
              </radialGradient>
            </defs>
            <rect width="320" height="190" fill="#0B0D12"/>
            <rect width="320" height="190" fill="url(#g28)"/>
            <path d="M138 64 H182 M138 126 H182 M96 86 V104 M224 86 V104" stroke="#F04E37" stroke-opacity="0.65" stroke-width="2" stroke-linecap="round"/>
            <rect x="54" y="42" width="84" height="44" rx="12" fill="#171B26" stroke="rgba(240,78,55,0.6)"/>
            <text x="96" y="68" text-anchor="middle" fill="#FFFFFF" font-family="Manrope,sans-serif" font-weight="800" font-size="13">Идеи x5</text>
            <rect x="182" y="42" width="84" height="44" rx="12" fill="#171B26" stroke="rgba(255,255,255,0.16)"/>
            <text x="224" y="68" text-anchor="middle" fill="#FFFFFF" font-family="Manrope,sans-serif" font-weight="800" font-size="13">Dot</text>
            <rect x="54" y="104" width="84" height="44" rx="12" fill="#171B26" stroke="rgba(255,255,255,0.16)"/>
            <text x="96" y="130" text-anchor="middle" fill="#FFFFFF" font-family="Manrope,sans-serif" font-weight="800" font-size="13">Notion</text>
            <rect x="182" y="104" width="84" height="44" rx="12" fill="#171B26" stroke="rgba(34,197,94,0.55)"/>
            <text x="224" y="130" text-anchor="middle" fill="#8AF0B8" font-family="Manrope,sans-serif" font-weight="800" font-size="13">Telegram</text>
          </svg>`;

      default:
        return `<svg viewBox="0 0 320 190" fill="none" xmlns="http://www.w3.org/2000/svg"><rect width="320" height="190" fill="#0B0D12"/></svg>`;
    }
  }

  // Ultra-clean Visual Gallery Card: ONLY Cover Visual + Short Title
  function renderGalleryCard(g, idx) {
    const title = g.cardTitle || g.title;
    return `
      <button type="button" class="guide-card" data-open-guide="${g.id}" style="--card-delay:${Math.min(idx * 24, 240)}ms">
        <div class="card-cover">
          ${buildCoverArt(g.id)}
        </div>
        <div class="card-title-wrap">
          <h2 class="card-title">${esc(title)}</h2>
          <svg class="card-chevron" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m9 18 6-6-6-6"/></svg>
        </div>
      </button>`;
  }

  function renderCatalog() {
    const q = searchQuery.trim().toLowerCase().replace(/^#/, "");

    const list = q
      ? GUIDES.filter((g) => {
          const hay = `${g.id} ${g.cardTitle || ""} ${g.title} ${g.summary} ${g.categoryLabel} ${g.keywords}`.toLowerCase();
          return hay.includes(q);
        })
      : GUIDES;

    searchStatusBar.hidden = !q;
    if (q) {
      searchResultsTitle.textContent = `Найдено: ${list.length}`;
    }

    if (list.length === 0) {
      guidesGrid.innerHTML = "";
      emptyState.hidden = false;
    } else {
      emptyState.hidden = true;
      guidesGrid.innerHTML = list.map((g, i) => renderGalleryCard(g, i)).join("");
    }
  }

  function setSearchOpen(open) {
    searchDrawer.hidden = !open;
    toggleSearchBtn.setAttribute("aria-expanded", String(open));
    if (open) {
      searchInput.focus();
    } else if (!searchQuery) {
      searchInput.blur();
    }
  }

  /* ========================================================================
     Recreated Interactive UI Screens Inside Modals
     ======================================================================== */
  function buildWidgetHtml(widgetName) {
    switch (widgetName) {
      case "igSettings01": {
        const items = [
          { path: "1 · Конфиденциальность аккаунта", title: "Показывать публичные фото и видео в поиске Google" },
          { path: "2 · Использование данных и качество медиа", title: "Загружать в наивысшем качестве (без сжатия)" },
          { path: "3 · Reels → Дополнительные параметры", title: "Рекомендовать и продвигать видео новым зрителям" },
          { path: "4 · Reels → Дополнительные параметры", title: "Разрешить репосты, пересылки и ремиксы" },
          { path: "5 · ПК-браузер → Редактировать профиль", title: "Рекомендовать мой профиль в похожих аккаунтах" }
        ];
        const count = igSettingsState.filter(Boolean).length;
        const pct = Math.round((count / 5) * 100);
        return `
          <div class="guide-section">
            <h3 class="guide-section-title">Интерактивный макет настроек (отмечай у себя)</h3>
            <div class="ui-frame">
              <div class="ui-bar">
                <span>Настройки · Instagram</span>
                <span class="ui-bar-tag" id="igSettingsCounter">${count} из 5 включено</span>
              </div>
              <div class="ui-content">
                <div class="ig-progress-row">
                  <span>Готовность профиля к рекомендациям</span>
                  <span style="color:var(--green);font-family:var(--font-mono)" id="igSettingsPct">${pct}%</span>
                </div>
                <div class="ig-progress-track">
                  <div class="ig-progress-fill" id="igSettingsBar" style="width:${pct}%"></div>
                </div>
                <div class="ig-toggle-list">
                  ${items
                    .map(
                      (it, idx) => `
                    <div class="ig-toggle-row ${igSettingsState[idx] ? "is-on" : ""}" data-ig-toggle="${idx}" role="switch" aria-checked="${igSettingsState[idx]}" tabindex="0">
                      <div class="ig-toggle-meta">
                        <span class="ig-toggle-path">${esc(it.path)}</span>
                        <span class="ig-toggle-title">${esc(it.title)}</span>
                      </div>
                      <span class="ig-switch" aria-hidden="true"></span>
                    </div>`
                    )
                    .join("")}
                </div>
              </div>
            </div>

            <div class="ui-frame" style="margin-top:12px;">
              <div class="ui-bar">
                <span class="browser-dots" aria-hidden="true"><span class="browser-dot"></span><span class="browser-dot"></span><span class="browser-dot"></span></span>
                <span class="browser-url">instagram.com/accounts/edit/</span>
                <span class="ui-bar-tag">Только ПК</span>
              </div>
              <div class="ui-content">
                <div class="desktop-check-row">
                  <span class="desktop-checkbox" aria-hidden="true">
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="M20 6 9 17l-5-5"/></svg>
                  </span>
                  <div>
                    <div style="font-weight:800;font-size:14px;color:#FFFFFF;margin-bottom:3px;">Показывать рекомендации аккаунтов в профилях</div>
                    <div style="font-size:13px;color:var(--text-secondary);">Разрешает Instagram предлагать твой профиль зрителям похожих авторов. Прокрути страницу «Редактировать профиль» на компьютере до самого низа и проверь эту галочку.</div>
                  </div>
                </div>
              </div>
            </div>
          </div>`;
      }

      case "dotPipeline02":
        return `
          <div class="guide-section">
            <h3 class="guide-section-title">Архитектура сборки 3D-роликов с телефона</h3>
            <div class="ui-frame">
              <div class="ui-bar">
                <span>Схема облачного конвейера</span>
                <span class="ui-bar-tag">Без ПК и монтажа</span>
              </div>
              <div class="ui-content">
                <div class="pipeline-grid">
                  <div class="pipe-node is-active" style="cursor:default;">
                    <span class="pipe-step">01 · СМАРТФОН</span>
                    <span class="pipe-title">ChatGPT → Агент Dot</span>
                    <span class="pipe-sub">Отправляешь тему, формат 9:16 и лимит до 35 сек прямо с телефона.</span>
                  </div>
                  <div class="pipe-node" style="cursor:default;">
                    <span class="pipe-step">02 · ОБЛАЧНЫЙ СЕРВЕР</span>
                    <span class="pipe-title">Субагенты и рендер</span>
                    <span class="pipe-sub">Агент сам собирает 3D-сцены, озвучку, музыку и рендерит MP4 в облаке.</span>
                  </div>
                  <div class="pipe-node" style="cursor:default;">
                    <span class="pipe-step">03 · АВТОНОМНОСТЬ</span>
                    <span class="pipe-title">Продолжение после лимитов</span>
                    <span class="pipe-sub">Телефон можно заблокировать — агент продолжает очередь по плану сам.</span>
                  </div>
                  <div class="pipe-node" style="cursor:default;">
                    <span class="pipe-step">04 · ВЫГРУЗКА</span>
                    <span class="pipe-title">Папка Google Диск</span>
                    <span class="pipe-sub">Утром открываешь папку «Готовые Reels» и забираешь готовые файлы.</span>
                  </div>
                </div>
              </div>
            </div>
          </div>`;

      case "chatTwoStep03":
        return `
          <div class="guide-section">
            <h3 class="guide-section-title">Как выглядит 2-шаговый диалог в ChatGPT</h3>
            <div class="ui-frame">
              <div class="ui-bar">
                <span>ChatGPT · Диалог сценариста</span>
                <span class="ui-bar-tag">2 шага вместо 1</span>
              </div>
              <div class="ui-content" style="display:flex;flex-direction:column;gap:10px;">
                <div style="align-self:flex-end;max-width:92%;padding:11px 13px;border-radius:14px 14px 4px 14px;background:#1B1E28;border:1px solid var(--border);font-size:13px;">
                  <div style="font-family:var(--font-mono);font-size:10.5px;color:#FF8E7E;margin-bottom:4px;">ЗАПРОС 1 · ВЫТАСКИВАЕМ БОЛИ</div>
                  Проанализируй мою тему, найди 10 проблем широкой аудитории и для каждой придумай провокационный вопрос, чтобы досмотрели до конца.
                </div>
                <div style="align-self:flex-start;max-width:92%;padding:11px 13px;border-radius:14px 14px 14px 4px;background:rgba(34,197,94,0.1);border:1px solid var(--green-border);font-size:13px;">
                  <div style="font-family:var(--font-mono);font-size:10.5px;color:#8AF0B8;margin-bottom:4px;">ОТВЕТ · 10 СИЛЬНЫХ ТЕМ</div>
                  1. Почему твои ролики встают на 200 просмотрах, даже если картинка идеальная?<br>
                  2. Какие 2 настройки перед публикацией режут охваты в 5 раз?...
                </div>
                <div style="align-self:flex-end;max-width:92%;padding:11px 13px;border-radius:14px 14px 4px 14px;background:#1B1E28;border:1px solid var(--border);font-size:13px;">
                  <div style="font-family:var(--font-mono);font-size:10.5px;color:#FF8E7E;margin-bottom:4px;">ЗАПРОС 2 · СЦЕНАРИЙ НА 30 СЕК</div>
                  Выбери самый сильный вопрос и напиши сценарий на 30 секунд: цепляющая 1-я фраза, без терминов, в конце открытый вопрос для комментариев.
                </div>
              </div>
            </div>
          </div>`;

      case "algoTopics08": {
        const junkKeys = Object.keys(algoJunkState);
        const targetKeys = Object.keys(algoTargetState);
        const removedCount = junkKeys.filter((k) => algoJunkState[k]).length;
        const selectedCount = targetKeys.filter((k) => algoTargetState[k]).length;
        const score = Math.min(100, Math.round(((removedCount + selectedCount) / (junkKeys.length + 3)) * 100));
        return `
          <div class="guide-section">
            <h3 class="guide-section-title">Интерактивный макет: Управление рекомендациями</h3>
            <div class="ui-frame">
              <div class="ui-bar">
                <span>Ваши темы и интересы</span>
                <span class="ui-bar-tag" id="algoScoreTag">Точность ниши: ${score}%</span>
              </div>
              <div class="ui-content">
                <div style="display:flex;flex-wrap:wrap;gap:6px;margin-bottom:14px;">
                  <span class="ui-bar-tag" style="background:var(--accent-soft);color:#FFA79B;">Влияет на: Reels</span>
                  <span class="ui-bar-tag" style="background:var(--accent-soft);color:#FFA79B;">Лента</span>
                  <span class="ui-bar-tag" style="background:var(--accent-soft);color:#FFA79B;">Интересное</span>
                </div>
                <div style="font-size:12.5px;font-weight:700;color:var(--text-secondary);">Нажми, чтобы вычеркнуть мусорные интересы:</div>
                <div class="chip-cloud" style="margin-bottom:14px;">
                  ${junkKeys
                    .map(
                      (k) => `
                    <button type="button" class="algo-chip algo-chip-junk ${algoJunkState[k] ? "is-removed" : ""}" data-algo-junk="${esc(k)}">
                      <span>${esc(k)}</span>
                      <span>${algoJunkState[k] ? "Убрано" : "x"}</span>
                    </button>`
                    )
                    .join("")}
                </div>
                <div style="font-size:12.5px;font-weight:700;color:var(--text-secondary);">Отметь целевые темы твоего аккаунта:</div>
                <div class="chip-cloud">
                  ${targetKeys
                    .map(
                      (k) => `
                    <button type="button" class="algo-chip algo-chip-target ${algoTargetState[k] ? "is-selected" : ""}" data-algo-target="${esc(k)}">
                      <span>+</span>
                      <span>${esc(k)}</span>
                    </button>`
                    )
                    .join("")}
                </div>
              </div>
            </div>
          </div>`;
      }

      case "altText09":
        return `
          <div class="guide-section">
            <h3 class="guide-section-title">Макет двух скрытых экранов перед публикацией</h3>
            <div class="safezone-grid">
              <div class="ui-frame">
                <div class="ui-bar">
                  <span>1 · Специальные возможности</span>
                  <span class="ui-bar-tag">Альт-текст</span>
                </div>
                <div class="ui-content">
                  <div style="font-size:12px;color:var(--text-secondary);margin-bottom:7px;">Расширенные настройки → Написать альтернативный текст</div>
                  <div style="padding:11px;border-radius:10px;background:var(--surface);border:1px solid var(--green-border);font-size:13px;line-height:1.5;color:#F2EFE7;">
                    Пошаговый разбор настроек охвата Instagram Reels: как выключить сжатие видео, включить индексацию в поиске Google и попасть в рекомендации новой аудитории.
                  </div>
                  <div style="margin-top:8px;font-family:var(--font-mono);font-size:11px;color:#8AF0B8;">162 / 180 символов · естественная речь + ключи</div>
                </div>
              </div>

              <div class="ui-frame">
                <div class="ui-bar">
                  <span>2 · Редактор Reels</span>
                  <span class="ui-bar-tag">9:16</span>
                </div>
                <div class="ui-content">
                  <div class="reels-canvas-mock">
                    <div class="reels-safe-guide"><span class="reels-safe-label">Желтая направляющая</span></div>
                    <div style="font-size:12px;font-weight:800;color:#FFFFFF;text-align:center;margin-top:46px;">Основной кадр Reels<br><span style="font-weight:500;color:var(--text-secondary);">Чистая картинка для зрителя</span></div>
                    <div class="reels-hidden-keys">настройки инстаграм охваты reels алгоритмы продвижение рилс рекомендации нейросети контент</div>
                  </div>
                </div>
              </div>
            </div>
          </div>`;

      case "antiRobot10":
        return `
          <div class="guide-section">
            <h3 class="guide-section-title">Разница на одном примере (ДО и ПОСЛЕ)</h3>
            <div class="diff-grid">
              <div class="diff-box diff-bad">
                <span class="diff-tag">ДО · ТЕКСТ РОБОТА</span>
                <p style="margin:0;font-size:13.6px;line-height:1.55;color:var(--text-secondary);">
                  «Всем привет! В современном мире контент-маркетинга крайне важно — особенно в 2026 году — уделять пристальное внимание ключевым аспектам удержания аудитории. Давайте разберем, как эффективно улучшить ваши ролики...»
                </p>
              </div>
              <div class="diff-box diff-good">
                <span class="diff-tag">ПОСЛЕ · ЖИВАЯ РЕЧЬ</span>
                <p style="margin:0;font-size:13.6px;line-height:1.55;color:#FFFFFF;">
                  «Твой ролик встал на 200 просмотрах? Причина одна — зритель не понимает суть за первые две секунды. Убери приветствие, дай цифру в лоб и сократи фразы до десяти слов.»
                </p>
              </div>
            </div>
          </div>`;

      case "donorTable19":
        return `
          <div class="guide-section">
            <h3 class="guide-section-title">Пример отбора аномалий по правилу >= x5</h3>
            <div class="data-table-wrap">
              <table class="data-table">
                <thead>
                  <tr>
                    <th>Аккаунт-донор</th>
                    <th>Обычная норма</th>
                    <th>Пиковый ролик</th>
                    <th>Множитель</th>
                  </tr>
                </thead>
                <tbody>
                  <tr>
                    <td><strong>@донор_1</strong> (Алгоритмы)</td>
                    <td>2 700</td>
                    <td>1 660 000</td>
                    <td><span class="mult-pill mult-hit">x614 · Берем</span></td>
                  </tr>
                  <tr>
                    <td><strong>@донор_2</strong> (ИИ с телефона)</td>
                    <td>17 400</td>
                    <td>281 000</td>
                    <td><span class="mult-pill mult-hit">x16.1 · Берем</span></td>
                  </tr>
                  <tr>
                    <td><strong>@донор_3</strong> (Промпты)</td>
                    <td>12 000</td>
                    <td>94 000</td>
                    <td><span class="mult-pill mult-hit">x7.8 · Берем</span></td>
                  </tr>
                  <tr>
                    <td><strong>@донор_4</strong> (Общий совет)</td>
                    <td>8 500</td>
                    <td>9 300</td>
                    <td><span class="mult-pill mult-skip">x1.1 · Пропуск</span></td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>`;

      case "trafficLight20": {
        const questions = [
          "1. Понятна ли суть первых 2 секунд без звука (по заголовку и картинке)?",
          "2. Есть ли живой ролик-донор на эту тему, пробивший норму аккаунта (>= x5)?",
          "3. Есть ли у зрителя четкий повод сохранить видео или переслать другу?"
        ];
        const yesCount = trafficState.filter(Boolean).length;
        let lamp = "red";
        let verdictTitle = "КРАСНЫЙ: В корзину, не трать время";
        let verdictDesc = "У идеи меньше двух опор. Такой ролик с вероятностью 90% встанет на 200–300 просмотрах. Возьми другую тему из доноров.";
        if (yesCount === 2) {
          lamp = "yellow";
          const missingIdx = trafficState.indexOf(false);
          const fixHints = [
            "Усиль визуальный заголовок на экране 0–2 сек, чтобы суть читалась без звука.",
            "Проверь тему через поиск Reels/Shorts: найди доказанный заход >= x5.",
            "Добавь конкретный чек-лист, таблицу или промпт — дай повод нажать «Сохранить»."
          ];
          verdictTitle = "ЖЕЛТЫЙ: Почти готово, докрути 1 пункт";
          verdictDesc = `Сначала исправь слабое место: ${fixHints[missingIdx]}`;
        } else if (yesCount === 3) {
          lamp = "green";
          verdictTitle = "ЗЕЛЕНЫЙ: Сильная тема, запускай в работу";
          verdictDesc = "Все 3 опоры на месте: есть визуальный хук, доказанный спрос и причина сохранять. Ставь ролик первым в очередь.";
        }

        return `
          <div class="guide-section">
            <h3 class="guide-section-title">Проверь свою идею прямо сейчас (кликни Да / Нет)</h3>
            <div class="traffic-widget">
              <div class="traffic-q-list">
                ${questions
                  .map(
                    (q, idx) => `
                  <div class="traffic-q">
                    <span class="traffic-q-text">${esc(q)}</span>
                    <div class="yn-group">
                      <button type="button" class="yn-btn ${trafficState[idx] ? "is-yes" : ""}" data-traffic-q="${idx}" data-traffic-val="1">Да</button>
                      <button type="button" class="yn-btn ${!trafficState[idx] ? "is-no" : ""}" data-traffic-q="${idx}" data-traffic-val="0">Нет</button>
                    </div>
                  </div>`
                  )
                  .join("")}
              </div>

              <div class="traffic-verdict" id="trafficVerdictBox">
                <div class="traffic-lamp-col" aria-hidden="true">
                  <span class="lamp lamp-red ${lamp === "red" ? "is-lit" : ""}"></span>
                  <span class="lamp lamp-yellow ${lamp === "yellow" ? "is-lit" : ""}"></span>
                  <span class="lamp lamp-green ${lamp === "green" ? "is-lit" : ""}"></span>
                </div>
                <div>
                  <p class="verdict-title">${esc(verdictTitle)}</p>
                  <p class="verdict-desc">${esc(verdictDesc)}</p>
                </div>
              </div>
            </div>
          </div>`;
      }

      case "hygiene22":
        return `
          <div class="guide-section">
            <h3 class="guide-section-title">Сканер триггеров блокировки</h3>
            <div class="diff-grid">
              <div class="diff-box diff-bad">
                <span class="diff-tag">ВЫСОКИЙ РИСК БАНА</span>
                <ul style="margin:0;padding-left:18px;font-size:13.5px;line-height:1.62;color:var(--text-secondary);">
                  <li>Реквизиты ООО, ИП, ИНН, ОГРН внутри файлов</li>
                  <li>Ссылки .ru, почты mail.ru / yandex.ru, телефоны +7</li>
                  <li>Бесплатные прокси со скачками 3–4 стран в сутки</li>
                  <li>Нестабильные обходы на ПК с чужих серверов</li>
                </ul>
              </div>
              <div class="diff-box diff-good">
                <span class="diff-tag">БЕЗОПАСНАЯ РАБОТА</span>
                <ul style="margin:0;padding-left:18px;font-size:13.5px;line-height:1.62;color:#FFFFFF;">
                  <li>Обезличенные шаблоны ([КОМПАНИЯ], [ТЕЛЕФОН])</li>
                  <li>Один постоянный чистый IP без прыжков стран</li>
                  <li>Ежедневная сборка в мобильном ChatGPT Dot</li>
                  <li>Хранение базы сценариев в Notion и Google Диске</li>
                </ul>
              </div>
            </div>
          </div>`;

      case "leanStack23":
        return `
          <div class="guide-section">
            <h3 class="guide-section-title">Сравнение бюджета и таблица бесплатных замен</h3>
            <div class="diff-grid" style="margin-bottom:14px;">
              <div class="diff-box diff-bad">
                <span class="diff-tag">ЛИШНИЕ ПОДПИСКИ · ~15 000 РУБ/МЕС</span>
                <p style="margin:0;font-size:13.5px;color:var(--text-secondary);text-decoration:line-through;">
                  Отдельно за сценарии + отдельно за генератор фото + видео-подписка + платная озвучка + платный редактор субтитров.
                </p>
              </div>
              <div class="diff-box diff-good">
                <span class="diff-tag">РАБОЧИЙ МИНИМУМ · 2026</span>
                <p style="margin:0;font-size:13.5px;color:#FFFFFF;">
                  <strong>1. ChatGPT</strong> (темы, сценарии, визуал, агент Dot)<br>
                  <strong>2. Edits</strong> (бесплатно: монтаж, субтитры, чистый экспорт)<br>
                  <strong>3. Дневные лимиты</strong> для редких тестов.
                </p>
              </div>
            </div>

            <div class="data-table-wrap">
              <table class="data-table">
                <thead>
                  <tr>
                    <th>Задача</th>
                    <th>За что переплачивают</th>
                    <th>Рабочая замена / минимум</th>
                  </tr>
                </thead>
                <tbody>
                  <tr>
                    <td><strong>Сценарии и хуки</strong></td>
                    <td>2–3 отдельные подписки LLM</td>
                    <td>ChatGPT + готовые промпты из этой базы</td>
                  </tr>
                  <tr>
                    <td><strong>Монтаж и субтитры</strong></td>
                    <td>Платные тарифы монтажных приложений</td>
                    <td>Бесплатный официальный Edits от Instagram</td>
                  </tr>
                  <tr>
                    <td><strong>Озвучка и вставки</strong></td>
                    <td>Годовые пакеты сервисов сходу</td>
                    <td>Бесплатные дневные лимиты до упора 3 дня подряд</td>
                  </tr>
                  <tr>
                    <td><strong>Контент-план и база</strong></td>
                    <td>Платные CRM и трекеры</td>
                    <td>Бесплатный Notion + Google Диск</td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>`;

      case "warmupChecklist24": {
        const days = [
          { day: "ДЕНЬ 1", title: "Оформление без спешки", desc: "Понятное имя с ключом ниши, чистая аватарка, 3-строчная шапка и 5 базовых настроек охвата." },
          { day: "ДЕНЬ 1–2", title: "Обучение ленты (15–20 мин/день)", desc: "Смотри до конца, лайкай и сохраняй ролики строго в своей нише. Никаких случайных мемов." },
          { day: "ДЕНЬ 2", title: "Проверка статуса аккаунта", desc: "Настройки → Статус аккаунта → Рекомендации. Убедись, что горят все зеленые галочки." },
          { day: "ДЕНЬ 3", title: "Отказ от массовых действий", desc: "Не подписывайся на 100 человек подряд и не спамь комментариями — на новом профиле это сразу режет траст." },
          { day: "ДЕНЬ 4", title: "Публикация 1-го ролика-крючка", desc: "Выложи прикладной ролик с сильной пользой (не «привет, я завел блог») + альт-текст и 10 ключей." },
          { day: "ДЕНЬ 4 (1-Й ЧАС)", title: "Правило первого часа", desc: "Закрепи провокационный комментарий под СТАРТ и отвечай живыми фразами на каждый комментарий." },
          { day: "ДНИ 5–7", title: "Ровный темп публикаций", desc: "Выкладывай по 1–3 сильных ролика в день в стабильные слоты, не удаляя видео с низким стартом." }
        ];
        const doneCount = warmupChecked.filter(Boolean).length;
        const pct = Math.round((doneCount / days.length) * 100);
        return `
          <div class="guide-section">
            <h3 class="guide-section-title">Статус аккаунта + Интерактивный чек-лист (1–7 день)</h3>
            <div class="ui-frame" style="margin-bottom:14px;">
              <div class="ui-bar">
                <span>Настройки → Статус аккаунта</span>
                <span class="ui-bar-tag" style="background:var(--green-soft);color:#8AF0B8;">Все зеленое</span>
              </div>
              <div class="ui-content" style="display:grid;gap:8px;">
                <div style="display:flex;align-items:center;justify-content:space-between;padding:10px 12px;border-radius:10px;background:var(--surface);font-size:13px;">
                  <span>Что нельзя рекомендовать</span>
                  <span style="color:var(--green);font-weight:700;">Нет ограничений</span>
                </div>
                <div style="display:flex;align-items:center;justify-content:space-between;padding:10px 12px;border-radius:10px;background:var(--surface);font-size:13px;">
                  <span>Функции, которые вы не можете использовать</span>
                  <span style="color:var(--green);font-weight:700;">Все доступно</span>
                </div>
              </div>
            </div>

            <div class="ig-progress-row">
              <span>Выполнено шагов прогрева: <strong style="color:#FFFFFF;" id="warmupCountText">${doneCount} из ${days.length}</strong></span>
              <span style="font-family:var(--font-mono);color:var(--green);" id="warmupPctText">${pct}%</span>
            </div>
            <div class="ig-progress-track">
              <div class="ig-progress-fill" id="warmupBar" style="width:${pct}%"></div>
            </div>

            <div class="warmup-list">
              ${days
                .map(
                  (d, idx) => `
                <div class="warmup-item ${warmupChecked[idx] ? "is-checked" : ""}" data-warmup-idx="${idx}" role="checkbox" aria-checked="${warmupChecked[idx]}" tabindex="0">
                  <span class="warmup-check" aria-hidden="true">
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="M20 6 9 17l-5-5"/></svg>
                  </span>
                  <div>
                    <span class="warmup-day">${esc(d.day)}</span>
                    <span class="warmup-title">${esc(d.title)}</span>
                    <span class="warmup-desc">${esc(d.desc)}</span>
                  </div>
                </div>`
                )
                .join("")}
            </div>
          </div>`;
      }

      case "nicheIdeas26": {
        const niches = [
          {
            name: "Медицина и бьюти",
            ideas: [
              { hook: "Что реально происходит с суставом, когда ты хрустишь пальцами", detail: "3D-разрез суставной капсулы: пузырьки газа схлопываются, разбор мифа про артрит. Огромный процент пересылок друзьям." },
              { hook: "Как обезболивающая таблетка находит, где именно болит", detail: "Путь капсулы от желудка в кровоток и блокировка болевых рецепторов за 25 секунд простыми словами." },
              { hook: "Почему дешевый SPF не защищает кожу после 2 часов на солнце", detail: "Микроразрез слоев кожи под УФ-лучами: как разрушается защитный фильтр и почему важно обновлять слой." }
            ]
          },
          {
            name: "Авто и ремонт",
            ideas: [
              { hook: "Что именно стучит в подвеске, пока ты откладываешь сервис", detail: "3D-разрез стойки стабилизатора и шаровой: как люфт в 2 мм разбивает соседний узел за месяц." },
              { hook: "Почему двигатель умирает, если менять масло раз в 15 000 км", detail: "Наглядный разрез масляных каналов в пробках: густой нагар перекрывает подачу смазки." },
              { hook: "Как работает теплый пол под плиткой и где теряется 30% тепла", detail: "Схема слоев стяжки без утеплителя и с ним — идеальный ролик на сохранения для тех, кто делает ремонт." }
            ]
          },
          {
            name: "Товарка WB / Ozon",
            ideas: [
              { hook: "Почему ортопедическая подушка убирает боль в шее за 7 ночей", detail: "3D-разрез позвоночника на обычной перьевой подушке vs пена с эффектом памяти — прямая продажа товара." },
              { hook: "Что внутри дешевого фильтра для воды и почему он пропускает накипь", detail: "Сравнение 3 слоев очистки в разрезе: зритель сразу понимает, за что платит." },
              { hook: "Как термос держит кипяток 24 часа без подогрева", detail: "Вакуумная стенка и медное напыление в разрезе: короткий залипательный разбор товара." }
            ]
          },
          {
            name: "Бизнес и финансы",
            ideas: [
              { hook: "На каком шаге воронки у бизнеса незаметно утекает 70% денег", detail: "3D-труба трафика с тремя протечками: скорость ответа менеджера, потерянный повторный контакт, слабый оффер." },
              { hook: "Как сложный процент превращает 10 000 руб/мес в капитал", detail: "Визуальная 3D-лестница роста по годам с резким переломом кривой после 5-го года." },
              { hook: "Почему скидка 20% на товар съедает половину твоей чистой прибыли", detail: "Разрез чека на себестоимость, логистику, налоги и маржу — сильные сохранения у предпринимателей." }
            ]
          },
          {
            name: "Эксперты и IT",
            ideas: [
              { hook: "Как алгоритм Instagram решает за 3 секунды, давать ли твоему Reels миллион", detail: "3D-схема тестовых кругов показов: 200 зрителей → проверка удержания и пересылок → выход на 50 000+." },
              { hook: "Что происходит внутри нейросети, когда ты пишешь слабый промпт", detail: "Схема ветвления вероятностей: общий запрос дает серый шаблон, 4 ограничения выводят точный ответ." },
              { hook: "Как работает автоматическая воронка Reels → Telegram без участия человека", detail: "Наглядный маршрут одного комментария «СТАРТ» до заявки в личке за 15 секунд." }
            ]
          }
        ];
        const current = niches[activeNicheIndex] || niches[0];
        return `
          <div class="guide-section">
            <h3 class="guide-section-title">Выбери нишу (15 готовых 3D-разборов)</h3>
            <div class="niche-tabs" role="tablist">
              ${niches
                .map(
                  (n, idx) => `
                <button type="button" class="niche-tab ${idx === activeNicheIndex ? "is-active" : ""}" data-niche-idx="${idx}" role="tab" aria-selected="${idx === activeNicheIndex}">${esc(n.name)}</button>`
                )
                .join("")}
            </div>
            <div class="idea-cards">
              ${current.ideas
                .map(
                  (idea, i) => `
                <div class="idea-card">
                  <p class="idea-hook"><span style="font-family:var(--font-mono);color:var(--accent);margin-right:6px;">0${i + 1}</span>${esc(idea.hook)}</p>
                  <p class="idea-meta">${esc(idea.detail)}</p>
                </div>`
                )
                .join("")}
            </div>
          </div>`;
      }

      case "funnelProfile27":
        return `
          <div class="guide-section">
            <h3 class="guide-section-title">Макет профиля: 4 элемента простой воронки</h3>
            <div class="ui-frame">
              <div class="ui-bar">
                <span>Профиль Instagram · Разбор шапки</span>
                <span class="ui-bar-tag">Конверсия в ТГ</span>
              </div>
              <div class="ig-profile-mock">
                <div class="ig-profile-top">
                  <div class="ig-avatar-monogram" aria-hidden="true">А</div>
                  <div>
                    <div style="font-weight:800;font-size:15px;color:#FFFFFF;">alexeev.reels</div>
                    <div style="font-size:12.5px;color:var(--text-secondary);">2D/3D Reels и ИИ с телефона</div>
                  </div>
                </div>
                <div class="ig-bio-lines">
                  Делаю вирусные Reels с телефона без ПК и монтажа<br>
                  Настройки охватов, рабочие промпты и разборы<br>
                  Все гайды из роликов — забирай по ссылке ниже
                </div>
                <div class="ig-bio-link">
                  <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71"/><path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"/></svg>
                  <span>База гайдов и Telegram (чистая ссылка)</span>
                </div>

                <div class="pin-markers">
                  <div class="pin-marker"><strong>01</strong> Узкий бонус в конце каждого Reels</div>
                  <div class="pin-marker"><strong>02</strong> Единое слово СТАРТ в комментах</div>
                  <div class="pin-marker"><strong>03</strong> Понятный оффер + читаемая ссылка</div>
                  <div class="pin-marker"><strong>04</strong> Закреп в ТГ выдает пользу в 1 клик</div>
                </div>
              </div>
            </div>
          </div>`;

      case "systemMap28": {
        const nodes = [
          {
            step: "БЛОК 01 · РАЗ В НЕДЕЛЮ",
            title: "Отбор тем (>= x5)",
            sub: "Доноры + споры + светофор",
            detail: "Раз в неделю тратишь 1 час: находишь 10–15 роликов-доноров, которые пробили минимум x5 к норме, и проверяешь каждую тему через светофор. Никакого угадывания."
          },
          {
            step: "БЛОК 02 · В ОБЛАКЕ",
            title: "Сборка в ChatGPT Dot",
            sub: "Сценарий + сцены + озвучка + рендер",
            detail: "С одного телефона запускаешь агента Dot с готовым ТЗ и анти-робот промптом. Видео рендерится на облачном сервере, не нагружая твой смартфон."
          },
          {
            step: "БЛОК 03 · ПОРЯДОК",
            title: "Notion + Google Диск",
            sub: "Очередь, файлы и память правок",
            detail: "В таблице Notion виден статус каждого ролика и формат (2D / 3D), а готовые MP4 автоматически падают в папку Google Диска. Агент помнит все твои правки."
          },
          {
            step: "БЛОК 04 · ТРАФИК И ЗАЯВКИ",
            title: "Reels → СТАРТ → Telegram",
            sub: "Единое слово и база гайдов",
            detail: "Зритель пишет СТАРТ в комментариях, алгоритмы получают буст вовлеченности, а человек мгновенно получает доступ к базе гайдов и переходит в твой Telegram."
          }
        ];
        const cur = nodes[activeSystemNode] || nodes[0];
        return `
          <div class="guide-section">
            <h3 class="guide-section-title">Интерактивная карта системы (нажми на любой блок)</h3>
            <div class="ui-frame">
              <div class="ui-bar">
                <span>Конвейер контента с телефона</span>
                <span class="ui-bar-tag">4 блока</span>
              </div>
              <div class="ui-content">
                <div class="pipeline-grid">
                  ${nodes
                    .map(
                      (n, idx) => `
                    <button type="button" class="pipe-node ${idx === activeSystemNode ? "is-active" : ""}" data-sys-node="${idx}">
                      <span class="pipe-step">${esc(n.step)}</span>
                      <span class="pipe-title">${esc(n.title)}</span>
                      <span class="pipe-sub">${esc(n.sub)}</span>
                    </button>`
                    )
                    .join("")}
                </div>
                <div class="pipe-detail-box" id="sysNodeDetail">
                  <strong style="color:#FF8E7E;">${esc(cur.title)}:</strong> ${esc(cur.detail)}
                </div>
              </div>
            </div>
          </div>`;
      }

      default:
        return "";
    }
  }

  /* ========================================================================
     Modal Rendering & Navigation
     ======================================================================== */
  function renderGuideContent(guide) {
    const stepsHtml =
      guide.steps && guide.steps.length
        ? `
        <div class="guide-section">
          <h3 class="guide-section-title">Пошаговая инструкция</h3>
          <div class="steps-list">
            ${guide.steps
              .map(
                (s, idx) => `
              <div class="step-card">
                <span class="step-index">${idx + 1}</span>
                <div>
                  <h4 class="step-title">${esc(s.title)}</h4>
                  ${s.path ? `<span class="step-path">${esc(s.path)}</span>` : ""}
                  <p class="step-text">${esc(s.text)}</p>
                </div>
              </div>`
              )
              .join("")}
          </div>
        </div>`
        : "";

    const promptsHtml =
      guide.prompts && guide.prompts.length
        ? `
        <div class="guide-section">
          <h3 class="guide-section-title">Готовые промпты и шаблоны (в 1 клик)</h3>
          ${guide.prompts
            .map(
              (p, idx) => `
            <div class="prompt-card">
              <div class="prompt-head">
                <div class="prompt-label"><span class="prompt-tag">${esc(p.tag)}</span>${esc(p.title)}</div>
                <button type="button" class="copy-btn" data-copy-prompt="${idx}">
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect width="14" height="14" x="8" y="8" rx="2"/><path d="M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2"/></svg>
                  <span>Скопировать</span>
                </button>
              </div>
              <pre class="prompt-body">${esc(p.text)}</pre>
            </div>`
            )
            .join("")}
        </div>`
        : "";

    const noteHtml = guide.note
      ? `<div class="guide-section"><div class="note-box">${guide.note}</div></div>`
      : "";

    const modalCtaHtml = `
      <div class="modal-cta-box">
        <div>
          <p class="modal-cta-title">Новые гайды и связки выходят в Telegram</p>
          <p class="modal-cta-sub">Забирай свежие разборы или напиши, если нужны 2D/3D Reels под ключ.</p>
        </div>
        <a href="${esc(CONFIG.telegramChannelUrl || "#")}" class="btn btn-accent" style="flex-shrink:0;" target="_blank" rel="noopener noreferrer">
          <span>Перейти в Telegram</span>
        </a>
      </div>`;

    modalBody.innerHTML = `
      <div class="guide-hero">
        <h2 class="guide-title" id="modalTitle">${esc(guide.title)}</h2>
        <p class="guide-lead">${esc(guide.lead)}</p>
      </div>
      ${buildWidgetHtml(guide.widget)}
      ${stepsHtml}
      ${promptsHtml}
      ${noteHtml}
      ${modalCtaHtml}
    `;
  }

  function openGuide(id, updateHash = true) {
    const idx = GUIDES.findIndex((g) => g.id === String(id).padStart(2, "0"));
    if (idx === -1) return;

    const guide = GUIDES[idx];
    activeGuideId = guide.id;
    if (!guideModal.classList.contains("is-open")) {
      lastFocusedEl = document.activeElement;
    }

    modalCat.textContent = guide.categoryLabel;
    renderGuideContent(guide);
    modalBody.scrollTop = 0;

    const prevGuide = GUIDES[(idx - 1 + GUIDES.length) % GUIDES.length];
    const nextGuide = GUIDES[(idx + 1) % GUIDES.length];
    prevGuideBtn.dataset.targetId = prevGuide.id;
    nextGuideBtn.dataset.targetId = nextGuide.id;

    if (updateHash) {
      history.replaceState(null, "", `#${guide.id}`);
    }

    guideModal.hidden = false;
    document.body.classList.add("modal-open");
    requestAnimationFrame(() => {
      guideModal.classList.add("is-open");
    });
    closeModalBtn.focus({ preventScroll: true });
  }

  function closeGuide(clearHash = true) {
    if (!activeGuideId) return;
    activeGuideId = null;
    guideModal.classList.remove("is-open");
    document.body.classList.remove("modal-open");

    if (clearHash && location.hash) {
      history.replaceState(null, "", location.pathname + location.search);
    }

    setTimeout(() => {
      if (!activeGuideId) {
        guideModal.hidden = true;
        if (lastFocusedEl && typeof lastFocusedEl.focus === "function") {
          lastFocusedEl.focus({ preventScroll: true });
        }
      }
    }, 200);
  }

  /* ========================================================================
     Events
     ======================================================================== */
  document.addEventListener("click", (e) => {
    const openTrigger = e.target.closest("[data-open-guide]");
    if (openTrigger) {
      openGuide(openTrigger.dataset.openGuide);
      return;
    }

    const copyPromptBtn = e.target.closest("[data-copy-prompt]");
    if (copyPromptBtn && activeGuideId) {
      const guide = GUIDES.find((g) => g.id === activeGuideId);
      const pIdx = Number(copyPromptBtn.dataset.copyPrompt);
      if (guide && guide.prompts && guide.prompts[pIdx]) {
        copyText(guide.prompts[pIdx].text, copyPromptBtn, "Промпт скопирован");
      }
      return;
    }

    const igToggle = e.target.closest("[data-ig-toggle]");
    if (igToggle && activeGuideId === "01") {
      const i = Number(igToggle.dataset.igToggle);
      igSettingsState[i] = !igSettingsState[i];
      const guide = GUIDES.find((g) => g.id === "01");
      const scrollY = modalBody.scrollTop;
      renderGuideContent(guide);
      modalBody.scrollTop = scrollY;
      return;
    }

    const junkBtn = e.target.closest("[data-algo-junk]");
    if (junkBtn && activeGuideId === "08") {
      const key = junkBtn.dataset.algoJunk;
      algoJunkState[key] = !algoJunkState[key];
      const guide = GUIDES.find((g) => g.id === "08");
      const scrollY = modalBody.scrollTop;
      renderGuideContent(guide);
      modalBody.scrollTop = scrollY;
      return;
    }

    const targetBtn = e.target.closest("[data-algo-target]");
    if (targetBtn && activeGuideId === "08") {
      const key = targetBtn.dataset.algoTarget;
      algoTargetState[key] = !algoTargetState[key];
      const guide = GUIDES.find((g) => g.id === "08");
      const scrollY = modalBody.scrollTop;
      renderGuideContent(guide);
      modalBody.scrollTop = scrollY;
      return;
    }

    const trafficBtn = e.target.closest("[data-traffic-q]");
    if (trafficBtn && activeGuideId === "20") {
      const qIdx = Number(trafficBtn.dataset.trafficQ);
      trafficState[qIdx] = trafficBtn.dataset.trafficVal === "1";
      const guide = GUIDES.find((g) => g.id === "20");
      const scrollY = modalBody.scrollTop;
      renderGuideContent(guide);
      modalBody.scrollTop = scrollY;
      return;
    }

    const warmupBtn = e.target.closest("[data-warmup-idx]");
    if (warmupBtn && activeGuideId === "24") {
      const idx = Number(warmupBtn.dataset.warmupIdx);
      warmupChecked[idx] = !warmupChecked[idx];
      saveWarmupState();
      const guide = GUIDES.find((g) => g.id === "24");
      const scrollY = modalBody.scrollTop;
      renderGuideContent(guide);
      modalBody.scrollTop = scrollY;
      return;
    }

    const nicheBtn = e.target.closest("[data-niche-idx]");
    if (nicheBtn && activeGuideId === "26") {
      activeNicheIndex = Number(nicheBtn.dataset.nicheIdx);
      const guide = GUIDES.find((g) => g.id === "26");
      const scrollY = modalBody.scrollTop;
      renderGuideContent(guide);
      modalBody.scrollTop = scrollY;
      return;
    }

    const sysBtn = e.target.closest("[data-sys-node]");
    if (sysBtn && activeGuideId === "28") {
      activeSystemNode = Number(sysBtn.dataset.sysNode);
      const guide = GUIDES.find((g) => g.id === "28");
      const scrollY = modalBody.scrollTop;
      renderGuideContent(guide);
      modalBody.scrollTop = scrollY;
      return;
    }
  });

  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") {
      if (activeGuideId) {
        closeGuide();
        return;
      }
      if (!searchDrawer.hidden) {
        setSearchOpen(false);
        return;
      }
    }
    if ((e.key === "Enter" || e.key === " ") && activeGuideId) {
      const active = document.activeElement;
      if (active && (active.hasAttribute("data-ig-toggle") || active.hasAttribute("data-warmup-idx"))) {
        e.preventDefault();
        active.click();
      }
    }
  });

  toggleSearchBtn.addEventListener("click", () => {
    setSearchOpen(searchDrawer.hidden);
  });

  closeSearchBtn.addEventListener("click", () => {
    searchQuery = "";
    searchInput.value = "";
    searchClearBtn.hidden = true;
    renderCatalog();
    setSearchOpen(false);
  });

  searchInput.addEventListener("input", () => {
    searchQuery = searchInput.value;
    searchClearBtn.hidden = searchQuery.length === 0;
    renderCatalog();
  });

  searchClearBtn.addEventListener("click", () => {
    searchQuery = "";
    searchInput.value = "";
    searchClearBtn.hidden = true;
    renderCatalog();
    searchInput.focus();
  });

  resetFilterBtn.addEventListener("click", () => {
    searchQuery = "";
    searchInput.value = "";
    searchClearBtn.hidden = true;
    renderCatalog();
    setSearchOpen(false);
  });

  closeModalBtn.addEventListener("click", () => closeGuide());
  guideModal.addEventListener("click", (e) => {
    if (e.target === guideModal) closeGuide();
  });
  prevGuideBtn.addEventListener("click", () => openGuide(prevGuideBtn.dataset.targetId));
  nextGuideBtn.addEventListener("click", () => openGuide(nextGuideBtn.dataset.targetId));
  copyGuideLinkBtn.addEventListener("click", () => {
    if (!activeGuideId) return;
    const url = `${location.origin}${location.pathname}#${activeGuideId}`;
    copyText(url, null, "Ссылка на гайд скопирована");
  });

  function checkHashOpen() {
    const raw = location.hash.replace(/^#/, "").trim();
    if (!raw || raw === "top" || raw === "catalog") return;
    const match = GUIDES.find((g) => g.id === raw.padStart(2, "0"));
    if (match) {
      openGuide(match.id, false);
    }
  }

  window.addEventListener("hashchange", () => {
    const raw = location.hash.replace(/^#/, "").trim();
    if (!raw) {
      closeGuide(false);
    } else {
      checkHashOpen();
    }
  });

  initConfigLinks();
  renderCatalog();
  checkHashOpen();
})();
