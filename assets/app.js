/* 전기기사·기술사 암기장 — 순수 JS (의존성 없음) */
(function () {
  'use strict';

  var KEY_WRONG = 'eeh:cbt:wrong:v1';
  var KEY_DONE = 'eeh:memo:done:v1';
  var KEY_SET = 'eeh:cbt:settings:v1';
  var SUBJECTS = ['전기자기학', '전력공학', '전기기기', '회로이론 및 제어공학', '전기설비기술기준'];

  var S = {
    questions: [],
    cards: [],
    wrong: {},
    done: {},
    settings: { subject: -1, count: 5 },
    quiz: null,
    chapter: 'all',
    allFlipped: false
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

  /* ---------- data ---------- */
  function loadData() {
    return Promise.all([
      fetch('data/questions.json').then(function (r) { return r.json(); }),
      fetch('data/flashcards.json?v=100').then(function (r) { return r.json(); })
    ]).then(function (res) {
      S.questions = res[0];
      S.cards = res[1].slice().sort(function (a, b) { return a.rank - b.rank; });
      S.wrong = read(KEY_WRONG, {});
      S.done = read(KEY_DONE, {});
      var st = read(KEY_SET, null);
      if (st && typeof st.subject === 'number') S.settings = st;
      buildSubjectChips();
      buildQuizSetup();
      buildMemo();
      renderWrong();
      renderStats();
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
    var line = $('#statsLine');
    if (!line) return;
    line.innerHTML = '';
    var items = [
      '<b>' + S.questions.length + '</b>문항 CBT',
      '<b>' + S.cards.length + '</b>선 암기카드',
      '오답 <b>' + Object.keys(S.wrong).length + '</b>개 저장',
      '암기 완료 <b>' + Object.keys(S.done).length + '/' + S.cards.length + '</b>'
    ];
    items.forEach(function (t) {
      var li = el('li'); li.innerHTML = t; line.appendChild(li);
    });
  }

  /* ---------- tabs ---------- */
  var views = ['quiz', 'memo', 'wrong'];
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
    if (push && location.hash !== '#' + name) {
      history.replaceState(null, '', '#' + name);
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
    if (name === 'wrong') renderWrong();
  }
  Array.prototype.forEach.call(document.querySelectorAll('.tab'), function (b) {
    b.addEventListener('click', function () { showView(b.getAttribute('data-view'), true); });
  });

  /* ---------- quiz setup ---------- */
  function buildSubjectChips() {
    var box = $('#subjectChips');
    if (!box) return;
    box.innerHTML = '';
    var total = S.questions.length;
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
    Array.prototype.forEach.call(box.querySelectorAll('.chip'), function (b, idx) {
      b.addEventListener('click', function () {
        S.settings.subject = parseInt(b.getAttribute('data-subject'), 10);
        write(KEY_SET, S.settings);
        syncChips();
      });
      if ((idx === 0 && S.settings.subject === -1) ||
          (idx > 0 && parseInt(b.getAttribute('data-subject'), 10) === S.settings.subject)) {
        b.classList.add('is-on');
      }
    });
    syncChips();
  }

  function syncChips() {
    Array.prototype.forEach.call(document.querySelectorAll('#subjectChips .chip'), function (b) {
      var v = parseInt(b.getAttribute('data-subject'), 10);
      b.classList.toggle('is-on', v === S.settings.subject);
    });
    Array.prototype.forEach.call(document.querySelectorAll('#countChips .chip'), function (b) {
      b.classList.toggle('is-on', parseInt(b.getAttribute('data-count'), 10) === S.settings.count);
    });
    var p = pool();
    var pc = $('#poolCount');
    if (pc) pc.textContent = '출제 가능 ' + p.length + '문항';
    var start = $('#startBtn');
    if (start) start.textContent = (S.settings.subject < 0 ? '전과목 랜덤' : SUBJECTS[S.settings.subject]) +
      ' ' + S.settings.count + '문제 시작';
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
    $('#wrongStartBtn').addEventListener('click', function () { startQuiz(wrongPool()); });
    $('#nextBtn').addEventListener('click', nextQuestion);
    $('#quitBtn').addEventListener('click', function () {
      if (S.quiz && S.quiz.idx > 0 && !window.confirm('지금까지 푼 기록만 남기고 그만둘까요?')) return;
      endQuiz(true);
    });
    $('#retryBtn').addEventListener('click', function () { startQuiz(null); });
    $('#retryWrongBtn').addEventListener('click', function () {
      var ids = (S.quiz && S.quiz.wrongIds) || [];
      var list = S.questions.filter(function (q) { return ids.indexOf(q.id) >= 0; });
      if (!list.length) { alert('틀린 문제가 없습니다. 완벽합니다!'); return; }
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

  /* ---------- quiz play ---------- */
  function startQuiz(list) {
    var items = list && list.length ? shuffle(list) : shuffle(pool());
    if (!items.length) { alert('출제할 문제가 없습니다. 다른 과목을 선택해 주세요.'); return; }
    var count = list && list.length ? items.length : Math.min(S.settings.count, items.length);
    S.quiz = {
      items: items.slice(0, count),
      idx: 0,
      answers: [],
      wrongIds: []
    };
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
    $('#qText').textContent = q.q;

    var box = $('#qOptions');
    box.innerHTML = '';
    q.options.forEach(function (text, i) {
      var b = el('button', 'opt');
      b.type = 'button';
      var n = el('span', 'num', String(i + 1));
      var t = el('span', 'opt-text', text);
      b.appendChild(n); b.appendChild(t);
      b.addEventListener('click', function () { answer(i + 1); });
      box.appendChild(b);
    });

    var fb = $('#qFeedback');
    fb.hidden = true;
    $('#nextBtn').hidden = true;
    $('#nextBtn').textContent = (S.quiz.idx === S.quiz.items.length - 1) ? '결과 보기' : '다음 문제';
  }

  function answer(pick) {
    var q = S.quiz.items[S.quiz.idx];
    if (S.quiz.answers[S.quiz.idx]) return;
    var correct = pick === q.answer;
    S.quiz.answers[S.quiz.idx] = pick;
    if (!correct) S.quiz.wrongIds.push(q.id);

    Array.prototype.forEach.call($('#qOptions').children, function (btn, i) {
      btn.disabled = true;
      if (i + 1 === q.answer) btn.classList.add('is-correct');
      if (i + 1 === pick && !correct) btn.classList.add('is-wrong');
    });

    var title = $('#fbTitle');
    title.textContent = correct ? '정답입니다' : ('오답 · 정답은 ' + num(q.answer) + ' ' + q.options[q.answer - 1]);
    title.className = 'fb-title ' + (correct ? 'ok' : 'bad');
    $('#fbExplain').textContent = q.explain || '';
    $('#qFeedback').hidden = false;
    $('#nextBtn').hidden = false;
    $('#qBar').style.width = ((S.quiz.idx + 1) / S.quiz.items.length * 100) + '%';

    recordResult(q.id, correct);
    $('#nextBtn').focus({ preventScroll: true });
  }

  function recordResult(id, correct) {
    var rec = S.wrong[id];
    if (correct) {
      if (rec) {
        rec.n = (rec.n || 1) - 1;
        if (rec.n <= 0) delete S.wrong[id];
        else S.wrong[id] = rec;
      }
    } else {
      S.wrong[id] = { n: (rec ? rec.n || 1 : 0) + 1, at: Date.now() };
    }
    write(KEY_WRONG, S.wrong);
    updateWrongButtons();
  }

  function nextQuestion() {
    S.quiz.idx += 1;
    if (S.quiz.idx >= S.quiz.items.length) { endQuiz(); return; }
    renderQuestion();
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
    $('#scoreMsg').textContent = right + ' / ' + total + ' 정답 · ' + msg;

    var list = $('#resultList');
    list.innerHTML = '';
    S.quiz.items.forEach(function (q, i) {
      var ok = S.quiz.answers[i] === q.answer;
      var item = el('div', 'result-item ' + (ok ? 'ok' : 'bad'));
      item.appendChild(el('p', 'q', (i + 1) + '. ' + q.q));
      item.appendChild(el('p', 'ans', (ok ? '○ ' : '✕ ') + '내 답 ' + (S.quiz.answers[i] ? num(S.quiz.answers[i]) + ' ' + q.options[S.quiz.answers[i] - 1] : '미응답') +
        ' · 정답 ' + num(q.answer) + ' ' + q.options[q.answer - 1]));
      list.appendChild(item);
    });
    renderStats();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  /* ---------- memo ---------- */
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
      var b = el('button', 'chip', ch.replace('장 ', '장 '));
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
    });

    renderCards();
  }

  function renderCards() {
    var grid = $('#cardGrid');
    if (!grid) return;
    grid.innerHTML = '';
    var list = S.cards.filter(function (c) {
      return S.chapter === 'all' || c.chapter === S.chapter;
    });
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
      front.appendChild(el('p', 'flip-hint', '탭해서 핵심 포인트 보기 →'));

      var back = el('div', 'card-face back');
      back.appendChild(el('h4', null, '핵심 공식 · 서술 포인트'));
      var ul = el('ul');
      c.points.forEach(function (p) { ul.appendChild(el('li', null, p)); });
      back.appendChild(ul);
      var dbtn = el('button', 'detail-btn', '📖 상세 풀이 보기');
      dbtn.type = 'button';
      dbtn.setAttribute('aria-label', c.title + ' 상세 풀이 보기');
      dbtn.addEventListener('click', function (e) {
        e.stopPropagation();
        openDetail(c);
      });
      back.appendChild(dbtn);
      var mark = el('label', 'mark');
      var cb = document.createElement('input');
      cb.type = 'checkbox';
      cb.checked = !!S.done[c.id];
      cb.addEventListener('change', function () {
        if (cb.checked) S.done[c.id] = true;
        else delete S.done[c.id];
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

      function flip() {
        card.classList.toggle('flipped');
      }
      card.addEventListener('click', function (e) {
        if (e.target.closest('.mark')) return;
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

  /* ---------- 상세 풀이 모달 ---------- */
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
    var x = el('button', 'modal-close', '✕');
    x.type = 'button';
    x.setAttribute('aria-label', '상세 풀이 닫기');
    x.addEventListener('click', closeDetail);
    head.appendChild(kicker);
    head.appendChild(title);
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
    var close2 = el('button', 'btn btn-ghost btn-sm', '닫기');
    close2.type = 'button';
    close2.addEventListener('click', closeDetail);
    foot.appendChild(mark);
    foot.appendChild(close2);

    box.appendChild(head);
    box.appendChild(body);
    box.appendChild(foot);
    m.appendChild(box);
    m.addEventListener('click', function (e) { if (e.target === m) closeDetail(); });
    document.body.appendChild(m);
    return m;
  }

  function openDetail(c) {
    var m = detailModal();
    modalLastFocus = document.activeElement;
    $('#dmKicker').textContent = c.chapter + ' · RANK ' + c.rank + ' · 빈출 ' + c.count + '회';
    $('#dmTitle').textContent = c.title;

    var body = $('#dmBody');
    body.innerHTML = '';

    var pts = el('div', 'dm-points');
    pts.appendChild(el('h3', null, '핵심 공식 · 서술 포인트 4줄'));
    var ul = el('ul');
    (c.points || []).forEach(function (p) { ul.appendChild(el('li', null, p)); });
    pts.appendChild(ul);
    body.appendChild(pts);

    (c.detail || []).forEach(function (para) {
      var p = el('p', 'dm-para');
      var m2 = String(para).match(/^([\u2460\u2461\u2462\u2463])\s*([^\u2014]{0,24}?)\s*\u2014\s*([\s\S]*)$/);
      if (m2) {
        p.appendChild(el('span', 'dm-ico', m2[1]));
        p.appendChild(el('strong', null, m2[2].trim()));
        p.appendChild(document.createTextNode(m2[3]));
      } else {
        p.textContent = para;
      }
      body.appendChild(p);
    });

    if (c.exams && c.exams.length) {
      body.appendChild(el('p', 'dm-exams', '출제 이력: ' + c.exams.join(' · ')));
    }

    var cb = $('#dmDone');
    cb.checked = !!S.done[c.id];
    cb.onchange = function () {
      if (cb.checked) S.done[c.id] = true;
      else delete S.done[c.id];
      write(KEY_DONE, S.done);
      var cardEl = document.querySelector('#cardGrid .card[data-id="' + c.id + '"]');
      if (cardEl) {
        cardEl.classList.toggle('done', cb.checked);
        var innerCb = cardEl.querySelector('.mark input');
        if (innerCb) innerCb.checked = cb.checked;
      }
      updateMemoProgress();
    };

    m.hidden = false;
    document.body.classList.add('modal-open');
    body.scrollTop = 0;
    $('#dmBody').parentNode.querySelector('.modal-close').focus();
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

  /* ---------- wrong note ---------- */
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
      li.appendChild(el('p', 'q', q.q));
      li.appendChild(el('p', 'ans', '정답 ' + num(q.answer) + ' ' + q.options[q.answer - 1]));
      list.appendChild(li);
    });
    updateWrongButtons();
  }

  var wqb = $('#wrongQuizBtn');
  if (wqb) wqb.addEventListener('click', function () { startQuiz(wrongPool()); showView('quiz', true); });
  var wcb = $('#wrongClearBtn');
  if (wcb) wcb.addEventListener('click', function () {
    if (!window.confirm('오답 기록을 모두 지울까요?')) return;
    S.wrong = {};
    write(KEY_WRONG, S.wrong);
    renderWrong();
    updateWrongButtons();
  });

  /* ---------- boot ---------- */
  document.addEventListener('DOMContentLoaded', function () {
    loadData();
    var h = (location.hash || '').replace('#', '');
    if (h) showView(h, false);
    window.addEventListener('hashchange', function () {
      showView((location.hash || '').replace('#', ''), false);
    });
  });
})();
