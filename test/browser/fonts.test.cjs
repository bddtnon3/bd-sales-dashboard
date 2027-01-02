/* 🔤 ช่องกรอกและปุ่มต้องใช้ "ฟอนต์และขนาดที่ออกแบบไว้" ทั้งสามหน้า
 *
 * เจ้าของสั่ง 26 ธ.ค. 69: *"แก้ฟอนต์ในหน้าแคตตาล็อกกับเว็บหลักด้วยเลย"* — ต่อจากที่เจอบั๊ก
 * เดียวกันในหน้าใบสมัครเมื่อ 22 ธ.ค. 69 (*"ส่วนในมือถือปรับแก้ให้ขนาดเหมาะสม"*)
 *
 * ⛔⛔ ต้นเหตุคือ **รูปย่อ `font: <ขนาด>/<ระยะบรรทัด> inherit` ซึ่งผิดไวยากรณ์ CSS**
 *    `inherit` เป็น CSS-wide keyword ใช้เป็น "ชิ้นส่วน" ของรูปย่อไม่ได้ (ใช้ได้แค่ `font:inherit`
 *    เดี่ยว ๆ) ⇒ เบราว์เซอร์ **ทิ้งทั้งบรรทัดเงียบ ๆ** ไม่ขึ้น error ที่ไหนเลย แล้วตกกลับไปใช้
 *    ฟอนต์ของตัวเอง เพราะ input/select/button/textarea **ไม่สืบทอดฟอนต์จาก body เอง**
 *
 * 📏 วัดในเบราว์เซอร์จริงก่อนแก้ (26 ธ.ค. 69) — และผลวัดบอกว่าสองหน้า "เสียคนละแบบ":
 *    · หน้าแคตตาล็อก **ไม่มีกฎ `button,input,select{font-family:inherit}` เลย**
 *      ⇒ ปุ่ม/ช่องกรอก **11 ตัวจาก 11 ตัว** ขึ้นเป็น **Arial 13.3333px** ทั้งที่ CSS สั่งไว้ 14–16.5px
 *      ⇒ เสียทั้ง "ฟอนต์" และ "ขนาด"
 *    · เว็บหลัก **มีกฎนั้นมาตั้งแต่ต้น (บรรทัด 20–21)** ⇒ เสีย **แค่ขนาด**:
 *      .copy-again 14→13.33 · .copy-btn 13.5→13.33 · .cal-status button 12.5→13.33 ·
 *      .ms-b 13→13.33 · .ms-in 15→13.33
 *      ⚠️ **ยกเว้น textarea ซึ่งตกหล่นจากบรรทัด 21** ⇒ #copyBox (กล่องคัดลอกข้อมูลร้านส่งเข้าไลน์)
 *      ขึ้นเป็น **ฟอนต์พิมพ์ดีด** — เสียทั้งสองอย่าง
 *    ⇒ ⛔ อย่าเล่าว่า "เว็บหลักพังเยอะ" — พัง 6 กฎ และส่วนใหญ่เสียแค่ขนาด
 *
 * ⚠️ ช่องที่ **นิ้วแตะแล้วพิมพ์ได้** (input/select/textarea) ต้องไม่ต่ำกว่า 16px — ต่ำกว่านั้น
 *    Safari บนไอโฟนซูมทั้งหน้าทุกครั้งที่แตะ แล้วผู้ใช้ต้องถ่างนิ้วย่อกลับเอง
 *    ⛔ ปุ่มไม่โดนกฎนี้ (ปุ่มไม่รับการพิมพ์) ⇒ ปุ่มคงขนาดที่ออกแบบไว้เป๊ะ ๆ ไม่ขยับเลย์เอาต์
 *
 * ⚠️ กล่องที่ **ตั้งใจ** ให้เป็นฟอนต์พิมพ์ดีดต้องยังเป็นเหมือนเดิม (.pm-paste = ช่องวางตาราง
 *    จาก Excel · .sp-fin = ช่องเลขออเดอร์) — กฎที่ใช้ class ชนะกฎระดับ element เสมอ
 *    🔑 ด่านที่ทำลายข้อมูลดี/ดีไซน์ดี แย่กว่าไม่มีด่าน
 *
 * ⛔ รหัส/ชื่อ/ราคาในไฟล์นี้สมมติทั้งหมด — รีโปเป็นสาธารณะ และ **ไม่ต้องใช้ไฟล์จริงเลย**
 *    ⇒ ด่านพวกนี้รันได้ทุกครั้ง (ต่างจาก pricelist.test.cjs ที่ข้ามตัวเองเมื่อไม่มี fixture)
 *
 * ต้องติดตั้งก่อน:  npm i --no-save playwright-core
 * แล้วรัน:  node test/browser/fonts.test.cjs
 */
