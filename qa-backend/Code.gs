/**
 * 전기기사·전기기술사 암기장 — Q&A·건의 게시판 백엔드 (Google Apps Script)
 * 저장소: 구글 스프레드시트 '전기암기장_QnA' (SHEET_ID)
 * 배포: 웹앱 · 실행 계정 '나' · 액세스 '모든 사용자' (doGet/doPost)
 * 프런트: assets/app.js 의 QA_API 상수에 /exec 주소를 넣는다.
 *
 * 데이터 관리 (동주 님 몫)
 *  - 답변: 시트의 answer 칸에 글을 쓰면 앱 목록에 '운영자 답변'으로 바로 보인다.
 *  - 숨김: hidden 칸에 y를 넣으면 목록에서 사라진다(글은 남는다).
 *  - 스팸 글은 hidden=y 로 두거나 행을 지우면 된다.
 */
var SHEET_ID = '1fOUmpWqOy0nl8B0iSoyQSswohYtrRTV72D6u2QvI-G0';
var SHEET_NAME = 'QnA';
var HEAD = ['id', 'createdAt(ms)', 'category', 'nickname', 'title', 'body', 'pwHash', 'answer', 'answerAt(ms)', 'hidden(y)'];
var CATS = ['질문', '건의', '오탈자 제보'];

function out_(obj, cb) {
  var body = JSON.stringify(obj);
  if (cb) {
    return ContentService.createTextOutput(cb + '(' + body + ');')
      .setMimeType(ContentService.MimeType.JAVASCRIPT);
  }
  return ContentService.createTextOutput(body).setMimeType(ContentService.MimeType.JSON);
}

function sheet_() {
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
    return out_({ ok: true, items: list_(p) }, cb);
  } catch (err) {
    return out_({ ok: false, error: String(err) }, cb);
  }
}

function list_(p) {
  var sh = sheet_();
  var last = sh.getLastRow();
  if (last < 2) return [];
  var rows = sh.getRange(2, 1, last - 1, HEAD.length).getValues();
  var items = [];
  for (var i = 0; i < rows.length; i++) {
    var r = rows[i];
    if (!r[0]) continue;
    if (String(r[9]).toLowerCase() === 'y') continue;
    items.push({
      id: String(r[0]),
      at: Number(r[1]) || 0,
      category: String(r[2] || '질문'),
      nickname: String(r[3] || '익명'),
      title: String(r[4] || ''),
      body: String(r[5] || ''),
      answer: String(r[7] || ''),
      answerAt: Number(r[8]) || 0
    });
  }
  var cat = String(p.category || '').trim();
  if (cat && cat !== 'all') {
    items = items.filter(function (x) { return x.category === cat; });
  }
  items.sort(function (a, b) { return b.at - a.at; });
  var limit = Math.min(parseInt(p.limit, 10) || 200, 500);
  return items.slice(0, limit);
}

function doPost(e) {
  var b = {};
  try { b = JSON.parse((e && e.postData && e.postData.contents) || '{}'); } catch (err) { b = {}; }
  if (!b.action && e && e.parameter) b = e.parameter;   // 숨은 폼 전송 대비
  var action = b.action || 'add';
  try {
    if (action === 'add') return out_(add_(b));
    if (action === 'delete') return out_(del_(b));
    return out_({ ok: false, error: '알 수 없는 요청입니다.' });
  } catch (err) {
    return out_({ ok: false, error: String(err) });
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
  if (clean_(b.hp, 40)) return { ok: false, error: '스팸으로 판단되어 등록하지 않았습니다.' };
  var cat = clean_(b.category, 20);
  if (CATS.indexOf(cat) < 0) cat = '질문';
  var nick = clean_(b.nickname, 20) || '익명';
  var title = clean_(b.title, 80);
  var text = clean_(b.body, 1200);
  if (title.length < 2) return { ok: false, error: '제목을 2자 이상 적어 주세요.' };
  if (text.length < 2) return { ok: false, error: '내용을 2자 이상 적어 주세요.' };
  var sh = sheet_();
  var last = sh.getLastRow();
  var now = Date.now();
  /* 같은 글이 60초 안에 두 번 들어오면(통신 재시도) 새로 쓰지 않고 그 글을 돌려준다 */
  if (last >= 2) {
    var n = Math.min(5, last - 1);
    var recent = sh.getRange(last - n + 1, 1, n, 6).getValues();
    for (var i = 0; i < recent.length; i++) {
      if (String(recent[i][4]) === title && String(recent[i][5]) === text &&
          now - (Number(recent[i][1]) || 0) < 60000) {
        return { ok: true, id: String(recent[i][0]), duplicate: true };
      }
    }
  }
  var id = 'q' + now.toString(36) + Math.floor(Math.random() * 46656).toString(36);
  var pw = String(b.pw == null ? '' : b.pw).replace(/\D/g, '').slice(0, 8);
  sh.appendRow([id, now, cat, nick, title, text, pw ? hash_(pw + ':' + id) : '', '', '', '']);
  return { ok: true, id: id };
}

function del_(b) {
  var id = clean_(b.id, 40);
  var pw = String(b.pw == null ? '' : b.pw).replace(/\D/g, '');
  if (!id || !pw) return { ok: false, error: '글 번호와 비밀번호가 필요합니다.' };
  var sh = sheet_();
  var last = sh.getLastRow();
  if (last < 2) return { ok: false, error: '글을 찾지 못했습니다.' };
  var rows = sh.getRange(2, 1, last - 1, HEAD.length).getValues();
  for (var i = 0; i < rows.length; i++) {
    if (String(rows[i][0]) !== id) continue;
    if (!rows[i][6]) return { ok: false, error: '비밀번호 없이 쓴 글은 운영자만 지울 수 있습니다.' };
    if (String(rows[i][6]) !== hash_(pw + ':' + id)) return { ok: false, error: '비밀번호가 맞지 않습니다.' };
    sh.getRange(i + 2, 10).setValue('y');
    return { ok: true };
  }
  return { ok: false, error: '글을 찾지 못했습니다.' };
}
