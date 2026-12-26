/* 📅 หน้าแคตาลอคสาธารณะ — ปุ่มเลือกเดือน (public/pricelist.html)
 *
 * เจ้าของสั่ง 21 ธ.ค. 69 พร้อมภาพหน้าจอจริงบนมือถือ:
 *   *"แก้ไขในหน้าแคตาลอคสินค้าหน่อย มันขึ้น text บางอย่างที่ลูกค้าไม่จำเป็นต้องรู้ เช่นรอบตัด
 *     ราคาต่างๆ และเดือนให้เห็นแค่เดือนนี้กับเดือนหน้า ไม่ต้องให้ดูย้อนหลัง"*
 *
 * สิ่งที่ต้องพิสูจน์:
 *   ① ปุ่มเหลือ **สองเดือน** — ที่ใช้อยู่ + ถัดไป ⛔ ไม่มีย้อนหลัง
 *   ② ไม่มีคำอธิบายกลไกรอบตัดราคาหลงเหลืออยู่บนหน้าเลย
 *   ③ ⚠️ **ราคาที่โชว์ยังเป็นของรอบที่ถูกต้อง** — ตัดปุ่มแล้วดัชนีต้องไม่เลื่อน
 *      (`prM(it,i)` อ่าน `it.m[i]` ตรง ๆ ถ้าเลื่อนจะโชว์ราคาเดือนอื่นแบบเงียบ ๆ)
 *   ④ เดือนถัดไปต้องบอกว่า "ยังไม่เริ่มใช้" พร้อมวันเริ่ม ⛔ ไม่ปล่อยให้ลูกค้าอ้างราคาผิดวัน
 *   ⑤ ไฟล์เก่าจนหมดอายุ ต้องเขียนว่าหมดอายุ ⛔ ห้ามเขียนว่า "ตอนนี้"
 *   ⑥ ไฟล์ที่เป็นอนาคตทั้งไฟล์ ต้องตกที่รอบ **แรก** (ใกล้ที่สุด) ⛔ ไม่ใช่รอบสุดท้าย
 *
 * ⚠️ ชุดนี้ **ไม่ใช้ไฟล์ราคาจริง** ต่างจาก pricelist.test.cjs ที่ข้ามตัวเองเมื่อไม่มี fixture
 *    (รีโปเป็นสาธารณะ รหัส/ชื่อ/ราคาในนี้สมมติทั้งหมด) ⇒ ด่านพวกนี้จึง **รันทุกครั้ง**
 *    กฎเดิม: ด่านที่ไม่มีเคสขับ คือด่านที่ไม่มีอยู่
 * ⚠️ ชื่อรอบคิดจาก "วันนี้" ของเครื่องที่รัน ⛔ ไม่ hard-code เดือน — ไม่งั้นเดือนหน้าเทสต์พัง
 *    (บทเรียน salesOldMonths / spord: เทสต์ที่ผูกกับนาฬิกาคือเทสต์ที่พิสูจน์อะไรไม่ได้)
 *
 * ต้องติดตั้งก่อน:  npm i --no-save playwright-core
 * แล้วรัน:  node test/browser/plrounds.test.cjs
 */
const fs = require('fs'); const path = require('path'); const http = require('http');
const { chromium } = require('playwright-core');
const BROWSER = require('./_chrome.cjs').chromePath();
const ROOT = path.resolve(__dirname, '..', '..');
const PAGE = path.join(ROOT, 'public', 'pricelist.html');
const PORT = 8757;

