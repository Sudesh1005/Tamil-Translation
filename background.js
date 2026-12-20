const MAX_CACHE_SIZE = 500;
const translationCache = new Map();

const DEFAULT_SETTINGS = {
  hoverMode: false,
  selectMode: true,
  showTanglish: false
};

chrome.runtime.onInstalled.addListener(() => {
  chrome.storage.sync.get(DEFAULT_SETTINGS, (items) => {
    chrome.storage.sync.set({ ...items, showTanglish: false });
  });

  chrome.contextMenus.create({
    id: "translate-to-tamil",
    title: "Translate to Tamil / Tanglish",
    contexts: ["selection"]
  });
});

chrome.contextMenus.onClicked.addListener((info, tab) => {
  if (info.menuItemId === "translate-to-tamil" && info.selectionText && tab?.id) {
    chrome.tabs.sendMessage(tab.id, {
      type: "SHOW_CONTEXT_TRANSLATION",
      text: info.selectionText.trim()
    });
  }
});

chrome.runtime.onMessage.addListener((message, _sender, sendResponse) => {
  if (message.type === "TRANSLATE_EN_TO_TA") {
    translateEnToTa(message.text)
      .then((result) => sendResponse({ ok: true, data: result }))
      .catch((err) => sendResponse({ ok: false, error: err.message || "Translation failed" }));
    return true;
  }

  if (message.type === "TRANSLATE_REPLY_TO_EN") {
    translateReplyToEn(message.text, message.inputMode || "auto")
      .then((result) => sendResponse({ ok: true, data: result }))
      .catch((err) => sendResponse({ ok: false, error: err.message || "Reply translation failed" }));
    return true;
  }

  if (message.type === "GET_SUGGESTIONS") {
    getWordSuggestions(message.word, message.mode || "tanglish")
      .then((suggestions) => sendResponse({ ok: true, data: suggestions }))
      .catch(() => sendResponse({ ok: true, data: [] }));
    return true;
  }
});

function setCache(key, value) {
  if (translationCache.size >= MAX_CACHE_SIZE) {
    const firstKey = translationCache.keys().next().value;
    translationCache.delete(firstKey);
  }
  translationCache.set(key, value);
}

async function fetchGoogleTranslate(text, sourceLang, targetLang) {
  const url =
    `https://translate.googleapis.com/translate_a/single?client=gtx` +
    `&sl=${encodeURIComponent(sourceLang)}` +
    `&tl=${encodeURIComponent(targetLang)}` +
    `&dt=t&dt=rm&q=${encodeURIComponent(text)}`;

  const res = await fetch(url);
  if (!res.ok) {
    throw new Error(`Translate API error (${res.status})`);
  }
  return res.json();
}

function parseGoogleTranslateResponse(data) {
  let translated = "";
  let translit = "";

  if (Array.isArray(data) && Array.isArray(data[0])) {
    for (const seg of data[0]) {
      if (Array.isArray(seg)) {
        if (typeof seg[0] === "string") {
          translated += seg[0];
        }
        // Romanization of target text is typically in seg[2] on the trailing metadata entry
        if (seg[0] === null && typeof seg[2] === "string" && seg[2].trim()) {
          translit = seg[2].trim();
        }
      }
    }
  }

  return {
    translated: translated.trim(),
    translit: translit.trim()
  };
}

async function translateEnToTa(rawText) {
  const text = (rawText || "").trim();
  if (!text) {
    throw new Error("Empty text");
  }

  const cacheKey = `en->ta:${text}`;
  if (translationCache.has(cacheKey)) {
    return translationCache.get(cacheKey);
  }

  const data = await fetchGoogleTranslate(text, "en", "ta");
  const parsed = parseGoogleTranslateResponse(data);

  if (!parsed.translated) {
    throw new Error("No translation returned");
  }

  const tanglish = parsed.translit || tamilToTanglish(parsed.translated);
  const result = {
    original: text,
    tamil: parsed.translated,
    tanglish
  };

  setCache(cacheKey, result);
  return result;
}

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
  "chill", "troll", "cringe", "address", "location", "train", "delivery", "order",
  "payment", "price", "college", "problem", "schedule", "document", "server"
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