const fs = require('fs'); const path = require('path'); const http = require('http');
/* ⚠️ โหลดเบราว์เซอร์เฉพาะตอนเทสหน้าจริง — โหมด --src (ที่ CI รัน) เป็น Node เปล่า ไม่มี playwright-core ให้ */
const SRC_ONLY = process.argv.indexOf('--src') >= 0;
const { chromium } = SRC_ONLY ? {} : require('playwright-core');
const BROWSER = SRC_ONLY ? '' : require('./_chrome.cjs').chromePath();
const ROOT = path.resolve(__dirname, '..', '..');
const PORT = 8771;
const ORIGIN = 'https://bd-fonts.test/';

const A = []; const t = (n, c, x) => A.push([!!c, n, x === undefined ? '' : String(x)]);

/* ───────── ① สแกนซอร์ส: ห้ามมีรูปย่อ font: ที่ลงท้ายด้วย CSS-wide keyword ─────────
 * ⚠️ ต้องตัดคอมเมนต์ทิ้งก่อน — คอมเมนต์ในไฟล์พวกนี้ **พูดถึงรูปแบบที่ห้ามเขียน** อยู่แล้ว
 *    (บทเรียน 22 ธ.ค. 69: ด่านรุ่นแรกฟ้องคอมเมนต์ของตัวเอง) */
