/* 전기기사 암기장 · 전기기술사 암기장 — 순수 JS (의존성 없음) */
(function () {
  'use strict';

  var KEY_WRONG = 'eeh:cbt:wrong:v1';
  var KEY_DONE = 'eeh:memo:done:v1';
  var KEY_SET = 'eeh:cbt:settings:v1';
  var KEY_PE_WRONG = 'eeh:pe:wrong:v1';
  var KEY_STREAK = 'eeh:streak:v1';
  var KEY_PROG = 'eeh:cbt:progress:v1';

  /* 시험 일정 — 웹에서 확인한 공고 기준(아래 출처 참고). 날짜를 지어내지 않는다.
     2026년: 고용노동부 「2026년도 국가기술자격 검정시행계획」(2025.12.4 재공고) 기준,
       기사 1·2·3회 모두 시행. 1회 필기 1.30~3.3 / 2회 5.9~5.29 / 3회 8.7~9.1,
       실기 1회 4.18~5.6 / 2회 7.18~8.5 / 3회 10.24~11.13, 최종 발표 6.5·6.12 / 9.4·9.11 / 12.11·12.18.
     2027년: 고용노동부 공고 제2026-518호 「2027년도 국가기술자격 검정시행계획」(2026.11.23)
       · 큐넷 2027년도 시행계획 공고(제2026-195호, 2026.11.27) 기준.
       1회 필기 2.12~3.2(필답형 4.18) / 2회 필기 5.7~5.26(필답형 7.10) / 3회 필기 8.13~9.1(필답형 11.6).
       3회 최종 발표일은 공고에 '12월 중'으로만 나와 있어 final을 비워 둔다. */
  var EXAM_SCHEDULE = [
    { year: 2026, round: 1, apply: '2026-01-12~01-15', writtenStart: '2026-01-30', writtenEnd: '2026-03-03', writtenResult: '2026-03-11', practical: '2026-04-18~05-06', final: '2026-06-12' },
    { year: 2026, round: 2, apply: '2026-04-20~04-23', writtenStart: '2026-05-09', writtenEnd: '2026-05-29', writtenResult: '2026-06-10', practical: '2026-07-18~08-05', final: '2026-09-11' },
    { year: 2026, round: 3, apply: '2026-07-20~07-23', writtenStart: '2026-08-07', writtenEnd: '2026-09-01', writtenResult: '2026-09-09', practical: '2026-10-24~11-13', final: '2026-12-18' },
    { year: 2027, round: 1, apply: '2027-01-18~01-21', writtenStart: '2027-02-12', writtenEnd: '2027-03-02', writtenResult: '2027-03-10', practical: '2027-04-17~05-04 (필답형 4.18)', final: '2027-06-11' },
    { year: 2027, round: 2, apply: '2027-04-12~04-15', writtenStart: '2027-05-07', writtenEnd: '2027-05-26', writtenResult: '2027-06-02', practical: '필답형 2027-07-10', final: '2027-09-10' },
    { year: 2027, round: 3, apply: '2027-07-20~07-23', writtenStart: '2027-08-13', writtenEnd: '2027-09-01', writtenResult: '2027-09-08', practical: '2027-10-30~11-19 (필답형 11.06)', final: null }
  ];

  /* 건축전기설비기술사 2027년 일정 — 고용노동부 공고 제2026-518호
     「2027년도 국가기술자격 검정시행계획」(2026.11.23) · 큐넷 기준.
     확인된 것만 적는다: 142·143회의 필기 발표·면접·최종일은 공고에 없어
     null로 두고, 화면에는 '미정'으로 표시한다. 날짜를 지어내지 않는다. */
  var PE_SCHEDULE = [
    { year: 2027, round: 141, apply: '1.5~1.8', written: '2027-01-30', writtenResult: '2027-03-17', practical: '2027-05-01~05-14', final: '2027-05-28' },
    { year: 2027, round: 142, apply: '4.5~4.8', written: '2027-05-22', writtenResult: null, practical: null, final: null },
    { year: 2027, round: 143, apply: '7.12~7.15', written: '2027-08-21', writtenResult: null, practical: null, final: null }
  ];
  var SUBJECTS = ['전기자기학', '전력공학', '전기기기', '회로이론 및 제어공학', '전기설비기술기준'];
  var SUBJECT_SLUGS = ['electromagnetism', 'power-engineering', 'electrical-machines', 'circuit-theory', 'electrical-codes'];
  /* 과목 페이지에서 오는 ?subject=슬러그·과목명·번호, ?count=5|10|20, ?start=1 을 읽는다.
     start=1이 없으면 과목만 선택하고, 있으면 해당 과목으로 바로 문제를 시작한다. */
  var YT_CHANNEL = 'https://www.youtube.com/channel/UCs3SegRvTvwPMO3qzTFH2sg';
  var YT_EE_1 = 'https://www.youtube.com/playlist?list=PLTiXlPOZ_1ww';
  var YT_EE_1_VIDEO = 'https://youtube.com/shorts/skX3g6QwHdc';

  /* 의견·오류 제보 구글 폼 (구분·문항 ID / 상세 내용 프리필) */
  var OPINION_FORM = 'https://docs.google.com/forms/d/e/1FAIpQLSecEL8gvC9zXo7qTfuXjJbyq5QOgCZWxku86XUJr6jG2xiXqA/viewform';
  var OPINION_ENTRY_ID = 'entry.36151199';
  var OPINION_ENTRY_DETAIL = 'entry.1502833949';
  var OPINION_LABEL = '💬 의견 · 오류 제보';

  /* 크몽 전자책 — 『건축전기설비기술사 다빈출 100선 서브노트 (215쪽)』 10,000원 */
  var EBOOK_URL = 'https://kmong.com/gig/900666';
  var EBOOK_LABEL = '📘 100선 서브노트 전자책';

  var S = {
    questions: [],
    cards: [],
    cardById: {},
    peQuestions: [],
    wrong: {},
    done: {},
    peWrong: {},
    settings: { subject: -1, count: 5 },
    quiz: null,
    chapter: 'all',
    search: '',
    allFlipped: false,
    mode: 'exam',
    peSet: 'mix',
    peCount: 5,
    pe: null,
    streak: null,
    progress: null
  };

  /* ---------- storage ---------- */
  function read(key, fallback) {
    try {
      var raw = localStorage.getItem(key);
      return raw ? JSON.parse(raw) : fallback;
    } catch (e) { return fallback; }
  }
  function write(key, value) {
    try { localStorage.setItem(key, JSON.stringify(value)); } catch (e) {}
  }

  /* ---------- utils ---------- */
  function $(sel, root) { return (root || document).querySelector(sel); }
  function el(tag, cls, text) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text != null) n.textContent = text;
    return n;
  }
  function shuffle(arr) {
    var a = arr.slice();
    for (var i = a.length - 1; i > 0; i--) {
      var j = Math.floor(Math.random() * (i + 1));
      var t = a[i]; a[i] = a[j]; a[j] = t;
    }
    return a;
  }
  function num(n) { return '①②③④'[n - 1] || ''; }
  function shortText(t, n) {
    t = String(t || '').replace(/\s+/g, ' ').trim();
    return t.length > n ? t.slice(0, n - 1) + '…' : t;
  }

  /* ---------- rich text: KaTeX 수식($...$) + 도해/표 ---------- */
  function escapeHTML(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function katexHTML(tex, display) {
    var K = window.katex;
    if (K && K.renderToString) {
      try {
        return K.renderToString(tex, { displayMode: !!display, throwOnError: false, strict: false });
      } catch (e) { /* fall through */ }
    }
    return escapeHTML(display ? '$$' + tex + '$$' : '$' + tex + '$');
  }
  var MATH_RE = /\$\$([\s\S]+?)\$\$|\$([^$\n]+?)\$/g;
  function richHTML(text) {
    var src = String(text == null ? '' : text), out = '', i = 0, m;
    MATH_RE.lastIndex = 0;
    while ((m = MATH_RE.exec(src))) {
      out += escapeHTML(src.slice(i, m.index));
      out += m[1] != null ? katexHTML(m[1], true) : katexHTML(m[2], false);
      i = MATH_RE.lastIndex;
    }
    return out + escapeHTML(src.slice(i));
  }
  function rich(node, text) {
    if (!node) return;
    node.innerHTML = richHTML(text);
  }
  function plainText(text) {
    return String(text == null ? '' : text).replace(/\$\$/g, '').replace(/\$/g, '');
  }
  function sanitizeMarkup(html) {
    var box = document.createElement('div');
    box.innerHTML = String(html || '');
    Array.prototype.forEach.call(box.querySelectorAll('script,iframe,object,embed,link,meta'), function (n) {
      n.parentNode.removeChild(n);
    });
    Array.prototype.forEach.call(box.querySelectorAll('*'), function (n) {
      Array.prototype.slice.call(n.attributes).forEach(function (a) {
        if (/^on/i.test(a.name) || /^javascript:/i.test(a.value)) n.removeAttribute(a.name);
      });
    });
    return box.innerHTML;
  }
  function setFigure(node, html) {
    if (!node) return;
    if (!html) { node.hidden = true; node.innerHTML = ''; return; }
    node.innerHTML = sanitizeMarkup(html);
    node.hidden = false;
  }
  function opinionUrl(idLabel, detail) {
    var url = OPINION_FORM + '?usp=pp_url';
    if (idLabel) url += '&' + OPINION_ENTRY_ID + '=' + encodeURIComponent(idLabel);
    if (detail) url += '&' + OPINION_ENTRY_DETAIL + '=' + encodeURIComponent(detail);
    return url;
  }

  /* ---------- data ---------- */
  function loadData() {
    return Promise.all([
      fetch('data/questions.json?v=4').then(function (r) { return r.json(); }),
      fetch('data/flashcards.json?v=108').then(function (r) { return r.json(); }),
      fetch('data/pe_questions.json?v=4').then(function (r) { return r.json(); })
    ]).then(function (res) {
      S.questions = res[0];
      S.cards = res[1].slice().sort(function (a, b) { return a.rank - b.rank; });
      S.cards.forEach(function (c) { S.cardById[c.id] = c; });
      S.peQuestions = res[2].filter(function (q) { return q.cards && q.cards.length; });
      S.wrong = read(KEY_WRONG, {});
      S.done = read(KEY_DONE, {});
      S.peWrong = read(KEY_PE_WRONG, {});
      S.streak = read(KEY_STREAK, null) || { last: null, count: 0, dates: [], dailyDone: {} };
      S.progress = read(KEY_PROG, null) || freshProgress();
      var st = read(KEY_SET, null);
      if (st && typeof st.subject === 'number') S.settings = st;
      buildSubjectChips();
      buildQuizSetup();
      applySubjectParam();
      buildMemo();
      buildPeExam();
      renderWrong();
      renderPeWrong();
      renderStats();
      renderDaily();
      renderPeDaily();
      renderSideYt();
    }).catch(function (err) {
      console.error(err);
      var p = $('#quizSetup');
      if (p) p.innerHTML = '<p class="empty">문제 데이터를 불러오지 못했습니다. 새로고침해 주세요.</p>';
    });
  }

  function pool() {
    return S.settings.subject < 0
      ? S.questions
      : S.questions.filter(function (q) { return q.subject === S.settings.subject; });
  }

  function renderStats() {
    renderDaily();
    var line = $('#statsLine');
    if (!line) return;
    line.innerHTML = '';
    var items = [
      '<b>' + S.questions.length.toLocaleString('ko-KR') + '</b>문항 CBT',
      '<b>' + S.cards.length + '</b>선 기술사 답안',
      '<b>' + S.peQuestions.length + '</b>문항 기술사 기출',
      '오답 <b>' + Object.keys(S.wrong).length + '</b>개 저장',
      '암기 완료 <b>' + Object.keys(S.done).length + '/' + S.cards.length + '</b>'
    ];
    items.forEach(function (t) {
      var li = el('li'); li.innerHTML = t; line.appendChild(li);
    });
  }

  function renderSideYt() {
    var box = $('#sideYt');
    if (!box) return;
    box.innerHTML = '';
    box.appendChild(el('p', 'yt-title', '▶ 유튜브 해설'));
    var a = el('a', 'yt-link', '전기 기사·기술사 채널에서 도해 해설 보기');
    a.href = YT_CHANNEL; a.target = '_blank'; a.rel = 'noopener';
    box.appendChild(a);
    var a2 = el('a', 'yt-link', '전기기사 1과목 전기자기학 재생목록');
    a2.href = YT_EE_1; a2.target = '_blank'; a2.rel = 'noopener';
    box.appendChild(a2);
  }


  /* ================= 오늘의 학습 (1단계) =================
     - 오늘의 10문제: 날짜(YYYYMMDD)를 씨드로 한 결정적 출제. 과목별 2문제씩.
       새로고침해도 같은 날짜엔 같은 10문제(순서는 섞일 수 있음).
     - 연속 학습일: 문제를 풀거나 기술사 '이해 완료/다시 볼 문제'를 누른 날을 기록.
     - 과목별 진도: 이 기기에서 푼 기록(새로 쌓는 progress)과 남은 오답 수(기존 wrong) 기준.
       기존에는 과목별 '푼 문제 수' 자체가 저장돼 있지 않았으므로, 과거 기록은 0부터
       다시 쌓인다. (오답 수는 기존 데이터 그대로 보여 준다.)
     - D-Day: EXAM_SCHEDULE에서 다음 필기시험 시작일을 고른다. 남은 일정이 없으면
       '일정 미확인' 문구를 보여 주고 날짜를 지어내지 않는다. */
  function pad2(n) { return (n < 10 ? '0' : '') + n; }
  function todayStr(d) {
    d = d || new Date();
    return d.getFullYear() + '-' + pad2(d.getMonth() + 1) + '-' + pad2(d.getDate());
  }
  function parseYMD(s) {
    var a = String(s).split('-');
    return new Date(parseInt(a[0], 10), parseInt(a[1], 10) - 1, parseInt(a[2], 10));
  }
  function daysUntil(s) {
    var now = parseYMD(todayStr());
    return Math.round((parseYMD(s) - now) / 86400000);
  }
  function fmtMD(s) {
    if (!s) return '';
    var a = String(s).split('-');
    return parseInt(a[1], 10) + '.' + parseInt(a[2], 10);
  }
  function mulberry32(seed) {
    var a = seed >>> 0;
    return function () {
      a |= 0; a = (a + 0x6D2B79F5) | 0;
      var x = Math.imul(a ^ (a >>> 15), 1 | a);
      x = (x + Math.imul(x ^ (x >>> 7), 61 | x)) ^ x;
      return ((x ^ (x >>> 14)) >>> 0) / 4294967296;
    };
  }
  function seededShuffle(arr, rand) {
    var a = arr.slice();
    for (var i = a.length - 1; i > 0; i--) {
      var j = Math.floor(rand() * (i + 1));
      var tmp = a[i]; a[i] = a[j]; a[j] = tmp;
    }
    return a;
  }
  function dailyQuestions(dateStr) {
    var seed = parseInt(String(dateStr).replace(/-/g, ''), 10) || 0;
    var rand = mulberry32(seed);
    var out = [];
    SUBJECTS.forEach(function (name, i) {
      var pool = S.questions.filter(function (q) { return q.subject === i; });
      out = out.concat(seededShuffle(pool, rand).slice(0, 2));
    });
    return seededShuffle(out, rand);
  }
  function freshProgress() {
    var by = [];
    for (var i = 0; i < SUBJECTS.length; i++) by.push({ a: 0, c: 0 });
    return { bySubject: by, total: { a: 0, c: 0 } };
  }
  function touchStreak() {
    if (!S.streak) S.streak = { last: null, count: 0, dates: [], dailyDone: {} };
    var today = todayStr();
    if (S.streak.last === today) return;
    var y = new Date();
    y.setDate(y.getDate() - 1);
    S.streak.count = (S.streak.last === todayStr(y)) ? (S.streak.count || 0) + 1 : 1;
    S.streak.last = today;
    S.streak.dates = (S.streak.dates || []).concat([today]).slice(-90);
    write(KEY_STREAK, S.streak);
  }
  function recordProgress(id, correct) {
    if (!S.progress) S.progress = freshProgress();
    var q = S.questions.filter(function (x) { return x.id === id; })[0];
    if (!q || typeof q.subject !== 'number') return;
    var row = S.progress.bySubject[q.subject] || (S.progress.bySubject[q.subject] = { a: 0, c: 0 });
    row.a += 1;
    if (correct) row.c += 1;
    S.progress.total.a += 1;
    if (correct) S.progress.total.c += 1;
    write(KEY_PROG, S.progress);
  }
  function nextWrittenExam() {
    var today = todayStr();
    for (var i = 0; i < EXAM_SCHEDULE.length; i++) {
      var e = EXAM_SCHEDULE[i];
      if (today <= e.writtenEnd) return e;
    }
    return null;
  }
  function renderDaily() {
    var panel = $('#dailyPanel');
    if (!panel) return;
    var today = todayStr();
    var dd = $('#dailyDate');
    if (dd) dd.textContent = '(' + parseInt(today.slice(5, 7), 10) + '월 ' + parseInt(today.slice(8, 10), 10) + '일)';
    /* D-Day */
    var ex = nextWrittenExam();
    var label = $('#ddayLabel'), num = $('#ddayNum'), sub = $('#ddaySub');
    if (ex) {
      var during = today >= ex.writtenStart;
      if (label) label.textContent = ex.year + '년 제' + ex.round + '회 필기시험까지';
      if (num) num.textContent = during ? '진행 중' : 'D-' + daysUntil(ex.writtenStart);
      if (sub) sub.textContent = during
        ? '필기시험 기간 ' + fmtMD(ex.writtenStart) + '~' + fmtMD(ex.writtenEnd) + ' · CBT'
        : '필기 ' + fmtMD(ex.writtenStart) + '~' + fmtMD(ex.writtenEnd) + ' · 원서접수 ' + ex.apply.slice(5);
    } else {
      if (label) label.textContent = '다음 회차 일정 미확인';
      if (num) num.textContent = '—';
      if (sub) sub.textContent = '큐넷 공고에서 다음 시험 일정을 확인해 주세요.';
    }
    /* 스트릭 */
    var st = S.streak || { count: 0 };
    var sn = $('#streakNum');
    if (sn) sn.textContent = st.count || 0;
    var done = $('#dailyDone');
    if (done) done.hidden = !(S.streak && S.streak.dailyDone && S.streak.dailyDone[today]);
    /* 오답노트 모의고사 버튼 */
    var wb = $('#dailyWrongBtn');
    if (wb) {
      var n = Object.keys(S.wrong || {}).length;
      wb.textContent = n > 0 ? '📝 오답노트 모의고사 (' + n + '문항)' : '📝 오답노트 모의고사 (아직 오답 없음)';
      wb.disabled = n === 0;
    }
    /* 과목별 진도 */
    var box = $('#subjectProgress');
    if (box) {
      box.innerHTML = '';
      var wrongBySubject = [0, 0, 0, 0, 0];
      Object.keys(S.wrong || {}).forEach(function (id) {
        var q = S.questions.filter(function (x) { return x.id === id; })[0];
        if (q && typeof q.subject === 'number') wrongBySubject[q.subject] += 1;
      });
      SUBJECTS.forEach(function (name, i) {
        var row = (S.progress && S.progress.bySubject && S.progress.bySubject[i]) || { a: 0, c: 0 };
        var pct = row.a ? Math.round(row.c / row.a * 100) : 0;
        var wrap = el('div', 'prog-row');
        wrap.appendChild(el('span', 'prog-name', name));
        var bar = el('div', 'prog-bar');
        var fill = el('div', 'prog-fill');
        fill.style.width = pct + '%';
        bar.appendChild(fill);
        wrap.appendChild(bar);
        wrap.appendChild(el('span', 'prog-num',
          row.a ? row.a + '문제 · 정답률 ' + pct + '% · 오답 ' + wrongBySubject[i] + '개'
            : '아직 기록 없음 · 오답 ' + wrongBySubject[i] + '개'));
        box.appendChild(wrap);
      });
    }
    var mp = $('#memoProgressLine');
    if (mp) {
      var doneN = S.cards.filter(function (c) { return S.done[c.id]; }).length;
      mp.textContent = '기술사 100선 암기 완료 ' + doneN + '/' + S.cards.length + ' · 오답 ' +
        Object.keys(S.wrong || {}).length + '개 저장 중';
    }
    /* 일정 목록 */
    var list = $('#examScheduleList');
    if (list && !list.children.length) {
      EXAM_SCHEDULE.forEach(function (e) {
        var ended = today > e.writtenEnd;
        var li = el('li');
        li.textContent = e.year + '년 제' + e.round + '회 — 필기 ' + fmtMD(e.writtenStart) + '~' + fmtMD(e.writtenEnd) +
          ' · 발표 ' + fmtMD(e.writtenResult) + ' · 실기 ' + e.practical +
          ' · 최종 ' + (e.final ? fmtMD(e.final) : '12월 중 공고') + (ended ? ' (종료)' : '');
        list.appendChild(li);
      });
    }
  }

  /* ---------- 오늘의 기술사 1문제 + D-Day (2번) ---------- */
  /* 오늘의 기술사 1문제: 제3장 전원설비(전력설비) 단원 우선 — 4일 중 3일은 전원설비 문제, 1일은 전체에서 */
  var PE_DAILY_PRIORITY_CHAPTER = '제3장 전원설비';
  function peDailyQuestion(dateStr) {
    if (!S.peQuestions.length) return null;
    var seed = parseInt(String(dateStr).replace(/-/g, ''), 10) || 0;
    var rand = mulberry32(seed);
    var priority = S.peQuestions.filter(function (q) {
      return (q.cards || []).some(function (id) { return (S.cardById[id] || {}).chapter === PE_DAILY_PRIORITY_CHAPTER; });
    });
    if (priority.length && seed % 4 !== 0) {
      return priority[Math.floor(rand() * priority.length)];
    }
    var idx = Math.floor(rand() * S.peQuestions.length);
    return S.peQuestions[idx];
  }
  function nextPeExam(today) {
    today = today || todayStr();
    for (var i = 0; i < PE_SCHEDULE.length; i++) {
      if (today <= PE_SCHEDULE[i].written) return PE_SCHEDULE[i];
    }
    return null;
  }
  function renderPeDaily() {
    var panel = $('#peDailyPanel');
    if (!panel) return;
    var today = todayStr();
    var dd = $('#peDailyDate');
    if (dd) dd.textContent = '(' + parseInt(today.slice(5, 7), 10) + '월 ' + parseInt(today.slice(8, 10), 10) + '일)';
    /* D-Day — 건축전기설비기술사 기준, 전기기사 일정과 섞지 않는다 */
    var ex = nextPeExam(today);
    var label = $('#peDdayLabel'), num = $('#peDdayNum'), sub = $('#peDdaySub');
    if (ex) {
      var d = daysUntil(ex.written);
      if (label) label.textContent = ex.year + '년 제' + ex.round + '회 기술사 필기까지';
      if (num) num.textContent = d === 0 ? '오늘 필기시험' : 'D-' + d;
      if (sub) sub.textContent = '필기 ' + ex.written.slice(0, 4) + '.' + parseInt(ex.written.slice(5, 7), 10) + '.' + parseInt(ex.written.slice(8, 10), 10) + ' · 원서접수 ' + ex.apply;
    } else {
      if (label) label.textContent = '다음 회차 일정 미확인';
      if (num) num.textContent = '—';
      if (sub) sub.textContent = '큐넷 공고에서 다음 기술사 시험 일정을 확인해 주세요.';
    }
    /* 오늘의 1문제 */
    var q = peDailyQuestion(today);
    var meta = $('#peDailyMeta'), stem = $('#peDailyStem'), parts = $('#peDailyParts');
    if (q) {
      var card = S.cardById[q.cards[0]] || { chapter: '' };
      if (meta) meta.textContent = peExamOf(q) + ' · ' + q.kind + ' · ' + q.score + '점' + (card.chapter ? ' · ' + card.chapter : '');
      if (stem) stem.textContent = q.stem;
      if (parts) {
        parts.innerHTML = '';
        (q.parts || []).forEach(function (x) { parts.appendChild(el('li', null, x)); });
        parts.hidden = !(q.parts && q.parts.length);
      }
    } else {
      if (stem) stem.textContent = '문제 데이터를 불러오는 중입니다. 잠시 후 새로고침해 주세요.';
    }
    /* 일정 목록 (한 번만 채운다) */
    var list = $('#peScheduleList');
    if (list && !list.children.length) {
      PE_SCHEDULE.forEach(function (e) {
        var ended = today > e.written;
        var li = el('li');
        li.textContent = e.year + '년 제' + e.round + '회 — 필기 ' + fmtMD(e.written) + ' · 원서접수 ' + e.apply +
          ' · 필기 발표 ' + (e.writtenResult ? fmtMD(e.writtenResult) : '미정') +
          ' · 면접 ' + (e.practical || '미정') +
          ' · 최종 ' + (e.final ? fmtMD(e.final) : '미정') + (ended ? ' (종료)' : '');
        list.appendChild(li);
      });
    }
  }
  function showPeDailyAnswer() {
    var q = peDailyQuestion(todayStr());
    if (!q) { window.alert('문제 데이터를 불러오는 중입니다. 잠시 후 다시 눌러 주세요.'); return; }
    var card = S.cardById[q.cards[0]];
    if (!card) return;
    openDetail(card, q);
  }
  function startPeDailyQuiz() {
    var q = peDailyQuestion(todayStr());
    if (!q) { window.alert('문제 데이터를 불러오는 중입니다. 잠시 후 다시 눌러 주세요.'); return; }
    S.pe = { items: [q], idx: 0, seen: [], done: [], again: [] };
    $('#peSetup').hidden = true;
    $('#peResult').hidden = true;
    $('#pePlay').hidden = false;
    renderPeQuestion();
    scrollToPanel($('#pePlay'));
  }

  function startDailyQuiz() {
    if (!S.questions.length) { window.alert('문제 데이터를 불러오는 중입니다. 잠시 후 다시 눌러 주세요.'); return; }
    startQuiz(dailyQuestions(todayStr()));
    if (S.quiz) { S.quiz.daily = true; S.quiz.dailyDate = todayStr(); }
  }
  function startWrongMock() {
    if (!S.questions.length) { window.alert('문제 데이터를 불러오는 중입니다. 잠시 후 다시 눌러 주세요.'); return; }
    var list = wrongPool();
    if (!list.length) { window.alert('아직 오답이 없습니다. CBT를 풀다 틀린 문제가 쌓이면 여기서 모의고사로 풀 수 있어요.'); return; }
    startQuiz(list);
  }


  /* ---------- 과목 파라미터 (?subject= / ?count= / ?start=) ---------- */
  function subjectFromParam(raw) {
    if (raw == null) return -1;
    var key = String(raw).trim().toLowerCase();
    if (!key) return -1;
    var i = SUBJECT_SLUGS.indexOf(key);
    if (i > -1) return i;
    var n = parseInt(key, 10);
    if (!isNaN(n) && n >= 0 && n < SUBJECTS.length) return n;
    var j = SUBJECTS.indexOf(String(raw).trim());
    if (j > -1) return j;
    return -1;
  }
  function applySubjectParam() {
    var p;
    try { p = new URLSearchParams(location.search); } catch (e) { return; }
    var si = subjectFromParam(p.get('subject'));
    if (si < 0) return;
    S.settings.subject = si;
    var c = parseInt(p.get('count'), 10);
    if (c === 5 || c === 10 || c === 20) S.settings.count = c;
    write(KEY_SET, S.settings);
    syncChips();
    showView('quiz', false);
    if (p.get('start') === '1') startQuiz(null);
  }

  /* ---------- 기록 백업/복원 (2단계) ----------
     localStorage의 eeh:* 키만 JSON 파일로 내보내고 파일에서 다시 읽어들인다.
     가입 없이 파일로만 동작하며, 이메일 동기화는 하지 않는다. */
  var BACKUP_KEYS = [KEY_WRONG, KEY_DONE, KEY_SET, KEY_PE_WRONG, KEY_STREAK, KEY_PROG];
  var BACKUP_APP = 'electric-exam-hub';
  function backupMsg(text, ok) {
    var m = $('#backupMsg');
    if (m) { m.textContent = text; m.style.color = ok === false ? 'var(--bad)' : 'var(--ok)'; }
  }
  function backupRecords() {
    var records = {}, n = 0;
    BACKUP_KEYS.forEach(function (k) {
      var raw = null;
      try { raw = localStorage.getItem(k); } catch (e) { raw = null; }
      if (raw == null) return;
      try { records[k] = JSON.parse(raw); n++; } catch (e) { /* 손상된 값은 건너뛴다 */ }
    });
    var payload = { app: BACKUP_APP, version: 1, exportedAt: new Date().toISOString(), records: records };
    var blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    var link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    var d = new Date();
    var mm = String(d.getMonth() + 1); if (mm.length < 2) mm = '0' + mm;
    var dd = String(d.getDate()); if (dd.length < 2) dd = '0' + dd;
    link.download = 'eeh-backup-' + d.getFullYear() + mm + dd + '.json';
    document.body.appendChild(link); link.click();
    setTimeout(function () { URL.revokeObjectURL(link.href); link.remove(); }, 500);
    backupMsg(n ? '기록 ' + n + '개를 백업 파일로 저장했어요. 파일을 잘 보관해 주세요.' : '저장된 기록이 없어요. 문제를 먼저 풀어 보세요.');
  }
  function restoreRecords(file) {
    if (!file) return;
    var reader = new FileReader();
    reader.onload = function () {
      var data;
      try { data = JSON.parse(reader.result); } catch (e) {
        backupMsg('복원할 수 없는 파일이에요. 이 사이트에서 백업한 JSON 파일을 선택해 주세요.', false); return;
      }
      if (!data || typeof data !== 'object' || !data.records || typeof data.records !== 'object') {
        backupMsg('복원할 수 없는 파일이에요. 백업 파일 형식이 맞는지 확인해 주세요.', false); return;
      }
      if (data.app && data.app !== BACKUP_APP) {
        backupMsg('이 파일은 이 사이트의 백업 파일이 아니에요.', false); return;
      }
      var restored = 0, skipped = 0;
      BACKUP_KEYS.forEach(function (k) {
        if (!Object.prototype.hasOwnProperty.call(data.records, k)) return;
        var v = data.records[k];
        if (!v || typeof v !== 'object') { skipped++; return; }
        try { localStorage.setItem(k, JSON.stringify(v)); restored++; } catch (e) { skipped++; }
      });
      if (!restored) { backupMsg('복원할 기록이 파일에 없어요. 백업 파일을 다시 확인해 주세요.', false); return; }
      S.wrong = read(KEY_WRONG, {});
      S.done = read(KEY_DONE, {});
      S.peWrong = read(KEY_PE_WRONG, {});
      S.streak = read(KEY_STREAK, null) || { last: null, count: 0, dates: [], dailyDone: {} };
      S.progress = read(KEY_PROG, null) || freshProgress();
      var st = read(KEY_SET, null);
      if (st && typeof st.subject === 'number') S.settings = st;
      buildSubjectChips();
      renderWrong(); renderPeWrong(); renderStats(); renderDaily();
      backupMsg('기록 ' + restored + '개를 복원했어요.' + (skipped ? ' (건너뛴 항목 ' + skipped + '개)' : '') + ' 진도·오답·연속 학습이 바로 반영됐어요.');
    };
    reader.onerror = function () { backupMsg('파일을 읽지 못했어요. 다시 선택해 주세요.', false); };
    reader.readAsText(file);
  }

  /* ---------- tabs ---------- */
  var views = ['quiz', 'memo', 'wrong', 'qa', 'guide'];
  /* ?tab=pe 처럼 주소로 첫 화면을 정할 수 있게 한다. (pe = 전기기술사)
     pe/기술사 → memo, cbt/기사 → quiz, qa/qna/건의 → qa */
  var TAB_ALIAS = {
    pe: 'memo', tech: 'memo', '기술사': 'memo', engineer: 'memo', peexam: 'memo',
    cbt: 'quiz', ee: 'quiz', '기사': 'quiz', '전기기사': 'quiz',
    quiz: 'quiz', memo: 'memo', wrong: 'wrong', guide: 'guide',
    qa: 'qa', qna: 'qa', '건의': 'qa', '질문': 'qa', board: 'qa'
  };
  function viewFromQuery() {
    var raw = '';
    try { raw = new URLSearchParams(location.search).get('tab') || ''; } catch (e) { raw = ''; }
    var key = raw.trim().toLowerCase();
    if (Object.prototype.hasOwnProperty.call(TAB_ALIAS, key)) return TAB_ALIAS[key];
    return views.indexOf(key) > -1 ? key : '';
  }
  /* 탭을 직접 누르면 주소에서 tab 파라미터를 빼서, 새로고침해도 누른 탭이 유지되게 한다. */
  function urlForView(name) {
    var search = location.search;
    try {
      var p = new URLSearchParams(search);
      if (p.has('tab')) {
        p.delete('tab');
        var s = p.toString();
        search = s ? '?' + s : '';
      }
    } catch (e) { search = ''; }
    return search + '#' + name;
  }
  function showView(name, push) {
    if (views.indexOf(name) < 0) name = 'quiz';
    views.forEach(function (v) {
      var sec = $('#view-' + v);
      var on = v === name;
      if (sec) { sec.hidden = !on; sec.classList.toggle('is-active', on); }
    });
    Array.prototype.forEach.call(document.querySelectorAll('.tab'), function (b) {
      var on = b.getAttribute('data-view') === name;
      b.classList.toggle('is-active', on);
      b.setAttribute('aria-selected', on ? 'true' : 'false');
    });
    if (push && location.hash !== '#' + name) history.replaceState(null, '', urlForView(name));
    window.scrollTo({ top: 0, behavior: 'smooth' });
    if (name === 'wrong') { renderWrong(); renderPeWrong(); }
    if (name === 'qa') { qaLoad(); }
  }
  Array.prototype.forEach.call(document.querySelectorAll('.tab'), function (b) {
    b.addEventListener('click', function () { showView(b.getAttribute('data-view'), true); });
  });
  Array.prototype.forEach.call(document.querySelectorAll('[data-goto]'), function (b) {
    b.addEventListener('click', function () { showView(b.getAttribute('data-goto'), true); });
  });

  /* ---------- CBT setup ---------- */
  function buildSubjectChips() {
    var box = $('#subjectChips');
    if (!box) return;
    box.innerHTML = '';
    var all = el('button', 'chip', '전과목 랜덤');
    all.setAttribute('data-subject', '-1');
    box.appendChild(all);
    SUBJECTS.forEach(function (name, i) {
      var n = S.questions.filter(function (q) { return q.subject === i; }).length;
      var b = el('button', 'chip');
      b.setAttribute('data-subject', String(i));
      b.innerHTML = name + '<small>' + n + '문항</small>';
      box.appendChild(b);
    });
    Array.prototype.forEach.call(box.querySelectorAll('.chip'), function (b) {
      b.addEventListener('click', function () {
        S.settings.subject = parseInt(b.getAttribute('data-subject'), 10);
        write(KEY_SET, S.settings);
        syncChips();
      });
    });
    syncChips();
  }

  function syncChips() {
    Array.prototype.forEach.call(document.querySelectorAll('#subjectChips .chip'), function (b) {
      b.classList.toggle('is-on', parseInt(b.getAttribute('data-subject'), 10) === S.settings.subject);
    });
    Array.prototype.forEach.call(document.querySelectorAll('#countChips .chip'), function (b) {
      b.classList.toggle('is-on', parseInt(b.getAttribute('data-count'), 10) === S.settings.count);
    });
    var p = pool();
    var pc = $('#poolCount');
    if (pc) pc.textContent = '출제 가능 ' + p.length + '문항';
    var start = $('#startBtn');
    if (start) {
      start.textContent = (S.settings.subject < 0 ? '전과목 랜덤' : SUBJECTS[S.settings.subject]) +
        ' ' + S.settings.count + '문제 시작';
    }
  }

  function buildQuizSetup() {
    Array.prototype.forEach.call(document.querySelectorAll('#countChips .chip'), function (b) {
      b.addEventListener('click', function () {
        S.settings.count = parseInt(b.getAttribute('data-count'), 10);
        write(KEY_SET, S.settings);
        syncChips();
      });
    });
    syncChips();
    $('#startBtn').addEventListener('click', function () { startQuiz(null); });
    var db = $('#dailyBtn');
    if (db) db.addEventListener('click', startDailyQuiz);
    var dwb = $('#dailyWrongBtn');
    if (dwb) dwb.addEventListener('click', startWrongMock);
    var bb = $('#backupBtn');
    if (bb) bb.addEventListener('click', backupRecords);
    var rb = $('#restoreBtn');
    var rf = $('#restoreFile');
    if (rb && rf) {
      rb.addEventListener('click', function () { rf.click(); });
      rf.addEventListener('change', function () {
        if (rf.files && rf.files[0]) restoreRecords(rf.files[0]);
        rf.value = '';
      });
    }
    $('#wrongStartBtn').addEventListener('click', function () { startQuiz(wrongPool()); });
    $('#nextBtn').addEventListener('click', nextQuestion);
    $('#prevBtn').addEventListener('click', prevQuestion);
    $('#quitBtn').addEventListener('click', function () {
      if (S.quiz && S.quiz.idx > 0 && !window.confirm('지금까지 푼 기록만 남기고 그만둘까요?')) return;
      endQuiz(true);
    });
    $('#retryBtn').addEventListener('click', function () { startQuiz(null); });
    $('#retryWrongBtn').addEventListener('click', function () {
      var ids = (S.quiz && S.quiz.wrongIds) || [];
      var list = S.questions.filter(function (q) { return ids.indexOf(q.id) >= 0; });
      if (!list.length) { alert('틀린 문제가 없습니다.'); return; }
      startQuiz(shuffle(list));
    });
    $('#homeBtn').addEventListener('click', function () {
      $('#view-quiz').classList.remove('is-playing');
      $('#quizResult').hidden = true;
      $('#quizSetup').hidden = false;
      window.scrollTo({ top: 0, behavior: 'smooth' });
    });
  }

  function wrongPool() {
    var ids = Object.keys(S.wrong);
    return S.questions.filter(function (q) { return ids.indexOf(q.id) >= 0; });
  }

  function updateWrongButtons() {
    var n = Object.keys(S.wrong).length;
    var b1 = $('#wrongStartBtn');
    if (b1) {
      b1.hidden = n === 0;
      b1.textContent = '오답만 다시 풀기 (' + n + '문항)';
    }
    renderStats();
  }

  /* ---------- CBT play ---------- */
  function startQuiz(list) {
    var items = list && list.length ? shuffle(list) : shuffle(pool());
    if (!items.length) { alert('출제할 문제가 없습니다. 다른 과목을 선택해 주세요.'); return; }
    var count = list && list.length ? items.length : Math.min(S.settings.count, items.length);
    S.quiz = { items: items.slice(0, count), idx: 0, answers: [], wrongIds: [] };
    $('#view-quiz').classList.add('is-playing');
    $('#quizSetup').hidden = true;
    $('#quizResult').hidden = true;
    $('#quizPlay').hidden = false;
    renderQuestion();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function renderQuestion() {
    var q = S.quiz.items[S.quiz.idx];
    if (!q) { endQuiz(); return; }
    $('#qSubject').textContent = q.subjectName;
    $('#qProgress').textContent = (S.quiz.idx + 1) + ' / ' + S.quiz.items.length;
    $('#qBar').style.width = (S.quiz.idx / S.quiz.items.length * 100) + '%';
    $('#qText').innerHTML = richHTML(q.q);
    setFigure($('#qFig'), q.figure);

    var box = $('#qOptions');
    box.innerHTML = '';
    q.options.forEach(function (text, i) {
      var b = el('button', 'opt');
      b.type = 'button';
      b.appendChild(el('span', 'num', String(i + 1)));
      var ot = el('span', 'opt-text');
      rich(ot, text);
      b.appendChild(ot);
      b.addEventListener('click', function () { answer(i + 1); });
      box.appendChild(b);
    });

    /* 이미 푼 문제로 돌아왔으면 그때 고른 보기·정오답·해설을 그대로 다시 보여 준다 */
    var picked = S.quiz.answers[S.quiz.idx];
    if (picked) {
      paintAnswer(picked, false);
    } else {
      $('#qFeedback').hidden = true;
      $('#fbYt').hidden = true;
      $('#fbOpinion').hidden = true;
      $('#qBar').style.width = (S.quiz.idx / S.quiz.items.length * 100) + '%';
    }
    renderJump();
    updateQuizNav();
  }

  /* 정답 표시·해설 패널·유튜브/제보 링크를 그린다 (새로 풀 때·되돌아볼 때 공통) */
  function paintAnswer(pick, moveFocus) {
    var q = S.quiz.items[S.quiz.idx];
    var correct = pick === q.answer;

    Array.prototype.forEach.call($('#qOptions').children, function (btn, i) {
      btn.disabled = true;
      if (i + 1 === q.answer) btn.classList.add('is-correct');
      if (i + 1 === pick && !correct) btn.classList.add('is-wrong');
    });

    var title = $('#fbTitle');
    title.className = 'fb-title ' + (correct ? 'ok' : 'bad');
    if (correct) {
      title.textContent = '정답입니다';
    } else {
      title.textContent = '오답 · 정답은 ';
      var okOpt = document.createElement('span');
      rich(okOpt, num(q.answer) + ' ' + q.options[q.answer - 1]);
      title.appendChild(okOpt);
    }
    rich($('#fbExplain'), q.explain || '');
    var fbOp = $('#fbOpinion');
    if (fbOp) {
      fbOp.href = opinionUrl('전기기사 · ' + q.id, '문항: ' + shortText(plainText(q.q), 140));
      fbOp.hidden = false;
    }
    var yt = $('#fbYt');
    yt.innerHTML = '';
    var url = q.subject === 0 ? YT_EE_1_VIDEO : YT_CHANNEL;
    var label = q.subject === 0 ? '▶ 이 과목 유튜브 해설 영상 보기' : '📺 전기 기사·기술사 유튜브 채널';
    var a = el('a', 'yt-inline', label);
    a.href = url; a.target = '_blank'; a.rel = 'noopener';
    yt.appendChild(a);
    yt.hidden = false;
    $('#qFeedback').hidden = false;
    $('#qBar').style.width = ((S.quiz.idx + 1) / S.quiz.items.length * 100) + '%';
    if (moveFocus) $('#nextBtn').focus({ preventScroll: true });
  }

  /* 문제 번호 바로가기 숫자 칩 — 지금 위치, 맞힘, 틀림, 미응답을 구분해 보여 준다 */
  function renderJump() {
    var box = $('#qJump');
    if (!box || !S.quiz) return;
    box.innerHTML = '';
    S.quiz.items.forEach(function (q, i) {
      var picked = S.quiz.answers[i];
      var cls = 'qnum';
      if (i === S.quiz.idx) cls += ' is-cur';
      if (picked) cls += picked === q.answer ? ' ok' : ' bad';
      var b = el('button', cls, String(i + 1));
      b.type = 'button';
      b.setAttribute('aria-label', (i + 1) + '번 문제 · ' +
        (picked ? (picked === q.answer ? '맞힘' : '틀림') : '미응답'));
      if (i === S.quiz.idx) b.setAttribute('aria-current', 'true');
      b.addEventListener('click', function () { if (i !== S.quiz.idx) goToQuestion(i); });
      box.appendChild(b);
    });
  }

  function updateQuizNav() {
    if (!S.quiz) return;
    var n = S.quiz.items.length;
    var i = S.quiz.idx;
    var prev = $('#prevBtn'), next = $('#nextBtn');
    if (prev) prev.disabled = i <= 0;
    if (next) next.textContent = i >= n - 1 ? '결과 보기 ▶' : '다음 문제 ▶';
  }

  function goToQuestion(idx) {
    if (!S.quiz || idx < 0 || idx >= S.quiz.items.length) return;
    S.quiz.idx = idx;
    renderQuestion();
    scrollToPanel($('#quizPlay'));
  }

  function scrollToPanel(panel) {
    if (!panel) return;
    var top = panel.getBoundingClientRect().top + (window.pageYOffset || 0) - 70;
    window.scrollTo({ top: Math.max(0, top), behavior: 'smooth' });
  }

  function answer(pick) {
    var q = S.quiz.items[S.quiz.idx];
    if (!q || S.quiz.answers[S.quiz.idx]) return;
    var correct = pick === q.answer;
    S.quiz.answers[S.quiz.idx] = pick;
    if (!correct) S.quiz.wrongIds.push(q.id);
    recordResult(q.id, correct);
    paintAnswer(pick, true);
    renderJump();
    updateQuizNav();
  }

  function recordResult(id, correct) {
    recordProgress(id, correct);
    touchStreak();
    var rec = S.wrong[id];
    if (correct) {
      if (rec) {
        rec.n = (rec.n || 1) - 1;
        if (rec.n <= 0) delete S.wrong[id]; else S.wrong[id] = rec;
      }
    } else {
      S.wrong[id] = { n: (rec ? rec.n || 1 : 0) + 1, at: Date.now() };
    }
    write(KEY_WRONG, S.wrong);
    updateWrongButtons();
  }

  function nextQuestion() {
    if (!S.quiz) return;
    if (S.quiz.idx >= S.quiz.items.length - 1) { endQuiz(); return; }
    S.quiz.idx += 1;
    renderQuestion();
    scrollToPanel($('#quizPlay'));
  }

  function prevQuestion() {
    if (S.quiz && S.quiz.idx > 0) goToQuestion(S.quiz.idx - 1);
  }

  function endQuiz(quit) {
    var answered = S.quiz ? S.quiz.answers.filter(Boolean).length : 0;
    if (quit || !answered) {
      S.quiz = null;
      $('#view-quiz').classList.remove('is-playing');
      $('#quizPlay').hidden = true;
      $('#quizSetup').hidden = false;
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }
    var total = S.quiz.items.length;
    var right = 0;
    S.quiz.items.forEach(function (q, i) { if (S.quiz.answers[i] === q.answer) right++; });
    var pct = Math.round(right / total * 100);
    $('#quizPlay').hidden = true;
    $('#quizResult').hidden = false;
    $('#scoreNum').textContent = pct;
    $('#scoreRing').style.setProperty('--pct', pct + '%');
    var msg = pct >= 90 ? '합격권입니다. 이 감각을 유지하세요.' :
      pct >= 70 ? '좋습니다. 틀린 문제만 한 번 더 풀면 완성입니다.' :
      pct >= 50 ? '절반을 넘겼습니다. 해설을 읽고 오답을 정리해 보세요.' :
      '기본 개념부터 다시 정리해 보세요. 오답노트가 큰 도움이 됩니다.';
    if (S.quiz.daily && S.quiz.dailyDate) {
      if (!S.streak) S.streak = { last: null, count: 0, dates: [], dailyDone: {} };
      if (!S.streak.dailyDone) S.streak.dailyDone = {};
      S.streak.dailyDone[S.quiz.dailyDate] = true;
      write(KEY_STREAK, S.streak);
    }
    $('#scoreMsg').textContent = right + ' / ' + total + ' 정답 · ' + msg;
    var list = $('#resultList');
    list.innerHTML = '';
    S.quiz.items.forEach(function (q, i) {
      var ok = S.quiz.answers[i] === q.answer;
      var item = el('div', 'result-item ' + (ok ? 'ok' : 'bad'));
      var pq = el('p', 'q'); rich(pq, (i + 1) + '. ' + q.q); item.appendChild(pq);
      var pa = el('p', 'ans');
      rich(pa, (ok ? '○ ' : '✕ ') + '내 답 ' +
        (S.quiz.answers[i] ? num(S.quiz.answers[i]) + ' ' + q.options[S.quiz.answers[i] - 1] : '미응답') +
        ' · 정답 ' + num(q.answer) + ' ' + q.options[q.answer - 1]);
      item.appendChild(pa);
      list.appendChild(item);
    });
    renderStats();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  /* ================= 기술사: 모드 전환 ================= */
  function setMemoMode(mode) {
    S.mode = mode;
    Array.prototype.forEach.call(document.querySelectorAll('.mode-btn'), function (b) {
      var on = b.getAttribute('data-mode') === mode;
      b.classList.toggle('is-on', on);
      b.setAttribute('aria-selected', on ? 'true' : 'false');
    });
    $('#peExam').hidden = mode !== 'exam';
    $('#peCards').hidden = mode !== 'cards';
  }

  Array.prototype.forEach.call(document.querySelectorAll('.mode-btn'), function (b) {
    b.addEventListener('click', function () { setMemoMode(b.getAttribute('data-mode')); });
  });

  /* ================= 기술사: 기출문제 ================= */
  /* 회차→시행연도 (한국산업인력공단 기술사 시행공고, 연 3회 시행)
     120회 2020 · 131회 2023 · 132~134회 2024 · 135~137회 2025 · 138~140회 2026 */
  var PE_ROUND_YEAR = {
    120: 2020,
    131: 2023,
    132: 2024, 133: 2024, 134: 2024,
    135: 2025, 136: 2025, 137: 2025,
    138: 2026, 139: 2026, 140: 2026
  };

  /* '131-2-4' → '제131회(2023) 2교시 4번' 처럼 출제 시험을 읽기 쉬운 형태로 */
  function peExamLabel(code) {
    var p = String(code || '').split('-');
    var rnd = parseInt(p[0], 10);
    if (!rnd) return '';
    var sess = parseInt(p[1], 10);
    var no = parseInt(p[2], 10);
    var y = PE_ROUND_YEAR[rnd];
    return '제' + rnd + '회' + (y ? '(' + y + ')' : '') +
      (sess ? ' ' + sess + '교시' : '') + (no ? ' ' + no + '번' : '');
  }

  function peExamOf(q) {
    return peExamLabel(q.round + '-' + q.gi + '-' + (q.no || ''));
  }

  function peExamText(list) {
    return (list || []).map(peExamLabel).filter(Boolean).join(' · ');
  }

  function cardFreq(q) {
    var c = S.cardById[q.cards[0]];
    return c ? c.count : 1;
  }
  function cardChapterNo(q) {
    var c = S.cardById[q.cards[0]];
    return c ? c.chapterNo : 9;
  }

  var PE_SETS = [
    { id: 'mix', label: '빈출 + 저빈출 혼합' },
    { id: 'freq', label: '빈출 상위(5회 이상)' },
    { id: 'low', label: '저빈출(1~3회)' },
    { id: 'short', label: '단답형(1교시)' },
    { id: 'long', label: '서술형(2~4교시)' },
    { id: 'ch1', label: '제1장 전기이론' },
    { id: 'ch2', label: '제2장 전력부하' },
    { id: 'ch3', label: '제3장 전원설비' },
    { id: 'ch4', label: '제4장 배전설비' },
    { id: 'ch5', label: '제5장 반송설비' },
    { id: 'ch6', label: '제6장 정보설비' },
    { id: 'ch7', label: '제7장 방재설비' },
    { id: 'ch8', label: '제8장 기타설비' }
  ];

  function pePoolFor(setId) {
    var all = S.peQuestions;
    switch (setId) {
      case 'freq': return all.filter(function (q) { return cardFreq(q) >= 5; });
      case 'low': return all.filter(function (q) { return cardFreq(q) <= 3; });
      case 'short': return all.filter(function (q) { return q.gi === 1; });
      case 'long': return all.filter(function (q) { return q.gi > 1; });
      case 'ch1': case 'ch2': case 'ch3': case 'ch4':
      case 'ch5': case 'ch6': case 'ch7': case 'ch8':
        var k = parseInt(setId.slice(2), 10);
        return all.filter(function (q) { return cardChapterNo(q) === k; });
      default: return all;
    }
  }

  function pickQuestions(setId, count) {
    if (setId !== 'mix') return shuffle(pePoolFor(setId)).slice(0, count);
    var high = shuffle(S.peQuestions.filter(function (q) { return cardFreq(q) >= 5; }));
    var mid = shuffle(S.peQuestions.filter(function (q) { return cardFreq(q) === 4; }));
    var low = shuffle(S.peQuestions.filter(function (q) { return cardFreq(q) <= 3; }));
    var nHigh = Math.max(1, Math.round(count * 0.6));
    var nLow = Math.max(1, count - nHigh - 1);
    var nMid = count - nHigh - nLow;
    var out = high.slice(0, nHigh).concat(mid.slice(0, Math.max(0, nMid)), low.slice(0, nLow));
    if (out.length < count) {
      out = out.concat(shuffle(S.peQuestions.filter(function (q) { return out.indexOf(q) < 0; })).slice(0, count - out.length));
    }
    return shuffle(out).slice(0, count);
  }

  function buildPeExam() {
    var box = $('#peSetChips');
    if (!box) return;
    box.innerHTML = '';
    PE_SETS.forEach(function (s) {
      var b = el('button', 'chip' + (s.id === S.peSet ? ' is-on' : ''), s.label);
      b.setAttribute('data-set', s.id);
      b.addEventListener('click', function () {
        S.peSet = s.id;
        Array.prototype.forEach.call(box.querySelectorAll('.chip'), function (x) {
          x.classList.toggle('is-on', x === b);
        });
        syncPePool();
      });
      box.appendChild(b);
    });
    Array.prototype.forEach.call(document.querySelectorAll('#peCountChips .chip'), function (b) {
      b.addEventListener('click', function () {
        S.peCount = parseInt(b.getAttribute('data-count'), 10);
        Array.prototype.forEach.call(document.querySelectorAll('#peCountChips .chip'), function (x) {
          x.classList.toggle('is-on', x === b);
        });
        syncPePool();
      });
    });
    $('#peStartBtn').addEventListener('click', function () { startPeQuiz(); });
    var pdab = $('#peDailyAnswerBtn');
    if (pdab) pdab.addEventListener('click', showPeDailyAnswer);
    var pdob = $('#peDailyOpenBtn');
    if (pdob) pdob.addEventListener('click', startPeDailyQuiz);
    $('#peQuitBtn').addEventListener('click', function () {
      if (S.pe && S.pe.idx > 0 && !window.confirm('지금까지 본 문제 기록만 남기고 그만둘까요?')) return;
      endPeQuiz(true);
    });
    $('#peShowBtn').addEventListener('click', function () { showPeAnswer(); });
    $('#peDoneBtn').addEventListener('click', function () { markPeDone(); });
    $('#peAgainBtn').addEventListener('click', function () { savePeWrong(); });
    $('#peNextBtn').addEventListener('click', function () { nextPeQuestion(); });
    $('#pePrevBtn').addEventListener('click', function () { prevPeQuestion(); });
    $('#peRetryBtn').addEventListener('click', function () { startPeQuiz(); });
    $('#peHomeBtn').addEventListener('click', function () {
      $('#peResult').hidden = true;
      $('#peSetup').hidden = false;
      window.scrollTo({ top: 0, behavior: 'smooth' });
    });
    syncPePool();
  }

  function syncPePool() {
    var n = pePoolFor(S.peSet).length;
    var em = $('#pePoolCount');
    if (em) em.textContent = '출제 가능 ' + n + '문항';
    var b = $('#peStartBtn');
    if (b) {
      var label = PE_SETS.filter(function (s) { return s.id === S.peSet; })[0];
      b.textContent = (label ? label.label : '기출') + ' ' + S.peCount + '문제 시작';
    }
  }

  function startPeQuiz() {
    var items = pickQuestions(S.peSet, S.peCount);
    if (!items.length) { alert('출제할 문항이 없습니다. 다른 세트를 선택해 주세요.'); return; }
    S.pe = { items: items, idx: 0, seen: [], done: [], again: [] };
    $('#peSetup').hidden = true;
    $('#peResult').hidden = true;
    $('#pePlay').hidden = false;
    renderPeQuestion();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function renderPeQuestion() {
    var q = S.pe.items[S.pe.idx];
    if (!q) { endPeQuiz(); return; }
    var card = S.cardById[q.cards[0]] || { chapter: '', title: '' };
    $('#peBadgeExam').textContent = peExamOf(q);
    $('#peBadgeGi').textContent = q.kind;
    $('#peBadgeChapter').textContent = card.chapter;
    $('#peBadgeScore').textContent = q.score + '점';
    $('#peProgress').textContent = (S.pe.idx + 1) + ' / ' + S.pe.items.length;
    $('#peBar').style.width = (S.pe.idx / S.pe.items.length * 100) + '%';
    $('#peStem').textContent = q.stem;
    var ul = $('#peParts');
    ul.innerHTML = '';
    (q.parts || []).forEach(function (p) {
      ul.appendChild(el('li', null, p));
    });
    ul.hidden = !(q.parts && q.parts.length);
    // 문제 그림(원문 복원 SVG) — 자체 생성 문자열만 삽입
    var fig = $('#peFig');
    var figBody = $('#peFigBody');
    var figCap = $('#peFigCap');
    if (fig && figBody) {
      if (q.svg) {
        figBody.innerHTML = q.svg;
        figCap.textContent = (q.figCaption || '원문 문제지의 그림을 복원한 도해입니다.') + ' · 눌러서 크게 보기';
        fig.hidden = false;
        fig.onclick = function () { openPeFigZoom(q.svg, q.figCaption); };
      } else {
        figBody.innerHTML = '';
        figCap.textContent = '';
        fig.hidden = true;
      }
    }
    var answeredBefore = S.pe.done.indexOf(q.id) >= 0 || S.pe.again.indexOf(q.id) >= 0;
    $('#peAfter').hidden = !answeredBefore;
    $('#peShowBtn').closest('.pe-actions').hidden = false;
    var ag = $('#peAgainBtn');
    if (ag) ag.textContent = S.pe.again.indexOf(q.id) >= 0 ? '오답노트에 저장됨 ✓' : '다시 볼 문제';
    updatePeNav();
    if (S.pe.seen.indexOf(q.id) < 0) S.pe.seen.push(q.id);
  }

  /* 기술사 기출도 앞·뒤 문제로 오가며 볼 수 있게 한다 */
  function updatePeNav() {
    if (!S.pe) return;
    var n = S.pe.items.length;
    var i = S.pe.idx;
    var prev = $('#pePrevBtn'), next = $('#peNextBtn');
    if (prev) prev.disabled = i <= 0;
    if (next) next.textContent = i >= n - 1 ? '세트 마치기 ▶' : '다음 문제 ▶';
  }

  function prevPeQuestion() {
    if (!S.pe || S.pe.idx <= 0) return;
    S.pe.idx -= 1;
    renderPeQuestion();
    scrollToPanel($('#pePlay'));
  }

  /* 문제 그림 확대 보기 — 자체 생성 SVG만 삽입 */
  function openPeFigZoom(svg, caption) {
    if (!svg) return;
    var m = el('div', 'pe-zoom');
    m.setAttribute('role', 'dialog');
    m.setAttribute('aria-label', '문제 그림 크게 보기');
    var bar = el('div', 'pe-zoom-bar');
    bar.appendChild(el('p', 'pe-zoom-cap', caption || '문제 그림'));
    bar.appendChild(el('p', 'pe-zoom-hint', '밀어서 이동 · Esc 로 닫기'));
    var close = el('button', 'btn btn-ghost btn-sm', '닫기');
    close.type = 'button';
    bar.appendChild(close);
    var inner = el('div', 'pe-zoom-inner');
    inner.innerHTML = svg;
    m.appendChild(bar);
    m.appendChild(inner);

    function esc(e) { if (e.key === 'Escape') { cleanup(); } }
    function cleanup() {
      document.removeEventListener('keydown', esc);
      if (m.parentNode) m.parentNode.removeChild(m);
    }
    close.addEventListener('click', cleanup);
    m.addEventListener('click', function (e) { if (e.target === m) cleanup(); });
    document.addEventListener('keydown', esc);
    document.body.appendChild(m);
  }

  function showPeAnswer() {
    var q = S.pe.items[S.pe.idx];
    var card = S.cardById[q.cards[0]];
    if (!card) return;
    openDetail(card, q);
    $('#peAfter').hidden = false;
  }

  function markPeDone() {
    touchStreak();
    var q = S.pe.items[S.pe.idx];
    var cid = q.cards[0];
    S.done[cid] = true;
    write(KEY_DONE, S.done);
    var i = S.pe.again.indexOf(q.id);
    if (i >= 0) { S.pe.again.splice(i, 1); delete S.peWrong[q.id]; write(KEY_PE_WRONG, S.peWrong); }
    if (S.pe.done.indexOf(q.id) < 0) S.pe.done.push(q.id);
    updateMemoProgress();
    nextPeQuestion();
  }

  function savePeWrong() {
    touchStreak();
    var q = S.pe.items[S.pe.idx];
    S.peWrong[q.id] = { at: Date.now(), cardId: q.cards[0], stem: q.stem, exam: peExamOf(q) };
    write(KEY_PE_WRONG, S.peWrong);
    if (S.pe.again.indexOf(q.id) < 0) S.pe.again.push(q.id);
    renderPeWrong();
    var btn = $('#peAgainBtn');
    btn.textContent = '오답노트에 저장됨 ✓';
    btn.disabled = true;
    setTimeout(function () { btn.disabled = false; btn.textContent = '다시 볼 문제'; }, 1400);
  }

  function nextPeQuestion() {
    if (!S.pe) return;
    if (S.pe.idx >= S.pe.items.length - 1) { endPeQuiz(); return; }
    S.pe.idx += 1;
    renderPeQuestion();
    scrollToPanel($('#pePlay'));
  }

  function endPeQuiz(quit) {
    if (quit || !S.pe || !S.pe.seen.length) {
      S.pe = null;
      $('#pePlay').hidden = true;
      $('#peSetup').hidden = false;
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }
    $('#pePlay').hidden = true;
    $('#peResult').hidden = false;
    $('#peBar').style.width = '100%';
    var total = S.pe.items.length;
    $('#peResultMsg').textContent = total + '문제를 확인했습니다 · 이해 완료 ' + S.pe.done.length +
      '개, 다시 볼 문제 ' + S.pe.again.length + '개. 해설 도해를 다시 보고 싶으면 아래에서 열 수 있습니다.';
    var list = $('#peResultList');
    list.innerHTML = '';
    S.pe.items.forEach(function (q, i) {
      var card = S.cardById[q.cards[0]] || { title: '' };
      var item = el('div', 'result-item');
      item.appendChild(el('p', 'src', '출제 ' + peExamOf(q)));
      item.appendChild(el('p', 'q', (i + 1) + '. ' + card.title));
      item.appendChild(el('p', 'ans', q.kind + ' · ' + q.score + '점 · ' + (card.chapter || '')));
      var b = el('button', 'btn btn-ghost btn-sm', '해설 다시 보기');
      b.type = 'button';
      b.addEventListener('click', function () { openDetailByCardId(q.cards[0]); });
      item.appendChild(b);
      list.appendChild(item);
    });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function renderPeWrong() {
    var list = $('#peWrongList');
    if (!list) return;
    var recs = Object.keys(S.peWrong).map(function (k) { return Object.assign({ key: k }, S.peWrong[k]); })
      .sort(function (a, b) { return (b.at || 0) - (a.at || 0); });
    var n = $('#peWrongCount');
    if (n) n.textContent = recs.length;
    list.innerHTML = '';
    if (!recs.length) {
      list.appendChild(el('li', 'empty', '아직 저장된 문제가 없습니다. 기술사 기출문제에서 「다시 볼 문제」를 누르면 여기에 쌓입니다.'));
      return;
    }
    recs.forEach(function (r) {
      var card = S.cardById[r.cardId];
      var li = el('li');
      var exam = r.exam || peExamLabel(String(r.key || '').replace(/^peq-/, ''));
      li.appendChild(el('p', 'meta', (card ? card.chapter : '기술사') + (exam ? ' · ' + exam : '')));
      li.appendChild(el('p', 'q', r.stem));
      if (card) {
        var b = el('button', 'btn btn-ghost btn-sm', '해설 보기');
        b.type = 'button';
        b.addEventListener('click', function () { openDetail(card); });
        li.appendChild(b);
      }
      list.appendChild(li);
    });
  }

  /* ================= 기술사: 100선 카드 ================= */
  function chapters() {
    var map = {};
    S.cards.forEach(function (c) {
      if (!map[c.chapter]) map[c.chapter] = c.chapterNo || 99;
    });
    return Object.keys(map).sort(function (a, b) { return map[a] - map[b]; });
  }

  function buildMemo() {
    var box = $('#chapterChips');
    if (!box) return;
    box.innerHTML = '';
    var all = el('button', 'chip is-on', '전체');
    all.setAttribute('data-chapter', 'all');
    box.appendChild(all);
    chapters().forEach(function (ch) {
      var b = el('button', 'chip', ch);
      b.setAttribute('data-chapter', ch);
      box.appendChild(b);
    });
    Array.prototype.forEach.call(box.querySelectorAll('.chip'), function (b) {
      b.addEventListener('click', function () {
        S.chapter = b.getAttribute('data-chapter');
        S.allFlipped = false;
        Array.prototype.forEach.call(box.querySelectorAll('.chip'), function (x) {
          x.classList.toggle('is-on', x === b);
        });
        renderCards();
      });
    });

    var search = $('#cardSearch');
    if (search) {
      search.addEventListener('input', function () {
        S.search = search.value.trim().toLowerCase();
        renderCards();
      });
    }

    $('#flipAllBtn').addEventListener('click', function () {
      S.allFlipped = !S.allFlipped;
      Array.prototype.forEach.call(document.querySelectorAll('#cardGrid .card'), function (c) {
        c.classList.toggle('flipped', S.allFlipped);
      });
      $('#flipAllBtn').textContent = S.allFlipped ? '모두 앞면으로' : '모두 뒤집기';
    });
    $('#resetMemoBtn').addEventListener('click', function () {
      if (!window.confirm('암기 완료 표시를 모두 지울까요?')) return;
      S.done = {};
      write(KEY_DONE, S.done);
      renderCards();
      renderStats();
    });

    renderCards();
  }

  function renderCards() {
    var grid = $('#cardGrid');
    if (!grid) return;
    grid.innerHTML = '';
    var q = S.search;
    var list = S.cards.filter(function (c) {
      if (S.chapter !== 'all' && c.chapter !== S.chapter) return false;
      if (!q) return true;
      return (c.title + ' ' + c.chapter + ' ' + (c.points || []).join(' ')).toLowerCase().indexOf(q) >= 0;
    });
    if (!list.length) {
      grid.appendChild(el('p', 'empty', '조건에 맞는 카드가 없습니다.'));
      updateMemoProgress();
      return;
    }
    list.forEach(function (c) {
      var card = el('article', 'card' + (S.done[c.id] ? ' done' : ''));
      card.setAttribute('data-id', c.id);
      card.setAttribute('tabindex', '0');
      card.setAttribute('role', 'button');
      card.setAttribute('aria-label', c.title + ' 카드, 눌러서 뒤집기');

      var inner = el('div', 'card-inner');
      var front = el('div', 'card-face front');
      front.appendChild(el('span', 'rank', 'RANK ' + c.rank + ' · 빈출 ' + c.count + '회'));
      front.appendChild(el('h3', null, c.title));
      front.appendChild(el('p', 'chapter', c.chapter));
      var rounds = [];
      (c.exams || []).forEach(function (e) {
        var r = parseInt(String(e).split('-')[0], 10);
        if (r && rounds.indexOf(r) < 0) rounds.push(r);
      });
      if (rounds.length) {
        var freq = el('div', 'freq');
        rounds.slice(0, 6).forEach(function (r) { freq.appendChild(el('span', null, r + '회')); });
        if (rounds.length > 6) freq.appendChild(el('span', null, '+' + (rounds.length - 6)));
        front.appendChild(freq);
      }
      front.appendChild(el('p', 'flip-hint', '탭해서 핵심 포인트 보기 →'));

      var back = el('div', 'card-face back');
      back.appendChild(el('h4', null, '핵심 공식 · 서술 포인트'));
      var ul = el('ul');
      (c.points || []).forEach(function (p) { ul.appendChild(el('li', null, p)); });
      back.appendChild(ul);
      if (c.exams && c.exams.length) {
        var ex = el('div', 'exams');
        ex.appendChild(el('b', null, '기출 출처'));
        var exw = el('div', 'exam-chips');
        c.exams.forEach(function (code) { exw.appendChild(el('span', 'exam-chip', peExamLabel(code))); });
        ex.appendChild(exw);
        back.appendChild(ex);
      }
      var dbtn = el('button', 'detail-btn', '📖 상세 답안 · 도해 보기');
      dbtn.type = 'button';
      dbtn.addEventListener('click', function (e) { e.stopPropagation(); openDetail(c); });
      back.appendChild(dbtn);
      var mark = el('label', 'mark');
      var cb = document.createElement('input');
      cb.type = 'checkbox';
      cb.checked = !!S.done[c.id];
      cb.addEventListener('change', function () {
        if (cb.checked) S.done[c.id] = true; else delete S.done[c.id];
        write(KEY_DONE, S.done);
        card.classList.toggle('done', cb.checked);
        updateMemoProgress();
      });
      mark.appendChild(cb);
      mark.appendChild(el('span', null, '암기 완료'));
      back.appendChild(mark);

      inner.appendChild(front);
      inner.appendChild(back);
      card.appendChild(inner);

      function flip() { card.classList.toggle('flipped'); }
      card.addEventListener('click', function (e) {
        if (e.target.closest('.mark') || e.target.closest('.detail-btn')) return;
        flip();
      });
      card.addEventListener('keydown', function (e) {
        if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); flip(); }
      });
      grid.appendChild(card);
    });
    updateMemoProgress();
  }

  function updateMemoProgress() {
    var total = S.cards.length;
    var done = S.cards.filter(function (c) { return S.done[c.id]; }).length;
    var pct = total ? Math.round(done / total * 100) : 0;
    var d = $('#memoDone'), t = $('#memoTotal'), p = $('#memoPct'), bar = $('#memoBar');
    if (d) d.textContent = done;
    if (t) t.textContent = total;
    if (p) p.textContent = pct + '%';
    if (bar) bar.style.width = pct + '%';
    renderStats();
  }

  /* ================= 상세 답안 모달 ================= */
  var modalLastFocus = null;

  function detailModal() {
    var m = document.getElementById('detailModal');
    if (m) return m;
    m = el('div', 'modal');
    m.id = 'detailModal';
    m.hidden = true;
    m.setAttribute('role', 'dialog');
    m.setAttribute('aria-modal', 'true');
    m.setAttribute('aria-labelledby', 'dmTitle');

    var box = el('div', 'modal-box');
    var head = el('div', 'modal-head');
    var kicker = el('p', 'modal-kicker');
    kicker.id = 'dmKicker';
    var title = el('h2', 'modal-title');
    title.id = 'dmTitle';
    var src = el('p', 'modal-src');
    src.id = 'dmExams';
    var x = el('button', 'modal-close', '✕');
    x.type = 'button';
    x.setAttribute('aria-label', '상세 답안 닫기');
    x.addEventListener('click', closeDetail);
    head.appendChild(kicker);
    head.appendChild(title);
    head.appendChild(src);
    head.appendChild(x);

    var body = el('div', 'modal-body');
    body.id = 'dmBody';

    var foot = el('div', 'modal-foot');
    var mark = el('label', 'mark');
    var cb = document.createElement('input');
    cb.type = 'checkbox';
    cb.id = 'dmDone';
    mark.appendChild(cb);
    mark.appendChild(el('span', null, '암기 완료'));
    var op = el('a', 'opinion-link');
    op.id = 'dmOpinion';
    op.target = '_blank';
    op.rel = 'noopener';
    op.textContent = OPINION_LABEL;
    var yt = el('a', 'yt-btn');
    yt.id = 'dmYt';
    yt.target = '_blank';
    yt.rel = 'noopener';
    var book = el('a', 'ebook-mini');
    book.href = EBOOK_URL;
    book.target = '_blank';
    book.rel = 'noopener noreferrer';
    book.textContent = EBOOK_LABEL;
    book.title = '건축전기설비기술사 다빈출 100선 서브노트 (215쪽) — 크몽에서 보기';
    var close2 = el('button', 'btn btn-ghost btn-sm', '닫기');
    close2.type = 'button';
    close2.addEventListener('click', closeDetail);
    foot.appendChild(mark);
    foot.appendChild(book);
    foot.appendChild(op);
    foot.appendChild(yt);
    foot.appendChild(close2);

    box.appendChild(head);
    box.appendChild(body);
    box.appendChild(foot);
    m.appendChild(box);
    m.addEventListener('click', function (e) { if (e.target === m) closeDetail(); });
    document.body.appendChild(m);
    return m;
  }

  function openDetailByCardId(id) {
    var c = S.cardById[id];
    if (c) openDetail(c);
  }

  function openDetail(c, peq) {
    var m = detailModal();
    modalLastFocus = document.activeElement;
    $('#dmKicker').textContent = c.chapter + ' · RANK ' + c.rank + ' · 빈출 ' + c.count + '회';
    $('#dmTitle').textContent = c.title;
    var op = $('#dmOpinion');
    if (op) {
      if (peq) {
        op.href = opinionUrl('전기기술사 · ' + peq.id,
          '기출: ' + peExamOf(peq) + ' — ' + shortText(peq.stem, 140));
      } else {
        op.href = opinionUrl('전기기술사 · ' + c.id, '카드: ' + c.title);
      }
    }
    var dmExams = $('#dmExams');
    if (dmExams) {
      var dmText = peExamText(c.exams);
      dmExams.textContent = dmText ? '기출 출처 — ' + dmText : '';
      dmExams.hidden = !dmText;
    }

    var body = $('#dmBody');
    body.innerHTML = '';

    var pts = el('div', 'dm-points');
    pts.appendChild(el('h3', null, '핵심 공식 · 서술 포인트 4줄'));
    var ul = el('ul');
    (c.points || []).forEach(function (p) { ul.appendChild(el('li', null, p)); });
    pts.appendChild(ul);
    body.appendChild(pts);

    if (c.mnemo) {
      var mn = el('div', 'dm-mnemo');
      mn.appendChild(el('span', 'dm-mnemo-k', '암기 팁'));
      mn.appendChild(el('span', 'dm-mnemo-t', c.mnemo));
      body.appendChild(mn);
    }

    (c.sections || []).forEach(function (sec) {
      var wrap = el('section', 'dm-sec');
      wrap.appendChild(el('h3', 'dm-h', sec.h || ''));
      if (sec.svg) {
        var fig = el('figure', 'dm-fig');
        var holder = el('div', 'dm-svg');
        holder.innerHTML = sec.svg;           // 자체 생성 SVG만 삽입
        fig.appendChild(holder);
        if (sec.cap) fig.appendChild(el('figcaption', null, sec.cap));
        wrap.appendChild(fig);
      }
      if (sec.head && sec.rows) {
        if (sec.cap) wrap.appendChild(el('p', 'dm-cap', sec.cap));
        var t = el('table', 'dm-table');
        var thead = el('thead');
        var tr = el('tr');
        sec.head.forEach(function (h) {
          var th = el('th', null, h);
          tr.appendChild(th);
        });
        thead.appendChild(tr);
        t.appendChild(thead);
        var tbody = el('tbody');
        sec.rows.forEach(function (row) {
          var r = el('tr');
          row.forEach(function (cell, ci) {
            var td = el('td', null, cell);
            if (sec.head && sec.head[ci]) td.setAttribute('data-label', sec.head[ci]);
            r.appendChild(td);
          });
          tbody.appendChild(r);
        });
        t.appendChild(tbody);
        var tw = el('div', 'dm-table-wrap');
        tw.appendChild(t);
        wrap.appendChild(tw);
        if (sec.note) wrap.appendChild(el('p', 'dm-note', sec.note));
      }
      if (sec.items && sec.items.length) {
        var iu = el('ul', 'dm-list');
        sec.items.forEach(function (it) { iu.appendChild(el('li', null, it)); });
        wrap.appendChild(iu);
      }
      body.appendChild(wrap);
    });

    var cb = $('#dmDone');
    cb.checked = !!S.done[c.id];
    cb.onchange = function () {
      if (cb.checked) S.done[c.id] = true; else delete S.done[c.id];
      write(KEY_DONE, S.done);
      var cardEl = document.querySelector('#cardGrid .card[data-id="' + c.id + '"]');
      if (cardEl) {
        cardEl.classList.toggle('done', cb.checked);
        var innerCb = cardEl.querySelector('.mark input');
        if (innerCb) innerCb.checked = cb.checked;
      }
      updateMemoProgress();
    };

    var y = $('#dmYt');
    if (c.youtube && c.youtube.url) {
      y.textContent = c.youtube.label || '유튜브 해설 보기';
      y.href = c.youtube.url;
      y.hidden = false;
    } else {
      y.hidden = true;
    }

    m.hidden = false;
    document.body.classList.add('modal-open');
    body.scrollTop = 0;
    $('.modal-close', m).focus();
  }

  function closeDetail() {
    var m = document.getElementById('detailModal');
    if (!m || m.hidden) return;
    m.hidden = true;
    document.body.classList.remove('modal-open');
    if (modalLastFocus && modalLastFocus.focus) modalLastFocus.focus();
  }

  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' || e.key === 'Esc') closeDetail();
  });

  /* ================= 오답노트 ================= */
  function renderWrong() {
    var list = $('#wrongList');
    if (!list) return;
    var ids = Object.keys(S.wrong).sort(function (a, b) {
      return (S.wrong[b].at || 0) - (S.wrong[a].at || 0);
    });
    var n = $('#wrongCount');
    if (n) n.textContent = ids.length;
    list.innerHTML = '';
    if (!ids.length) {
      list.appendChild(el('li', 'empty', '아직 저장된 오답이 없습니다. CBT를 풀면 틀린 문제가 여기에 쌓입니다.'));
      var qb = $('#wrongQuizBtn');
      if (qb) qb.disabled = true;
      return;
    }
    var qb2 = $('#wrongQuizBtn');
    if (qb2) qb2.disabled = false;
    ids.forEach(function (id) {
      var q = S.questions.filter(function (x) { return x.id === id; })[0];
      if (!q) return;
      var li = el('li');
      li.appendChild(el('p', 'meta', q.subjectName + ' · 틀린 횟수 ' + (S.wrong[id].n || 1)));
      var pq2 = el('p', 'q'); rich(pq2, q.q); li.appendChild(pq2);
      var pa2 = el('p', 'ans'); rich(pa2, '정답 ' + num(q.answer) + ' ' + q.options[q.answer - 1]); li.appendChild(pa2);
      var fg = el('div', 'q-fig'); setFigure(fg, q.figure); li.appendChild(fg);
      list.appendChild(li);
    });
    updateWrongButtons();
  }

  var wqb = $('#wrongQuizBtn');
  if (wqb) wqb.addEventListener('click', function () { startQuiz(wrongPool()); showView('quiz', true); });
  var wcb = $('#wrongClearBtn');
  if (wcb) wcb.addEventListener('click', function () {
    if (!window.confirm('CBT 오답 기록을 모두 지울까요?')) return;
    S.wrong = {};
    write(KEY_WRONG, S.wrong);
    renderWrong();
    updateWrongButtons();
  });
  var pcb = $('#peWrongClearBtn');
  if (pcb) pcb.addEventListener('click', function () {
    if (!window.confirm('기술사 「다시 볼 문제」 기록을 모두 지울까요?')) return;
    S.peWrong = {};
    write(KEY_PE_WRONG, S.peWrong);
    renderPeWrong();
  });

  /* ================= Q&A · 건의 게시판 =================
     GitHub Pages는 정적 호스팅이라 글 저장은 동주 님 Google Sheets에 붙인
     Apps Script 웹앱(QA_API)이 맡는다. 로그인 없이 add/list/delete 세 가지만 쓴다. */
  var QA_API = 'https://script.google.com/macros/s/AKfycbyP5mbej07BIAwYfoMTEp0pyalXTeQ-lzZV3n341u_HhTD9-dPzLDeF8GAvhvziCtOw6Q/exec';
  var QA = { cat: '질문', filter: 'all', items: [], loading: false };

  function qaReady() { return QA_API && QA_API.indexOf('https://') === 0; }

  /* 서버가 돌려주는 오류 코드를 화면 문구로 */
  var QA_ERR = {
    pw: '비밀번호가 맞지 않습니다.',
    nf: '글을 찾지 못했습니다.',
    spam: '스팸으로 판단되어 등록하지 않았습니다.',
    short: '제목과 내용을 2자 이상 적어 주세요.'
  };
  function qaErr(res) {
    if (!res) return '처리하지 못했습니다.';
    if (res.code && QA_ERR[res.code]) return QA_ERR[res.code];
    return res.error || '처리하지 못했습니다.';
  }

  function qaStatus(msg, isErr) {
    var p = $('#qaStatus');
    if (!p) return;
    p.textContent = msg;
    p.classList.toggle('is-err', !!isErr);
  }

  function qaAgo(ms) {
    if (!ms) return '';
    var d = Date.now() - Number(ms);
    if (d < 0) d = 0;
    var m = Math.floor(d / 60000);
    if (m < 1) return '방금 전';
    if (m < 60) return m + '분 전';
    var h = Math.floor(m / 60);
    if (h < 24) return h + '시간 전';
    var dd = Math.floor(h / 24);
    if (dd < 7) return dd + '일 전';
    var dt = new Date(Number(ms));
    return (dt.getMonth() + 1) + '월 ' + dt.getDate() + '일';
  }

  /* JSONP — fetch가 막힐 때를 대비한 목록 읽기 */
  function qaJsonp(cb) {
    var name = 'qaJsonp_' + Date.now() + Math.floor(Math.random() * 1000);
    var s = document.createElement('script');
    var settled = false;
    function cleanup() {
      try { delete window[name]; } catch (e) { window[name] = undefined; }
      if (s.parentNode) s.parentNode.removeChild(s);
    }
    function done(err, data) {
      if (settled) return;
      settled = true;
      cleanup();
      cb(err, data);
    }
    window[name] = function (data) { done(null, data); };
    s.onerror = function () { done(new Error('network')); };
    s.src = QA_API + '?action=list&callback=' + name + '&_=' + Date.now();
    document.head.appendChild(s);
    setTimeout(function () { done(new Error('timeout')); }, 12000);
  }

  /* 보내기 — fetch(JSON) 우선, 막히면 숨은 폼 전송으로 대신한다 */
  function qaSend(payload) {
    return fetch(QA_API, {
      method: 'POST',
      headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body: JSON.stringify(payload),
      redirect: 'follow'
    }).then(function (r) { return r.text(); }).then(function (t) {
      try { return JSON.parse(t); } catch (e) { return { ok: true }; }
    }).catch(function () { return qaFormPost(payload); });
  }

  function qaFormPost(payload) {
    return new Promise(function (resolve) {
      var name = 'qaFrame' + Date.now();
      var frame = document.createElement('iframe');
      frame.name = name;
      frame.style.display = 'none';
      document.body.appendChild(frame);
      var f = document.createElement('form');
      f.method = 'POST';
      f.action = QA_API;
      f.target = name;
      f.style.display = 'none';
      Object.keys(payload).forEach(function (k) {
        var i = document.createElement('input');
        i.type = 'hidden';
        i.name = k;
        i.value = payload[k] == null ? '' : String(payload[k]);
        f.appendChild(i);
      });
      document.body.appendChild(f);
      var settled = false;
      function done(res) {
        if (settled) return;
        settled = true;
        resolve(res);
        setTimeout(function () {
          if (frame.parentNode) frame.parentNode.removeChild(frame);
          if (f.parentNode) f.parentNode.removeChild(f);
        }, 1500);
      }
      frame.onload = function () { done({ ok: true }); };
      try { f.submit(); } catch (e) { done({ ok: false, error: '전송하지 못했습니다.' }); }
      setTimeout(function () { done({ ok: true }); }, 9000);
    });
  }

  function qaLoad() {
    var list = $('#qaList');
    if (!list) return;
    if (!qaReady()) {
      list.innerHTML = '<p class="empty">게시판 서버가 아직 연결되지 않았습니다. 잠시 뒤 다시 열어 주세요.</p>';
      return;
    }
    if (QA.loading) return;
    QA.loading = true;
    if (!QA.items.length) list.innerHTML = '<p class="empty">글을 불러오는 중…</p>';
    fetch(QA_API + '?action=list&_=' + Date.now(), { cache: 'no-store' })
      .then(function (r) { return r.json(); })
      .then(function (data) { qaRender(data && data.items ? data.items : []); })
      .catch(function () {
        qaJsonp(function (err, data) {
          if (err) qaFail();
          else qaRender(data && data.items ? data.items : []);
        });
      })
      .then(function () { QA.loading = false; });
  }

  /* 글을 쓴·지운 직후에는 시트 반영이 조금 늦을 수 있어 한 번 더 불러온다 */
  function qaReloadSoon() {
    qaLoad();
    setTimeout(qaLoad, 1600);
    setTimeout(qaLoad, 4000);
  }

  function qaFail() {
    var list = $('#qaList');
    if (!list) return;
    list.innerHTML = '';
    var p = el('p', 'empty', '글 목록을 불러오지 못했습니다. 잠시 뒤 「↻ 새로고침」을 눌러 주세요.');
    list.appendChild(p);
    var b = el('button', 'btn btn-ghost btn-sm', '↻ 다시 시도');
    b.type = 'button';
    b.addEventListener('click', qaLoad);
    list.appendChild(b);
  }

  function qaRender(items) {
    QA.items = (items || []).slice().sort(function (a, b) { return (b.at || 0) - (a.at || 0); });
    var box = $('#qaList');
    if (!box) return;
    var list = QA.items.filter(function (it) {
      return QA.filter === 'all' || it.category === QA.filter;
    });
    var cnt = $('#qaCount');
    if (cnt) cnt.textContent = QA.filter === 'all'
      ? ' ' + QA.items.length + '개'
      : ' ' + list.length + '개 / 전체 ' + QA.items.length + '개';
    box.innerHTML = '';
    if (!list.length) {
      box.appendChild(el('p', 'empty', QA.items.length
        ? '이 분류에 올라온 글이 아직 없습니다.'
        : '아직 올라온 글이 없습니다. 첫 질문을 남겨 주세요.'));
      return;
    }
    list.forEach(function (it) { box.appendChild(qaItem(it)); });
  }

  function qaItem(it) {
    var art = el('article', 'qa-item');
    var top = el('div', 'qa-item-top');
    var cat = it.category || '질문';
    top.appendChild(el('span', 'qa-badge ' +
      (cat === '건의' ? 'is-s' : cat === '오탈자 제보' ? 'is-t' : 'is-q'), cat));
    top.appendChild(el('span', 'qa-meta', (it.nickname || '익명') + ' · ' + qaAgo(it.at)));
    var del = el('button', 'qa-del', '삭제');
    del.type = 'button';
    del.setAttribute('aria-label', '이 글 삭제');
    del.addEventListener('click', function () { qaDelete(it); });
    top.appendChild(del);
    art.appendChild(top);
    art.appendChild(el('h3', 'qa-title', it.title || '(제목 없음)'));

    var bodyText = String(it.body || '');
    var body = el('p', 'qa-body', bodyText);
    art.appendChild(body);
    if (bodyText.length > 260 || bodyText.split('\n').length > 6) {
      body.classList.add('is-clamped');
      var more = el('button', 'qa-more', '더 보기');
      more.type = 'button';
      more.addEventListener('click', function () {
        var on = body.classList.toggle('is-clamped');
        more.textContent = on ? '더 보기' : '접기';
      });
      art.appendChild(more);
    }
    if (it.answer) {
      var ans = el('div', 'qa-answer');
      ans.appendChild(el('b', null, '↳ 운영자 답변'));
      ans.appendChild(el('p', null, it.answer));
      art.appendChild(ans);
    }
    return art;
  }

  function qaDelete(it) {
    if (!qaReady()) return;
    var pw = window.prompt('글을 지우려면 작성할 때 넣은 비밀번호(숫자)를 입력하세요.\n비밀번호 없이 쓴 글은 운영자가 지웁니다.');
    if (pw == null) return;
    pw = pw.replace(/\s+/g, '');
    if (!/^\d{2,8}$/.test(pw)) { window.alert('숫자로 된 비밀번호를 입력해 주세요.'); return; }
    qaSend({ action: 'del', id: it.id, pw: pw }).then(function (res) {
      if (res && res.ok) {
        qaStatus('삭제되었습니다.');
        QA.items = QA.items.filter(function (x) { return x.id !== it.id; });
        qaRender(QA.items);
        qaReloadSoon();
      } else {
        window.alert(qaErr(res));
      }
    });
  }

  function qaSubmit(ev) {
    ev.preventDefault();
    if (!qaReady()) { qaStatus('게시판 서버가 아직 연결되지 않았습니다.', true); return; }
    var title = ($('#qaTitle').value || '').trim();
    var body = ($('#qaBody').value || '').trim();
    var nick = ($('#qaNick').value || '').trim();
    var pw = ($('#qaPw').value || '').replace(/\s+/g, '');
    var hp = ($('#qaHp').value || '').trim();
    if (title.length < 2) { qaStatus('제목을 2자 이상 적어 주세요.', true); $('#qaTitle').focus(); return; }
    if (body.length < 2) { qaStatus('내용을 2자 이상 적어 주세요.', true); $('#qaBody').focus(); return; }
    if (pw && !/^\d{4,8}$/.test(pw)) { qaStatus('삭제용 비밀번호는 숫자 4~8자리로 정해 주세요.', true); $('#qaPw').focus(); return; }
    var btn = $('#qaSubmit');
    btn.disabled = true;
    btn.textContent = '등록 중…';
    qaSend({ action: 'add', category: QA.cat, nickname: nick, title: title, body: body, pw: pw, hp: hp })
      .then(function (res) {
        if (res && res.ok === false) {
          qaStatus(qaErr(res), true);
          return;
        }
        $('#qaTitle').value = '';
        $('#qaBody').value = '';
        $('#qaPw').value = '';
        qaCounts();
        qaStatus('등록되었습니다. 아래 목록에서 확인하세요.');
        if (res && res.id) {
          QA.items.unshift({
            id: res.id, at: Date.now(), category: QA.cat, nickname: nick,
            title: title, body: body, answer: ''
          });
          qaRender(QA.items);
        }
        qaReloadSoon();
      })
      .catch(function () { qaStatus('등록 중 문제가 생겼습니다. 잠시 뒤 다시 시도해 주세요.', true); })
      .then(function () { btn.disabled = false; btn.textContent = '글 남기기'; });
  }

  function qaCounts() {
    var t = $('#qaTitle'), b = $('#qaBody');
    var tl = $('#qaTitleLen'), bl = $('#qaBodyLen');
    if (t && tl) tl.textContent = t.value.length;
    if (b && bl) bl.textContent = b.value.length;
  }

  function qaInit() {
    var form = $('#qaForm');
    if (!form) return;
    form.addEventListener('submit', qaSubmit);

    var cats = $('#qaCats');
    if (cats) {
      Array.prototype.forEach.call(cats.querySelectorAll('.chip'), function (b) {
        b.addEventListener('click', function () {
          QA.cat = b.getAttribute('data-cat');
          Array.prototype.forEach.call(cats.querySelectorAll('.chip'), function (x) {
            x.classList.toggle('is-on', x === b);
          });
          var now = $('#qaCatNow');
          if (now) now.textContent = QA.cat;
        });
      });
    }

    var filter = $('#qaFilter');
    if (filter) {
      Array.prototype.forEach.call(filter.querySelectorAll('.chip'), function (b) {
        b.addEventListener('click', function () {
          QA.filter = b.getAttribute('data-filter');
          Array.prototype.forEach.call(filter.querySelectorAll('.chip'), function (x) {
            x.classList.toggle('is-on', x === b);
          });
          qaRender(QA.items);
        });
      });
    }

    var title = $('#qaTitle'), body = $('#qaBody');
    if (title) title.addEventListener('input', qaCounts);
    if (body) body.addEventListener('input', qaCounts);
    var rf = $('#qaRefresh');
    if (rf) rf.addEventListener('click', qaLoad);
  }

  /* ================= boot ================= */
  document.addEventListener('DOMContentLoaded', function () {
    qaInit();
    loadData();
    var qv = viewFromQuery();
    var h = (location.hash || '').replace('#', '');
    if (qv) showView(qv, false);
    else if (h) showView(h, false);
    window.addEventListener('hashchange', function () {
      showView((location.hash || '').replace('#', ''), false);
    });

    /* 좌우 방향키로도 문제를 오갈 수 있게 (입력 중에는 무시) */
    document.addEventListener('keydown', function (e) {
      if (!S.quiz || $('#quizPlay').hidden) return;
      var t = e.target;
      if (t && /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName)) return;
      if (e.altKey || e.ctrlKey || e.metaKey) return;
      if (e.key === 'ArrowLeft') { e.preventDefault(); prevQuestion(); }
      else if (e.key === 'ArrowRight') { e.preventDefault(); nextQuestion(); }
    });
  });
})();