const suggestionCache = new Map();

async function getWordSuggestions(rawWord, mode = "tanglish") {
  const word = (rawWord || "").trim().toLowerCase();
  if (!word || word.length < 1 || !/^[a-z]+$/.test(word)) {
    return [];
  }

  const cacheKey = `${mode}:${word}`;
  if (suggestionCache.has(cacheKey)) {
    return suggestionCache.get(cacheKey);
  }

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
      // ignore network failure
    }
  } else {
    // Tanglish mode: Google Input Tools Tamil candidates + matching Tanglish words
    try {
      const url =
        `https://inputtools.google.com/request?text=${encodeURIComponent(word)}` +
        `&itc=ta-t-i0-und&num=5&cp=0&cs=1&ie=utf-8&oe=utf-8`;
      const res = await fetch(url);
      if (res.ok) {
        const json = await res.json();
        const candidates =
          Array.isArray(json) &&
            json[0] === "SUCCESS" &&
            Array.isArray(json[1]?.[0]?.[1])
            ? json[1][0][1]
            : [];
        for (const ta of candidates) {
          if (ta && !seen.has(ta)) {
            seen.add(ta);
            results.push({ value: ta, label: ta, hint: "TA" });
          }
        }
      }
    } catch {
      // ignore network failure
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

  if (suggestionCache.size >= 300) {
    suggestionCache.delete(suggestionCache.keys().next().value);
  }
  suggestionCache.set(cacheKey, results);
  return results;
}

const englishDictCache = new Map();
const spellCorrectionCache = new Map();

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
      dp[i][j] = Math.min(
        dp[i - 1][j] + 1,
        dp[i][j - 1] + 1,
        dp[i - 1][j - 1] + cost
      );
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
    // Require same first letter for short words (<= 5 chars) to avoid false positives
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

  // 1. Exact check via dictionaryapi.dev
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
      // ignore network error and continue to fuzzy check
    }
  }

  // 2. Fast offline fuzzy match against COMMON_ENGLISH_WORDS
  const fuzzy = findFuzzyEnglishMatch(lower);
  if (fuzzy) return fuzzy;

  // 3. Datamuse spellcheck fallback for rare English typos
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
      // Require common English frequency (freq >= 5) so obscure words don't hijack Tanglish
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
    // ignore network error
  }

  spellCorrectionCache.set(lower, null);
  return null;
}

