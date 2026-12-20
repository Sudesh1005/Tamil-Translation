const MAX_CACHE_SIZE = 300;
const translationCache = new Map();
const suggestionCache = new Map();
const englishDictCache = new Map();
const spellCorrectionCache = new Map();

const COMMON_ENGLISH_WORDS = new Set([
  "is", "am", "are", "was", "were", "be", "do", "did", "has", "have", "had",
  "in", "on", "at", "to", "for", "of", "by", "from", "with", "and", "or", "but",
  "the", "not", "my", "your", "our", "we", "you", "they", "it", "can", "will",
  "so", "if", "as",
  "hi", "hello", "hey", "ok", "okay", "yes", "no", "please", "pls", "plz",
  "thanks", "thank", "sorry", "welcome", "bye", "good", "bad", "nice", "super",
  "fine", "well", "great", "best", "happy", "sad", "busy", "free", "ready",
  "done", "late", "early", "today", "tomorrow", "yesterday", "morning",
  "afternoon", "evening", "night", "now", "later", "soon", "already", "still",
  "time", "date", "day", "week", "month", "year", "hour", "minute", "minutes",
  "people", "person", "team", "group", "friend", "friends", "family", "brother",
  "sister", "bro", "sis", "sir", "madam", "boss", "manager", "client", "student",
  "students", "teacher", "staff", "hr", "candidate", "candidates",
  "office", "work", "working", "job", "company", "project", "meeting", "call",
  "calling", "interview", "attend", "attending", "attended", "result", "results",
  "final", "finally", "exam", "test", "class", "college", "school", "home",
  "house", "room", "bus", "train", "car", "bike", "food", "lunch", "dinner",
  "breakfast", "coffee", "tea", "water", "money", "price", "cost", "pay",
  "payment", "order", "delivery", "address", "location", "place",
  "message", "msg", "chat", "mail", "email", "phone", "number", "mobile",
  "laptop", "computer", "system", "server", "internet", "wifi", "network",
  "app", "website", "link", "file", "photo", "image", "video", "audio", "pdf",
  "document", "resume", "cv", "form", "report", "status", "update", "details",
  "info", "information", "check", "checked", "checking", "send", "sent",
  "sending", "receive", "received", "share", "shared", "upload", "download",
  "start", "started", "starting", "stop", "stopped", "finish", "finished",
  "complete", "completed", "confirm", "confirmed", "cancel", "cancelled",
  "change", "changed", "wait", "waiting", "come", "coming", "go", "going",
  "join", "joined", "leave", "leaving", "take", "give", "get", "make", "need",
  "want", "know", "think", "try", "trying", "use", "using", "help", "problem",
  "issue", "error", "fix", "fixed", "question", "answer", "reply", "plan",
  "schedule", "slot", "online", "offline", "next", "last", "first", "second",
  "only", "also", "just", "very", "much", "more", "most", "some", "all",
  "everyone", "everybody", "anyone", "someone", "nobody", "nothing", "everything",
  "salary", "select", "selected", "selecting", "offer", "hike", "discussion",
  "negotiation", "budget", "contract", "experience", "training", "notice",
  "bank", "account", "balance", "transfer", "card", "loan", "credit", "debit",
  "transaction", "refund", "doctor", "hospital", "clinic", "medicine", "tablet",
  "fever", "headache", "appointment", "prescription", "checkup", "health", "rest",
  "ticket", "complaint", "support", "agent", "service", "warranty", "replacement",
  "tracking", "invoice", "bill", "receipt", "pending", "game", "match", "rank",
  "lobby", "squad", "ping", "skin", "stream", "discord", "reel", "reels",
  "story", "post", "comment", "follow", "subscribe", "channel", "meme", "vibe",
  "chill", "troll", "cringe"
]);

