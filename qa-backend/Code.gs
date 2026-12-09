/**
 * 전기기사·전기기술사 암기장 — Q&A·건의 게시판 백엔드 (Google Apps Script)
 *
 * 저장소: 구글 스프레드시트 '전기암기장_QnA' (SHEET_ID) · 탭 이름 'QnA'
 * 배포: 웹앱 · 실행 계정 '나' · 액세스 '모든 사용자'
 *      https://script.google.com/macros/s/AKfycbyP5mbej07BIAwYfoMTEp0pyalXTeQ-lzZV3n341u_HhTD9-dPzLDeF8GAvhvziCtOw6Q/exec
 * 프런트: assets/app.js 의 QA_API 상수
 *
 * 열 구성 (A~I, 9열)
 *  A id | B at(ms) | C cat | D nick | E title | F body | G pw(해시) | H answer | I hid
 *
 * 동주 님 데이터 관리 (시트에서 바로)
 *  - 답변: H열(answer)에 글을 쓰면 사이트 목록에 '↳ 운영자 답변'으로 표시됩니다.
 *  - 숨김: I열(hid)에 y → 목록에서 사라집니다(글은 남음). 완전 삭제는 그 행을 지우면 됩니다.
 *  - 스팸: I열 y 로 내리면 됩니다.
 */
var SHEET_ID = '1fOUmpWqOy0nl8B0iSoyQSswohYtrRTV72D6u2QvI-G0';
var SHEET_NAME = 'QnA';
var HEAD = ['id', 'at', 'cat', 'nick', 'title', 'body', 'pw', 'answer', 'hid'];
var CATS = ['질문', '건의', '오탈자 제보'];

function out_(obj, cb) {
  var body = JSON.stringify(obj);
  if (cb) {
    return ContentService.createTextOutput(cb + '(' + body + ');')
      .setMimeType(ContentService.MimeType.JAVASCRIPT);
  }
  return ContentService.createTextOutput(body).setMimeType(ContentService.MimeType.JSON);
}

function sh_() {
  var ss = SpreadsheetApp.openById(SHEET_ID);
  var sh = ss.getSheetByName(SHEET_NAME);
  if (!sh) sh = ss.insertSheet(SHEET_NAME);
  if (sh.getLastRow() === 0) {
    sh.appendRow(HEAD);
    sh.setFrozenRows(1);
  }
  return sh;
}

function doGet(e) {
  var p = (e && e.parameter) || {};
  var cb = p.callback || '';
  try {
    return out_({ ok: 1, items: list_(p) }, cb);
  } catch (err) {
    return out_({ ok: 0, error: String(err) }, cb);
  }
}

function list_(p) {
  var rows = sh_().getDataRange().getValues();
  var items = [];
  var cat = String(p.category || '');
  for (var i = 1; i < rows.length; i++) {
    var r = rows[i];
    if (!r[0]) continue;
    if (String(r[8]) === 'y') continue;      // hid
    if (cat && cat !== 'all' && String(r[2]) !== cat) continue;
    items.push({
      id: String(r[0]),
      at: Number(r[1]) || 0,
      category: String(r[2] || '질문'),
      nickname: String(r[3] || ''),
      title: String(r[4] || ''),
      body: String(r[5] || ''),
      answer: String(r[7] || '')
    });
  }
  items.reverse();                            // 최신 글이 먼저
  return items.slice(0, 200);
}

function doPost(e) {
  var b = {};
  try { b = JSON.parse((e && e.postData && e.postData.contents) || '{}'); } catch (err) { b = {}; }
  if (!b.action && e && e.parameter) b = e.parameter;   // 숨은 폼 전송(전송 실패 대비)도 받는다
  try {
    if (b.action === 'del') return out_(del_(b));
    return out_(add_(b));
  } catch (err) {
    return out_({ ok: 0, error: String(err) });
  }
}

function clean_(v, max) {
  return String(v == null ? '' : v)
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, '')
    .trim().slice(0, max);
}

function hash_(s) {
  var d = Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, s, Utilities.Charset.UTF_8);
  var h = '';
  for (var i = 0; i < d.length; i++) h += ('0' + (d[i] & 0xFF).toString(16)).slice(-2);
  return h;
}

function add_(b) {
  if (clean_(b.hp, 40)) return { ok: 0, code: 'spam' };
  var cat = clean_(b.category, 20);
  if (CATS.indexOf(cat) < 0) cat = '질문';
  var nick = clean_(b.nickname, 20);
  var title = clean_(b.title, 80);
  var text = clean_(b.body, 1200);
  if (title.length < 2 || text.length < 2) return { ok: 0, code: 'short' };
  var sh = sh_();
  var now = Date.now();
  /* 같은 글이 60초 안에 두 번 들어오면(통신 재시도) 새로 쓰지 않고 그 글을 돌려준다 */
  var last = sh.getLastRow();
  if (last >= 2) {
    var n = Math.min(5, last - 1);
    var recent = sh.getRange(last - n + 1, 1, n, 6).getValues();
    for (var i = 0; i < recent.length; i++) {
      if (String(recent[i][4]) === title && String(recent[i][5]) === text &&
          now - (Number(recent[i][1]) || 0) < 60000) {
        return { ok: 1, id: String(recent[i][0]), duplicate: true };
      }
    }
  }
  var id = 'q' + now.toString(36) + Math.floor(Math.random() * 46656).toString(36);
  var pw = String(b.pw == null ? '' : b.pw).replace(/\D/g, '').slice(0, 8);
  sh.appendRow([id, now, cat, nick, title, text, pw ? hash_(pw + id) : '', '', '']);
  return { ok: 1, id: id };
}

function del_(b) {
  var id = clean_(b.id, 40);
  var pw = String(b.pw == null ? '' : b.pw).replace(/\D/g, '');
  if (!id || !pw) return { ok: 0, code: 'pw' };
  var sh = sh_();
  var rows = sh.getDataRange().getValues();
  for (var i = 1; i < rows.length; i++) {
    if (String(rows[i][0]) !== id) continue;
    if (!rows[i][6]) return { ok: 0, code: 'nopw' };     // 비밀번호 없이 쓴 글은 운영자만 삭제
    if (String(rows[i][6]) !== hash_(pw + id)) return { ok: 0, code: 'pw' };
    sh.getRange(i + 1, 9).setValue('y');                 // I열 hid
    return { ok: 1 };
  }
  return { ok: 0, code: 'nf' };
}
