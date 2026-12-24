/* ==========================================================================
   Интерактивная логика библиотеки гайдов (@alexeev.reels)
   - Поиск, фильтрация, быстрый прыжок по номеру (#01..#28)
   - Deep-linking через URL hash (#01, #03, #20...) для ManyChat
   - Воссозданные интерактивные UI-экраны внутри гайдов
   - Копирование промптов и ссылок в 1 клик с тактильным toast
   ========================================================================== */

(function () {
  "use strict";

  const CONFIG = window.SITE_CONFIG || {};
  const GUIDES = window.GUIDES_DATA || [];

  // DOM References
  const guidesGrid = document.getElementById("guidesGrid");
  const quickNumberStrip = document.getElementById("quickNumberStrip");
  const searchInput = document.getElementById("searchInput");
  const searchClearBtn = document.getElementById("searchClearBtn");
  const categoryTabs = document.getElementById("categoryTabs");
  const resultsText = document.getElementById("resultsText");
  const emptyState = document.getElementById("emptyState");
  const resetFilterBtn = document.getElementById("resetFilterBtn");
  const jumpToSearchBtn = document.getElementById("jumpToSearchBtn");

  // Modal DOM
  const guideModal = document.getElementById("guideModal");
  const modalNum = document.getElementById("modalNum");
  const modalCat = document.getElementById("modalCat");
  const modalBody = document.getElementById("modalBody");
  const closeModalBtn = document.getElementById("closeModalBtn");
  const copyGuideLinkBtn = document.getElementById("copyGuideLinkBtn");
  const prevGuideBtn = document.getElementById("prevGuideBtn");
  const nextGuideBtn = document.getElementById("nextGuideBtn");
  const prevGuideLabel = document.getElementById("prevGuideLabel");
  const nextGuideLabel = document.getElementById("nextGuideLabel");

  // Toast DOM
  const toastEl = document.getElementById("toast");
  const toastText = document.getElementById("toastText");

  // State
  let activeCategory = "all";
  let searchQuery = "";
  let activeGuideId = null;
  let toastTimer = null;
  let lastFocusedEl = null;

  // Interactive widget persistent states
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

  // Wire global Telegram links from CONFIG
  function initConfigLinks() {
    document.querySelectorAll(".js-tg-channel").forEach((el) => {
      el.href = CONFIG.telegramChannelUrl || "#";
    });
    document.querySelectorAll(".js-tg-dm").forEach((el) => {
      el.href = CONFIG.telegramDmUrl || CONFIG.telegramChannelUrl || "#";
    });
  }

  // Toast helper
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

  // Clipboard helper with fallback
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

    showToast(successMsg || "Скопировано в буфер обмена");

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

  // Escape HTML
  function esc(str) {
    return String(str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  // Render quick jump chips (#01 .. #28)
  function renderQuickNumbers() {
    if (!quickNumberStrip) return;
    quickNumberStrip.innerHTML = GUIDES.map(
      (g) =>
        `<button type="button" class="quick-chip" data-open-guide="${g.id}" title="${esc(g.title)}">#${g.id}</button>`
    ).join("");
  }

  // Schematic mini-preview inside each catalog card
  function renderCardPreview(guide) {
    if (guide.previewType === "toggles") {
      return `
        <div class="card-preview preview-dark">
          <span>${esc(guide.previewText)}</span>
          <span class="mini-toggles" aria-hidden="true">
            <span class="mini-toggle"></span>
            <span class="mini-toggle"></span>
          </span>
        </div>`;
    }
    if (guide.previewType === "traffic") {
      return `
        <div class="card-preview">
          <span>${esc(guide.previewText)}</span>
          <span class="mini-lights" aria-hidden="true">
            <span class="mini-dot mini-dot-r"></span>
            <span class="mini-dot mini-dot-y"></span>
            <span class="mini-dot mini-dot-g"></span>
          </span>
        </div>`;
    }
    if (guide.previewType === "chat") {
      return `
        <div class="card-preview preview-dark">
          <span>${esc(guide.previewText)}</span>
          <span style="font-family:var(--font-mono);color:#FF8E87;font-size:11px;">10 шт.</span>
        </div>`;
    }
    return `
      <div class="card-preview">
        <span>${esc(guide.previewText)}</span>
      </div>`;
  }

  // Filter guides
  function getFilteredGuides() {
    const q = searchQuery.trim().toLowerCase().replace(/^#/, "");
    return GUIDES.filter((g) => {
      const catMatch = activeCategory === "all" || g.category === activeCategory;
      if (!catMatch) return false;
      if (!q) return true;
      const hay = `${g.id} #${g.id} ${g.title} ${g.summary} ${g.categoryLabel} ${g.keywords}`.toLowerCase();
      return hay.includes(q);
    });
  }

  function pluralGuides(n) {
    if (n % 10 === 1 && n % 100 !== 11) return `${n} гайд`;
    if ([2, 3, 4].includes(n % 10) && ![12, 13, 14].includes(n % 100)) return `${n} гайда`;
    return `${n} гайдов`;
  }

  // Render grid
  function renderGrid() {
    const list = getFilteredGuides();
    if (resultsText) {
      resultsText.textContent = `Показано ${pluralGuides(list.length)}`;
    }
    if (!guidesGrid || !emptyState) return;

    if (list.length === 0) {
      guidesGrid.innerHTML = "";
      emptyState.hidden = false;
      return;
    }

    emptyState.hidden = true;
    guidesGrid.innerHTML = list
      .map((g, idx) => {
        const badgeCls = g.badgeStyle === "dark" ? "card-badge card-badge-dark" : "card-badge";
        return `
          <button type="button" class="guide-card" data-open-guide="${g.id}" style="--card-delay:${Math.min(idx * 28, 260)}ms">
            <div class="card-head">
              <div class="card-head-left">
                <span class="card-num">#${g.id}</span>
                <span class="card-cat">${esc(g.categoryLabel)}</span>
              </div>
              <span class="${badgeCls}">${esc(g.badge)}</span>
            </div>
            <h3 class="card-title">${esc(g.title)}</h3>
            <p class="card-summary">${esc(g.summary)}</p>
            ${renderCardPreview(g)}
            <div class="card-foot">
              <span class="card-meta">${esc(g.meta)}</span>
              <span class="card-cta">
                <span>Открыть</span>
                <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12h14"/><path d="m12 5 7 7-7 7"/></svg>
              </span>
            </div>
          </button>`;
      })
      .join("");
  }

  /* ========================================================================
     Recreated Interactive UI Screens for All 14 Guides
     ======================================================================== */
  function buildWidgetHtml(widgetName) {
    switch (widgetName) {
      case "igSettings01": {
        const items = [
          { path: "1 · Конфиденциальность аккаунта", title: "Показывать публичные фото и видео в поиске Google" },
          { path: "2 · Использование данных и качество медиа", title: "Загружать в наивысшем качестве (без сжатия)" },
          { path: "3 · Reels -> Дополнительные параметры", title: "Рекомендовать и продвигать видео новым зрителям" },
          { path: "4 · Reels -> Дополнительные параметры", title: "Разрешить репосты, пересылки и ремиксы" },
          { path: "5 · ПК-браузер -> Редактировать профиль", title: "Рекомендовать мой профиль в похожих аккаунтах" }
        ];
        const count = igSettingsState.filter(Boolean).length;
        const pct = Math.round((count / 5) * 100);
        return `
          <div class="guide-section">
            <h3 class="guide-section-title">Интерактивный макет настроек (отмечай у себя)</h3>
            <div class="ui-frame">
              <div class="ui-bar">
                <span>Настройки и действия · Instagram</span>
                <span class="ui-bar-tag" id="igSettingsCounter">${count} из 5 включено</span>
              </div>
              <div class="ui-content">
                <div class="ig-progress-row">
                  <span>Статус готовности профиля к рекомендациям</span>
                  <span style="color:#27C272;font-family:var(--font-mono)" id="igSettingsPct">${pct}%</span>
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

            <div class="ui-frame ui-frame-light" style="margin-top:12px;">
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
                    <div style="font-weight:800;font-size:14px;margin-bottom:2px;">Показывать рекомендации аккаунтов в профилях</div>
                    <div style="font-size:13px;color:var(--ink-muted);">Разрешает Instagram предлагать твой профиль людям, которые подписываются на похожих авторов. Прокрути страницу «Редактировать профиль» на компьютере до самого низа и проверь эту галочку.</div>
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
                    <span class="pipe-title">ChatGPT -> Агент Dot</span>
                    <span class="pipe-sub">Отправляешь тему, формат 9:16 и лимит до 35 сек прямо с телефона.</span>
                  </div>
                  <div class="pipe-node" style="cursor:default;">
                    <span class="pipe-step">02 · ОБЛАЧНЫЙ СЕРВЕР</span>
                    <span class="pipe-title">Субагенты и рендер</span>
                    <span class="pipe-sub">Агент сам собирает 3D-сцены, озвучку, музыку и рендерит MP4 в облаке.</span>
                  </div>
                  <div class="pipe-node" style="cursor:default;">
                    <span class="pipe-step">03 · АВТОНОМНОСТЬ</span>
                    <span class="pipe-title">Работа после сброса лимитов</span>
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
                <div style="align-self:flex-end;max-width:92%;padding:11px 13px;border-radius:14px 14px 4px 14px;background:#262932;font-size:13px;">
                  <div style="font-family:var(--font-mono);font-size:10.5px;color:#FF8E87;margin-bottom:4px;">ЗАПРОС 1 · ВЫТАСКИВАЕМ БОЛИ</div>
                  Проанализируй мою тему, найди 10 проблем широкой аудитории и для каждой придумай провокационный вопрос, чтобы досмотрели до конца.
                </div>
                <div style="align-self:flex-start;max-width:92%;padding:11px 13px;border-radius:14px 14px 14px 4px;background:rgba(39,194,114,0.12);border:1px solid rgba(39,194,114,0.35);font-size:13px;">
                  <div style="font-family:var(--font-mono);font-size:10.5px;color:#8AF0B8;margin-bottom:4px;">ОТВЕТ · 10 СИЛЬНЫХ ТЕМ</div>
                  1. Почему твои ролики встают на 200 просмотрах, даже если картинка идеальная?<br>
                  2. Какие 2 настройки перед публикацией режут охваты в 5 раз?...
                </div>
                <div style="align-self:flex-end;max-width:92%;padding:11px 13px;border-radius:14px 14px 4px 14px;background:#262932;font-size:13px;">
                  <div style="font-family:var(--font-mono);font-size:10.5px;color:#FF8E87;margin-bottom:4px;">ЗАПРОС 2 · СЦЕНАРИЙ НА 30 СЕК</div>
                  Выбери самый сильный вопрос №2 и напиши сценарий на 30 секунд: цепляющая 1-я фраза, без терминов, в конце открытый вопрос для комментариев.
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
                  <span class="ui-bar-tag" style="background:rgba(214,51,41,0.22);color:#FFB0AB;">Влияет на: Reels</span>
                  <span class="ui-bar-tag" style="background:rgba(214,51,41,0.22);color:#FFB0AB;">Лента</span>
                  <span class="ui-bar-tag" style="background:rgba(214,51,41,0.22);color:#FFB0AB;">Интересное</span>
                </div>
                <div style="font-size:12.5px;font-weight:700;color:#9CA3B0;">Нажми, чтобы вычеркнуть мусорные интересы:</div>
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
                <div style="font-size:12.5px;font-weight:700;color:#9CA3B0;">Отметь целевые темы твоего аккаунта:</div>
                <div class="chip-cloud">
                  ${targetKeys
                    .map(
                      (k) => `
                    <button type="button" class="algo-chip algo-chip-target ${algoTargetState[k] ? "is-selected" : ""}" data-algo-target="${esc(k)}">
                      <span>${algoTargetState[k] ? "+" : "+"}</span>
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
                  <div style="font-size:12px;color:#9CA3B0;margin-bottom:6px;">Расширенные настройки -> Написать альтернативный текст</div>
                  <div style="padding:11px;border-radius:10px;background:#1B1D23;border:1px solid rgba(39,194,114,0.45);font-size:13px;line-height:1.5;color:#F2EFE7;">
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
                    <div style="font-size:12px;font-weight:800;color:#FFFFFF;text-align:center;margin-top:46px;">Основной кадр Reels<br><span style="font-weight:500;color:#9CA3B0;">Чистая картинка для зрителя</span></div>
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
                <p style="margin:0;font-size:13.8px;line-height:1.55;color:var(--ink-muted);">
                  «Всем привет! В современном мире контент-маркетинга крайне важно — особенно в 2026 году — уделять пристальное внимание ключевым аспектам удержания аудитории. Давайте разберем, как эффективно улучшить ваши ролики...»
                </p>
              </div>
              <div class="diff-box diff-good">
                <span class="diff-tag">ПОСЛЕ · ЖИВАЯ РЕЧЬ</span>
                <p style="margin:0;font-size:13.8px;line-height:1.55;color:var(--ink);">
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
                <ul style="margin:0;padding-left:18px;font-size:13.5px;line-height:1.6;color:var(--ink-muted);">
                  <li>Реквизиты ООО, ИП, ИНН, ОГРН внутри файлов</li>
                  <li>Ссылки .ru, почты mail.ru / yandex.ru, телефоны +7</li>
                  <li>Бесплатные прокси со скачками 3–4 стран в сутки</li>
                  <li>Нестабильные обходы на ПК с чужих серверов</li>
                </ul>
              </div>
              <div class="diff-box diff-good">
                <span class="diff-tag">БЕЗОПАСНАЯ РАБОТА</span>
                <ul style="margin:0;padding-left:18px;font-size:13.5px;line-height:1.6;color:var(--ink);">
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
                <p style="margin:0;font-size:13.5px;color:var(--ink-muted);text-decoration:line-through;">
                  Отдельно за сценарии + отдельно за генератор фото + видео-подписка + платная озвучка + платный редактор субтитров.
                </p>
              </div>
              <div class="diff-box diff-good">
                <span class="diff-tag">РАБОЧИЙ МИНИМУМ · 2026</span>
                <p style="margin:0;font-size:13.5px;color:var(--ink);">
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
                    <td>ChatGPT + промпты из гайдов #03 и #10</td>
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
          { day: "ДЕНЬ 1", title: "Оформление без спешки", desc: "Понятное имя с ключом ниши, чистая аватарка, 3-строчная шапка и 5 настроек из гайда #01." },
          { day: "ДЕНЬ 1–2", title: "Обучение ленты (15–20 мин/день)", desc: "Смотри до конца, лайкай и сохраняй ролики строго в своей нише. Никаких случайных мемов." },
          { day: "ДЕНЬ 2", title: "Проверка статуса аккаунта", desc: "Настройки -> Статус аккаунта -> Рекомендации. Убедись, что горят все зеленые галочки." },
          { day: "ДЕНЬ 3", title: "Отказ от массовых действий", desc: "Не подписывайся на 100 человек подряд и не спамь комментариями — на новом профиле это сразу режет траст." },
          { day: "ДЕНЬ 4", title: "Публикация 1-го ролика-крючка", desc: "Выложи прикладной ролик с сильной пользой (не «привет, я завел блог») + альт-текст и 10 ключей из #09." },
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
                <span>Настройки -> Статус аккаунта</span>
                <span class="ui-bar-tag" style="background:rgba(39,194,114,0.22);color:#8AF0B8;">Все зеленое</span>
              </div>
              <div class="ui-content" style="display:grid;gap:8px;">
                <div style="display:flex;align-items:center;justify-content:space-between;padding:10px 12px;border-radius:10px;background:#1B1D23;font-size:13px;">
                  <span>Что нельзя рекомендовать</span>
                  <span style="color:#27C272;font-weight:700;">Нет ограничений</span>
                </div>
                <div style="display:flex;align-items:center;justify-content:space-between;padding:10px 12px;border-radius:10px;background:#1B1D23;font-size:13px;">
                  <span>Функции, которые вы не можете использовать</span>
                  <span style="color:#27C272;font-weight:700;">Все доступно</span>
                </div>
              </div>
            </div>

            <div class="ig-progress-row" style="color:var(--ink);">
              <span>Выполнено шагов прогрева: <strong id="warmupCountText">${doneCount} из ${days.length}</strong></span>
              <span style="font-family:var(--font-mono);color:var(--green);" id="warmupPctText">${pct}%</span>
            </div>
            <div class="ig-progress-track" style="background:var(--bg-paper-deep);">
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
              { hook: "Как алгоритм Instagram решает за 3 секунды, давать ли твоему Reels миллион", detail: "3D-схема тестовых кругов показов: 200 зрителей -> проверка удержания и пересылок -> выход на 50 000+." },
              { hook: "Что происходит внутри нейросети, когда ты пишешь слабый промпт", detail: "Схема ветвления вероятностей: общий запрос дает серый шаблон, 4 ограничения выводят точный ответ." },
              { hook: "Как работает автоматическая воронка Reels -> Telegram без участия человека", detail: "Наглядный маршрут одного комментария «СТАРТ» до заявки в личке за 15 секунд." }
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
                  <p class="idea-hook"><span style="font-family:var(--font-mono);color:var(--red);margin-right:6px;">0${i + 1}</span>${esc(idea.hook)}</p>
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
            <div class="ui-frame ui-frame-light">
              <div class="ui-bar">
                <span>Профиль Instagram · Разбор шапки</span>
                <span class="ui-bar-tag">Конверсия в ТГ</span>
              </div>
              <div class="ig-profile-mock">
                <div class="ig-profile-top">
                  <div class="ig-avatar-ring">
                    <img src="assets/character.png" alt="Аватар автора">
                  </div>
                  <div>
                    <div style="font-weight:800;font-size:15px;">alexeev.reels</div>
                    <div style="font-size:12.5px;color:var(--ink-muted);">2D/3D Reels и ИИ с телефона</div>
                  </div>
                </div>
                <div class="ig-bio-lines">
                  Делаю вирусные Reels с телефона без ПК и монтажа<br>
                  Настройки охватов, рабочие промпты и разборы<br>
                  Все гайды из роликов по номерам — забирай ниже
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
            detail: "Раз в неделю тратишь 1 час: находишь 10–15 роликов-доноров, которые пробили минимум x5 к норме, и проверяешь каждую тему через светофор (#20). Никакого угадывания."
          },
          {
            step: "БЛОК 02 · В ОБЛАКЕ",
            title: "Сборка в ChatGPT Dot",
            sub: "Сценарий + сцены + озвучка + рендер",
            detail: "С одного телефона запускаешь агента Dot с готовым ТЗ (#02) и анти-робот промптом (#10). Видео рендерится на облачном сервере, не нагружая твой смартфон."
          },
          {
            step: "БЛОК 03 · ПОРЯДОК",
            title: "Notion + Google Диск",
            sub: "Очередь, файлы и память правок",
            detail: "В таблице Notion виден статус каждого ролика и формат (2D / 3D), а готовые MP4 автоматически падают в папку Google Диска. Агент помнит все твои правки."
          },
          {
            step: "БЛОК 04 · ТРАФИК И ЗАЯВКИ",
            title: "Reels -> СТАРТ -> Telegram",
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
                  <strong style="color:#FF8E87;">${esc(cur.title)}:</strong> ${esc(cur.detail)}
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
     Modal Rendering & Lifecycle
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
          <h3 class="guide-section-title">Готовые промпты и шаблоны (копирование в 1 клик)</h3>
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
          <p class="modal-cta-title">Новые гайды и рабочие связки выходят в Telegram</p>
          <p class="modal-cta-sub">Забирай свежие разборы или напиши, если нужны 2D/3D Reels под ключ.</p>
        </div>
        <a href="${esc(CONFIG.telegramChannelUrl || "#")}" class="btn btn-red" style="flex-shrink:0;" target="_blank" rel="noopener noreferrer">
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

    modalNum.textContent = `#${guide.id}`;
    modalCat.textContent = guide.categoryLabel;
    renderGuideContent(guide);
    modalBody.scrollTop = 0;

    // Prev / Next navigation
    const prevGuide = GUIDES[(idx - 1 + GUIDES.length) % GUIDES.length];
    const nextGuide = GUIDES[(idx + 1) % GUIDES.length];
    prevGuideBtn.dataset.targetId = prevGuide.id;
    nextGuideBtn.dataset.targetId = nextGuide.id;
    prevGuideLabel.textContent = `#${prevGuide.id}`;
    nextGuideLabel.textContent = `#${nextGuide.id}`;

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
     Event Delegation for Cards, Controls, and Modal Interactive Widgets
     ======================================================================== */
  document.addEventListener("click", (e) => {
    const openTrigger = e.target.closest("[data-open-guide]");
    if (openTrigger) {
      openGuide(openTrigger.dataset.openGuide);
      return;
    }

    // Copy prompt button inside modal
    const copyPromptBtn = e.target.closest("[data-copy-prompt]");
    if (copyPromptBtn && activeGuideId) {
      const guide = GUIDES.find((g) => g.id === activeGuideId);
      const pIdx = Number(copyPromptBtn.dataset.copyPrompt);
      if (guide && guide.prompts && guide.prompts[pIdx]) {
        copyText(guide.prompts[pIdx].text, copyPromptBtn, "Промпт скопирован");
      }
      return;
    }

    // Guide #01 interactive Instagram toggles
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

    // Guide #08 interactive algorithm topic chips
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

    // Guide #20 interactive traffic light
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

    // Guide #24 interactive warmup checklist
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

    // Guide #26 interactive niche tabs
    const nicheBtn = e.target.closest("[data-niche-idx]");
    if (nicheBtn && activeGuideId === "26") {
      activeNicheIndex = Number(nicheBtn.dataset.nicheIdx);
      const guide = GUIDES.find((g) => g.id === "26");
      const scrollY = modalBody.scrollTop;
      renderGuideContent(guide);
      modalBody.scrollTop = scrollY;
      return;
    }

    // Guide #28 interactive system map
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

  // Keyboard support for custom interactive switches/checkboxes & Escape
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && activeGuideId) {
      closeGuide();
      return;
    }
    if ((e.key === "Enter" || e.key === " ") && activeGuideId) {
      const active = document.activeElement;
      if (active && (active.hasAttribute("data-ig-toggle") || active.hasAttribute("data-warmup-idx"))) {
        e.preventDefault();
        active.click();
      }
    }
  });

  // Category tab filtering
  if (categoryTabs) {
    categoryTabs.addEventListener("click", (e) => {
      const tab = e.target.closest(".cat-tab");
      if (!tab) return;
      activeCategory = tab.dataset.cat;
      categoryTabs.querySelectorAll(".cat-tab").forEach((t) => {
        const isOn = t === tab;
        t.classList.toggle("is-active", isOn);
        t.setAttribute("aria-selected", String(isOn));
      });
      renderGrid();
    });
  }

  // Live search
  if (searchInput) {
    searchInput.addEventListener("input", () => {
      searchQuery = searchInput.value;
      searchClearBtn.hidden = searchQuery.length === 0;
      renderGrid();
    });
  }

  if (searchClearBtn) {
    searchClearBtn.addEventListener("click", () => {
      searchInput.value = "";
      searchQuery = "";
      searchClearBtn.hidden = true;
      renderGrid();
      searchInput.focus();
    });
  }

  if (resetFilterBtn) {
    resetFilterBtn.addEventListener("click", () => {
      activeCategory = "all";
      searchQuery = "";
      searchInput.value = "";
      searchClearBtn.hidden = true;
      categoryTabs.querySelectorAll(".cat-tab").forEach((t) => {
        const isOn = t.dataset.cat === "all";
        t.classList.toggle("is-active", isOn);
        t.setAttribute("aria-selected", String(isOn));
      });
      renderGrid();
    });
  }

  if (jumpToSearchBtn) {
    jumpToSearchBtn.addEventListener("click", () => {
      document.getElementById("catalog").scrollIntoView({ behavior: "smooth" });
      setTimeout(() => searchInput && searchInput.focus(), 350);
    });
  }

  // Modal controls
  if (closeModalBtn) closeModalBtn.addEventListener("click", () => closeGuide());
  if (guideModal) {
    guideModal.addEventListener("click", (e) => {
      if (e.target === guideModal) closeGuide();
    });
  }
  if (prevGuideBtn) {
    prevGuideBtn.addEventListener("click", () => openGuide(prevGuideBtn.dataset.targetId));
  }
  if (nextGuideBtn) {
    nextGuideBtn.addEventListener("click", () => openGuide(nextGuideBtn.dataset.targetId));
  }
  if (copyGuideLinkBtn) {
    copyGuideLinkBtn.addEventListener("click", () => {
      if (!activeGuideId) return;
      const url = `${location.origin}${location.pathname}#${activeGuideId}`;
      copyText(url, null, `Ссылка на гайд #${activeGuideId} скопирована`);
    });
  }

  // Deep-linking via URL hash (#01 .. #28)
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

  // Boot
  initConfigLinks();
  renderQuickNumbers();
  renderGrid();
  checkHashOpen();
})();