const TANGLISH_WORD_FIXES = {
  na: "நான்",
  naa: "நான்",
  iruka: "இருக்க",
  irukka: "இருக்க",
  irukken: "இருக்கிறேன்",
  iruken: "இருக்கிறேன்",
  panren: "செய்கிறேன்",
  saaptukittu: "சாப்பிட்டுக்கொண்டு",
  saptukittu: "சாப்பிட்டுக்கொண்டு",
  saaptu: "சாப்பிட்டு",
  pannikittu: "பண்ணிக்கொண்டு",
  poyikittu: "போய்க்கொண்டு",
  pesikittu: "பேசிக்கொண்டு",
  padichikittu: "படித்துக்கொண்டு",
  paathukittu: "பார்த்துக்கொண்டு",
  comnt: "comment",
  peoples: "people",
  atten: "attend",
  ellan: "எல்லா",
  ellaa: "எல்லா",
  ellam: "எல்லாம்",
  ah: "ஆ",
  appram: "அப்புறம்",
  apram: "அப்புறம்",
  apparam: "அப்புறம்",
  epdi: "எப்படி",
  ipdi: "இப்படி",
  apdi: "அப்படி",
  la: "ல"
};

const NON_ENGLISH_TANGLISH_WORDS = new Set([
  "naan", "nee", "neenga", "avanga", "avunga", "ivanga", "ivunga", "namma",
  "unga", "enga", "epdi", "eppadi", "ipdi", "ippadi", "apdi", "appadi",
  "enna", "yenna", "ethu", "edhu", "eppo", "yaar", "yaaru", "innum",
  "thaan", "dhaan", "maththa", "matha", "ellarum", "ellaarum", "nalla",
  "romba", "konjam", "kooda", "kuda", "illa", "illai", "aama", "irukku",
  "iruku", "irukken", "irukkeenga", "irukeenga", "pannu", "panna", "panni",
  "pannala", "panren", "pannuvanga", "sollu", "solla", "solren", "vaanga",
  "mudiyum", "mudiyala", "mudichcha", "theriyum", "theriyala", "puriyum",
  "venum", "vendam", "vandhu", "vanthu", "pechchu", "vaarthai", "poyikittu",
  "aagurangalo", "ippo", "appo", "seri", "sari", "kitta", "mela", "keela", "pathi",
  "vera", "veetla", "mani", "athaan", "ithaan", "nalaiku", "innaiku", "nethu",
  "saptingala", "aagiduchu", "sollunga", "pannunga", "semma", "mokka", "kalakkal",
  "mapla", "nanba", "thala", "aachu", "kedaikkumaa", "anuppunga", "pannalaam",
  "iruka", "irukka", "irukaa", "irukkaa", "naa", "inga", "anga", "poga", "vara",
  "paaka", "paakka", "kekka", "thara", "ponga", "irunga", "kelunga", "veetukku",
  "amma", "appa", "anna", "akka", "thambi", "maama", "machan", "aana", "aanaa",
  "aamaa", "mattum", "patti", "pola", "maari", "maathiri", "ella", "kaalai",
  "pinnadi", "ulla", "veliya", "poitu", "vandhuten", "sonna", "sonnen", "kudu",
  "saapda", "kalakkura", "summa", "chumma", "pavam", "kastam", "kovam", "bayam",
  "vetti", "theva", "nallaa", "moonu", "papa", "pathu", "than", "maram"
]);

function setCache(key, value) {
  if (translationCache.size >= MAX_CACHE_SIZE) {
    translationCache.delete(translationCache.keys().next().value);
  }
  translationCache.set(key, value);
}

function levenshtein(a, b) {
  if (a === b) return 0;
  const m = a.length;
  const n = b.length;
  if (Math.abs(m - n) > 2) return 3;

  const dp = Array.from({ length: m + 1 }, () => new Array(n + 1).fill(0));
  for (let i = 0; i <= m; i++) dp[i][0] = i;
  for (let j = 0; j <= n; j++) dp[0][j] = j;

  for (let i = 1; i <= m; i++) {
    for (let j = 1; j <= n; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      dp[i][j] = Math.min(dp[i - 1][j] + 1, dp[i][j - 1] + 1, dp[i - 1][j - 1] + cost);
    }
  }
  return dp[m][n];
}

function hasTanglishSuffix(lower) {
  return /(nga|kku|kulla|ren|rom|reenga|tten|ikittu|ittu|iyum|iyala|aagum|ala|thaan|dhaan)$/.test(
    lower
  );
}