const KEYWORDS = 'inherit|initial|unset|revert|revert-layer';
const BAD_RE = new RegExp('(?<![-\\w])font\\s*:\\s*([^;{}]*?)\\s*(' + KEYWORDS + ')\\s*(?=[;}])', 'g');
function stripComments(s) {
  return s.replace(/\/\*[\s\S]*?\*\//g, ' ').replace(/<!--[\s\S]*?-->/g, ' ');
}
function badShorthands(src) {
  const out = []; const clean = stripComments(src); let m;
  BAD_RE.lastIndex = 0;
  while ((m = BAD_RE.exec(clean))) {
    if (m[1].trim() !== '') out.push(m[0].trim().slice(0, 70));
  }
  return out;
}
const FILES = ['src/join.html', 'src/pricelist.html', 'dashboard_template.html',
  'public/join.html', 'public/pricelist.html', 'public/index.html', 'public/admin.html'];
for (const f of FILES) {
  const p = path.join(ROOT, f);
  if (!fs.existsSync(p)) { t('① มีไฟล์ ' + f, false, 'ไม่พบไฟล์'); continue; }
  const bad = badShorthands(fs.readFileSync(p, 'utf8'));
  t('① ' + f + ' ⛔ ไม่มีรูปย่อ font: ที่ลงท้ายด้วย inherit/initial/unset',
    bad.length === 0, bad.length ? bad.length + ' จุด: ' + bad.slice(0, 3).join(' | ') : 'สะอาด');
}
/* ด่านตัวเอง: ตัวสแกนต้องจับของจริงได้ ⛔ ไม่ใช่ผ่านเพราะ regex ไม่เคยแมตช์อะไรเลย */
t('① ตัวสแกนจับรูปแบบที่ผิดได้จริง (ไม่ใช่ด่านตาย)',
  badShorthands('.x{font:13px/1.6 inherit;color:red}').length === 1 &&
  badShorthands('.y{font:700 14px/1 inherit}').length === 1,
  JSON.stringify(badShorthands('.x{font:13px/1.6 inherit}.y{font:700 14px/1 inherit}')));
t('① …และไม่ฟ้องรูปแบบที่ถูกต้อง (`font:inherit` เดี่ยว ๆ · font-family · Chart.js)',
  badShorthands('.a{font:inherit}.b{font-family:inherit}.c{font: inherit ;}' +
    'x={labels:{font:{size:11}}}').length === 0,
  JSON.stringify(badShorthands('.a{font:inherit}.b{font-family:inherit}')));
t('① …และไม่ฟ้องข้อความที่อยู่ในคอมเมนต์',
  badShorthands('/* ห้ามเขียน font: 13px/1.6 inherit อีก */.a{color:red}').length === 0);

/* ───────── ①.5 พื้น 16px ของช่องที่ "พิมพ์ได้" — สแกนจากซอร์ส ─────────
 * ⚠️ ต่ำกว่า 16px Safari บนไอโฟนซูมทั้งหน้าทุกครั้งที่แตะช่อง แล้วผู้ใช้ต้องถ่างนิ้วย่อกลับเอง
 *    เซลล์คีย์ออเดอร์จากมือถือทุกวัน ⇒ นี่คือความรำคาญรายวัน ไม่ใช่เรื่องความสวย
 * 📏 เจ้าของสั่งเอง 29 ธ.ค. 69: *"แก้อีก 15 จุดให้ครบเลย"* หลังรอบ 26 ธ.ค. รายงานไว้ว่ายังเหลือ
 *    15 กฎที่ **เขียนถูกแต่เล็กกว่า 16px** (คนละเรื่องกับรูปย่อที่ผิดไวยากรณ์ข้างบน)
 * 🔑 สแกนจากซอร์สเป็นด่านหลัก เพราะมันเห็น **ทุกกฎรวม media query** — ไม่ต้องเปิดทุกหน้า
 *    (ด่านในเบราว์เซอร์ที่ §④ กันอีกชั้นว่าไม่มีใครมา override ทับทีหลัง)
 * ⛔ ::placeholder ไม่นับ — ข้อความตัวอย่างในช่องว่างไม่ได้ทำให้ไอโฟนซูม มีแต่ "ตัวช่อง" ที่ทำ
 *    (`.stk-find input` เองเป็น 16px อยู่แล้ว ตั้งแต่ 22 ธ.ค. 69) */
const TYPED_MIN = 16;
function smallTyped(src) {
  const css = (src.match(/<style>[\s\S]*?<\/style>/g) || []).join('\n')
    .replace(/\/\*[\s\S]*?\*\//g, ' ');
  const out = []; const re = /([^{}]+)\{([^{}]*)\}/g; let m;
  while ((m = re.exec(css))) {
    const sel = m[1].trim().replace(/\s+/g, ' ');
    if (!/input|select|textarea/.test(sel)) continue;
    if (/::?(placeholder|-webkit-input-placeholder|-moz-placeholder|-ms-input-placeholder)/.test(sel)) continue;
    const f = m[2].match(/font-size\s*:\s*([\d.]+)px/);
    if (!f) continue;
    if (parseFloat(f[1]) < TYPED_MIN) out.push(f[1] + 'px ' + sel.slice(0, 54));
  }
  return out;
}
for (const f of ['dashboard_template.html', 'src/pricelist.html', 'src/join.html']) {
  const small = smallTyped(fs.readFileSync(path.join(ROOT, f), 'utf8'));
  t('①.5 ' + f + ' — ไม่มีกฎไหนให้ช่องที่พิมพ์ได้เล็กกว่า ' + TYPED_MIN + 'px',
    small.length === 0,
    small.length ? small.length + ' กฎ: ' + small.slice(0, 4).join(' | ') : 'ผ่านหมด');
}
t('①.5 ตัวสแกนจับกฎที่เล็กเกินได้จริง (ไม่ใช่ด่านตาย)',
  smallTyped('<style>.a input{font-size:13px}</style>').length === 1 &&
  smallTyped('<style>.b select{font-size:16px}</style>').length === 0,
  JSON.stringify(smallTyped('<style>.a input{font-size:13px}</style>')));
t('①.5 …และไม่ฟ้อง ::placeholder (ไม่ได้ทำให้ไอโฟนซูม)',
  smallTyped('<style>.c input::placeholder{font-size:14px}</style>').length === 0);

/* ───────── โหมด --src: สแกนซอร์สอย่างเดียว ไม่เปิดเบราว์เซอร์ ─────────
 * 🔑 ใช้ใน CI ได้ เพราะเป็น Node เปล่า — ส่วนที่เหลือของไฟล์นี้ต้องมี Chromium
 *    ⇒ **ตัวสแกนอยู่ที่เดียว** ไม่ต้องเขียนกฎซ้ำใน workflow (กฎ one rulebook) */
function report() {
  let pass = 0;
  A.forEach(([c, n, x]) => {
    if (c) pass++;
    console.log('  ' + (c ? 'ok  ' : 'FAIL') + '  ' + n + (x ? '   → ' + x : ''));
  });
  console.log('\n' + A.length + ' checks · ' + pass + ' pass · ' + (A.length - pass) + ' fail');
  console.log(pass === A.length ? 'ALL PASS' : 'FAILED');
  return pass === A.length;
}
if (process.argv.indexOf('--src') >= 0) { process.exit(report() ? 0 : 1); }

/* ───────── fixture หน้าแคตตาล็อก (รหัส/ชื่อ/ราคาสมมติ) ───────── */
const EN = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
const pad = (n) => String(n).padStart(2, '0');
/* ⚠️ รอบคิดจาก "วันนี้" ของเครื่องที่รัน ⛔ ไม่ hard-code เดือน (บทเรียน salesOldMonths) */
function curRound() {
  const d = new Date(); let y = d.getFullYear(), m = d.getMonth() + 1;
  if (d.getDate() >= 25) { m++; if (m > 12) { m = 1; y++; } }
  return EN[m - 1] + "'" + pad(y % 100);
}
const items = {};
[['99000011', 'แบรนด์เอ', 'FAB SEN', 'ไลท์ ชมพู', '12X420มล', 16.40, 20.50],
 ['99000012', 'แบรนด์เอ', 'FAB SEN', 'อัลตรา ฟ้า', '12X580มล', 22.75, 28.00],
 ['99000041', 'แบรนด์ดี', 'FAB SOL', 'ซันไชน์', '6X2600ก', 148.75, 182.00],
 ['99000051', 'แบรนด์อี', 'FAB SOL', 'เอกเซล', '12X1250มล', 61.80, 76.00],
 ['99000021', 'แบรนด์บี', 'H&H', 'เลมอน', '24X400มล', 11.25, 15.00]].forEach(
  ([code, b, c, v, s, ntt, rsp]) => { items[code] = {
    n: v, v: v, b: b, c: c, s: s, p: 12, ip: 0, nt: '', o: b + ' ' + v + ' ' + s,
    m: [[900, 0, 10, 2, ntt, 0, rsp, 0, '']] }; });
const DATA = { items: items, rounds: [curRound()], up: 1760000000000, n: 5 };

/* ชิ้นส่วนที่ JS ของเว็บหลักเป็นคนวาด — ฝังลงหน้าจริงเพื่อให้สไตล์ชีตจริงจับ
 * data-want = ขนาดที่ CSS ตั้งใจ (ต้องตรงกับไฟล์ dashboard_template.html) */
const INJECT = `
<div id="fntProbe">
  <div class="copy-card"><textarea class="pb" data-want="16" data-sel=".copy-card textarea">x</textarea>
    <button class="copy-again pb" data-want="14" data-sel=".copy-again">a</button></div>
  <button class="copy-btn pb" data-want="13.5" data-sel=".copy-btn">b</button>
  <button class="copy-btn wide pb" data-want="14" data-sel=".copy-btn.wide">c</button>
  <div class="ms-save"><button class="copy-btn pb" data-want="13" data-sel=".ms-save .copy-btn">d</button></div>
  <div class="cal-status"><button class="pb" data-want="12.5" data-sel=".cal-status button">e</button></div>
  <div class="ms-btns"><button class="ms-b pb" data-want="13" data-sel=".ms-b">f</button></div>
  <input class="ms-in pb" data-want="16" data-sel=".ms-in" value="x">
  <div class="cst-nb"><textarea class="pb16" data-sel=".cst-nb textarea">y</textarea></div>
  <textarea class="pm-paste mono" data-sel=".pm-paste">z</textarea>
  <input class="sp-fin mono" data-sel=".sp-fin" value="1034715426">

  <!-- ①.5 ช่องที่พิมพ์ได้ทุกตัวต้อง ≥ 16px — วัด "ขนาดที่ขึ้นจริง" อีกชั้น
       เผื่อมีกฎอื่น (หรือ media query) มา override ทับทีหลัง ซึ่งการสแกนซอร์สมองไม่เห็น -->
  <div class="login-card"><input class="pb16" data-sel=".login-card input"></div>
  <div class="ctl"><select class="pb16" data-sel=".ctl select"><option>x</option></select></div>
  <div class="dt-fld"><input class="pb16" data-sel=".dt-fld input"></div>
  <div class="dt-fld"><select class="pb16" data-sel=".dt-fld select"><option>x</option></select></div>
  <div class="dt-srch"><input class="pb16" data-sel=".dt-srch input"></div>
  <div class="req-cart-item"><div class="qty"><input class="pb16" data-sel=".req-cart-item .qty input" value="480"></div></div>
  <table class="sp-kt"><tr><td><input class="pb16" data-sel=".sp-kt input" value="480"></td></tr></table>
  <div class="ptn-find"><input class="pb16" data-sel=".ptn-find input"></div>
  <div class="cst-frow"><input class="pb16" data-sel=".cst-frow input"></div>
  <div class="cst-frow"><select class="pb16" data-sel=".cst-frow select"><option>x</option></select></div>
  <div class="cst-bulk"><input class="pb16" data-sel=".cst-bulk input"></div>
  <div class="cst-bulk"><select class="pb16" data-sel=".cst-bulk select"><option>x</option></select></div>
  <div class="pm-map"><select class="pb16" data-sel=".pm-map select"><option>x</option></select></div>
  <select class="ld-st pb16" data-sel="select.ld-st"><option>x</option></select>
  <div class="ps-toolbar"><input class="pb16" data-sel=".ps-toolbar input"></div>
  <div class="bw-fh"><input class="pb16" data-sel=".bw-fh input"></div>
  <div class="pl-f"><input class="pb16" data-sel=".pl-f input"></div>
  <div class="pl-f"><select class="pb16" data-sel=".pl-f select"><option>x</option></select></div>
  <div class="pl-f"><textarea class="pb16" data-sel=".pl-f textarea">x</textarea></div>
</div>`;

/* อ่านฟอนต์ของทุกช่อง/ปุ่มที่ "มองเห็นจริง" บนหน้า
 * ⚠️ ช่องล่อบอท (#website) อยู่นอกจอ ⇒ ตัดด้วย left > -1000 */
const readControls = () => {
  const body = getComputedStyle(document.body).fontFamily;
  const own = (f) => f === body || /sarabun/i.test(f);
  const rows = [];
  document.querySelectorAll('input,select,textarea,button').forEach((e) => {
    if (e.closest('#fntProbe')) return;
    const cs = getComputedStyle(e); const r = e.getBoundingClientRect();
    if (!(r.width > 0 && r.height > 0 && r.left > -1000) || cs.visibility === 'hidden') return;
    const mono = /mono|courier|menlo|consolas/i.test(cs.fontFamily);
    rows.push({ tag: e.tagName, k: e.id || (e.className || '').toString().slice(0, 22),
      size: parseFloat(cs.fontSize), fam: cs.fontFamily.slice(0, 24), ok: own(cs.fontFamily),
      mono: mono, typed: e.tagName !== 'BUTTON' &&
        !/^(checkbox|radio|file|range|color|hidden|submit|button|reset)$/.test(e.type || '') });
  });
  return { body: body.slice(0, 44), rows: rows };
};

(async () => {
  const srv = http.createServer((q, res) => {
    const p = q.url.split('?')[0];
    if (p === '/api/pricelist') {
      res.setHeader('content-type', 'application/json');
      return res.end(JSON.stringify(DATA));
    }
    if (p.startsWith('/img/')) { res.statusCode = 404; return res.end(''); }
    const file = p === '/join.html' ? 'join.html' : 'pricelist.html';
    try { res.end(fs.readFileSync(path.join(ROOT, 'public', file))); }
    catch (e) { res.statusCode = 404; res.end(''); }
  });
  await new Promise((r) => srv.listen(PORT, r));

  const b = await chromium.launch({ executablePath: BROWSER, args: ['--no-sandbox'] });
  const errs = [];
  try {
    /* ───────── ② หน้าแคตตาล็อกราคา ───────── */
    for (const w of [390, 1280]) {
      const ctx = await b.newContext({ viewport: { width: w, height: 1300 } });
      const pg = await ctx.newPage();
      pg.on('pageerror', (e) => errs.push('pricelist ' + w + ': ' + e));
      await pg.goto('http://127.0.0.1:' + PORT + '/pricelist.html?t=' + Date.now() + '_' + w);
      await pg.waitForFunction(() => document.querySelectorAll('tr.prow').length > 0,
        null, { timeout: 15000 });
      const r = await pg.evaluate(readControls);
      const bad = r.rows.filter((x) => !x.ok);
      const small = r.rows.filter((x) => x.typed && x.size < 16);
      const tiny = r.rows.filter((x) => x.size < 13.5);
      t('② แคตตาล็อก ' + w + 'px — ปุ่ม/ช่องกรอกทุกตัวใช้ฟอนต์ของหน้าเอง',
        r.rows.length >= 4 && bad.length === 0,
        'วัด ' + r.rows.length + ' ตัว · ผิด ' + bad.length +
        (bad.length ? ' → ' + bad.map((x) => x.k + ' ' + x.fam).slice(0, 3).join(', ') : ''));
      t('② แคตตาล็อก ' + w + 'px — ช่องที่พิมพ์ได้ต้อง ≥ 16px (ไอโฟนจะได้ไม่ซูม)',
        small.length === 0,
        small.length ? small.map((x) => x.k + ' ' + x.size + 'px').join(', ')
          : 'ช่องพิมพ์ได้ ' + r.rows.filter((x) => x.typed).length + ' ตัว ผ่านหมด');
      t('② แคตตาล็อก ' + w + 'px — ⛔ ไม่มีตัวไหนตกไปที่ขนาดเริ่มต้นของเบราว์เซอร์ (13.33px)',
        tiny.length === 0, tiny.map((x) => x.k + ' ' + x.size).join(', ') || 'ไม่มี');

      /* ⚠️⚠️ ด่านของ "กฎรวม" `button,input,select,textarea{font-family:inherit}`
       * 📏 ถอดกฎนั้นออกแล้ว **พัง 0 ข้อ** ตอนตรวจครั้งแรก — เพราะทุกกฎรายตัวในหน้านี้
       *    สั่ง font-family:inherit ของตัวเองอยู่แล้ว ⇒ กฎรวมไม่ได้รับน้ำหนักจาก "ของที่มีวันนี้"
       *    เลยสักตัว. 🔑 กฎโปรเจกต์: **0 พัง ⇒ ตรวจด่าน/เทสต์ก่อน ⛔ ไม่ใช่สรุปว่าไม่มีใครตรวจ**
       *    — และที่มันกันไว้จริงคือ **ปุ่ม/ช่องที่ "ยังไม่มี" กฎของตัวเอง** (เว็บหลักมีกฎรวมนี้
       *    มาตั้งแต่ต้น ซึ่งเป็นเหตุผลที่ฝั่งนั้นเสียแค่ "ขนาด" ไม่เสีย "ฟอนต์")
       *    ⇒ ต้องมีเคสขับกิ่งนั้นจริง ไม่งั้นมันคือ "โค้ดตายที่หน้าตาเหมือนด่าน"
       *    (หลักเดียวกับที่ spord เรียก salesOldMonths(names, 0) เพื่อขับกิ่งที่ปกติไม่มีทางเกิด) */
      const plain = await pg.evaluate(() => {
        const body = getComputedStyle(document.body).fontFamily;
        const box = document.createElement('div');
        box.innerHTML = '<button id="zzB">x</button><input id="zzI"><select id="zzS"></select>' +
          '<textarea id="zzT"></textarea>';
        document.body.appendChild(box);
        const out = ['zzB', 'zzI', 'zzS', 'zzT'].map((id) => {
          const f = getComputedStyle(document.getElementById(id)).fontFamily;
          return { id: id, ok: f === body || /sarabun/i.test(f), fam: f.slice(0, 20) };
        });
        box.remove();
        return out;
      });
      t('② แคตตาล็อก ' + w + 'px — ปุ่ม/ช่องที่ยังไม่มีกฎของตัวเอง ก็ต้องได้ฟอนต์ของหน้า',
        plain.every((x) => x.ok),
        plain.map((x) => x.id + '=' + (x.ok ? 'ok' : x.fam)).join(' · '));
    }

    /* ───────── ③ หน้าใบสมัคร (แก้ไปแล้ว 22 ธ.ค. 69 — กันไม่ให้หลุดกลับ) ───────── */
    {
      const ctx = await b.newContext({ viewport: { width: 390, height: 1300 } });
      const pg = await ctx.newPage();
      pg.on('pageerror', (e) => errs.push('join: ' + e));
      await pg.goto('http://127.0.0.1:' + PORT + '/join.html?t=' + Date.now() + '#/apply');
      await pg.waitForTimeout(400);
      const r = await pg.evaluate(readControls);
      const bad = r.rows.filter((x) => !x.ok);
      const small = r.rows.filter((x) => x.typed && x.size < 16);
      t('③ ใบสมัคร 390px — ปุ่ม/ช่องกรอกทุกตัวใช้ฟอนต์ของหน้าเอง',
        r.rows.length >= 10 && bad.length === 0,
        'วัด ' + r.rows.length + ' ตัว · ผิด ' + bad.length +
        (bad.length ? ' → ' + bad.map((x) => x.k + ' ' + x.fam).slice(0, 3).join(', ') : ''));
      t('③ ใบสมัคร 390px — ช่องที่พิมพ์ได้ต้อง ≥ 16px',
        small.length === 0,
        small.length ? small.map((x) => x.k + ' ' + x.size + 'px').join(', ')
          : 'ช่องพิมพ์ได้ ' + r.rows.filter((x) => x.typed).length + ' ตัว ผ่านหมด');
    }
    srv.close();

    /* ───────── ④ เว็บหลัก (ของพนักงาน) ───────── */
    {
      const html = fs.readFileSync(path.join(ROOT, 'public', 'index.html'), 'utf8');
      const ctx = await b.newContext({ viewport: { width: 390, height: 1300 } });
      const pg = await ctx.newPage();
      pg.on('pageerror', (e) => errs.push('index: ' + e));
      await pg.route(ORIGIN + '**', (rt) => rt.fulfill(
        { status: 200, contentType: 'text/html; charset=utf-8', body: html }));
      await pg.goto(ORIGIN, { waitUntil: 'domcontentloaded' });
      await pg.evaluate((inj) => {
        document.getElementById('login').classList.add('hidden');
        document.getElementById('app').classList.remove('hidden');
        window.ulog = () => {}; window.syncToServer = () => {};
        S.user = { id: 'manager', role: 'manager', name: 'ผู้จัดการ' };
        document.getElementById('app').insertAdjacentHTML('beforeend', inj);
      }, INJECT);
      await pg.waitForTimeout(150);

      const r = await pg.evaluate(() => {
        const body = getComputedStyle(document.body).fontFamily;
        const own = (f) => f === body || /sarabun/i.test(f);
        const mono = (f) => /mono|courier|menlo|consolas/i.test(f);
        const probe = [];
        document.querySelectorAll('#fntProbe .pb').forEach((e) => {
          const cs = getComputedStyle(e);
          probe.push({ sel: e.dataset.sel, want: parseFloat(e.dataset.want), tag: e.tagName,
            got: parseFloat(cs.fontSize), ok: own(cs.fontFamily),
            fam: cs.fontFamily.slice(0, 24) });
        });
        /* ①.5 ช่องที่พิมพ์ได้ — ต้อง ≥ 16px และต้องใช้ฟอนต์ของหน้าเอง */
        const typed = [];
        document.querySelectorAll('#fntProbe .pb16').forEach((e) => {
          const cs = getComputedStyle(e);
          typed.push({ sel: e.dataset.sel, got: parseFloat(cs.fontSize),
            ok: own(cs.fontFamily), fam: cs.fontFamily.slice(0, 20) });
        });
        const monos = [];
        document.querySelectorAll('#fntProbe .mono').forEach((e) => {
          monos.push({ sel: e.dataset.sel, mono: mono(getComputedStyle(e).fontFamily),
            fam: getComputedStyle(e).fontFamily.slice(0, 30) });
        });
        /* textarea ที่ไม่มีกฎของตัวเองเลย ต้องได้ฟอนต์ของหน้า (บรรทัด 21 ต้องมี textarea) */
        const d = document.createElement('textarea');
        document.getElementById('app').appendChild(d);
        const plainTa = { ok: own(getComputedStyle(d).fontFamily),
          fam: getComputedStyle(d).fontFamily.slice(0, 30) };
        d.remove();
        return { body: body.slice(0, 44), probe: probe, typed: typed,
          monos: monos, plainTa: plainTa };
      });

      const badFam = r.probe.filter((x) => !x.ok);
      const badSize = r.probe.filter((x) => Math.abs(x.got - x.want) > 0.1);
      t('④ เว็บหลัก — ทุกกฎที่เคยเขียนผิด ใช้ฟอนต์ของหน้าเอง',
        r.probe.length === 8 && badFam.length === 0,
        'วัด ' + r.probe.length + ' กฎ · ผิด ' + badFam.length +
        (badFam.length ? ' → ' + badFam.map((x) => x.sel + ' ' + x.fam).join(', ') : ''));
      t('④ เว็บหลัก — ได้ "ขนาดที่ออกแบบไว้" เป๊ะทุกกฎ ⛔ ไม่ใช่ 13.33px ของเบราว์เซอร์',
        badSize.length === 0,
        badSize.length ? badSize.map((x) => x.sel + ' ออกแบบ ' + x.want + ' → ได้ ' + x.got).join(' · ')
          : r.probe.map((x) => x.got).join('/'));
      /* ①.5 ในเบราว์เซอร์จริง — กันกรณีมีกฎอื่น/media query มา override ทับ ซึ่งการสแกนซอร์สมองไม่เห็น */
      const small16 = r.typed.filter((x) => x.got < 16);
      const badFam16 = r.typed.filter((x) => !x.ok);
      t('④ เว็บหลัก — ช่องที่พิมพ์ได้ทุกตัวขึ้นจริง ≥ 16px (ไอโฟนจะได้ไม่ซูมตอนแตะ)',
        r.typed.length >= 20 && small16.length === 0,
        'วัด ' + r.typed.length + ' ช่อง' + (small16.length
          ? ' ⛔ ' + small16.map((x) => x.sel + ' ' + x.got + 'px').join(' · ')
          : ' ผ่านหมด'));
      t('④ เว็บหลัก — …และใช้ฟอนต์ของหน้าเองทุกช่อง',
        badFam16.length === 0,
        badFam16.map((x) => x.sel + ' ' + x.fam).join(' · ') || 'ผ่านหมด');
      /* 📏 วัดซ้ำที่จอกว้าง — §④ ทั้งหมดวัดที่ 390px และบางกฎมี @media(max-width:640px)
       *    ยกให้ 16px อยู่ก่อนแล้ว ⇒ ที่ 390px ด่านจะ "ผ่าน" ทั้งที่กฎหลักยังเล็กอยู่
       *    (เจอเอง 29 ธ.ค. 69 ตอนถอดด่าน .sp-kt input: บรรทัด @media ของมันยกให้ก่อน
       *     เหลือแค่การสแกนซอร์ส §①.5 ที่จับได้ — ด่านในเบราว์เซอร์กลายเป็นโค้ดตาย)
       *    ไอแพดแนวตั้ง 820px เป็น iOS เหมือนกันและซูมเหมือนกัน แต่กว้างเกิน 640px */
      await pg.setViewportSize({ width: 820, height: 1200 });
      const wide = await pg.evaluate(() => {
        const out = [];
        document.querySelectorAll('#fntProbe .pb16').forEach((e) => {
          out.push({ sel: e.dataset.sel, got: parseFloat(getComputedStyle(e).fontSize) });
        });
        return out;
      });
      const smallW = wide.filter((x) => x.got < 16);
      t('④ เว็บหลัก — ช่องที่พิมพ์ได้ทุกตัว ≥ 16px ที่จอ 820px ด้วย (ไอแพดแนวตั้งก็ซูม)',
        wide.length >= 20 && smallW.length === 0,
        'วัด ' + wide.length + ' ช่อง' + (smallW.length
          ? ' ⛔ ' + smallW.map((x) => x.sel + ' ' + x.got + 'px').join(' · ')
          : ' ผ่านหมด'));
      await pg.setViewportSize({ width: 390, height: 1300 });
      t('④ เว็บหลัก — textarea ที่ไม่มีกฎของตัวเอง ต้องไม่ตกไปเป็นฟอนต์พิมพ์ดีด',
        r.plainTa.ok, r.plainTa.fam);
      /* 🔑 ด่านกลับทาง — กล่องที่ตั้งใจให้เป็นฟอนต์พิมพ์ดีด ต้องยังเป็นเหมือนเดิม */
      t('④ เว็บหลัก — ⛔ กล่องที่ตั้งใจให้เป็นฟอนต์พิมพ์ดีดยังเป็นเหมือนเดิม (.pm-paste · .sp-fin)',
        r.monos.length === 2 && r.monos.every((x) => x.mono),
        r.monos.map((x) => x.sel + ' → ' + x.fam).join(' · '));

      const vis = await pg.evaluate(readControls);
      const badV = vis.rows.filter((x) => !x.ok);
      t('④ เว็บหลัก — ปุ่ม/ช่องกรอกที่เห็นบนหน้าจริงใช้ฟอนต์ของหน้าเอง',
        vis.rows.length >= 10 && badV.length === 0,
        'วัด ' + vis.rows.length + ' ตัว · ผิด ' + badV.length +
        (badV.length ? ' → ' + badV.map((x) => x.k + ' ' + x.fam).slice(0, 4).join(', ') : ''));
    }
  } catch (e) {
    /* ⚠️ ด่านที่ถอดออกต้อง *รายงาน* ไม่ใช่ทำให้ชุดทดสอบตายกลางทาง
     *    (บทเรียน borrow/butgt — ต้องใส่ตั้งแต่ตอนเขียนเทส ไม่ใช่ตอนถอดด่าน) */
    t('⚠️ ชุดทดสอบหยุดกลางทาง', false, String(e).slice(0, 200));
  }
  await b.close();
  try { srv.close(); } catch (e) { /* ปิดไปแล้ว */ }

  t('ไม่มี JS error', errs.length === 0, errs.join(' | ').slice(0, 200));
  process.exit(report() ? 0 : 1);
})();
