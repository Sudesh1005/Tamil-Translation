const toggleSelect = document.getElementById("toggle-select");
const toggleHover = document.getElementById("toggle-hover");
const toggleTanglish = document.getElementById("toggle-tanglish");

const pills = document.querySelectorAll(".pill");
const replyInput = document.getElementById("reply-input");
const sugListEl = document.getElementById("sug-list");
const translateBtn = document.getElementById("translate-btn");
const clearBtn = document.getElementById("clear-btn");
const errorMsg = document.getElementById("error-msg");
const resultBox = document.getElementById("result-box");
const tamilPreviewWrap = document.getElementById("tamil-preview-wrap");
const tamilPreviewEl = document.getElementById("tamil-preview");
const outputLabelEl = document.getElementById("output-label");
const englishOutputEl = document.getElementById("english-output");
const copyEnglishBtn = document.getElementById("copy-english-btn");

let inputMode = "tanglish"; // "tanglish" | "english"
let currentSuggestions = [];
let activeSugIndex = 0;
let sugTimer = null;
let liveTimer = null;

// Load saved settings
chrome.storage.sync.get(
  { hoverMode: false, selectMode: true, showTanglish: false },
  (items) => {
    toggleSelect.checked = Boolean(items.selectMode);
    toggleHover.checked = Boolean(items.hoverMode);
    toggleTanglish.checked = Boolean(items.showTanglish);
  }
);

toggleSelect.addEventListener("change", () => {
  chrome.storage.sync.set({ selectMode: toggleSelect.checked });
});

toggleHover.addEventListener("change", () => {
  chrome.storage.sync.set({ hoverMode: toggleHover.checked });
});

toggleTanglish.addEventListener("change", () => {
  chrome.storage.sync.set({ showTanglish: toggleTanglish.checked });
});

function hideSuggestions() {
  sugListEl.style.display = "none";
  sugListEl.innerHTML = "";
  currentSuggestions = [];
  activeSugIndex = 0;
}

function getCurrentWordSpan() {
  const val = replyInput.value;
  const caret = replyInput.selectionStart ?? val.length;
  const left = val.slice(0, caret);
  const match = left.match(/([A-Za-z]+)$/);
  if (!match) return null;
  return {
    word: match[1],
    start: caret - match[1].length,
    end: caret
  };
}

function escapeHtml(str) {
  return str
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function applySuggestion(index) {
  const item = currentSuggestions[index];
  const span = getCurrentWordSpan();
  if (!item || !span) {
    hideSuggestions();
    return;
  }
  const val = replyInput.value;
  const before = val.slice(0, span.start);
  const after = val.slice(span.end);
  const needsSpace = after.startsWith(" ") ? "" : " ";
  replyInput.value = before + item.value + needsSpace + after;
  const newPos = before.length + item.value.length + needsSpace.length;
  replyInput.setSelectionRange(newPos, newPos);
  hideSuggestions();
  scheduleLiveTranslation();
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
        <div class="sug-item ${i === 0 ? "active" : ""}" data-idx="${i}">
          <span><span class="sug-num">${i + 1}.</span>${escapeHtml(item.label)}</span>
          <span class="sug-hint">${escapeHtml(item.hint)}</span>
        </div>
      `
    )
    .join("");
  sugListEl.style.display = "block";

  sugListEl.querySelectorAll(".sug-item").forEach((el) => {
    el.addEventListener("mousedown", (e) => {
      e.preventDefault();
      applySuggestion(Number(el.dataset.idx));
    });
  });
}

pills.forEach((pill) => {
  pill.addEventListener("click", () => {
    pills.forEach((p) => p.classList.remove("active"));
    pill.classList.add("active");
    inputMode = pill.dataset.mode || "tanglish";
    hideSuggestions();
    replyInput.placeholder =
      inputMode === "tanglish"
        ? 'Type Tanglish... e.g. "ellarum epdi irukeenga"'
        : 'Type English... e.g. "I am in a meeting now"';
    if (replyInput.value.trim().length >= 2) {
      runTranslation();
    }
  });
});

function runTranslation() {
  const text = replyInput.value.trim();
  if (!text) return;

  errorMsg.style.display = "none";
  translateBtn.textContent = "Translating...";
  translateBtn.disabled = true;

  const msg =
    inputMode === "english"
      ? { type: "TRANSLATE_EN_TO_TA", text }
      : { type: "TRANSLATE_REPLY_TO_EN", text, inputMode: "auto" };

  chrome.runtime.sendMessage(msg, (response) => {
    translateBtn.textContent = "Translate";
    translateBtn.disabled = false;

    if (chrome.runtime.lastError || !response || !response.ok) {
      resultBox.style.display = "none";
      errorMsg.textContent =
        response?.error || chrome.runtime.lastError?.message || "Translation failed";
      errorMsg.style.display = "block";
      return;
    }

    if (inputMode === "english") {
      tamilPreviewWrap.style.display = "none";
      outputLabelEl.textContent = "Tamil";
      englishOutputEl.textContent = response.data.tamil;
    } else {
      const { tamilPreview, english, detectedMode } = response.data;
      if (detectedMode === "tanglish" && tamilPreview) {
        tamilPreviewWrap.style.display = "block";
        tamilPreviewEl.textContent = tamilPreview;
      } else {
        tamilPreviewWrap.style.display = "none";
      }
      outputLabelEl.textContent = "English Reply";
      englishOutputEl.textContent = english;
    }

    resultBox.style.display = "block";
  });
}

function scheduleLiveTranslation() {
  clearTimeout(liveTimer);
  const text = replyInput.value.trim();
  if (text.length < 2) {
    resultBox.style.display = "none";
    return;
  }
  liveTimer = setTimeout(runTranslation, 340);
}

replyInput.addEventListener("input", () => {
  scheduleLiveTranslation();

  clearTimeout(sugTimer);
  const span = getCurrentWordSpan();
  if (!span || span.word.length < 1) {
    hideSuggestions();
    return;
  }

  sugTimer = setTimeout(() => {
    chrome.runtime.sendMessage(
      { type: "GET_SUGGESTIONS", word: span.word, mode: inputMode },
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
  }, 140);
});

replyInput.addEventListener("keydown", (e) => {
  if (sugListEl.style.display === "block" && currentSuggestions.length > 0) {
    if (e.key === "ArrowDown") {
      e.preventDefault();
      activeSugIndex = (activeSugIndex + 1) % currentSuggestions.length;
      sugListEl.querySelectorAll(".sug-item").forEach((el, i) => {
        el.classList.toggle("active", i === activeSugIndex);
      });
      return;
    }
    if (e.key === "ArrowUp") {
      e.preventDefault();
      activeSugIndex =
        (activeSugIndex - 1 + currentSuggestions.length) % currentSuggestions.length;
      sugListEl.querySelectorAll(".sug-item").forEach((el, i) => {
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
      hideSuggestions();
      return;
    }
  }

  if (e.key === "Enter" && (e.ctrlKey || e.metaKey)) {
    runTranslation();
  }
});

translateBtn.addEventListener("click", runTranslation);

clearBtn.addEventListener("click", () => {
  replyInput.value = "";
  hideSuggestions();
  resultBox.style.display = "none";
  errorMsg.style.display = "none";
  replyInput.focus();
});

copyEnglishBtn.addEventListener("click", async () => {
  const text = englishOutputEl.textContent;
  if (!text) return;
  await navigator.clipboard.writeText(text);
  copyEnglishBtn.textContent = "✓ Copied!";
  setTimeout(() => {
    copyEnglishBtn.textContent = "📋 Copy Translation";
  }, 1400);
});