function findFuzzyEnglishMatch(word) {
  const lower = word.toLowerCase();
  if (lower.length < 4 || NON_ENGLISH_TANGLISH_WORDS.has(lower) || hasTanglishSuffix(lower)) {
    return null;
  }

  const maxDist = lower.length >= 7 ? 2 : 1;
  let bestWord = null;
  let bestDist = maxDist + 1;
  let bestSameEnd = false;

  for (const candidate of COMMON_ENGLISH_WORDS) {
    if (Math.abs(candidate.length - lower.length) > maxDist) continue;
    if (lower.length <= 5 && candidate[0] !== lower[0]) continue;

    const dist = levenshtein(lower, candidate);
    const sameEnd = candidate[candidate.length - 1] === lower[lower.length - 1];
    if (dist <= maxDist && (dist < bestDist || (dist === bestDist && sameEnd && !bestSameEnd))) {
      bestDist = dist;
      bestWord = candidate;
      bestSameEnd = sameEnd;
      if (dist === 1 && sameEnd) break;
    }
  }

  return bestWord;
}

async function resolveEnglishWord(word) {
  const lower = word.toLowerCase();
  if (lower.length < 4 || NON_ENGLISH_TANGLISH_WORDS.has(lower) || hasTanglishSuffix(lower)) {
    return null;
  }

  if (englishDictCache.has(lower)) {
    if (englishDictCache.get(lower)) return word;
  } else {
    try {
      const res = await fetch(
        `https://api.dictionaryapi.dev/api/v2/entries/en/${encodeURIComponent(lower)}`
      );
      englishDictCache.set(lower, res.ok);
      if (res.ok) return word;
    } catch {
      // ignore
    }
  }

  const fuzzy = findFuzzyEnglishMatch(lower);
  if (fuzzy) return fuzzy;

  if (spellCorrectionCache.has(lower)) {
    return spellCorrectionCache.get(lower);
  }

  try {
    const res = await fetch(
      `https://api.datamuse.com/words?sp=${encodeURIComponent(lower)}&md=f&max=1`
    );
    if (res.ok) {
      const list = await res.json();
      const entry = Array.isArray(list) ? list[0] : null;
      const top = entry?.word ? entry.word.toLowerCase() : null;
      const freqTag = Array.isArray(entry?.tags)
        ? entry.tags.find((t) => t.startsWith("f:"))
        : null;
      const freq = freqTag ? parseFloat(freqTag.slice(2)) : 0;
      const maxDist = lower.length >= 7 ? 2 : 1;
      if (
        top &&
        freq >= 5 &&
        !top.includes(" ") &&
        top[0] === lower[0] &&
        levenshtein(lower, top) <= maxDist
      ) {
        spellCorrectionCache.set(lower, top);
        return top;
      }
    }
  } catch {
    // ignore
  }

  spellCorrectionCache.set(lower, null);
  return null;
}

async function fetchGoogleTranslate(text, sourceLang, targetLang) {
  const url =
    `https://translate.googleapis.com/translate_a/single?client=gtx` +
    `&sl=${encodeURIComponent(sourceLang)}` +
    `&tl=${encodeURIComponent(targetLang)}` +
    `&dt=t&q=${encodeURIComponent(text)}`;

  const res = await fetch(url);
  if (!res.ok) {
    throw new Error(`Translate API error (${res.status})`);
  }
  const data = await res.json();
  let translated = "";
  if (Array.isArray(data) && Array.isArray(data[0])) {
    for (const seg of data[0]) {
      if (Array.isArray(seg) && typeof seg[0] === "string") {
        translated += seg[0];
      }
    }
  }
  return translated.trim();
}