/* ---------- ปฏิทินรอบราคา (เหมือนกฎในหน้าเว็บ: 25 ของเดือนก่อน → 24 ของเดือนที่ตั้งชื่อ) ---------- */
const EN = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
const TH = ['ม.ค.','ก.พ.','มี.ค.','เม.ย.','พ.ค.','มิ.ย.','ก.ค.','ส.ค.','ก.ย.','ต.ค.','พ.ย.','ธ.ค.'];
const pad = (n) => String(n).padStart(2, '0');
const p10 = (d) => d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
function addM(r, n) { let m = r.m + n, y = r.y; while (m > 12) { m -= 12; y++; } while (m < 1) { m += 12; y--; } return { y: y, m: m }; }
function enLab(r) { return EN[r.m - 1] + "'" + pad(r.y % 100); }
function thLab(r) { return TH[r.m - 1] + ' ' + (r.y + 543); }
function winOf(r) { return { from: p10(new Date(r.y, r.m - 2, 25)), to: p10(new Date(r.y, r.m - 1, 24)) }; }
function fmtTh(s) { const d = new Date(s + 'T00:00:00'); return d.getDate() + ' ' + TH[d.getMonth()] + ' ' + (d.getFullYear() + 543); }
/* รอบที่ครอบ "วันนี้" — วันที่ 25 เป็นต้นไปคือรอบของเดือนถัดไปแล้ว */
function curRound() {
  const d = new Date(); let y = d.getFullYear(), m = d.getMonth() + 1;
  if (d.getDate() >= 25) { m++; if (m > 12) { m = 1; y++; } }
  return { y: y, m: m };
}

/* ---------- สินค้าสมมติ · NTT ต่างกันทุกรอบ เพื่อจับว่าดัชนีเลื่อนหรือไม่ ---------- */
const NTT = [15.00, 16.40, 17.50, 18.90, 20.25, 21.60];
function payload(rounds) {
  const prods = [
    { code: '99000011', b: 'แบรนด์ก', n: 'สูตรหนึ่ง', v: 'กลิ่นหนึ่ง', s: '100 มล.', c: 'FAB SOL' },
    { code: '99000022', b: 'แบรนด์ข', n: 'สูตรสอง', v: 'กลิ่นสอง', s: '200 มล.', c: 'PW' },
    { code: '99000033', b: 'แบรนด์ค', n: 'สูตรสาม', v: 'กลิ่นสาม', s: '300 มล.', c: 'H&H' },
  ];
  const items = {};
  prods.forEach((p) => {
    const m = [];
    for (let k = 0; k < rounds.length; k++) {
      const ntt = NTT[k];                       /* ws · rt · tpr · w · ntt · fl · rspN · rspP · rem */
      m.push([900 + k, 0, 10, 2, ntt, 0, Math.round(ntt * 1.25 * 100) / 100, 0, '']);
    }
    items[p.code] = { n: p.n, v: p.v, b: p.b, c: p.c, s: p.s, p: 12, ip: 0, nt: '',
      o: p.b + ' ' + p.n + ' ' + p.s, m: m };
  });
  return { items: items, rounds: rounds.map(enLab), up: 1760000000000, n: prods.length };
}

/* ข้อความที่ต้องไม่มีอยู่บนหน้าอีกเลย — เป็นกลไกภายใน ไม่ใช่สิ่งที่ลูกค้าต้องใช้ */
const BANNED = ['รอบของบริษัทยูนิลีเวอร์', 'ตัดวันที่ 25', 'ไม่ใช่วันที่ 1',
  'รอบปัจจุบัน', 'รอบราคา', 'รอบนี้', 'ตามรอบของ'];

