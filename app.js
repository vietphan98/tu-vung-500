(function () {
  const STORE = "e500.v2";
  const STORE_OLD = "e500.v1";
  const PHASES = {
    p1: { id: "p1", name: "Giai đoạn 1", desc: "500 từ nền tảng", topicsHint: "500 từ chia theo chủ đề đời sống hằng ngày.", data: window.WORD_DATA, audioDir: "audio" },
    p2: { id: "p2", name: "Giai đoạn 2", desc: "500 từ tiếp theo", topicsHint: "500 từ đời sống tiếp theo, không trùng giai đoạn 1.", data: window.WORD_DATA_P2, audioDir: "audio2" },
    p3: { id: "p3", name: "Giai đoạn 3", desc: "495 mục họp và giải thích logic", topicsHint: "Từ chuyên ngành và mẫu câu ngắn để họp, báo cáo và giải thích logic.", data: window.WORD_DATA_P3, audioDir: "audio3" }
  };
  let topics = [];
  let allWords = [];
  let byId = {};
  let clipByText = Object.create(null);
  let audioDir = "audio";
  let phaseMeta = PHASES.p1;

  function countForDay(day) {
    const n = allWords.length;
    const base = Math.floor(n / 30);
    const extra = n % 30;
    return day <= extra ? base + 1 : base;
  }

  function startIndex(day) {
    let n = 0;
    for (let d = 1; d < day; d += 1) n += countForDay(d);
    return n;
  }

  function newWordsOn(day) {
    if (day < 1 || day > 30) return [];
    const a = startIndex(day);
    return allWords.slice(a, a + countForDay(day));
  }

  function introDayOf(index) {
    let n = 0;
    for (let d = 1; d <= 30; d += 1) {
      n += countForDay(d);
      if (index < n) return d;
    }
    return 30;
  }

  function reviewWordsOn(day) {
    if (day < 2) return [];
    const seen = new Set();
    const out = [];
    function addFrom(introDay) {
      if (introDay < 1 || introDay > 30) return;
      newWordsOn(introDay).forEach((w) => {
        if (!seen.has(w.id)) {
          seen.add(w.id);
          out.push(w);
        }
      });
    }
    [1, 3, 7, 14].forEach((gap) => addFrom(day - gap));
    if (day % 7 === 0 && day <= 28) {
      for (let d = day - 6; d <= day - 1; d += 1) addFrom(d);
    }
    if (day === 30) {
      for (let d = 23; d <= 29; d += 1) addFrom(d);
    }
    if (day > 30) {
      [1, 3, 7, 14].forEach((gap) => addFrom(day - gap));
      allWords.forEach((w) => {
        if (!state.known[w.id] && !seen.has(w.id)) {
          seen.add(w.id);
          out.push(w);
        }
      });
    }
    return out;
  }

  function todayStr(date) {
    const y = date.getFullYear();
    const m = String(date.getMonth() + 1).padStart(2, "0");
    const d = String(date.getDate()).padStart(2, "0");
    return y + "-" + m + "-" + d;
  }

  function parseDate(s) {
    const p = s.split("-").map(Number);
    return new Date(p[0], p[1] - 1, p[2]);
  }

  function dayNumber(start, now) {
    const a = parseDate(typeof start === "string" ? start : todayStr(start));
    const b = parseDate(todayStr(now));
    return Math.floor((b - a) / 86400000) + 1;
  }

  function emptyPhase() {
    return { startDate: "", known: {}, quizCorrect: 0, quizTotal: 0 };
  }

  function readPhase(src) {
    const p = src || {};
    return {
      startDate: p.startDate || "",
      known: p.known || {},
      quizCorrect: p.quizCorrect || 0,
      quizTotal: p.quizTotal || 0
    };
  }

  function loadState() {
    try {
      const raw2 = localStorage.getItem(STORE);
      if (raw2) {
        const s = JSON.parse(raw2);
        const phases = s.phases || {};
        return {
          phase: s.phase === "p2" || s.phase === "p3" ? s.phase : "p1",
          rate: s.rate || "0.9",
          phases: { p1: readPhase(phases.p1), p2: readPhase(phases.p2), p3: readPhase(phases.p3) }
        };
      }
      const raw1 = localStorage.getItem(STORE_OLD);
      if (raw1) {
        const s = JSON.parse(raw1);
        return {
          phase: "p1",
          rate: s.rate || "0.9",
          phases: {
            p1: readPhase({ startDate: s.startDate, known: s.known, quizCorrect: s.quizCorrect, quizTotal: s.quizTotal }),
            p2: emptyPhase(),
            p3: emptyPhase()
          }
        };
      }
    } catch (e) {}
    return { phase: "p1", rate: "0.9", phases: { p1: emptyPhase(), p2: emptyPhase(), p3: emptyPhase() } };
  }

  const store = loadState();
  const state = {
    get rate() { return store.rate; },
    set rate(v) { store.rate = v; },
    get phase() { return store.phase; },
    set phase(v) { store.phase = v; },
    get startDate() { return store.phases[store.phase].startDate; },
    set startDate(v) { store.phases[store.phase].startDate = v; },
    get known() { return store.phases[store.phase].known; },
    get quizCorrect() { return store.phases[store.phase].quizCorrect; },
    set quizCorrect(v) { store.phases[store.phase].quizCorrect = v; },
    get quizTotal() { return store.phases[store.phase].quizTotal; },
    set quizTotal(v) { store.phases[store.phase].quizTotal = v; }
  };

  function saveState() {
    localStorage.setItem(STORE, JSON.stringify(store));
  }

  function slugify(word) {
    return String(word)
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "");
  }

  function clipPath(word, exIndex) {
    return audioDir + "/" + slugify(word) + (exIndex ? "-" + exIndex : "") + ".mp3";
  }

  function wordTotal() {
    return allWords.length;
  }

  function itemWord() {
    return state.phase === "p3" ? "mục" : "từ";
  }

  function hasIpa(ipa) {
    const t = String(ipa || "").trim();
    return t !== "" && t !== "—" && t !== "-" && t !== "–";
  }

  function ipaBlock(ipa, tag, extra) {
    if (!hasIpa(ipa)) return "";
    return "<" + tag + " class=\"ipa\"" + (extra || "") + ">" + escapeHtml(ipa) + "</" + tag + ">";
  }

  function loadPhaseData() {
    phaseMeta = PHASES[state.phase] || PHASES.p1;
    audioDir = phaseMeta.audioDir;
    topics = phaseMeta.data.topics;
    allWords = topics.flatMap((t) =>
      t.words.map((w) => ({
        ...w,
        topicId: t.id,
        topic: t.name,
        id: w.w,
      }))
    );
    byId = Object.fromEntries(allWords.map((w) => [w.id, w]));
    clipByText = Object.create(null);
    allWords.forEach(function (w) {
      clipByText[w.w] = clipPath(w.w);
      w.ex.forEach(function (ex, i) {
        clipByText[ex.en] = clipPath(w.w, i + 1);
      });
    });
  }

  loadPhaseData();
  let tab = "today";
  let view = { name: "home" };
  let voice = null;
  const player = document.getElementById("speechPlayer");
  player.playsInline = true;
  player.setAttribute("playsinline", "true");
  player.setAttribute("webkit-playsinline", "true");
  player.preload = "auto";

  function knownCount() {
    return allWords.filter((w) => state.known[w.id]).length;
  }

  function isFemaleVoice(v) {
    return /Female|Aria|Jenny|Sara|Zira|Samantha|Eva|Emma|Ava|Michelle|Ana|Susan|Linda|Karen|Heather/i.test(v.name);
  }

  function isMaleVoice(v) {
    if (isFemaleVoice(v)) return false;
    return /Guy|Andrew|Brian|Christopher|Eric|Roger|Steffan|David|Mark|Alex|Fred|Daniel|Nathan|Matthew|Ryan|Justin|Joey|Tom|James|John|Michael|\bMale\b/i.test(v.name);
  }

  function pickVoice() {
    const list = window.speechSynthesis ? speechSynthesis.getVoices() : [];
    const us = list.filter((v) => v.lang === "en-US");
    const en = list.filter((v) => /^en(-|$)/i.test(v.lang));
    voice =
      us.find(isMaleVoice) ||
      en.find(isMaleVoice) ||
      us[0] ||
      en[0] ||
      list[0] ||
      null;
  }

  function applyRate() {
    const rate = Number(state.rate) || 0.9;
    try {
      player.playbackRate = rate;
    } catch (e) {}
  }

  function fallbackSpeak(text) {
    if (!window.speechSynthesis) return;
    speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(text);
    u.lang = "en-US";
    u.rate = Number(state.rate) || 0.9;
    if (voice) u.voice = voice;
    speechSynthesis.speak(u);
  }

  function speak(text, url) {
    if (window.speechSynthesis) speechSynthesis.cancel();
    const src = url || clipByText[text] || clipPath(text);
    if (!src) {
      fallbackSpeak(text);
      return;
    }
    const abs = new URL(src, document.baseURI).href;
    player.onerror = function () {
      fallbackSpeak(text);
    };
    player.onloadedmetadata = applyRate;
    player.onplaying = applyRate;
    try {
      player.pause();
    } catch (e) {}
    if (player.src !== abs) {
      player.src = src;
    } else {
      try {
        player.currentTime = 0;
      } catch (e) {}
    }
    applyRate();
    const p = player.play();
    if (p && p.catch) {
      p.catch(function () {
        fallbackSpeak(text);
      });
    }
  }

  if (window.speechSynthesis) {
    pickVoice();
    speechSynthesis.addEventListener("voiceschanged", pickVoice);
  }

  function el(html) {
    const t = document.createElement("template");
    t.innerHTML = html.trim();
    return t.content;
  }

  function escapeHtml(s) {
    return String(s)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function iconSpeak() {
    return "▶";
  }

  function renderChip() {
    document.getElementById("progressChip").textContent = knownCount() + "/" + wordTotal();
  }

  function wordButtons(words, extraClass) {
    return words
      .map((w) => {
        const known = state.known[w.id];
        return (
          '<button class="word-row" type="button" data-open="' +
          escapeHtml(w.id) +
          '"><div class="word-main"><div class="word-en">' +
          escapeHtml(w.w) +
          "</div>" +
          ipaBlock(w.ipa, "div") +
          '<div class="meaning">' +
          escapeHtml(w.m) +
          '</div></div><span class="pill ' +
          (known ? "known" : extraClass || "") +
          '">' +
          (known ? "Đã nhớ" : w.topic) +
          '</span><span class="speak" data-say="' +
          escapeHtml(w.w) +
          '" data-audio="' +
          escapeHtml(clipPath(w.w)) +
          '" aria-label="Nghe">' +
          iconSpeak() +
          "</span></button>"
        );
      })
      .join("");
  }

  function startDateForm(current) {
    const v = current || todayStr(new Date());
    return (
      '<div class="field"><span>Ngày bắt đầu học</span><input id="startDateInput" type="date" value="' +
      v +
      '"><button class="btn" id="saveStart" type="button">Bắt đầu lịch 30 ngày</button></div>'
    );
  }

  function todayView() {
    if (!state.startDate) {
      return (
        '<section class="card hero"><h2>Chào anh, bắt đầu ' +
        phaseMeta.name +
        ' nhé</h2><p class="muted">' +
        phaseMeta.desc +
        '. Mỗi ngày khoảng 16–17 từ mới, có ôn lại vào ngày hôm sau, ngày thứ 3, thứ 7 và thứ 14, kèm buổi ôn cuối tuần. Mỗi giai đoạn có lịch và tiến độ riêng.</p>' +
        startDateForm("") +
        "</section>"
      );
    }
    const day = dayNumber(state.startDate, new Date());
    const fresh = day >= 1 && day <= 30 ? newWordsOn(day) : [];
    const review = reviewWordsOn(Math.max(day, 1));
    const title =
      day < 1
        ? "Chưa tới ngày bắt đầu"
        : day > 30
          ? "Đã hết 30 ngày, ôn lại những từ chưa nhớ"
          : phaseMeta.name + " · Ngày " + day + " / 30";
    const sub =
      day < 1
        ? "Lịch sẽ mở vào " + state.startDate + "."
        : day > 30
          ? "Anh đã học hết " + wordTotal() + " " + itemWord() + " mới. Hôm nay ôn những mục đến lịch và mục chưa nhớ."
          : "Hôm nay học gì: " + fresh.length + " từ mới và " + review.length + " từ ôn tập.";
    const weekNote = day >= 1 && day <= 28 && day % 7 === 0 ? "<p class='muted'>Hôm nay là ngày ôn cả tuần.</p>" : "";
    return (
      '<section class="card hero"><h2>' +
      title +
      "</h2><p class='muted'>" +
      sub +
      "</p>" +
      weekNote +
      '<div class="row" style="margin-top:14px"><div class="stat"><b>' +
      fresh.length +
      "</b>Từ mới</div><div class='stat'><b>" +
      review.length +
      "</b>Ôn tập</div><div class='stat'><b>" +
      knownCount() +
      "</b>Đã nhớ</div></div>" +
      (fresh.length || review.length
        ? '<div class="btn-row"><button class="btn" data-go-cards="new" type="button">Học thẻ từ mới</button><button class="btn-lite" data-go-cards="review" type="button">Ôn thẻ hôm nay</button></div><div class="btn-row"><button class="btn-ghost" data-go-quiz="today" type="button">Kiểm tra hôm nay</button><button class="btn-ghost" data-tabjump="calendar" type="button">Xem lịch 30 ngày</button></div>'
        : "") +
      "</section>" +
      (fresh.length ? '<p class="section-title">Từ mới hôm nay</p><div class="stack">' + wordButtons(fresh) + "</div>" : "") +
      (review.length ? '<p class="section-title">Ôn tập hôm nay</p><div class="stack">' + wordButtons(review, "review") + "</div>" : "")
    );
  }

  function cardsSetupView() {
    const day = state.startDate ? dayNumber(state.startDate, new Date()) : 0;
    const fresh = day >= 1 && day <= 30 ? newWordsOn(day) : [];
    const review = day ? reviewWordsOn(Math.max(day, 1)) : [];
    const unknown = allWords.filter((w) => !state.known[w.id]);
    return (
      '<section class="card hero"><h2>Thẻ học</h2><p class="muted">Lật thẻ để xem nghĩa, rồi chọn Đã nhớ hoặc Chưa nhớ.</p>' +
      '<div class="stack" style="margin-top:14px">' +
      '<button class="btn" data-deck="new" type="button">Từ mới hôm nay (' +
      fresh.length +
      ")</button>" +
      '<button class="btn-lite" data-deck="review" type="button">Ôn tập hôm nay (' +
      review.length +
      ")</button>" +
      '<button class="btn-ghost" data-deck="unknown" type="button">Những từ chưa nhớ (' +
      unknown.length +
      ")</button>" +
      '<button class="btn-ghost" data-deck="all" type="button">Tất cả ' + wordTotal() + " " + itemWord() + "</button>" +
      "</div></section>"
    );
  }

  function startDeck(type) {
    const day = state.startDate ? dayNumber(state.startDate, new Date()) : 0;
    let list = [];
    if (type === "new") list = day >= 1 && day <= 30 ? newWordsOn(day).slice() : [];
    else if (type === "review") list = day ? reviewWordsOn(Math.max(day, 1)).slice() : [];
    else if (type === "unknown") list = allWords.filter((w) => !state.known[w.id]);
    else if (type === "topic") list = view.topicWords || [];
    else list = allWords.slice();
    if (type !== "all") {
      list.sort((a, b) => Number(state.known[a.id] || false) - Number(state.known[b.id] || false));
    }
    view = { name: "flash", deck: list, index: 0, flipped: false, type: type };
    render();
  }

  function flashView() {
    const { deck, index, flipped } = view;
    if (!deck.length) {
      return '<section class="card empty"><p>Chưa có từ nào trong bộ thẻ này.</p><button class="btn" data-back-cards type="button">Quay lại</button></section>';
    }
    if (index >= deck.length) {
      const remembered = deck.filter((w) => state.known[w.id]).length;
      return (
        '<section class="card hero"><h2>Xong bộ thẻ</h2><p class="score">' +
        remembered +
        "/" +
        deck.length +
        '</p><p class="muted">Số từ anh đánh dấu đã nhớ trong bộ này.</p><div class="btn-row"><button class="btn" data-deck="' +
        view.type +
        '" type="button">Học lại</button><button class="btn-ghost" data-back-cards type="button">Về menu thẻ</button></div></section>'
      );
    }
    const w = deck[index];
    const front =
      '<div class="en">' +
      escapeHtml(w.w) +
      "</div>" +
      ipaBlock(w.ipa, "span") +
      '<div class="pos">' +
      escapeHtml(w.p) +
      " · " +
      escapeHtml(w.topic) +
      '</div><p class="hint">Chạm vào thẻ để lật</p>';
    const back =
      '<div class="en">' +
      escapeHtml(w.w) +
      "</div>" +
      ipaBlock(w.ipa, "span") +
      "<p style='font-size:22px;font-weight:700;margin-top:10px'>" +
      escapeHtml(w.m) +
      "</p>" +
      examplesHtml(w);
    return (
      '<button class="back" data-back-cards type="button">← Thẻ học</button><p class="muted">Thẻ ' +
      (index + 1) +
      " / " +
      deck.length +
      '</p><section class="card flash" id="flashCard">' +
      (flipped ? back : front) +
      '</section><div class="row" style="margin:12px 0"><button class="speak" data-say="' +
      escapeHtml(w.w) +
      '" data-audio="' +
      escapeHtml(clipPath(w.w)) +
      '" type="button" aria-label="Nghe từ">' +
      iconSpeak() +
      "</button></div>" +
      (flipped
        ? '<div class="btn-row"><button class="btn" data-know="1" type="button">Đã nhớ</button><button class="btn-warm" data-know="0" type="button">Chưa nhớ</button></div>'
        : '<button class="btn-ghost" id="flipBtn" type="button" style="width:100%">Lật thẻ</button>')
    );
  }

  function examplesHtml(w) {
    return (
      '<div class="examples">' +
      w.ex
        .map(function (ex, i) {
          return (
            '<div class="ex"><p><strong>' +
            escapeHtml(ex.en) +
            '</strong><span class="vi"><br>' +
            escapeHtml(ex.vi) +
            '</span></p><button class="speak" data-say="' +
            escapeHtml(ex.en) +
            '" data-audio="' +
            escapeHtml(clipPath(w.w, i + 1)) +
            '" type="button" aria-label="Nghe câu">' +
            iconSpeak() +
            "</button></div>"
          );
        })
        .join("") +
      "</div>"
    );
  }

  function quizSetupView() {
    return (
      '<section class="card hero"><h2>Kiểm tra</h2><p class="muted">Có hai kiểu: chọn đúng nghĩa tiếng Việt, hoặc nghe rồi chọn từ tiếng Anh.</p>' +
      '<div class="stack" style="margin-top:14px">' +
      '<button class="btn" data-quiz="meaning-today" type="button">Chọn nghĩa đúng · hôm nay</button>' +
      '<button class="btn-lite" data-quiz="listen-today" type="button">Nghe chọn từ · hôm nay</button>' +
      '<button class="btn-ghost" data-quiz="meaning-all" type="button">Chọn nghĩa đúng · ngẫu nhiên</button>' +
      '<button class="btn-ghost" data-quiz="listen-all" type="button">Nghe chọn từ · ngẫu nhiên</button>' +
      "</div><p class='muted' style='margin-top:14px'>Tổng điểm đã làm: " +
      state.quizCorrect +
      " / " +
      state.quizTotal +
      "</p></section>"
    );
  }

  function shuffle(arr) {
    const a = arr.slice();
    for (let i = a.length - 1; i > 0; i -= 1) {
      const j = Math.floor(Math.random() * (i + 1));
      const t = a[i];
      a[i] = a[j];
      a[j] = t;
    }
    return a;
  }

  function todayPool() {
    const day = state.startDate ? dayNumber(state.startDate, new Date()) : 0;
    const a = day >= 1 && day <= 30 ? newWordsOn(day) : [];
    const b = day ? reviewWordsOn(Math.max(day, 1)) : [];
    const seen = new Set();
    const out = [];
    a.concat(b).forEach((w) => {
      if (!seen.has(w.id)) {
        seen.add(w.id);
        out.push(w);
      }
    });
    return out;
  }

  function startQuiz(kind) {
    const listen = kind.startsWith("listen");
    const pool = kind.endsWith("today") ? todayPool() : allWords;
    const source = pool.length >= 4 ? pool : allWords;
    const qs = shuffle(source).slice(0, Math.min(10, source.length)).map((w) => {
      const others = shuffle(allWords.filter((x) => x.id !== w.id)).slice(0, 3);
      const choices = shuffle([w].concat(others));
      return { word: w, choices: choices, listen: listen, picked: null };
    });
    view = { name: "quiz", questions: qs, index: 0, kind: kind };
    render();
  }

  function quizPlayView() {
    const { questions, index } = view;
    if (!questions.length) {
      return '<section class="card empty"><p>Chưa đủ từ để kiểm tra.</p><button class="btn" data-back-quiz type="button">Quay lại</button></section>';
    }
    if (index >= questions.length) {
      const right = questions.filter((q) => q.picked === q.word.id).length;
      return (
        '<section class="card hero"><h2>Kết quả</h2><p class="score">' +
        right +
        "/" +
        questions.length +
        '</p><p class="muted">Anh trả lời đúng ' +
        right +
        " câu.</p><div class='btn-row'><button class='btn' data-quiz='" +
        view.kind +
        "' type='button'>Làm bộ khác</button><button class='btn-ghost' data-back-quiz type='button'>Về menu kiểm tra</button></div></section>"
      );
    }
    const q = questions[index];
    const w = q.word;
    const prompt = q.listen
      ? '<button class="btn" data-say="' + escapeHtml(w.w) + '" data-audio="' + escapeHtml(clipPath(w.w)) + '" type="button">Nghe từ</button><p class="muted" style="margin-top:10px">Chọn đúng từ anh vừa nghe</p>'
      : '<div class="quiz-q">' + escapeHtml(w.w) + "</div>" + ipaBlock(w.ipa, "div", ' style="text-align:center"') + "<p class='muted' style='text-align:center;margin-top:8px'>Nghĩa nào đúng?</p>";
    const choices = q.choices
      .map((c) => {
        let cls = "choice";
        if (q.picked) {
          if (c.id === w.id) cls += " ok";
          else if (c.id === q.picked) cls += " bad";
        }
        const label = q.listen ? escapeHtml(c.w) : escapeHtml(c.m);
        return '<button class="' + cls + '" data-pick="' + escapeHtml(c.id) + '" type="button"' + (q.picked ? " disabled" : "") + ">" + label + "</button>";
      })
      .join("");
    const next = q.picked
      ? '<button class="btn" id="nextQ" type="button" style="width:100%;margin-top:14px">' +
        (index === questions.length - 1 ? "Xem kết quả" : "Câu tiếp") +
        "</button>"
      : "";
    return (
      '<button class="back" data-back-quiz type="button">← Kiểm tra</button><p class="muted">Câu ' +
      (index + 1) +
      " / " +
      questions.length +
      '</p><section class="card">' +
      prompt +
      '<div class="choices">' +
      choices +
      "</div>" +
      next +
      "</section>"
    );
  }

  function topicsView() {
    const q = (view.search || "").trim().toLowerCase();
    const items = topics
      .map((t) => {
        const n = t.words.length;
        const k = t.words.filter((w) => state.known[w.w]).length;
        return (
          '<button class="topic-row" data-topic="' +
          t.id +
          '" type="button"><div class="word-main"><div class="word-en">' +
          escapeHtml(t.name) +
          '</div><div class="muted">' +
          k +
          " / " +
          n +
          ' từ đã nhớ</div><div class="bar"><span style="width:' +
          Math.round((k / n) * 100) +
          '%"></span></div></div><span class="pill">' +
          n +
          "</span></button>"
        );
      })
      .join("");
    const hits = q
      ? allWords.filter(
          (w) =>
            w.w.toLowerCase().includes(q) ||
            w.m.toLowerCase().includes(q) ||
            w.topic.toLowerCase().includes(q)
        )
      : [];
    return (
      '<section class="card hero"><h2>Chủ đề</h2><p class="muted">' + escapeHtml(phaseMeta.topicsHint) + '</p><input class="search" id="searchBox" type="search" placeholder="Tìm từ hoặc nghĩa..." value="' +
      escapeHtml(view.search || "") +
      '"></section>' +
      (q
        ? '<p class="section-title">Kết quả</p><div class="stack">' +
          (hits.length ? wordButtons(hits) : '<div class="card empty">Không thấy từ nào.</div>') +
          "</div>"
        : '<div class="stack">' + items + "</div>")
    );
  }

  function topicDetail(id) {
    const t = topics.find((x) => x.id === id);
    if (!t) return topicsView();
    const words = t.words.map((w) => byId[w.w]);
    return (
      '<button class="back" data-tabjump="topics" type="button">← Chủ đề</button><section class="card hero"><h2>' +
      escapeHtml(t.name) +
      '</h2><p class="muted">' +
      t.words.length +
      " từ · đã nhớ " +
      t.words.filter((w) => state.known[w.w]).length +
      '</p><button class="btn" data-deck-topic="' +
      t.id +
      '" type="button" style="margin-top:12px">Học thẻ chủ đề này</button></section><div class="stack" style="margin-top:12px">' +
      wordButtons(words) +
      "</div>"
    );
  }

  function calendarView() {
    const day = state.startDate ? dayNumber(state.startDate, new Date()) : 0;
    const cells = [];
    for (let d = 1; d <= 30; d += 1) {
      const words = newWordsOn(d);
      const k = words.filter((w) => state.known[w.id]).length;
      const topicsIn = Array.from(new Set(words.map((w) => w.topic)));
      const label = topicsIn.length === 1 ? topicsIn[0] : topicsIn[0] + " +";
      const cls = "day" + (d === day ? " today" : "") + (k === words.length && words.length ? " done" : "");
      cells.push(
        '<button class="' +
          cls +
          '" data-cal="' +
          d +
          '" type="button"><b>Ngày ' +
          d +
          "</b><small>" +
          words.length +
          " từ</small><small>" +
          escapeHtml(label) +
          "</small></button>"
      );
    }
    return (
      '<section class="card hero"><h2>Lịch 30 ngày</h2><p class="muted">' +
      (state.startDate ? "Giai đoạn này bắt đầu từ " + state.startDate + ". Mỗi ngày học từ mới, rồi ôn lại sau 1, 3, 7 và 14 ngày." : "Chưa chọn ngày bắt đầu.") +
      "</p>" +
      startDateForm(state.startDate) +
      '</section><div class="calendar" style="margin-top:12px">' +
      cells.join("") +
      "</div>"
    );
  }

  function calendarDay(d) {
    const words = newWordsOn(d);
    const review = reviewWordsOn(d);
    return (
      '<button class="back" data-tabjump="calendar" type="button">← Lịch</button><section class="card hero"><h2>Ngày ' +
      d +
      '</h2><p class="muted">' +
      words.length +
      " từ mới, " +
      review.length +
      " từ ôn tập.</p></section><p class='section-title'>Từ mới</p><div class='stack'>" +
      wordButtons(words) +
      "</div><p class='section-title'>Ôn tập</p><div class='stack'>" +
      (review.length ? wordButtons(review, "review") : '<div class="card empty">Không có từ ôn.</div>') +
      "</div>"
    );
  }

  function wordModal(id) {
    const w = byId[id];
    if (!w) return;
    const known = !!state.known[w.id];
    const box = document.createElement("div");
    box.className = "modal-bg";
    box.innerHTML =
      '<div class="modal" role="dialog" aria-label="' +
      escapeHtml(w.w) +
      '"><button class="back" data-close type="button">Đóng</button><p class="pos">' +
      escapeHtml(w.p) +
      " · " +
      escapeHtml(w.topic) +
      '</p><h2 style="font-size:36px;letter-spacing:-0.04em">' +
      escapeHtml(w.w) +
      "</h2>" +
      ipaBlock(w.ipa, "div", ' style="font-size:22px"') +
      '<p style="font-size:20px;font-weight:700;margin:8px 0 12px">' +
      escapeHtml(w.m) +
      '</p><button class="btn" data-say="' +
      escapeHtml(w.w) +
      '" data-audio="' +
      escapeHtml(clipPath(w.w)) +
      '" type="button">Nghe từ</button>' +
      examplesHtml(w) +
      '<div class="btn-row"><button class="btn" data-setknow="' +
      escapeHtml(w.id) +
      '" data-val="1" type="button">' +
      (known ? "Đã nhớ ✓" : "Đánh dấu đã nhớ") +
      '</button><button class="btn-ghost" data-setknow="' +
      escapeHtml(w.id) +
      '" data-val="0" type="button">Chưa nhớ</button></div></div>';
    box.addEventListener("click", function (e) {
      const t = e.target.closest("[data-close], [data-say], [data-setknow]");
      if (e.target === box || (t && t.hasAttribute("data-close"))) {
        box.remove();
        return;
      }
      if (t && t.dataset.say) {
        e.stopPropagation();
        speak(t.dataset.say, t.dataset.audio);
        return;
      }
      if (t && t.dataset.setknow) {
        if (t.dataset.val === "1") state.known[t.dataset.setknow] = true;
        else delete state.known[t.dataset.setknow];
        saveState();
        box.remove();
        render();
      }
    });
    document.body.appendChild(box);
  }

  function mainHtml() {
    if (tab === "today") {
      if (view.name === "calday") return calendarDay(view.day);
      return todayView();
    }
    if (tab === "cards") {
      if (view.name === "flash") return flashView();
      return cardsSetupView();
    }
    if (tab === "quiz") {
      if (view.name === "quiz") return quizPlayView();
      return quizSetupView();
    }
    if (tab === "topics") {
      if (view.name === "topic") return topicDetail(view.topicId);
      return topicsView();
    }
    if (tab === "calendar") {
      if (view.name === "calday") return calendarDay(view.day);
      return calendarView();
    }
    return todayView();
  }

  function render() {
    renderChip();
    document.getElementById("rateSelect").value = state.rate;
    const kicker = document.getElementById("phaseKicker");
    if (kicker) kicker.textContent = phaseMeta.name + " · 30 ngày";
    document.querySelectorAll("[data-phase]").forEach((b) => {
      b.classList.toggle("on", b.dataset.phase === state.phase);
    });
    document.querySelectorAll(".tab").forEach((b) => {
      b.classList.toggle("on", b.dataset.tab === tab);
    });
    document.getElementById("main").innerHTML = mainHtml();
    if (view.name === "quiz" && view.questions && view.questions[view.index] && view.questions[view.index].listen && !view.questions[view.index].picked) {
      const qw = view.questions[view.index].word;
      speak(qw.w, clipPath(qw.w));
    }
    const search = document.getElementById("searchBox");
    if (search) {
      search.focus();
      const v = search.value;
      search.setSelectionRange(v.length, v.length);
    }
  }

  document.getElementById("rateSelect").addEventListener("change", function (e) {
    state.rate = e.target.value;
    saveState();
    applyRate();
  });

  document.querySelector(".tabbar").addEventListener("click", function (e) {
    const b = e.target.closest(".tab");
    if (!b) return;
    tab = b.dataset.tab;
    view = { name: "home" };
    render();
  });

  document.querySelector(".phase-switch").addEventListener("click", function (e) {
    const b = e.target.closest("[data-phase]");
    if (!b || b.dataset.phase === state.phase) return;
    state.phase = b.dataset.phase;
    loadPhaseData();
    saveState();
    tab = "today";
    view = { name: "home" };
    render();
  });

  document.getElementById("main").addEventListener("click", function (e) {
    const t = e.target.closest(
      "[data-phase], [data-say], [data-open], [data-go-cards], [data-go-quiz], [data-tabjump], [data-deck], [data-deck-topic], [data-back-cards], [data-back-quiz], [data-know], [data-quiz], [data-pick], #nextQ, #flashCard, #flipBtn, #saveStart, [data-topic], [data-cal]"
    );
    if (!t) return;
    if (t.dataset.phase) {
      if (t.dataset.phase !== state.phase) {
        state.phase = t.dataset.phase;
        loadPhaseData();
        saveState();
        tab = "today";
        view = { name: "home" };
        render();
      }
      return;
    }
    if (t.dataset.say) {
      e.preventDefault();
      e.stopPropagation();
      speak(t.dataset.say, t.dataset.audio);
      return;
    }
    if (t.dataset.open) {
      wordModal(t.dataset.open);
      return;
    }
    if (t.id === "saveStart") {
      const v = document.getElementById("startDateInput").value;
      if (!v) return;
      state.startDate = v;
      saveState();
      render();
      return;
    }
    if (t.dataset.goCards) {
      tab = "cards";
      startDeck(t.dataset.goCards);
      return;
    }
    if (t.dataset.goQuiz) {
      tab = "quiz";
      startQuiz("meaning-today");
      return;
    }
    if (t.dataset.tabjump) {
      tab = t.dataset.tabjump;
      view = { name: "home" };
      render();
      return;
    }
    if (t.dataset.deckTopic) {
      const tp = topics.find((x) => x.id === t.dataset.deckTopic);
      tab = "cards";
      view.topicWords = tp.words.map((w) => byId[w.w]);
      startDeck("topic");
      return;
    }
    if (t.dataset.deck) {
      startDeck(t.dataset.deck);
      return;
    }
    if (t.hasAttribute("data-back-cards")) {
      view = { name: "home" };
      render();
      return;
    }
    if (t.hasAttribute("data-back-quiz")) {
      view = { name: "home" };
      render();
      return;
    }
    if (t.id === "flashCard" || t.id === "flipBtn") {
      view.flipped = !view.flipped;
      render();
      return;
    }
    if (t.dataset.know) {
      const w = view.deck[view.index];
      if (t.dataset.know === "1") state.known[w.id] = true;
      else delete state.known[w.id];
      saveState();
      view.index += 1;
      view.flipped = false;
      render();
      return;
    }
    if (t.dataset.quiz) {
      startQuiz(t.dataset.quiz);
      return;
    }
    if (t.dataset.pick && view.questions) {
      const q = view.questions[view.index];
      if (q.picked) return;
      q.picked = t.dataset.pick;
      state.quizTotal += 1;
      if (q.picked === q.word.id) state.quizCorrect += 1;
      saveState();
      render();
      return;
    }
    if (t.id === "nextQ") {
      view.index += 1;
      render();
      return;
    }
    if (t.dataset.topic) {
      view = { name: "topic", topicId: t.dataset.topic };
      render();
      return;
    }
    if (t.dataset.cal) {
      tab = "calendar";
      view = { name: "calday", day: Number(t.dataset.cal) };
      render();
    }
  });

  document.getElementById("main").addEventListener("input", function (e) {
    if (e.target.id === "searchBox") {
      view.search = e.target.value;
      render();
    }
  });

  render();
})();