async function transliterateTanglishToTamil(text) {
  const tokens = text.match(/[A-Za-z]+|[^A-Za-z]+/g) || [text];
  const alphaWords = tokens.filter((t) => /^[A-Za-z]+$/.test(t));
  if (alphaWords.length === 0) return text;

  const uniqueWords = [...new Set(alphaWords)];
  const wordMap = new Map();
  const wordsToTransliterate = [];

  for (const word of uniqueWords) {
    const lower = word.toLowerCase();
    if (TANGLISH_WORD_FIXES[lower]) {
      wordMap.set(word, TANGLISH_WORD_FIXES[lower]);
    } else if (COMMON_ENGLISH_WORDS.has(lower)) {
      wordMap.set(word, word);
    } else {
      wordsToTransliterate.push(word);
    }
  }

  await Promise.all(
    wordsToTransliterate.map(async (word) => {
      try {
        const resolved = await resolveEnglishWord(word);
        if (resolved) {
          wordMap.set(word, resolved);
          return;
        }
        const url =
          `https://inputtools.google.com/request?text=${encodeURIComponent(word)}` +
          `&itc=ta-t-i0-und&num=1&cp=0&cs=1&ie=utf-8&oe=utf-8`;
        const res = await fetch(url);
        if (!res.ok) {
          wordMap.set(word, word);
          return;
        }
        const json = await res.json();
        const candidate =
          Array.isArray(json) && json[0] === "SUCCESS" ? json[1]?.[0]?.[1]?.[0] : null;
        wordMap.set(word, candidate || word);
      } catch {
        wordMap.set(word, word);
      }
    })
  );

  return tokens.map((tok) => (wordMap.has(tok) ? wordMap.get(tok) : tok)).join("");
}

async function translateEnToTa(rawText) {
  const text = (rawText || "").trim();
  const cacheKey = `en->ta:${text}`;
  if (translationCache.has(cacheKey)) return translationCache.get(cacheKey);
  const tamil = await fetchGoogleTranslate(text, "en", "ta");
  if (!tamil) throw new Error("No translation returned");
  const result = { tamil };
  setCache(cacheKey, result);
  return result;
}

async function translateTanglishToEn(rawText) {
  const text = (rawText || "").trim();
  const cacheKey = `ta->en:${text}`;
  if (translationCache.has(cacheKey)) return translationCache.get(cacheKey);

  const hasTamil = /[\u0B80-\u0BFF]/.test(text);
  const tamilPreview = hasTamil ? text : await transliterateTanglishToTamil(text);
  const english = await fetchGoogleTranslate(tamilPreview, "ta", "en");
  if (!english) throw new Error("Could not translate to English");
  const result = { tamilPreview, english, hasTamil };
  setCache(cacheKey, result);
  return result;
}

async function getWordSuggestions(rawWord, mode = "tanglish") {
  const word = (rawWord || "").trim().toLowerCase();
  if (!word || !/^[a-z]+$/.test(word)) return [];

  const cacheKey = `${mode}:${word}`;
  if (suggestionCache.has(cacheKey)) return suggestionCache.get(cacheKey);

  const results = [];
  const seen = new Set();

  if (mode === "english") {
    for (const w of COMMON_ENGLISH_WORDS) {
      if (w.startsWith(word) && !seen.has(w)) {
        seen.add(w);
        results.push({ value: w, label: w, hint: "EN" });
        if (results.length >= 3) break;
      }
    }
    try {
      const res = await fetch(
        `https://api.datamuse.com/sug?s=${encodeURIComponent(word)}&max=6`
      );
      if (res.ok) {
        const list = await res.json();
        for (const item of Array.isArray(list) ? list : []) {
          const w = item?.word?.toLowerCase();
          if (w && !w.includes(" ") && !seen.has(w)) {
            seen.add(w);
            results.push({ value: w, label: w, hint: "EN" });
            if (results.length >= 6) break;
          }
        }
      }
    } catch {
      // ignore
    }
  } else {
    try {
      const url =
        `https://inputtools.google.com/request?text=${encodeURIComponent(word)}` +
        `&itc=ta-t-i0-und&num=5&cp=0&cs=1&ie=utf-8&oe=utf-8`;
      const res = await fetch(url);
      if (res.ok) {
        const json = await res.json();
        const candidates =
          Array.isArray(json) && json[0] === "SUCCESS" ? json[1]?.[0]?.[1] || [] : [];
        for (const ta of candidates) {
          if (ta && !seen.has(ta)) {
            seen.add(ta);
            results.push({ value: ta, label: ta, hint: "TA" });
          }
        }
      }
    } catch {
      // ignore
    }
    for (const tw of NON_ENGLISH_TANGLISH_WORDS) {
      if (tw.startsWith(word) && !seen.has(tw)) {
        seen.add(tw);
        results.push({ value: tw, label: tw, hint: "Tanglish" });
        if (results.length >= 6) break;
      }
    }
  }

  // Always include the exact typed word so the user can keep/select it directly
  const rawTyped = (rawWord || "").trim();
  if (rawTyped && !seen.has(rawTyped.toLowerCase())) {
    results.push({ value: rawTyped, label: rawTyped, hint: "Keep" });
  }

  if (suggestionCache.size >= 250) {
    suggestionCache.delete(suggestionCache.keys().next().value);
  }
  suggestionCache.set(cacheKey, results);
  return results;
}