async function transliterateTanglishToTamil(text) {
  // Split into words and whitespace/punctuation so multi-word sentences transliterate cleanly
  const tokens = text.match(/[A-Za-z]+|[^A-Za-z]+/g) || [text];
  const alphaWords = tokens.filter((t) => /^[A-Za-z]+$/.test(t));

  if (alphaWords.length === 0) {
    return text;
  }

  const uniqueWords = [...new Set(alphaWords)];
  const wordMap = new Map();
  const wordsToTransliterate = [];

  for (const word of uniqueWords) {
    const lower = word.toLowerCase();
    if (TANGLISH_WORD_FIXES[lower]) {
      wordMap.set(word, TANGLISH_WORD_FIXES[lower]);
    } else if (COMMON_ENGLISH_WORDS.has(lower)) {
      // Keep real English words in English so code-mixed Tanglish translates accurately
      wordMap.set(word, word);
    } else {
      wordsToTransliterate.push(word);
    }
  }

  await Promise.all(
    wordsToTransliterate.map(async (word) => {
      try {
        const resolvedEnglish = await resolveEnglishWord(word);
        if (resolvedEnglish) {
          wordMap.set(word, resolvedEnglish);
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
        if (
          Array.isArray(json) &&
          json[0] === "SUCCESS" &&
          Array.isArray(json[1]) &&
          Array.isArray(json[1][0]) &&
          Array.isArray(json[1][0][1]) &&
          json[1][0][1][0]
        ) {
          wordMap.set(word, json[1][0][1][0]);
        } else {
          wordMap.set(word, word);
        }
      } catch {
        wordMap.set(word, word);
      }
    })
  );

  return tokens.map((tok) => (wordMap.has(tok) ? wordMap.get(tok) : tok)).join("");
}

async function translateReplyToEn(rawText, inputMode = "auto") {
  const text = (rawText || "").trim();
  if (!text) {
    throw new Error("Empty text");
  }

  const hasTamilScript = /[\u0B80-\u0BFF]/.test(text);
  const effectiveMode =
    inputMode === "auto" ? (hasTamilScript ? "tamil" : "tanglish") : inputMode;

  const cacheKey = `reply:${effectiveMode}->en:${text}`;
  if (translationCache.has(cacheKey)) {
    return translationCache.get(cacheKey);
  }

  let tamilText = text;
  if (effectiveMode === "tanglish") {
    tamilText = await transliterateTanglishToTamil(text);
  }

  const data = await fetchGoogleTranslate(tamilText, "ta", "en");
  const parsed = parseGoogleTranslateResponse(data);

  if (!parsed.translated) {
    throw new Error("Could not translate reply to English");
  }

  const result = {
    original: text,
    tamilPreview: tamilText,
    english: parsed.translated,
    detectedMode: effectiveMode
  };

  setCache(cacheKey, result);
  return result;
}

/**
 * Lightweight fallback Tamil-to-Tanglish (Latin) transliterator
 * used when the translation endpoint does not return romanization.
 */
function tamilToTanglish(input) {
  const vowels = {
    "\u0B85": "a",
    "\u0B86": "aa",
    "\u0B87": "i",
    "\u0B88": "ee",
    "\u0B89": "u",
    "\u0B8A": "oo",
    "\u0B8E": "e",
    "\u0B8F": "ae",
    "\u0B90": "ai",
    "\u0B92": "o",
    "\u0B93": "oo",
    "\u0B94": "au",
    "\u0B83": "ak"
  };

  const consonants = {
    "\u0B95": "k",
    "\u0B99": "ng",
    "\u0B9A": "ch",
    "\u0B9E": "nj",
    "\u0B9F": "t",
    "\u0BA3": "n",
    "\u0BA4": "th",
    "\u0BA8": "n",
    "\u0BAA": "p",
    "\u0BAE": "m",
    "\u0BAF": "y",
    "\u0BB0": "r",
    "\u0BB2": "l",
    "\u0BB5": "v",
    "\u0BB4": "zh",
    "\u0BB3": "l",
    "\u0BB1": "r",
    "\u0BA9": "n",
    "\u0B9C": "j",
    "\u0BB7": "sh",
    "\u0BB8": "s",
    "\u0BB9": "h"
  };

  const vowelSigns = {
    "\u0BBE": "aa",
    "\u0BBF": "i",
    "\u0BC0": "ee",
    "\u0BC1": "u",
    "\u0BC2": "oo",
    "\u0BC6": "e",
    "\u0BC7": "ae",
    "\u0BC8": "ai",
    "\u0BCA": "o",
    "\u0BCB": "oo",
    "\u0BCC": "au",
    "\u0BCD": "" // pulli (virama) suppresses inherent 'a'
  };

  let out = "";
  for (let i = 0; i < input.length; i++) {
    const ch = input[i];
    if (vowels[ch] !== undefined) {
      out += vowels[ch];
    } else if (consonants[ch] !== undefined) {
      const next = input[i + 1];
      if (next && vowelSigns[next] !== undefined) {
        out += consonants[ch] + vowelSigns[next];
        i++;
      } else {
        out += consonants[ch] + "a";
      }
    } else {
      out += ch;
    }
  }
  return out;
}
