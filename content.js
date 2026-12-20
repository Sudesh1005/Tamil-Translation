(() => {
  if (window.__tamilChatTranslatorLoaded) return;
  window.__tamilChatTranslatorLoaded = true;

  let settings = {
    hoverMode: false,
    selectMode: true,
    showTanglish: false
  };

  chrome.storage.sync.get(settings, (items) => {
    settings = { ...settings, ...items };
  });

  chrome.storage.onChanged.addListener((changes, area) => {
    if (area !== "sync") return;
    if (changes.hoverMode) settings.hoverMode = changes.hoverMode.newValue;
    if (changes.selectMode) settings.selectMode = changes.selectMode.newValue;
    if (changes.showTanglish) settings.showTanglish = changes.showTanglish.newValue;
  });

  // Shadow DOM setup
  const host = document.createElement("div");
  host.id = "tamil-chat-translator-host";
  host.style.cssText =
    "position:fixed;top:0;left:0;width:0;height:0;z-index:2147483647;pointer-events:none;";
  const shadow = host.attachShadow({ mode: "open" });

  shadow.innerHTML = `
    <style>
      * {
        box-sizing: border-box;
        font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
      }
      .tct-card {
        position: fixed;
        display: none;
        width: 310px;
        max-width: calc(100vw - 24px);
        background: #111827;
        color: #f9fafb;
        border: 1px solid #374151;
        border-radius: 12px;
        box-shadow: 0 12px 32px rgba(0, 0, 0, 0.35);
        padding: 12px 14px;
        pointer-events: auto;
        font-size: 13px;
        line-height: 1.45;
        animation: tctFadeIn 0.14s ease-out;
      }
      @keyframes tctFadeIn {
        from { opacity: 0; transform: translateY(4px); }
        to { opacity: 1; transform: translateY(0); }
      }
      .tct-header {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 6px;
        margin-bottom: 8px;
      }
      .tct-mode-switch {
        display: flex;
        gap: 4px;
      }
      .tct-pill {
        font-size: 10.5px;
        font-weight: 600;
        color: #9ca3af;
        background: #1f2937;
        border: 1px solid #374151;
        padding: 2px 7px;
        border-radius: 999px;
        cursor: pointer;
      }
      .tct-pill.active {
        color: #34d399;
        background: rgba(16, 185, 129, 0.14);
        border-color: #10b981;
      }
      .tct-close {
        background: transparent;
        border: none;
        color: #9ca3af;
        cursor: pointer;
        font-size: 15px;
        line-height: 1;
        padding: 2px 4px;
        border-radius: 4px;
      }
      .tct-close:hover {
        color: #f9fafb;
        background: #1f2937;
      }
      .tct-tamil {
        font-size: 14px;
        font-weight: 500;
        color: #ffffff;
        margin-bottom: 6px;
        word-break: break-word;
      }
      .tct-tanglish-wrap {
        background: #1f2937;
        border-radius: 8px;
        padding: 6px 9px;
        margin-bottom: 10px;
      }
      .tct-tanglish-label {
        font-size: 10px;
        text-transform: uppercase;
        letter-spacing: 0.05em;
        color: #9ca3af;
        margin-bottom: 2px;
      }
      .tct-tanglish {
        font-size: 12.5px;
        color: #a7f3d0;
        word-break: break-word;
      }
      .tct-status {
        color: #9ca3af;
        font-size: 12.5px;
        padding: 4px 0;
      }
      .tct-error {
        color: #fca5a5;
        font-size: 12.5px;
      }
      .tct-actions {
        display: flex;
        gap: 6px;
        flex-wrap: wrap;
      }
      .tct-btn {
        background: #1f2937;
        border: 1px solid #374151;
        color: #e5e7eb;
        border-radius: 7px;
        padding: 4px 9px;
        font-size: 11.5px;
        cursor: pointer;
        display: inline-flex;
        align-items: center;
        gap: 4px;
        transition: background 0.12s;
      }
      .tct-btn:hover {
        background: #374151;
      }
      .tct-trigger {
        position: fixed;
        display: none;
        width: 28px;
        height: 28px;
        border-radius: 8px;
        background: linear-gradient(135deg, #10b981, #059669);
        color: #ffffff;
        border: 1px solid rgba(255, 255, 255, 0.25);
        box-shadow: 0 4px 12px rgba(0, 0, 0, 0.35);
        font-size: 14px;
        font-weight: 700;
        cursor: pointer;
        align-items: center;
        justify-content: center;
        pointer-events: auto;
        padding: 0;
        line-height: 1;
        animation: tctFadeIn 0.12s ease-out;
      }
      .tct-trigger:hover {
        transform: scale(1.08);
      }
      .tct-composer {
        display: none;
        position: relative;
        margin-bottom: 10px;
      }
      .tct-input {
        width: 100%;
        min-height: 54px;
        max-height: 120px;
        background: #1f2937;
        border: 1px solid #374151;
        border-radius: 8px;
        color: #f9fafb;
        padding: 7px 9px;
        font-size: 12.5px;
        line-height: 1.4;
        resize: vertical;
        outline: none;
      }
      .tct-input:focus {
        border-color: #10b981;
      }
      .tct-sug-list {
        display: none;
        position: absolute;
        left: 0;
        right: 0;
        top: calc(100% + 4px);
        background: #0f172a;
        border: 1px solid #374151;
        border-radius: 8px;
        box-shadow: 0 10px 24px rgba(0, 0, 0, 0.45);
        z-index: 10;
        overflow: hidden;
      }
      .tct-sug-item {
        display: flex;
        align-items: center;
        justify-content: space-between;
        padding: 6px 9px;
        font-size: 12.5px;
        color: #e5e7eb;
        cursor: pointer;
      }
      .tct-sug-item:hover,
      .tct-sug-item.active {
        background: rgba(16, 185, 129, 0.18);
        color: #ffffff;
      }
      .tct-sug-num {
        color: #9ca3af;
        font-size: 11px;
        margin-right: 6px;
      }
      .tct-sug-hint {
        font-size: 10px;
        color: #34d399;
        background: rgba(16, 185, 129, 0.14);
        padding: 1px 5px;
        border-radius: 4px;
      }
    </style>
    <button class="tct-trigger" id="tct-trigger" title="Translate to Tamil / Tanglish" aria-label="Translate to Tamil">
      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
        <path d="M5 8l6 6"/>
        <path d="M4 14l6-6 2-3"/>
        <path d="M2 5h12"/>
        <path d="M7 2h1"/>
        <path d="M22 22l-5-10-5 10"/>
        <path d="M14 18h6"/>
      </svg>
    </button>
    <div class="tct-card" id="tct-card">
      <div class="tct-header">
        <div class="tct-mode-switch">
          <button class="tct-pill active" id="tct-mode-en-ta" title="English to Tamil">En → Ta</button>
          <button class="tct-pill" id="tct-mode-ta-en" title="Tanglish / Tamil to English">Tanglish → En</button>
          <button class="tct-pill" id="tct-toggle-type" title="Type & Auto-Suggest (Alt+T)">✏️ Type</button>
        </div>
        <button class="tct-close" id="tct-close" title="Close">✕</button>
      </div>
      <div class="tct-composer" id="tct-composer">
        <textarea class="tct-input" id="tct-input" placeholder="Type Tanglish or English..."></textarea>
        <div class="tct-sug-list" id="tct-sug-list"></div>
      </div>
      <div id="tct-body"></div>
    </div>
  `;

  document.documentElement.appendChild(host);

  const card = shadow.getElementById("tct-card");
  const bodyEl = shadow.getElementById("tct-body");
  const closeBtn = shadow.getElementById("tct-close");
  const triggerBtn = shadow.getElementById("tct-trigger");
  const modeEnTaBtn = shadow.getElementById("tct-mode-en-ta");
  const modeTaEnBtn = shadow.getElementById("tct-mode-ta-en");
  const toggleTypeBtn = shadow.getElementById("tct-toggle-type");
  const composerEl = shadow.getElementById("tct-composer");
  const inputEl = shadow.getElementById("tct-input");
  const sugListEl = shadow.getElementById("tct-sug-list");

  let activeText = "";
  let activeCoords = { x: 0, y: 0 };
  let activeDirection = "en-ta";
  let pendingSelection = null;
  let hoverTimer = null;
  let lastHoveredEl = null;
  let isComposerOpen = false;
  let currentSuggestions = [];
  let activeSugIndex = 0;
  let sugTimer = null;
  let liveTranslateTimer = null;

  function updateModePills(direction) {
    activeDirection = direction;
    modeEnTaBtn.classList.toggle("active", direction === "en-ta");
    modeTaEnBtn.classList.toggle("active", direction === "ta-en");
    inputEl.placeholder =
      direction === "ta-en"
        ? "Type Tanglish... e.g. ellarum, naan office..."
        : "Type English... e.g. salary, meeting...";
  }

  function setComposerOpen(open) {
    isComposerOpen = open;
    composerEl.style.display = open ? "block" : "none";
    toggleTypeBtn.classList.toggle("active", open);
    if (!open) {
      hideSuggestions();
    } else {
      if (activeText && !inputEl.value.trim()) {
        inputEl.value = activeText;
      }
      setTimeout(() => inputEl.focus(), 20);
    }
  }

  function hideSuggestions() {
    sugListEl.style.display = "none";
    sugListEl.innerHTML = "";
    currentSuggestions = [];
    activeSugIndex = 0;
  }

  function getCurrentWordSpan() {
    const val = inputEl.value;
    const caret = inputEl.selectionStart ?? val.length;
    const left = val.slice(0, caret);
    const match = left.match(/([A-Za-z]+)$/);
    if (!match) return null;
    return {
      word: match[1],
      start: caret - match[1].length,
      end: caret
    };
  }

  function applySuggestion(index) {
    const item = currentSuggestions[index];
    const span = getCurrentWordSpan();
    if (!item || !span) {
      hideSuggestions();
      return;
    }
    const val = inputEl.value;
    const before = val.slice(0, span.start);
    const after = val.slice(span.end);
    const needsSpace = after.startsWith(" ") ? "" : " ";
    inputEl.value = before + item.value + needsSpace + after;
    const newPos = before.length + item.value.length + needsSpace.length;
    inputEl.setSelectionRange(newPos, newPos);
    hideSuggestions();
    triggerLiveTranslation();
  }

  function renderSuggestions(items) {
    if (!items || items.length === 0) {
      hideSuggestions();
      return;
    }
    currentSuggestions = items;
    activeSugIndex = 0;
    sugListEl.innerHTML = items
      .map(
        (item, i) => `
          <div class="tct-sug-item ${i === 0 ? "active" : ""}" data-idx="${i}">
            <span><span class="tct-sug-num">${i + 1}.</span>${escapeHtml(item.label)}</span>
            <span class="tct-sug-hint">${escapeHtml(item.hint)}</span>
          </div>
        `
      )
      .join("");
    sugListEl.style.display = "block";

    sugListEl.querySelectorAll(".tct-sug-item").forEach((el) => {
      el.addEventListener("mousedown", (e) => {
        e.preventDefault();
        e.stopPropagation();
        const idx = Number(el.dataset.idx);
        applySuggestion(idx);
      });
    });
  }

  function triggerLiveTranslation() {
    clearTimeout(liveTranslateTimer);
    const text = inputEl.value.trim();
    if (text.length < 2) {
      bodyEl.innerHTML = `<div class="tct-status">Type to translate...</div>`;
      return;
    }
    liveTranslateTimer = setTimeout(() => {
      showTranslation(text, activeCoords.x, activeCoords.y, activeDirection);
    }, 320);
  }

  inputEl.addEventListener("input", () => {
    triggerLiveTranslation();

    clearTimeout(sugTimer);
    const span = getCurrentWordSpan();
    if (!span || span.word.length < 1 || !chrome.runtime?.id) {
      hideSuggestions();
      return;
    }
    const mode = activeDirection === "ta-en" ? "tanglish" : "english";
    sugTimer = setTimeout(() => {
      try {
        chrome.runtime.sendMessage(
          { type: "GET_SUGGESTIONS", word: span.word, mode },
          (res) => {
            if (chrome.runtime.lastError || !res?.ok) {
              hideSuggestions();
              return;
            }
            const latest = getCurrentWordSpan();
            if (!latest || latest.word.toLowerCase() !== span.word.toLowerCase()) return;
            renderSuggestions(res.data);
          }
        );
      } catch {
        hideSuggestions();
      }
    }, 140);
  });

  inputEl.addEventListener("keydown", (e) => {
    if (sugListEl.style.display === "block" && currentSuggestions.length > 0) {
      if (e.key === "ArrowDown") {
        e.preventDefault();
        activeSugIndex = (activeSugIndex + 1) % currentSuggestions.length;
        sugListEl.querySelectorAll(".tct-sug-item").forEach((el, i) => {
          el.classList.toggle("active", i === activeSugIndex);
        });
        return;
      }
      if (e.key === "ArrowUp") {
        e.preventDefault();
        activeSugIndex =
          (activeSugIndex - 1 + currentSuggestions.length) % currentSuggestions.length;
        sugListEl.querySelectorAll(".tct-sug-item").forEach((el, i) => {
          el.classList.toggle("active", i === activeSugIndex);
        });
        return;
      }
      if (e.key === "Enter" || e.key === "Tab") {
        e.preventDefault();
        applySuggestion(activeSugIndex);
        return;
      }
      if (/^[1-7]$/.test(e.key) && Number(e.key) <= currentSuggestions.length) {
        e.preventDefault();
        applySuggestion(Number(e.key) - 1);
        return;
      }
      if (e.key === "Escape") {
        e.stopPropagation();
        hideSuggestions();
        return;
      }
    }
  });

  toggleTypeBtn.addEventListener("click", (e) => {
    e.stopPropagation();
    setComposerOpen(!isComposerOpen);
  });

  modeEnTaBtn.addEventListener("click", (e) => {
    e.stopPropagation();
    if (activeDirection === "en-ta") return;
    updateModePills("en-ta");
    hideSuggestions();
    const text = isComposerOpen ? inputEl.value.trim() : activeText;
    if (text && text.length >= 2) {
      showTranslation(text, activeCoords.x, activeCoords.y, "en-ta");
    }
  });

  modeTaEnBtn.addEventListener("click", (e) => {
    e.stopPropagation();
    if (activeDirection === "ta-en") return;
    updateModePills("ta-en");
    hideSuggestions();
    const text = isComposerOpen ? inputEl.value.trim() : activeText;
    if (text && text.length >= 2) {
      showTranslation(text, activeCoords.x, activeCoords.y, "ta-en");
    }
  });

  function hideTrigger() {
    triggerBtn.style.display = "none";
    pendingSelection = null;
  }

  function hideCard() {
    card.style.display = "none";
    activeText = "";
    setComposerOpen(false);
    inputEl.value = "";
    window.speechSynthesis?.cancel();
  }

  function showTrigger(text, x, y, direction = "en-ta") {
    const cleaned = text.trim();
    if (!cleaned || cleaned.length < 2 || cleaned.length > 800) return;

    pendingSelection = { text: cleaned, x, y, direction };
    const pad = 8;
    const left = Math.min(Math.max(pad, x), window.innerWidth - 36);
    const top = Math.min(Math.max(pad, y + 8), window.innerHeight - 36);
    triggerBtn.style.left = `${left}px`;
    triggerBtn.style.top = `${top}px`;
    triggerBtn.style.display = "flex";
  }

  triggerBtn.addEventListener("click", (e) => {
    e.stopPropagation();
    if (!pendingSelection) return;
    const { text, x, y, direction } = pendingSelection;
    hideTrigger();
    showTranslation(text, x, y, direction);
  });

  closeBtn.addEventListener("click", (e) => {
    e.stopPropagation();
    hideCard();
  });

  function positionCard(x, y) {
    card.style.display = "block";
    const cardWidth = 310;
    const cardHeight = card.offsetHeight || 150;
    const pad = 12;

    let left = x;
    let top = y + 14;

    if (left + cardWidth + pad > window.innerWidth) {
      left = window.innerWidth - cardWidth - pad;
    }
    if (left < pad) left = pad;

    if (top + cardHeight + pad > window.innerHeight) {
      top = Math.max(pad, y - cardHeight - 14);
    }

    card.style.left = `${left}px`;
    card.style.top = `${top}px`;
  }

  function escapeHtml(str) {
    return str
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function isMostlyTamil(text) {
    const tamilChars = (text.match(/[\u0B80-\u0BFF]/g) || []).length;
    const latinChars = (text.match(/[A-Za-z]/g) || []).length;
    return tamilChars > latinChars;
  }

  const TANGLISH_MARKERS = new Set([
    "naan", "nan", "na", "nee", "neenga", "nenga", "avanga", "avunga", "ivanga", "ivunga",
    "namma", "unga", "enga", "epdi", "eppadi", "ipdi", "ippadi", "apdi", "appadi",
    "enna", "yenna", "ethu", "edhu", "eppo", "eppothu", "yaar", "yaaru",
    "innum", "appram", "apram", "apparam", "thaan", "than", "dhaan", "dhan",
    "maththa", "matha", "ella", "ellam", "ellarum", "ellaarum", "nalla", "nallaa",
    "romba", "konjam", "kooda", "kuda", "illa", "illai", "aama", "aamaa",
    "irukku", "iruku", "irukken", "iruken", "irukkeenga", "irukeenga", "irukka", "iruka", "irundhu",
    "pannu", "panna", "panni", "pannala", "panren", "panrom", "panreenga", "pannunga", "pannitten", "pannikittu", "pannuvanga", "pannalaam",
    "sollu", "solla", "solren", "sollunga", "podu", "poda", "poren", "porom", "poreenga", "poyikittu",
    "vaanga", "vanga", "vaa", "varen", "varom", "mudiyum", "mudiyala", "mudichcha",
    "mudichu", "mudinjiduchu", "aagiduchu", "aagum", "aagurangalo", "aachu",
    "theriyum", "theriyala", "puriyum", "puriyala", "puriyuthaa",
    "venum", "vendam", "kidaikkum", "kidaikala", "kedaikkumaa", "poittu", "poitu", "vandhu", "vanthu",
    "kudutha", "kudu", "kudunga", "anuppunga", "eduthu", "paarunga", "paaru", "paakka",
    "ketta", "kelunga", "solli", "sonna", "sonnen", "pesinen", "padichu", "saptingala", "saapten",
    "innaiku", "innaikki", "nalaiku", "nalaikki", "nethu", "ippo", "ippove", "appo",
    "munnadi", "pinnadi", "kitta", "pakkathula", "mela", "keela", "ulla", "veliya",
    "koodave", "mattum", "aana", "aanaa", "athu", "adhu", "ithu", "idhu", "athaan", "ithaan",
    "athukku", "ithukku", "enakku", "unakku", "ungalukku", "avangalukku", "namakku",
    "enaku", "unaku", "seri", "sari", "machan", "macha", "mapla", "nanba", "thala", "nga", "ah",
    "pathi", "vera", "veetla", "mani", "pechchu", "vaarthai", "semma", "mokka", "kalakkal"
  ]);

  function detectDirection(text) {
    if (isMostlyTamil(text)) return "ta-en";
    const words = text.toLowerCase().match(/[a-z]+/g) || [];
    for (const w of words) {
      if (
        TANGLISH_MARKERS.has(w) ||
        /(unga|alaam|ikittu|itten|duchu|kumaa|ngala)$/.test(w)
      ) {
        return "ta-en";
      }
    }
    return "en-ta";
  }

  function showTranslation(text, x, y, direction = "en-ta") {
    const cleaned = text.trim();
    if (!cleaned || cleaned.length < 2 || cleaned.length > 800) return;

    activeText = cleaned;
    activeCoords = { x, y };
    updateModePills(direction);

    if (!chrome.runtime?.id) {
      bodyEl.innerHTML = `<div class="tct-error">Extension updated — please refresh this page.</div>`;
      positionCard(x, y);
      return;
    }

    bodyEl.innerHTML = `<div class="tct-status">Translating...</div>`;
    positionCard(x, y);

    const payload =
      direction === "ta-en"
        ? { type: "TRANSLATE_REPLY_TO_EN", text: cleaned, inputMode: "auto" }
        : { type: "TRANSLATE_EN_TO_TA", text: cleaned };

    try {
      chrome.runtime.sendMessage(payload, (response) => {
        if (activeText !== cleaned || activeDirection !== direction) return;
        if (chrome.runtime.lastError || !response || !response.ok) {
          const msg =
            response?.error || chrome.runtime.lastError?.message || "Translation failed";
          bodyEl.innerHTML = `<div class="tct-error">${escapeHtml(msg)}</div>`;
          positionCard(x, y);
          return;
        }

        if (direction === "ta-en") {
          const { tamilPreview, english } = response.data;
          const tamilBlock = tamilPreview
            ? `
              <div class="tct-tanglish-wrap">
                <div class="tct-tanglish-label">Tamil</div>
                <div class="tct-tanglish">${escapeHtml(tamilPreview)}</div>
              </div>
            `
            : "";

          bodyEl.innerHTML = `
            <div class="tct-tamil">${escapeHtml(english)}</div>
            ${tamilBlock}
            <div class="tct-actions">
              <button class="tct-btn" id="tct-copy-english">📋 Copy English</button>
              <button class="tct-btn" id="tct-listen-en">🔊 Listen</button>
              ${tamilPreview ? `<button class="tct-btn" id="tct-copy-tamil">📋 Copy Tamil</button>` : ""}
            </div>
          `;

          positionCard(x, y);

          const copyEnBtn = shadow.getElementById("tct-copy-english");
          copyEnBtn?.addEventListener("click", async () => {
            await navigator.clipboard.writeText(english);
            copyEnBtn.textContent = "✓ Copied";
            setTimeout(() => (copyEnBtn.textContent = "📋 Copy English"), 1300);
          });

          shadow.getElementById("tct-listen-en")?.addEventListener("click", () => {
            if (!window.speechSynthesis) return;
            window.speechSynthesis.cancel();
            const utter = new SpeechSynthesisUtterance(english);
            utter.lang = "en-US";
            window.speechSynthesis.speak(utter);
          });

          const copyTamilBtn = shadow.getElementById("tct-copy-tamil");
          copyTamilBtn?.addEventListener("click", async () => {
            await navigator.clipboard.writeText(tamilPreview);
            copyTamilBtn.textContent = "✓ Copied";
            setTimeout(() => (copyTamilBtn.textContent = "📋 Copy Tamil"), 1300);
          });
          return;
        }

        const { tamil, tanglish } = response.data;
        const tanglishBlock = settings.showTanglish
          ? `
            <div class="tct-tanglish-wrap">
              <div class="tct-tanglish-label">Tanglish</div>
              <div class="tct-tanglish">${escapeHtml(tanglish)}</div>
            </div>
          `
          : "";

        const copyTanglishBtn = settings.showTanglish
          ? `<button class="tct-btn" id="tct-copy-tanglish">📋 Copy Tanglish</button>`
          : "";

        bodyEl.innerHTML = `
          <div class="tct-tamil">${escapeHtml(tamil)}</div>
          ${tanglishBlock}
          <div class="tct-actions">
            <button class="tct-btn" id="tct-listen">🔊 Listen</button>
            <button class="tct-btn" id="tct-copy-tamil">📋 Copy Tamil</button>
            ${copyTanglishBtn}
          </div>
        `;

        positionCard(x, y);

        shadow.getElementById("tct-listen")?.addEventListener("click", () => {
          if (!window.speechSynthesis) return;
          window.speechSynthesis.cancel();
          const utter = new SpeechSynthesisUtterance(tamil);
          utter.lang = "ta-IN";
          window.speechSynthesis.speak(utter);
        });

        const copyTamilBtn = shadow.getElementById("tct-copy-tamil");
        copyTamilBtn?.addEventListener("click", async () => {
          await navigator.clipboard.writeText(tamil);
          copyTamilBtn.textContent = "✓ Copied";
          setTimeout(() => (copyTamilBtn.textContent = "📋 Copy Tamil"), 1300);
        });

        const copyTanBtn = shadow.getElementById("tct-copy-tanglish");
        copyTanBtn?.addEventListener("click", async () => {
          await navigator.clipboard.writeText(tanglish);
          copyTanBtn.textContent = "✓ Copied";
          setTimeout(() => (copyTanBtn.textContent = "📋 Copy Tanglish"), 1300);
        });
      });
    } catch {
      bodyEl.innerHTML = `<div class="tct-error">Extension updated — please refresh this page.</div>`;
      positionCard(x, y);
    }
  }

  // Select-to-Translate
  document.addEventListener("mouseup", (e) => {
    if (!settings.selectMode) return;
    if (e.composedPath().includes(host)) return;

    setTimeout(() => {
      const sel = window.getSelection();
      let selectedText = sel ? sel.toString().trim() : "";

      if (!selectedText && (e.target.tagName === "INPUT" || e.target.tagName === "TEXTAREA")) {
        const start = e.target.selectionStart;
        const end = e.target.selectionEnd;
        if (typeof start === "number" && typeof end === "number" && end > start) {
          selectedText = e.target.value.slice(start, end).trim();
        }
      }

      if (!selectedText || selectedText.length < 2) return;

      let x = e.clientX;
      let y = e.clientY;
      try {
        if (sel && sel.rangeCount > 0) {
          const rect = sel.getRangeAt(0).getBoundingClientRect();
          if (rect && rect.width > 0) {
            x = rect.left;
            y = rect.bottom;
          }
        }
      } catch {
        // fallback to mouse coordinates
      }

      const direction = detectDirection(selectedText);

      showTrigger(selectedText, x, y, direction);
    }, 10);
  });

  // Hover-to-Translate
  function findHoverTextElement(target) {
    if (!target || target === document.body || target === document.documentElement) {
      return null;
    }
    const skipTags = new Set([
      "INPUT",
      "TEXTAREA",
      "SELECT",
      "BUTTON",
      "SCRIPT",
      "STYLE",
      "SVG",
      "IMG",
      "VIDEO",
      "AUDIO"
    ]);
    let el = target;
    for (let depth = 0; depth < 4 && el; depth++) {
      if (skipTags.has(el.tagName) || el.isContentEditable) return null;
      const text = (el.innerText || "").trim();
      if (text.length >= 2 && text.length <= 500 && /[A-Za-z]{2,}/.test(text)) {
        return { el, text };
      }
      el = el.parentElement;
    }
    return null;
  }

  document.addEventListener("mousemove", (e) => {
    if (!settings.hoverMode) return;
    if (e.composedPath().includes(host)) return;

    clearTimeout(hoverTimer);
    const hit = findHoverTextElement(e.target);
    if (!hit) return;

    hoverTimer = setTimeout(() => {
      if (card.style.display === "block" && activeText === hit.text && lastHoveredEl === hit.el) {
        return;
      }
      lastHoveredEl = hit.el;
      const rect = hit.el.getBoundingClientRect();
      showTranslation(hit.text, e.clientX, rect.bottom || e.clientY, detectDirection(hit.text));
    }, 420);
  });

  // Close on outside click or Escape
  document.addEventListener("mousedown", (e) => {
    if (e.composedPath().includes(host)) return;
    if (card.style.display === "block") {
      hideCard();
    }
    if (triggerBtn.style.display === "flex") {
      hideTrigger();
    }
  });

  document.addEventListener("keydown", (e) => {
    if (e.altKey && e.key.toLowerCase() === "t") {
      e.preventDefault();
      hideTrigger();
      activeCoords = { x: Math.max(20, window.innerWidth / 2 - 155), y: 80 };
      updateModePills("ta-en");
      setComposerOpen(true);
      bodyEl.innerHTML = `<div class="tct-status">Type Tanglish or English above...</div>`;
      positionCard(activeCoords.x, activeCoords.y);
      return;
    }
    if (e.key === "Escape") {
      if (card.style.display === "block") hideCard();
      if (triggerBtn.style.display === "flex") hideTrigger();
    }
  });

  // Context Menu message
  chrome.runtime.onMessage.addListener((msg) => {
    if (msg.type === "SHOW_CONTEXT_TRANSLATION" && msg.text) {
      showTranslation(msg.text, window.innerWidth / 2 - 155, 80);
    }
  });
})();