function detectInputMode(text) {
  if (/[\u0B80-\u0BFF]/.test(text)) return "tanglish";
  const words = text.toLowerCase().match(/[a-z]+/g) || [];
  for (const w of words) {
    if (
      NON_ENGLISH_TANGLISH_WORDS.has(w) ||
      TANGLISH_WORD_FIXES[w] ||
      /(unga|alaam|ikittu|itten|duchu|kumaa|ngala)$/.test(w)
    ) {
      return "tanglish";
    }
  }
  return "english";
}

// UI Bindings
const pills = document.querySelectorAll(".pill");
const chatInput = document.getElementById("chat-input");
const sugListEl = document.getElementById("sug-list");
const translateBtn = document.getElementById("translate-btn");
const pasteBtn = document.getElementById("paste-btn");
const clearBtn = document.getElementById("clear-btn");
const errorMsg = document.getElementById("error-msg");
const resultBox = document.getElementById("result-box");
const previewWrap = document.getElementById("preview-wrap");
const tamilPreviewEl = document.getElementById("tamil-preview");
const outputLabelEl = document.getElementById("output-label");
const outputTextEl = document.getElementById("output-text");
const copyBtn = document.getElementById("copy-btn");
const listenBtn = document.getElementById("listen-btn");
const installBtn = document.getElementById("install-btn");

let inputMode = "tanglish";
let currentSuggestions = [];
let activeSugIndex = 0;
let sugTimer = null;
let liveTimer = null;
let deferredPrompt = null;

function setMode(mode) {
  inputMode = mode;
  pills.forEach((p) => p.classList.toggle("active", p.dataset.mode === mode));
  chatInput.placeholder =
    mode === "tanglish"
      ? 'Type Tanglish... e.g. "naan office la irukken, apparam call panren"'
      : 'Type or paste English... e.g. "Please share the final report today"';
}

