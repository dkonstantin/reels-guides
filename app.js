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

  // Render safe text with optional [[guide:ID|Label]] inline links
  function formatTextWithRefs(str) {
    return esc(str).replace(/\[\[guide:(\d{2})\|([^\]]+)\]\]/g, (_, gid, label) => {
      const exists = GUIDES.some((g) => g.id === gid);
      if (!exists) return label;
      return `<a href="#${gid}" class="inline-guide-link" data-open-guide="${gid}">${label}</a>`;
    });
  }

  // Cover image path for a guide
  function getCoverSrc(id) {
    return `assets/covers/${id}.webp`;
  }

  // Ultra-clean Visual Gallery Card: ONLY Cover Artwork + Short Title
  function renderGalleryCard(g, idx) {
    const title = g.cardTitle || g.title;
    return `
      <button type="button" class="guide-card" data-open-guide="${g.id}" style="--card-delay:${Math.min(idx * 24, 240)}ms">
        <div class="card-cover">
          <img
            src="${getCoverSrc(g.id)}"
            alt="${esc(title)}"
            class="card-cover-img"
            width="1280"
            height="720"
            loading="${idx < 6 ? "eager" : "lazy"}"
            decoding="async"
          >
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
                    <div style="font-weight:800;font-size:14px;color:var(--text);margin-bottom:3px;">Показывать рекомендации аккаунтов в профилях</div>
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
                <div class="chat-bubble chat-bubble--user">
                  <div class="chat-bubble-label chat-bubble-label--accent">ЗАПРОС 1 · ВЫТАСКИВАЕМ БОЛИ</div>
                  Проанализируй мою тему, найди 10 проблем широкой аудитории и для каждой придумай провокационный вопрос, чтобы досмотрели до конца.
                </div>
                <div class="chat-bubble chat-bubble--ai">
                  <div class="chat-bubble-label chat-bubble-label--green">ОТВЕТ · 10 СИЛЬНЫХ ТЕМ</div>
                  1. Почему твои ролики встают на 200 просмотрах, даже если картинка идеальная?<br>
                  2. Какие 2 настройки перед публикацией режут охваты в 5 раз?...
                </div>
                <div class="chat-bubble chat-bubble--user">
                  <div class="chat-bubble-label chat-bubble-label--accent">ЗАПРОС 2 · СЦЕНАРИЙ НА 30 СЕК</div>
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
                  <span class="ui-bar-tag ui-bar-tag--accent">Влияет на: Reels</span>
                  <span class="ui-bar-tag ui-bar-tag--accent">Лента</span>
                  <span class="ui-bar-tag ui-bar-tag--accent">Интересное</span>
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
                  <div style="padding:11px;border-radius:10px;background:var(--surface);border:1px solid var(--green-border);font-size:13px;line-height:1.5;color:var(--text);">
                    Пошаговый разбор настроек охвата Instagram Reels: как выключить сжатие видео, включить индексацию в поиске Google и попасть в рекомендации новой аудитории.
                  </div>
                  <div style="margin-top:8px;font-family:var(--font-mono);font-size:11px;color:var(--green-text);">162 / 180 символов · естественная речь + ключи</div>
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
                    <div style="font-size:12px;font-weight:800;color:var(--text);text-align:center;margin-top:46px;">Основной кадр Reels<br><span style="font-weight:500;color:var(--text-secondary);">Чистая картинка для зрителя</span></div>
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
                <p style="margin:0;font-size:13.6px;line-height:1.55;color:var(--text);">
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
        let verdictDescHtml = `У идеи меньше двух опор. Такой ролик с вероятностью 90% встанет на 200–300 просмотрах. Возьми другую <a href="#19" class="inline-guide-link" data-open-guide="19">тему из доноров</a>.`;
        if (yesCount === 2) {
          lamp = "yellow";
          const missingIdx = trafficState.indexOf(false);
          const fixHints = [
            "Усиль визуальный заголовок на экране 0–2 сек, чтобы суть читалась без звука.",
            "Проверь тему через поиск Reels/Shorts: найди доказанный заход >= x5.",
            "Добавь конкретный чек-лист, таблицу или промпт — дай повод нажать «Сохранить»."
          ];
          verdictTitle = "ЖЕЛТЫЙ: Почти готово, докрути 1 пункт";
          verdictDescHtml = esc(`Сначала исправь слабое место: ${fixHints[missingIdx]}`);
        } else if (yesCount === 3) {
          lamp = "green";
          verdictTitle = "ЗЕЛЕНЫЙ: Сильная тема, запускай в работу";
          verdictDescHtml = "Все 3 опоры на месте: есть визуальный хук, доказанный спрос и причина сохранять. Ставь ролик первым в очередь.";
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
                  <p class="verdict-desc">${verdictDescHtml}</p>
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
                <ul style="margin:0;padding-left:18px;font-size:13.5px;line-height:1.62;color:var(--text);">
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
                <p style="margin:0;font-size:13.5px;color:var(--text);">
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
                    <td>ChatGPT + <a href="#03" class="inline-guide-link" data-open-guide="03">готовые промпты из этой базы</a></td>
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
          { day: "ДЕНЬ 1", title: "Оформление без спешки", desc: "Понятное имя с ключом ниши, чистая аватарка, 3-строчная шапка и [[guide:01|5 базовых настроек охвата]]." },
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
                <span class="ui-bar-tag ui-bar-tag--green">Все зеленое</span>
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
              <span>Выполнено шагов прогрева: <strong style="color:var(--text);" id="warmupCountText">${doneCount} из ${days.length}</strong></span>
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
                    <span class="warmup-desc">${formatTextWithRefs(d.desc)}</span>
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
                    <div style="font-weight:800;font-size:15px;color:var(--text);">alexeev.reels</div>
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
            detailHtml: `Раз в неделю тратишь 1 час: находишь 10–15 <a href="#19" class="inline-guide-link" data-open-guide="19">роликов-доноров</a>, которые пробили минимум x5 к норме, и проверяешь каждую тему через <a href="#20" class="inline-guide-link" data-open-guide="20">светофор</a>. Никакого угадывания.`
          },
          {
            step: "БЛОК 02 · В ОБЛАКЕ",
            title: "Сборка в ChatGPT Dot",
            sub: "Сценарий + сцены + озвучка + рендер",
            detailHtml: `С одного телефона запускаешь <a href="#02" class="inline-guide-link" data-open-guide="02">агента Dot</a> с готовым ТЗ и <a href="#10" class="inline-guide-link" data-open-guide="10">анти-робот промптом</a>. Видео рендерится на облачном сервере, не нагружая твой смартфон.`
          },
          {
            step: "БЛОК 03 · ПОРЯДОК",
            title: "Notion + Google Диск",
            sub: "Очередь, файлы и память правок",
            detailHtml: "В таблице Notion виден статус каждого ролика и формат (2D / 3D), а готовые MP4 автоматически падают в папку Google Диска. Агент помнит все твои правки."
          },
          {
            step: "БЛОК 04 · ТРАФИК И ЗАЯВКИ",
            title: "Reels → СТАРТ → Telegram",
            sub: "Единое слово и база гайдов",
            detailHtml: `Зритель пишет СТАРТ в комментариях, алгоритмы получают буст вовлеченности, а человек мгновенно получает доступ к базе гайдов и переходит в твой Telegram (см. <a href="#27" class="inline-guide-link" data-open-guide="27">разбор воронки</a>).`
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
                  <strong style="color:var(--accent-text);">${esc(cur.title)}:</strong> ${cur.detailHtml}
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
                  <p class="step-text">${formatTextWithRefs(s.text)}</p>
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

    const ctaIsDm = guide.ctaKind === "dm";
    const ctaUrl = ctaIsDm
      ? (CONFIG.telegramDmUrl || CONFIG.telegramChannelUrl || "#")
      : (CONFIG.telegramChannelUrl || "#");
    const ctaTitle = guide.ctaTitle || "Живые тесты и разборы — в Telegram";
    const ctaSub = guide.ctaSub || "Реальные цифры запусков, свежие темы x5 и изменения алгоритмов.";
    const ctaBtn = guide.ctaBtn || (ctaIsDm ? "Написать в личку" : "Открыть Telegram");

    const modalCtaHtml = `
      <div class="modal-cta-box">
        <div>
          <p class="modal-cta-title">${esc(ctaTitle)}</p>
          <p class="modal-cta-sub">${esc(ctaSub)}</p>
        </div>
        <a href="${esc(ctaUrl)}" class="btn btn-accent" style="flex-shrink:0;" target="_blank" rel="noopener noreferrer">
          <span>${esc(ctaBtn)}</span>
        </a>
      </div>`;

    modalBody.innerHTML = `
      <div class="guide-hero">
        <div class="modal-cover-banner">
          <img
            src="${getCoverSrc(guide.id)}"
            alt="${esc(guide.cardTitle || guide.title)}"
            class="modal-cover-img"
            width="1280"
            height="720"
            decoding="async"
          >
        </div>
        <h2 class="guide-title" id="modalTitle">${esc(guide.title)}</h2>
        <p class="guide-lead">${formatTextWithRefs(guide.lead)}</p>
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
      e.preventDefault();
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

  /* ========================================================================
     Seasonal Garland & Falling Snow (GPU-lightweight, reduced-motion aware)
     ======================================================================== */
  function initGarland() {
    const strip = document.getElementById("garlandStrip");
    if (!strip) return;

    function render() {
      const w = Math.max(strip.clientWidth || window.innerWidth, 320);
      const segW = w < 640 ? 96 : 118;
      const count = Math.ceil(w / segW);
      const colors = [
        { fill: "#FFD257", glow: "#F59E0B" },
        { fill: "#FF6B5A", glow: "#E54530" },
        { fill: "#34D399", glow: "#16A34A" },
        { fill: "#7DD3FC", glow: "#0284C7" }
      ];

      let wireD = `M 0 6`;
      const bulbs = [];
      let bulbIdx = 0;

      for (let i = 0; i < count; i++) {
        const x0 = i * segW;
        const x1 = x0 + segW;
        const sag = i % 2 === 0 ? 28 : 22;
        wireD += ` Q ${(x0 + x1) / 2} ${sag} ${x1} 6`;

        // Place 3 bulbs along each quadratic Bézier swag
        for (const t of [0.22, 0.5, 0.78]) {
          const mt = 1 - t;
          const bx = mt * mt * x0 + 2 * mt * t * ((x0 + x1) / 2) + t * t * x1;
          const by = mt * mt * 6 + 2 * mt * t * sag + t * t * 6;
          const c = colors[bulbIdx % colors.length];
          const delay = ((bulbIdx * 0.37) % 2.4).toFixed(2);
          const dur = (2.1 + (bulbIdx % 4) * 0.35).toFixed(2);
          bulbs.push(
            `<rect x="${(bx - 2.3).toFixed(1)}" y="${(by - 1).toFixed(1)}" width="4.6" height="5" rx="1" fill="#3B4252"/>` +
            `<g class="garland-bulb" style="animation-delay:${delay}s;animation-duration:${dur}s">` +
            `<circle cx="${bx.toFixed(1)}" cy="${(by + 7.5).toFixed(1)}" r="9" fill="${c.glow}" fill-opacity="0.26"/>` +
            `<ellipse cx="${bx.toFixed(1)}" cy="${(by + 7.5).toFixed(1)}" rx="4" ry="5" fill="${c.fill}"/>` +
            `<ellipse cx="${(bx - 1.2).toFixed(1)}" cy="${(by + 6).toFixed(1)}" rx="1.2" ry="1.8" fill="#FFFFFF" fill-opacity="0.72"/>` +
            `</g>`
          );
          bulbIdx++;
        }
      }

      strip.innerHTML =
        `<svg viewBox="0 0 ${w} 44" width="${w}" height="44" fill="none" xmlns="http://www.w3.org/2000/svg">` +
        `<path d="${wireD}" stroke="#3B4252" stroke-width="1.8" stroke-linecap="round" fill="none"/>` +
        bulbs.join("") +
        `</svg>`;
    }

    render();
    let resizeTimer;
    window.addEventListener("resize", () => {
      clearTimeout(resizeTimer);
      resizeTimer = setTimeout(render, 180);
    });
  }

  function initSnow() {
    const canvas = document.getElementById("snowCanvas");
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const reduceMotion =
      window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    let width = 0;
    let height = 0;
    let flakes = [];
    let puffs = [];
    let simTime = 0;
    let lastTs = 0;
    let lastScrollY = window.scrollY;
    let scrollImpulse = 0;

    // Heightmap snowdrift state per card element (rendered as glued SVG inside each card — 0 scroll lag!)
    const BINS = 28;
    const MAX_DRIFT = 15;
    const MAX_SLOPE = 1.6;
    const SVG_W = 280;
    const SVG_TOP_Y = 20;
    const cardDrifts = new WeakMap();
    let gradCounter = 0;

    function getTrackedCards() {
      return [...document.querySelectorAll(".guide-card, .closing-card")];
    }

    function createCardSnowSvg(el) {
      const existing = el.querySelector(":scope > .card-snow-cap");
      if (existing) return existing;
      gradCounter += 1;
      const gid = `snowGrad${gradCounter}`;
      const fid = `snowShadow${gradCounter}`;
      const svgNS = "http://www.w3.org/2000/svg";
      const svg = document.createElementNS(svgNS, "svg");
      svg.setAttribute("class", "card-snow-cap");
      svg.setAttribute("viewBox", `0 0 ${SVG_W} 28`);
      svg.setAttribute("preserveAspectRatio", "none");
      svg.setAttribute("aria-hidden", "true");
      svg.innerHTML =
        `<defs>` +
        `<linearGradient id="${gid}" x1="0" y1="0" x2="0" y2="1">` +
        `<stop offset="0%" stop-color="#FFFFFF"/>` +
        `<stop offset="65%" stop-color="#F6F9FE"/>` +
        `<stop offset="100%" stop-color="#C8D6E8"/>` +
        `</linearGradient>` +
        `<filter id="${fid}" x="-4%" y="-25%" width="108%" height="180%">` +
        `<feDropShadow dx="0" dy="1.8" stdDeviation="1.8" flood-color="#1A2E55" flood-opacity="0.22"/>` +
        `</filter>` +
        `</defs>` +
        `<path class="snow-cap-fill" fill="url(#${gid})" stroke="rgba(120,145,185,0.26)" stroke-width="0.7" filter="url(#${fid})"/>` +
        `<path class="snow-cap-crest" fill="none" stroke="rgba(255,255,255,0.96)" stroke-width="1.25" stroke-linecap="round"/>`;
      el.appendChild(svg);
      return svg;
    }

    function updateCardSnowSvg(drift) {
      const h = drift.heights;
      const pts = [];
      for (let i = 0; i < BINS; i++) {
        pts.push({
          x: (i / (BINS - 1)) * SVG_W,
          y: SVG_TOP_Y - h[i]
        });
      }

      let crest = `M ${pts[0].x.toFixed(1)} ${pts[0].y.toFixed(1)}`;
      for (let i = 0; i < pts.length - 1; i++) {
        const mx = ((pts[i].x + pts[i + 1].x) * 0.5).toFixed(1);
        const my = ((pts[i].y + pts[i + 1].y) * 0.5).toFixed(1);
        crest += ` Q ${pts[i].x.toFixed(1)} ${pts[i].y.toFixed(1)} ${mx} ${my}`;
      }
      const last = pts[pts.length - 1];
      crest += ` L ${last.x.toFixed(1)} ${last.y.toFixed(1)}`;

      let fill = `M 0 ${(SVG_TOP_Y + 2.4).toFixed(1)} Q 1 ${(SVG_TOP_Y - 1.2).toFixed(1)} ${pts[0].x.toFixed(1)} ${pts[0].y.toFixed(1)}`;
      for (let i = 0; i < pts.length - 1; i++) {
        const mx = ((pts[i].x + pts[i + 1].x) * 0.5).toFixed(1);
        const my = ((pts[i].y + pts[i + 1].y) * 0.5).toFixed(1);
        fill += ` Q ${pts[i].x.toFixed(1)} ${pts[i].y.toFixed(1)} ${mx} ${my}`;
      }
      fill += ` L ${last.x.toFixed(1)} ${last.y.toFixed(1)} Q ${(SVG_W - 1).toFixed(1)} ${(SVG_TOP_Y - 1.2).toFixed(1)} ${SVG_W} ${(SVG_TOP_Y + 2.4).toFixed(1)}`;
      for (let i = pts.length - 1; i >= 0; i -= 2) {
        const lip = 2.1 + Math.sin(i * 1.15) * 1.4 + Math.min(h[i] * 0.24, 2.8);
        fill += ` L ${pts[i].x.toFixed(1)} ${(SVG_TOP_Y + lip).toFixed(1)}`;
      }
      fill += " Z";

      drift.fillPath.setAttribute("d", fill);
      drift.crestPath.setAttribute("d", crest);
      drift.dirty = false;
    }

    function ensureDrift(el) {
      let d = cardDrifts.get(el);
      if (!d) {
        const heights = new Float32Array(BINS);
        const phase = Math.random() * Math.PI * 2;
        const amp = 2.4 + Math.random() * 2.1;
        for (let i = 0; i < BINS; i++) {
          const u = i / (BINS - 1);
          const edgeFade = Math.pow(Math.sin(u * Math.PI), 0.72);
          const mound = 0.52 + 0.48 * Math.sin(u * Math.PI * (1.9 + (phase % 1.3)) + phase);
          const fine = 0.32 * Math.sin(u * Math.PI * 5 + phase * 1.7);
          heights[i] = Math.max(0.4, edgeFade * (4.2 + amp * mound + fine));
        }
        const svg = createCardSnowSvg(el);
        d = {
          heights,
          phase,
          hoverCd: 0,
          dirty: true,
          fillPath: svg.querySelector(".snow-cap-fill"),
          crestPath: svg.querySelector(".snow-cap-crest")
        };
        updateCardSnowSvg(d);
        cardDrifts.set(el, d);
      }
      return d;
    }

    function depositSnow(drift, normX, amount) {
      const heights = drift.heights;
      const center = normX * (BINS - 1);
      const radius = 2.6;
      for (let i = 0; i < BINS; i++) {
        const dist = Math.abs(i - center);
        if (dist <= radius) {
          const falloff = Math.cos((dist / radius) * (Math.PI / 2));
          const u = i / (BINS - 1);
          const edgeCap = Math.pow(Math.sin(u * Math.PI), 0.45);
          heights[i] = Math.min(MAX_DRIFT * edgeCap + 0.6, heights[i] + amount * falloff * falloff);
        }
      }
      drift.dirty = true;
    }

    function relaxDrift(drift) {
      const heights = drift.heights;
      let changed = false;
      for (let i = 0; i < BINS - 1; i++) {
        const diff = heights[i] - heights[i + 1];
        if (diff > MAX_SLOPE) {
          const transfer = (diff - MAX_SLOPE) * 0.35;
          heights[i] -= transfer;
          heights[i + 1] += transfer;
          changed = true;
        } else if (diff < -MAX_SLOPE) {
          const transfer = (-diff - MAX_SLOPE) * 0.35;
          heights[i] += transfer;
          heights[i + 1] -= transfer;
          changed = true;
        }
      }
      if (heights[0] > 2.2) { heights[0] = 2.2; changed = true; }
      if (heights[BINS - 1] > 2.2) { heights[BINS - 1] = 2.2; changed = true; }
      if (changed) drift.dirty = true;
    }

    function spawnPuff(x, y, vxBase, count) {
      for (let i = 0; i < count; i++) {
        const angle = -Math.PI * (0.15 + Math.random() * 0.7);
        const speed = 1.2 + Math.random() * 2.8;
        puffs.push({
          x: x + (Math.random() - 0.5) * 28,
          y: y - Math.random() * 4,
          vx: Math.cos(angle) * speed + vxBase * 0.5,
          vy: Math.sin(angle) * speed - 0.6,
          r: 1.4 + Math.random() * 2.4,
          life: 1,
          decay: 0.018 + Math.random() * 0.02
        });
      }
      if (puffs.length > 140) puffs.splice(0, puffs.length - 140);
    }

    // Hovering a card brushes a light puff of snow off its top ridge
    document.addEventListener("pointerenter", (e) => {
      if (reduceMotion) return;
      const card = e.target.closest && e.target.closest(".guide-card, .closing-card");
      if (!card) return;
      const d = ensureDrift(card);
      const now = performance.now();
      if (now - d.hoverCd < 750) return;
      d.hoverCd = now;

      const r = card.getBoundingClientRect();
      const relX = Math.max(0.1, Math.min(0.9, (e.clientX - r.left) / Math.max(r.width, 1)));
      spawnPuff(r.left + r.width * relX, r.top, (Math.random() - 0.5) * 2.2, 12);

      // Slightly shake off part of the ridge near the cursor
      const center = relX * (BINS - 1);
      for (let i = 0; i < BINS; i++) {
        const dist = Math.abs(i - center);
        if (dist < 4.5) {
          const factor = 0.62 + (dist / 4.5) * 0.3;
          d.heights[i] = Math.max(0.8, d.heights[i] * factor);
        }
      }
      d.dirty = true;
    }, true);

    function makeFlake(randomY) {
      // 3 depth layers: 0 = distant mist, 1 = mid crisp, 2 = foreground expressive star/bokeh
      const roll = Math.random();
      const layer = roll < 0.45 ? 0 : roll < 0.85 ? 1 : 2;
      const r =
        layer === 0
          ? 1.5 + Math.random() * 1.1
          : layer === 1
          ? 2.5 + Math.random() * 1.6
          : 4.1 + Math.random() * 2.0;
      const mass = 0.6 + r * 0.35;
      return {
        x: Math.random() * width,
        y: randomY ? Math.random() * height : -16 - Math.random() * 40,
        prevY: 0,
        r,
        layer,
        mass,
        vx: (Math.random() - 0.5) * 0.6,
        vy: layer === 0 ? 0.55 + Math.random() * 0.4 : layer === 1 ? 1.05 + Math.random() * 0.65 : 1.55 + Math.random() * 0.9,
        baseVy: layer === 0 ? 0.65 : layer === 1 ? 1.3 : 1.95,
        swayPhase: Math.random() * Math.PI * 2,
        swaySpeed: 1.1 + Math.random() * 1.4,
        swayAmp: layer === 0 ? 12 : layer === 1 ? 26 : 42,
        rot: Math.random() * Math.PI * 2,
        rotSpeed: (Math.random() - 0.5) * 1.4,
        isCrystal: layer === 2 || (layer === 1 && Math.random() < 0.28),
        alpha: layer === 0 ? 0.58 + Math.random() * 0.2 : layer === 1 ? 0.8 + Math.random() * 0.16 : 0.9 + Math.random() * 0.1
      };
    }

    function drawCrystal(x, y, r, rot, alpha) {
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(rot);
      ctx.strokeStyle = `rgba(255, 255, 255, ${alpha.toFixed(2)})`;
      ctx.lineWidth = Math.max(1.05, r * 0.24);
      ctx.lineCap = "round";
      ctx.shadowColor = "rgba(85, 112, 155, 0.36)";
      ctx.shadowBlur = 4;

      for (let arm = 0; arm < 3; arm++) {
        ctx.save();
        ctx.rotate((arm * Math.PI) / 3);
        ctx.beginPath();
        ctx.moveTo(-r, 0);
        ctx.lineTo(r, 0);
        // Tiny side branches
        const b = r * 0.52;
        const bl = r * 0.34;
        ctx.moveTo(b, 0);
        ctx.lineTo(b + bl * 0.6, -bl * 0.72);
        ctx.moveTo(b, 0);
        ctx.lineTo(b + bl * 0.6, bl * 0.72);
        ctx.moveTo(-b, 0);
        ctx.lineTo(-b - bl * 0.6, -bl * 0.72);
        ctx.moveTo(-b, 0);
        ctx.lineTo(-b - bl * 0.6, bl * 0.72);
        ctx.stroke();
        ctx.restore();
      }
      ctx.restore();
    }

    function resize() {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = window.innerWidth;
      height = window.innerHeight;
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      const targetCount = width < 640 ? 58 : 118;
      if (flakes.length === 0) {
        flakes = Array.from({ length: targetCount }, () => makeFlake(true));
      } else if (flakes.length < targetCount) {
        while (flakes.length < targetCount) flakes.push(makeFlake(true));
      } else if (flakes.length > targetCount) {
        flakes.length = targetCount;
      }
    }

    function step(ts) {
      if (!lastTs) lastTs = ts;
      const dt = Math.min((ts - lastTs) / 1000, 0.05);
      lastTs = ts;
      simTime += dt;

      // Track scroll velocity gently for natural parallax air draft
      const curScrollY = window.scrollY;
      const dy = curScrollY - lastScrollY;
      lastScrollY = curScrollY;
      scrollImpulse = scrollImpulse * 0.85 + Math.max(-4, Math.min(4, dy * 0.08));

      // Smooth wind gust curve
      const globalWind =
        Math.sin(simTime * 0.31) * 0.65 + Math.sin(simTime * 0.77 + 1.4) * 0.3;

      ctx.clearRect(0, 0, width, height);

      // Measure visible cards once per frame; update glued SVG caps only when dirty
      const visibleCards = [];
      for (const el of getTrackedCards()) {
        const drift = ensureDrift(el);
        const rect = el.getBoundingClientRect();
        if (rect.width < 40 || rect.bottom < -40 || rect.top > height + 40) continue;
        if (!reduceMotion) relaxDrift(drift);
        if (drift.dirty) updateCardSnowSvg(drift);
        visibleCards.push({ el, rect, drift });
      }

      // Update & draw falling snowflakes with real card-edge collision
      const scaleDt = dt * 60;
      for (let i = 0; i < flakes.length; i++) {
        const f = flakes[i];
        f.prevY = f.y;

        if (!reduceMotion) {
          const flutter = Math.sin(simTime * f.swaySpeed + f.swayPhase) * (f.swayAmp / 60);
          const targetVx = globalWind * (0.55 + f.layer * 0.32) + flutter;
          f.vx += (targetVx - f.vx) * Math.min(1, 0.045 * scaleDt);
          f.vy += (f.baseVy - f.vy) * Math.min(1, 0.03 * scaleDt);

          f.x += f.vx * scaleDt;
          f.y += (f.vy - scrollImpulse * (0.18 + f.layer * 0.14)) * scaleDt;
          f.rot += f.rotSpeed * dt;

          // Collide with visible card top ridges (mid & near flakes settle visibly)
          if (f.layer >= 1 && f.vy > 0) {
            let landed = false;
            for (const vc of visibleCards) {
              const r = vc.rect;
              if (f.x > r.left + 12 && f.x < r.right - 12 && r.top > 18) {
                const normX = (f.x - (r.left + 12)) / (r.width - 24);
                const bin = Math.min(BINS - 1, Math.max(0, Math.round(normX * (BINS - 1))));
                const surfaceY = r.top - vc.drift.heights[bin];
                if (f.prevY <= surfaceY + 4 && f.y >= surfaceY) {
                  // Land & accumulate directly into the card's glued SVG snow cap!
                  depositSnow(vc.drift, normX, f.r * 0.36);
                  if (f.layer === 2 && Math.random() < 0.4) {
                    spawnPuff(f.x, surfaceY, f.vx * 0.4, 2);
                  }
                  flakes[i] = makeFlake(false);
                  landed = true;
                  break;
                }
              }
            }
            if (landed) continue;
          }

          if (f.y > height + 20) {
            flakes[i] = makeFlake(false);
            continue;
          }
          if (f.x < -20) f.x = width + 18;
          if (f.x > width + 20) f.x = -18;
        }

        if (f.isCrystal) {
          drawCrystal(f.x, f.y, f.r, f.rot, f.alpha);
        } else {
          ctx.save();
          ctx.beginPath();
          ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2);
          ctx.fillStyle = `rgba(255, 255, 255, ${f.alpha.toFixed(2)})`;
          ctx.shadowColor = "rgba(85, 112, 155, 0.34)";
          ctx.shadowBlur = f.layer === 0 ? 2 : 4;
          ctx.fill();
          ctx.restore();
        }
      }

      // Draw short-lived brushed snow puffs
      for (let i = puffs.length - 1; i >= 0; i--) {
        const p = puffs[i];
        p.vy += 0.14 * scaleDt; // gravity
        p.vx *= 0.97;
        p.x += p.vx * scaleDt;
        p.y += p.vy * scaleDt;
        p.life -= p.decay * scaleDt;
        if (p.life <= 0) {
          puffs.splice(i, 1);
          continue;
        }
        ctx.save();
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r * p.life, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(255, 255, 255, ${(p.life * 0.92).toFixed(2)})`;
        ctx.shadowColor = "rgba(85, 112, 155, 0.28)";
        ctx.shadowBlur = 3;
        ctx.fill();
        ctx.restore();
      }

      if (!reduceMotion) {
        requestAnimationFrame(step);
      }
    }

    resize();
    if (reduceMotion) {
      step(performance.now());
    } else {
      requestAnimationFrame(step);
    }

    let resizeTimer;
    window.addEventListener("resize", () => {
      clearTimeout(resizeTimer);
      resizeTimer = setTimeout(() => {
        resize();
        if (reduceMotion) step(performance.now());
      }, 200);
    });
  }

  initConfigLinks();
  renderCatalog();
  checkHashOpen();
  initGarland();
  initSnow();
})();