(async () => {
  let DATA = payload([curRound()]);
  const srv = http.createServer((q, res) => {
    if (q.url === '/api/pricelist') {
      res.setHeader('content-type', 'application/json');
      return res.end(JSON.stringify(DATA));
    }
    if (q.url.startsWith('/img/')) { res.statusCode = 404; return res.end(''); }
    try { res.end(fs.readFileSync(PAGE)); } catch (e) { res.statusCode = 404; res.end(''); }
  });
  await new Promise((r) => srv.listen(PORT, r));

  const A = []; const t = (n, c, x) => A.push([!!c, n, x === undefined ? '' : String(x)]);
  const b = await chromium.launch({ executablePath: BROWSER, args: ['--no-sandbox'] });
  const errs = [];
  const pg = await (await b.newContext({ viewport: { width: 1280, height: 1000 } })).newPage();
  pg.on('pageerror', (e) => errs.push(String(e)));
  const ev = (f, a) => pg.evaluate(f, a);

  /* โหลดหน้าใหม่ด้วย payload ชุดที่กำหนด แล้วคืนสิ่งที่วาดออกมา */
  async function load(rounds) {
    DATA = payload(rounds);
    await pg.goto('http://127.0.0.1:' + PORT + '/?t=' + Date.now(), { waitUntil: 'networkidle' });
    await pg.waitForTimeout(260);
    return await ev(() => {
      const rnd = document.getElementById('rnd');
      const win = document.getElementById('win');
      const btns = [...rnd.querySelectorAll('button')];
      const r0 = document.querySelector('.pl-tbl tr.prow');
      return {
        lb: (rnd.querySelector('.lb') || {}).textContent || '',
        n: btns.length,
        txt: btns.map((x) => x.textContent),
        on: btns.map((x) => x.className.indexOf('on') >= 0),
        winShown: win.style.display !== 'none',
        winTxt: win.textContent || '',
        body: document.body.innerText,
        ntt: r0 ? (r0.querySelector('td.c-cost .v') || {}).textContent || '' : '',
        rows: document.querySelectorAll('.pl-tbl tr.prow').length,
      };
    });
  }
  const click = async (i) => {
    await pg.evaluate((k) => document.querySelectorAll('#rnd button')[k].click(), i);
    await pg.waitForTimeout(220);
    return await ev(() => {
      const win = document.getElementById('win');
      const r0 = document.querySelector('.pl-tbl tr.prow');
      return { winShown: win.style.display !== 'none', winTxt: win.textContent || '',
        body: document.body.innerText,
        ntt: r0 ? (r0.querySelector('td.c-cost .v') || {}).textContent || '' : '' };
    });
  };

  /* ════════════ ① ไฟล์ปกติ 4 รอบ — เหลือสองปุ่ม ════════════
     ไฟล์หัวเสือจริงมี 4 รอบเสมอ (คอลัมน์ O · Y · AI · AS) ⇒ ของเดิมขึ้น 4 ปุ่ม */
  const cur = curRound();
  const R4 = [addM(cur, -1), cur, addM(cur, 1), addM(cur, 2)];
  const a = await load(R4);

  t('① ไฟล์มี 4 รอบ แต่ขึ้นปุ่มแค่ 2 เดือน', a.n === 2, a.n + ' ปุ่ม · ' + JSON.stringify(a.txt));
  t('① ปุ่มแรกคือเดือนที่ใช้อยู่ และติดไว้ให้แล้ว',
    a.on[0] === true && a.txt[0].indexOf(thLab(cur)) >= 0 && /ตอนนี้/.test(a.txt[0]), a.txt[0]);
  t('① ปุ่มที่สองคือเดือนถัดไป',
    a.txt[1].indexOf(thLab(addM(cur, 1))) >= 0 && /ถัดไป/.test(a.txt[1]), a.txt[1]);
  t('① ⛔ เดือนที่แล้วไม่มีปุ่มและไม่โผล่ที่ไหนบนหน้าเลย',
    a.body.indexOf(thLab(addM(cur, -1))) < 0 && a.txt.join(' ').indexOf(thLab(addM(cur, -1))) < 0,
    thLab(addM(cur, -1)));
  t('① ⛔ เดือนที่ไกลออกไปอีก (รอบที่ 4) ก็ไม่ขึ้น',
    a.body.indexOf(thLab(addM(cur, 2))) < 0, thLab(addM(cur, 2)));
  t('① ชื่อเดือนบนปุ่มเป็นภาษาไทย ⛔ ไม่ใช่ Nov\'26 แบบในไฟล์',
    a.txt.join(' ').indexOf(enLab(cur)) < 0, a.txt.join(' | '));
  t('① ป้ายหน้าปุ่มไม่ใช้คำว่า "รอบ"', !/รอบ/.test(a.lb), a.lb);

  /* ════════════ ② ไม่มีคำอธิบายกลไกเหลืออยู่ ════════════ */
  BANNED.forEach((s) => {
    t('② ⛔ ไม่มีคำว่า "' + s + '" บนหน้าแล้ว', a.body.indexOf(s) < 0,
      a.body.indexOf(s) < 0 ? '' : a.body.slice(Math.max(0, a.body.indexOf(s) - 40), a.body.indexOf(s) + 60));
  });
  t('② เดือนที่ใช้อยู่ = ไม่มีกล่องคำอธิบายใต้ปุ่มเลย', !a.winShown, a.winTxt.slice(0, 70));

  /* ════════════ ③ ⚠️ ราคาต้องยังเป็นของรอบที่ถูกต้อง ════════════
     ของจริงที่กลัว: ตัด P.rounds ให้สั้นลง แล้ว prM(it,i) อ่าน it.m[i] ผิดช่อง
     ⇒ ลูกค้าเห็นราคาเดือนที่แล้วโดยหน้าจอเขียนว่า "ตอนนี้" */
  t('③ ⚠️ ราคาที่โชว์เป็นของเดือนที่ใช้อยู่ (ดัชนีไม่เลื่อน)',
    a.ntt === NTT[1].toFixed(2), a.ntt + ' (ต้องได้ ' + NTT[1].toFixed(2) + ')');
  t('③ ⛔ ไม่ใช่ราคาของเดือนที่แล้ว', a.ntt !== NTT[0].toFixed(2), a.ntt);
  t('③ วาดรายการครบ', a.rows === 3, a.rows);

  /* ════════════ ④ กดเดือนถัดไป — ต้องบอกว่ายังไม่เริ่มใช้ ════════════ */
  const nx = await click(1);
  t('④ กดเดือนถัดไปแล้วราคาเปลี่ยนเป็นของรอบนั้นจริง',
    nx.ntt === NTT[2].toFixed(2), nx.ntt + ' (ต้องได้ ' + NTT[2].toFixed(2) + ')');
  t('④ ขึ้นกล่องบอกว่า "ยังไม่เริ่มใช้"', nx.winShown && /ยังไม่เริ่มใช้/.test(nx.winTxt), nx.winTxt);
  t('④ …พร้อมวันที่เริ่มใช้จริง',
    nx.winTxt.indexOf(fmtTh(winOf(addM(cur, 1)).from)) >= 0,
    nx.winTxt + ' | ต้องมี ' + fmtTh(winOf(addM(cur, 1)).from));
  t('④ ⛔ กล่องนั้นยังไม่เล่ากลไกรอบตัดราคา',
    BANNED.every((s) => nx.body.indexOf(s) < 0), nx.winTxt);
  const bk = await click(0);
  t('④ กดกลับมาเดือนนี้ กล่องหายไปและราคากลับมาถูก',
    !bk.winShown && bk.ntt === NTT[1].toFixed(2), bk.ntt + ' · กล่อง=' + bk.winShown);

  /* ════════════ ⑤ ไฟล์เก่าจนหมดอายุ — ห้ามเขียนว่า "ตอนนี้" ════════════
     เกิดจริงได้: ไม่มีใครอัพไฟล์ราคาเดือนใหม่ ⇒ nowIdx() คืนรอบที่หมดอายุแล้ว
     กฎ: คำกล่าวต้องไม่แรงกว่าที่ข้อมูลรองรับ (ไม่รู้ ≠ ใช่) */
  const old = await load([addM(cur, -3), addM(cur, -2), addM(cur, -1)]);
  t('⑤ ไฟล์หมดอายุ: ขึ้นปุ่มเดียว (ไม่มีเดือนถัดไปในไฟล์)', old.n === 1, old.n + ' · ' + JSON.stringify(old.txt));
  t('⑤ ⛔ ปุ่มนั้นต้องไม่เขียนว่า "ตอนนี้"', !/ตอนนี้/.test(old.txt[0]), old.txt[0]);
  t('⑤ ขึ้นกล่องเตือนว่าหมดอายุแล้ว', old.winShown && /หมดอายุ/.test(old.winTxt), old.winTxt);
  t('⑤ …และบอกให้ถามเซลล์ ⛔ ไม่ปล่อยให้เดาเอง', /เซลล์/.test(old.winTxt), old.winTxt);
  t('⑤ ราคาที่โชว์เป็นรอบล่าสุดของไฟล์ (ดัชนีไม่เลื่อน)',
    old.ntt === NTT[2].toFixed(2), old.ntt + ' (ต้องได้ ' + NTT[2].toFixed(2) + ')');

  /* ════════════ ⑥ ไฟล์ล่วงหน้าทั้งไฟล์ — ต้องตกที่รอบแรก ════════════
     ของเดิมตกที่รอบ **สุดท้าย** ซึ่งไม่เป็นไรตอนที่ปุ่มขึ้นครบทุกรอบ เพราะลูกค้ากดกลับมาเองได้
     แต่พอเหลือสองปุ่ม ลูกค้าจะติดอยู่กับราคาที่ไกลที่สุดและกดกลับมาไม่ได้เลย */
  const fut = await load([addM(cur, 1), addM(cur, 2), addM(cur, 3)]);
  t('⑥ ไฟล์ที่เป็นอนาคตทั้งไฟล์: ตกที่รอบ **แรก** ⛔ ไม่ใช่รอบสุดท้าย',
    fut.on[0] === true && fut.txt[0].indexOf(thLab(addM(cur, 1))) >= 0, JSON.stringify(fut.txt));
  t('⑥ ราคาที่โชว์เป็นของรอบแรก', fut.ntt === NTT[0].toFixed(2), fut.ntt);
  t('⑥ บอกว่ายังไม่เริ่มใช้', fut.winShown && /ยังไม่เริ่มใช้/.test(fut.winTxt), fut.winTxt);

  /* ════════════ ⑦ 📱 มือถือ ════════════ */
  const mb = await (await b.newContext({ viewport: { width: 390, height: 844 } })).newPage();
  mb.on('pageerror', (e) => errs.push('mobile: ' + e));
  DATA = payload(R4);
  await mb.goto('http://127.0.0.1:' + PORT + '/?m=' + Date.now(), { waitUntil: 'networkidle' });
  await mb.waitForTimeout(260);
  const m = await mb.evaluate(() => {
    const bs = [...document.querySelectorAll('#rnd button')];
    const r = bs.map((x) => { const q = x.getBoundingClientRect(); return { r: Math.round(q.right), h: Math.round(q.height), y: Math.round(q.top) }; });
    return { n: bs.length, r: r, w: document.documentElement.clientWidth,
      sw: document.documentElement.scrollWidth,
      lines: new Set(r.map((x) => x.y)).size };
  });
  t('⑦ 📱 ปุ่มสองอันอยู่ในจอ 390px ครบ',
    m.n === 2 && m.r.every((x) => x.r <= m.w), JSON.stringify(m.r) + ' · จอ ' + m.w);
  /* วัดแล้ว: ป้าย "ดูราคาเดือน"/"ราคาเดือน" ดันปุ่มที่สองตกบรรทัด · "เดือน" อยู่บรรทัดเดียวพอดี */
  t('⑦ 📱 ปุ่มทั้งสองอยู่บรรทัดเดียวกัน (ป้ายหน้าปุ่มต้องสั้นพอ)',
    m.lines === 1, m.lines + ' บรรทัด · ขอบขวา ' + m.r.map((x) => x.r).join(',') + '/' + m.w);
  t('⑦ 📱 ไม่มีการเลื่อนซ้ายขวาทั้งหน้า', m.sw <= m.w + 1, m.sw + '/' + m.w);
  t('⑦ 📱 ปุ่มสูงพอให้นิ้วกด (≥ 36px)', m.r.every((x) => x.h >= 36), JSON.stringify(m.r.map((x) => x.h)));

  /* ════════════ ⑦.5 📱 คู่เดือนที่ "ชื่อยาวที่สุด" — มี.ค. / เม.ย. ════════════
   * 📏 บทเรียน 26 ธ.ค. 69 — ด่าน ⑦ ข้างบนวัดแค่ "เดือนของวันนี้" และ **ชื่อเดือนไทยยาวไม่เท่ากัน**
   *    ⇒ เดือนสั้น (ม.ค./ก.พ.) ผ่าน แต่เดือนยาว (มี.ค./เม.ย.) ตกบรรทัด ⇒ ด่านเขียวเพราะปฏิทิน
   *    ไม่ใช่เพราะหน้าเว็บถูก. เจอตอนแก้ขนาดฟอนต์ปุ่มเดือนให้ถูกต้อง (13.33px → 15.5px)
   *    แล้ววัดครบทั้ง 12 คู่เดือนที่ 390px:
   *      ของเดิม Arial 13.33px + pad 18px → ตกบรรทัด 0/12 · ขอบขวาสุด 349
   *      ฟอนต์ถูกต้อง 15.5px + pad 18px  → ตกบรรทัด **12/12**
   *      ฟอนต์ถูกต้อง 15.5px + pad 14px  → ตกบรรทัด 2/12 (มี.ค. · เม.ย.)
   *      ฟอนต์ถูกต้อง 15.5px + pad 12px  → ตกบรรทัด 0/12 · ขอบขวาสุด 367  ✅
   * ⚠️ ต้องปลอมนาฬิกาของเบราว์เซอร์ เพราะหน้าเว็บอ่าน "วันนี้" เพื่อตัดสินว่ารอบไหนคือ "ตอนนี้"
   */
  {
    const R = { y: new Date().getFullYear() + 1, m: 3 };     /* มี.ค. ปีหน้า */
    DATA = payload([R, addM(R, 1)]);                         /* มี.ค. + เม.ย. */
    const ctx = await b.newContext({ viewport: { width: 390, height: 844 } });
    const lp = await ctx.newPage();
    lp.on('pageerror', (e) => errs.push('long-month: ' + e));
    /* กลางรอบ มี.ค. (รอบตัดวันที่ 25 ก.พ. → 24 มี.ค.) */
    await lp.addInitScript((ms) => {
      const Real = Date;
      // eslint-disable-next-line no-global-assign
      Date = class extends Real {
        constructor(...a) { if (a.length === 0) super(ms); else super(...a); }
        static now() { return ms; }
      };
    }, Date.UTC(R.y, 2, 10, 5, 0, 0));
    await lp.goto('http://127.0.0.1:' + PORT + '/?m=' + Date.now(), { waitUntil: 'networkidle' });
    await lp.waitForTimeout(260);
    const lm = await lp.evaluate(() => {
      const bs = [...document.querySelectorAll('#rnd button')];
      const r = bs.map((x) => { const q = x.getBoundingClientRect();
        return { r: Math.round(q.right), y: Math.round(q.top) }; });
      return { n: bs.length, txt: bs.map((x) => x.textContent.trim()), r: r,
        w: document.documentElement.clientWidth,
        lines: new Set(r.map((x) => x.y)).size };
    });
    t('⑦.5 📱 คู่เดือนชื่อยาวที่สุดต้องอยู่บรรทัดเดียวด้วย (ไม่ใช่ผ่านเพราะเดือนนี้ชื่อสั้น)',
      lm.n === 2 && lm.lines === 1 && lm.r.every((x) => x.r <= lm.w),
      lm.txt.join(' / ') + ' → ' + lm.lines + ' บรรทัด · ขอบขวา ' +
      lm.r.map((x) => x.r).join(',') + '/' + lm.w);
    await ctx.close();
  }

  t('ไม่มี JS error', errs.length === 0, errs.join(' | ').slice(0, 200));

  await b.close(); srv.close();
  let pass = 0; A.forEach((r) => { if (r[0]) pass++; console.log((r[0] ? '  ok  ' : '  FAIL') + '  ' + r[1] + (r[2] ? '   → ' + r[2] : '')); });
  console.log('\n' + A.length + ' checks · ' + pass + ' pass · ' + (A.length - pass) + ' fail');
  console.log(pass === A.length ? 'ALL PASS' : 'FAILED');
  process.exit(pass === A.length ? 0 : 1);
})().catch((e) => { console.error(e); process.exit(1); });