function escapeHtml(str) {
  return str
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function hideSuggestions() {
  sugListEl.style.display = "none";
  sugListEl.innerHTML = "";
  currentSuggestions = [];
  activeSugIndex = 0;
}

function getCurrentWordSpan() {
  const val = chatInput.value;
  const caret = chatInput.selectionStart ?? val.length;
  const left = val.slice(0, caret);
  const match = left.match(/([A-Za-z]+)$/);
  if (!match) return null;
  return { word: match[1], start: caret - match[1].length, end: caret };
}

function applySuggestion(index) {
  const item = currentSuggestions[index];
  const span = getCurrentWordSpan();
  if (!item || !span) {
    hideSuggestions();
    return;
  }
  const val = chatInput.value;
  const before = val.slice(0, span.start);
  const after = val.slice(span.end);
  const needsSpace = after.startsWith(" ") ? "" : " ";
  chatInput.value = before + item.value + needsSpace + after;
  const pos = before.length + item.value.length + needsSpace.length;
  chatInput.setSelectionRange(pos, pos);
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

async function runTranslation() {
  const text = chatInput.value.trim();
  if (text.length < 2) return;

  errorMsg.style.display = "none";
  translateBtn.textContent = "Translating...";
  translateBtn.disabled = true;

  try {
    if (inputMode === "english") {
      const data = await translateEnToTa(text);
      previewWrap.style.display = "none";
      outputLabelEl.textContent = "Tamil";
      outputTextEl.textContent = data.tamil;
    } else {
      const data = await translateTanglishToEn(text);
      if (!data.hasTamil && data.tamilPreview) {
        previewWrap.style.display = "block";
        tamilPreviewEl.textContent = data.tamilPreview;
      } else {
        previewWrap.style.display = "none";
      }
      outputLabelEl.textContent = "English Reply";
      outputTextEl.textContent = data.english;
    }
    resultBox.style.display = "block";
  } catch (err) {
    resultBox.style.display = "none";
    errorMsg.textContent = err.message || "Translation failed";
    errorMsg.style.display = "block";
  } finally {
    translateBtn.textContent = "Translate";
    translateBtn.disabled = false;
  }
}

function scheduleLiveTranslation() {
  clearTimeout(liveTimer);
  const text = chatInput.value.trim();
  if (text.length < 2) {
    resultBox.style.display = "none";
    return;
  }
  liveTimer = setTimeout(runTranslation, 350);
}

pills.forEach((pill) => {
  pill.addEventListener("click", () => {
    setMode(pill.dataset.mode || "tanglish");
    hideSuggestions();
    if (chatInput.value.trim().length >= 2) runTranslation();
  });
});

chatInput.addEventListener("input", () => {
  scheduleLiveTranslation();

  clearTimeout(sugTimer);
  const span = getCurrentWordSpan();
  if (!span || span.word.length < 1) {
    hideSuggestions();
    return;
  }

  sugTimer = setTimeout(async () => {
    const items = await getWordSuggestions(span.word, inputMode);
    const latest = getCurrentWordSpan();
    if (!latest || latest.word.toLowerCase() !== span.word.toLowerCase()) return;
    renderSuggestions(items);
  }, 150);
});

chatInput.addEventListener("keydown", (e) => {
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
});

translateBtn.addEventListener("click", runTranslation);

pasteBtn.addEventListener("click", async () => {
  try {
    const text = await navigator.clipboard.readText();
    if (text && text.trim()) {
      chatInput.value = text.trim();
      setMode(detectInputMode(chatInput.value));
      hideSuggestions();
      runTranslation();
    }
  } catch {
    errorMsg.textContent = "Clipboard access denied — paste manually into the box.";
    errorMsg.style.display = "block";
  }
});

clearBtn.addEventListener("click", () => {
  chatInput.value = "";
  hideSuggestions();
  resultBox.style.display = "none";
  errorMsg.style.display = "none";
  chatInput.focus();
});

copyBtn.addEventListener("click", async () => {
  const text = outputTextEl.textContent;
  if (!text) return;
  await navigator.clipboard.writeText(text);
  copyBtn.textContent = "✓ Copied!";
  setTimeout(() => (copyBtn.textContent = "📋 Copy Result"), 1400);
});

listenBtn.addEventListener("click", () => {
  const text = outputTextEl.textContent;
  if (!text || !window.speechSynthesis) return;
  window.speechSynthesis.cancel();
  const utter = new SpeechSynthesisUtterance(text);
  utter.lang = inputMode === "english" ? "ta-IN" : "en-US";
  window.speechSynthesis.speak(utter);
});

// Handle Android Web Share Target (?text=... or ?title=...)
const params = new URLSearchParams(window.location.search);
const sharedText = (params.get("text") || params.get("title") || "").trim();
if (sharedText) {
  chatInput.value = sharedText;
  setMode(detectInputMode(sharedText));
  runTranslation();
}

// PWA Install Prompt & Service Worker
window.addEventListener("beforeinstallprompt", (e) => {
  e.preventDefault();
  deferredPrompt = e;
  installBtn.style.display = "inline-block";
});

installBtn.addEventListener("click", async () => {
  if (!deferredPrompt) return;
  deferredPrompt.prompt();
  await deferredPrompt.userChoice;
  deferredPrompt = null;
  installBtn.style.display = "none";
});

if ("serviceWorker" in navigator) {
  navigator.serviceWorker.register("./sw.js").catch(() => { });
}
