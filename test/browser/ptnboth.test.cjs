/* 🔀 สต็อกรวมสองฝั่ง ในหน้า 📦 สต็อกร้าน Choice — เจ้าของสั่ง 26 ธ.ค. 69:
   *"กดปุ่มๆเดียว แล้วสินค้าจะเด้งเทียบขึ้นให้เลย โดยใช้จำนวนที่พร้อมขายตอนนี้เท่านั้นของทั้งสองฝั่ง …
     choice สีแดง บีดีสีน้ำเงิน ผลรวมสีดำ … ใช้ได้ทั้งในคอมและมือถือ"*
   พิสูจน์: ปุ่มเดียวสลับไป-กลับ · ไม่มีขนาดบรรจุ/ของเข้า/ของออก · คู่ที่ยืนยันแล้วชนะรหัสเดียวกัน ·
   ติดลบโชว์จริงแต่นับ 0 ในยอดรวม · ไม่รู้ ≠ 0 · สามสี · ตัวกรอง/ค้นหา · อ่านอย่างเดียว · 390px ไม่ล้นขอบ
   ⛔ รหัส/ชื่อ/ตัวเลขสมมติขึ้นเองทั้งหมด — รีโปเป็นสาธารณะ
   ต้องติดตั้งก่อน:  npm i --no-save playwright-core */
const fs = require('fs'); const path = require('path');
const { chromium } = require('playwright-core');
const ROOT = path.resolve(__dirname, '..', '..');
const PAGE = path.join(ROOT, 'public', 'index.html');
const BROWSER = require('./_chrome.cjs').chromePath();
const ORIGIN = 'https://bd-ptnboth.test/';
const AT = Date.now() - 3600e3;

const CH_ROWS = [
  { code: '90000001', name: 'ผงซักฟอก ทดสอบ ก', brand: 'แบรนด์ก', pack_size: 6, in_zort: true, qty_pieces: 15, qty_cases: 2.5, available_pieces: 15, qty_unknown_reason: '', bd_code: null },
  { code: '90000002', name: 'สบู่ทดสอบ ข (รหัสเดิม)', brand: 'แบรนด์ข', pack_size: 12, in_zort: true, qty_pieces: 25, qty_cases: null, available_pieces: 25, qty_unknown_reason: '', bd_code: '80000002' },
  { code: '90000009', name: 'น้ำยาทดสอบ ค', brand: 'แบรนด์ค', pack_size: 12, in_zort: true, qty_pieces: 0, qty_cases: 0, available_pieces: -9600, qty_unknown_reason: '', bd_code: null },
  { code: '90000005', name: 'แพ็คคู่ทดสอบ', brand: 'แบรนด์จ', pack_size: 24, in_zort: true, qty_pieces: 48, qty_cases: 2, available_pieces: 48, qty_unknown_reason: '', bd_code: null },
  { code: '90000006', name: 'ยืนยันแล้วแต่บีดีไม่มีของ', brand: 'แบรนด์จ', pack_size: 12, in_zort: true, qty_pieces: 5, qty_cases: null, available_pieces: 5, qty_unknown_reason: '', bd_code: '80000099' },
  { code: '90000007', name: 'สบู่ทดสอบ ข ซ้ำ', brand: 'แบรนด์ข', pack_size: 12, in_zort: true, qty_pieces: 5, qty_cases: null, available_pieces: 5, qty_unknown_reason: '', bd_code: '80000002' },
  { code: '90000004', name: 'ไม่มีในระบบคลัง', brand: 'แบรนด์ค', pack_size: 12, in_zort: false, qty_pieces: null, qty_cases: null, available_pieces: null, qty_unknown_reason: 'not_in_zort', bd_code: null },
];
const STOCK = () => ({ ok: true, as_of: '2026-12-26T09:00:00+07:00', complete_through: '2026-12-26', unit: 'piece', rows: CH_ROWS, meta: { party: 'choice', feed: 'stock' } });
const REC = (body) => ({ feed: 'stock', at: AT, as_of: '2026-12-26', http: 200, params: null, pii_stripped: [], odd_keys: [],
  checks: { envelope_ok: true, rows: body.rows.length, complete_through: '2026-12-26', unit_shape: 'string' }, body });
const READ = () => ({ ok: true, as_of: '2026-12-26', contract: 'v1', env: { PARTNER_BASE_CHOICE: true, PARTNER_TOKEN_OUT: true },
  last: null, feeds: { meta: { state: 'never' }, stock: { state: 'ok', rec: REC(STOCK()) }, promo: { state: 'never' }, sales: { state: 'never' } } });
const STOCKD = {
  up: AT, date: '2026-12-26', src: 'dcode', rows: [
    { wh: 'sale', c: '90000001', n: 'ผงซักฟอก ก บีดี', br: 'แบรนด์ก', e: '7/0', po: '1/0', h: '0/0', i: '6/4' },
    { wh: 'sale', c: '80000002', n: 'สบู่ ข ใหม่', br: 'แบรนด์ข', e: '3/0', po: '', h: '0/0', i: '2/6' },
    { wh: 'sale', c: '90000002', n: 'สบู่ ข โฉมเก่า', br: 'แบรนด์ข', e: '99/0', po: '', h: '0/0', i: '83/3' },
    { wh: 'sale', c: '70000001', n: 'แชมพู เฉพาะบีดี', br: 'แบรนด์ง', e: '1/0', po: '', h: '0/0', i: '0/7' },
    { wh: 'sale', c: '70000003', n: 'ไม่รู้ขนาดบรรจุ บีดี', br: 'แบรนด์ง', e: '3/5', po: '', h: '0/0', i: '3/5' },
    { wh: 'sale', c: '90000005', n: 'แพ็คคู่ บีดี', br: 'แบรนด์จ', e: '1/0', po: '', h: '0/0', i: '1/0' },
    { wh: 'sale', c: '90000006', n: 'รหัสเดิมของหกฝั่งบีดี', br: 'แบรนด์จ', e: '9/0', po: '', h: '0/0', i: '9/0' },
    { wh: 'gift', c: '70000009', n: 'ของแถม ห้ามขึ้น', br: 'แบรนด์ง', e: '5/0', po: '', h: '0/0', i: '5/0' },
  ] };
const PS = { '90000001': 6, '80000002': 12, '90000002': 12, '70000001': 24, '90000005': 12, '90000006': 12 };

(async () => {
  const b = await chromium.launch({ executablePath: BROWSER, args: ['--no-sandbox'] });
  const A = []; const t = (n, c, x) => A.push([!!c, n, x === undefined ? '' : String(x)]);
  const HTML = fs.readFileSync(PAGE, 'utf8');
  for (const W of [1280, 390]) {
    const ctx = await b.newContext({ viewport: { width: W, height: 900 }, timezoneId: 'Asia/Bangkok' });
    const pg = await ctx.newPage();
    const errs = []; pg.on('pageerror', (e) => errs.push(String(e)));
    await pg.route(ORIGIN + '**', (rq) => rq.fulfill({ status: 200, contentType: 'text/html; charset=utf-8', body: HTML }));
    await pg.route((u) => !String(u).startsWith(ORIGIN), (rq) => rq.abort());
    await pg.goto(ORIGIN);
    const ev = (f, a) => pg.evaluate(f, a);
    await ev(([read, sd, ps]) => {
      document.getElementById('login').classList.add('hidden');
      document.getElementById('app').classList.remove('hidden');
      window.Chart = function () { return { destroy() {} }; };
      window.__posts = [];
      window.fetch = (u, o) => { window.__posts.push(String(u) + '|' + String((o && o.method) || 'GET'));
        return Promise.resolve({ ok: true, status: 200, json: () => Promise.resolve({}) }); };
      window.bdPost = (u, o, m) => { window.__posts.push(String(u) + '|' + String(m || 'POST'));
        if (String(u).indexOf('act=read') >= 0) return Promise.resolve({ ok: true, status: 200, json: () => Promise.resolve(read) });
        return Promise.resolve({ ok: true, status: 200, json: () => Promise.resolve({ ok: true }) }); };
      S.user = { id: 'manager', role: 'manager', name: 'ผู้จัดการ', code: '' };
      STOCKD = sd; if (typeof stkBust === 'function') stkBust();
      window.stkPs = (c) => ps[c] || 0;
      PTNV = { sec: 'stock', q: '', d: null, busy: 0, err: '', load: 0 };
      _switchTab('ptn');
    }, [READ(), STOCKD, PS]);
    await pg.waitForFunction(() => !!(PTNV.d || PTNV.err), null, { timeout: 8000 });
    await ev(() => ptnPaint());
    const P = `[${W}] `;
    let h = await ev(() => document.getElementById('ptnBody').innerText);
    t(P + 'หน้าเดิมยังอยู่ (ตารางสต็อกร้าน Choice)', await ev(() => !!document.querySelector('.ptn-stk')));
    t(P + 'มีปุ่มเดียวสำหรับดูสต็อกรวม', (await ev(() => document.querySelectorAll('.pboth-btn').length)) === 1 && /ดูสต็อกรวม/.test(h), h.slice(0, 80));
    await pg.click('.pboth-btn');
    h = await ev(() => document.getElementById('ptnBody').innerText);
    const html = await ev(() => document.getElementById('ptnBody').innerHTML);
    t(P + 'กดแล้วขึ้นตารางรวม (Choice · บีดี · รวม)', await ev(() => !!document.querySelector('.pboth-t')) && !(await ev(() => !!document.querySelector('.ptn-stk'))));
    t(P + 'แถบบอกว่ากำลังดูสต็อกรวมสองฝั่ง และสีของแต่ละฝั่ง', /สต็อกรวมสองฝั่ง/.test(h) && /แดง = ร้าน Choice/.test(h) && /น้ำเงิน = คลังบีดี/.test(h), '');
    t(P + '⛔ ไม่มีขนาดบรรจุ / ของเข้า / คงเหลือในคลัง ในโหมดรวม', !/ขนาดบรรจุ<|>ขนาดบรรจุ|คงเหลือในคลัง|กำลังขนส่ง|จัดสรร/.test(html.replace(/\* ยอดรวมยังไม่ครบ[^<]*/g, '')), '');
    const rows = await ev(() => [...document.querySelectorAll('.pboth-t tbody tr')].map((tr) => ({
      t: tr.innerText.replace(/\s+/g, ' '), c: tr.querySelector('td.ch')?.innerText.trim(), b: tr.querySelector('td.bd')?.innerText.trim(), k: tr.querySelector('td.tot')?.innerText.trim() })));
    const row = (re) => rows.find((r) => re.test(r.t));
    let r = row(/สบู่ ข ใหม่/);
    t(P + '① คู่ที่ยืนยันแล้ว: SKU รหัสเดิมของ Choice คู่กับรหัสใหม่ของบีดี', r && /90000002/.test(r.t) && /80000002/.test(r.t) && /2\/1/.test(r.c) && /2\/6/.test(r.b) && /4\/7/.test(r.k), JSON.stringify(r));
    r = row(/สบู่ ข โฉมเก่า/);
    t(P + '① รหัสเดิมฝั่งบีดี (โฉมเก่า) ไม่ถูกบวกกับของ Choice', r && /—/.test(r.c) && /83\/3/.test(r.k), JSON.stringify(r));
    r = row(/ผงซักฟอก ก บีดี/);
    t(P + '② รหัสเดียวกัน: 2/3 + 6/4 = 9/1 (ลังละ 6)', r && /2\/3/.test(r.c) && /6\/4/.test(r.b) && /9\/1/.test(r.k), JSON.stringify(r));
    r = row(/น้ำยาทดสอบ ค/);
    t(P + '③ ติดลบโชว์ค่าจริง (-800/0) แต่ยอดรวมนับ 0', r && /-800\/0/.test(r.c) && /^0\/0/.test(r.k), JSON.stringify(r));
    t(P + '③ มีบรรทัดบอกว่าติดลบนับเป็น 0 ในช่องรวม', /ติดลบนับเป็น 0/.test(h), '');
    r = row(/ไม่รู้ขนาดบรรจุ บีดี/);
    t(P + '④ บีดีไม่รู้ขนาดบรรจุ: ช่องโชว์ข้อความเดิม 3/5 และยอดรวม — ⛔ ไม่ใช่ 0', r && /3\/5/.test(r.b) && r.k === '—', JSON.stringify(r));
    t(P + '④ ไม่อยู่ในระบบคลังของ Choice และไม่มีคู่ = ไม่ขึ้น', !row(/ไม่มีในระบบคลัง/), '');
    t(P + '⛔ ของในคลังแถมไม่ขึ้น (ใช้คลังขายเท่านั้น)', !row(/ของแถม ห้ามขึ้น/), '');
    r = row(/แพ็คคู่ บีดี/);
    t(P + '⑤ แพ็คคู่ (Choice ลังละ 24 · บีดีลังละ 12): บวกเป็นลัง 2 + 1 = 3/0 ⛔ ไม่ใช่บวกชิ้นตรง ๆ', r && /2\/0/.test(r.c) && /1\/0/.test(r.b) && /^3\/0/.test(r.k), JSON.stringify(r));
    t(P + '⑥ มีคู่ยืนยันแต่บีดีไม่มีรหัสนั้น ⛔ ไม่ถอยไปจับรหัสเดิม (สองฝั่งแยกกัน)',
      row(/ยืนยันแล้วแต่บีดีไม่มีของ/) && /—/.test(row(/ยืนยันแล้วแต่บีดีไม่มีของ/).b) && row(/รหัสเดิมของหกฝั่งบีดี/) && /—/.test(row(/รหัสเดิมของหกฝั่งบีดี/).c), JSON.stringify(rows.filter((x) => /หก|ยืนยัน/.test(x.t))));
    t(P + '⑦ สอง SKU ยืนยันไปรหัสบีดีเดียวกัน → ของบีดีถูกนับครั้งเดียว', rows.filter((x) => /80000002/.test(x.t)).length === 1 && row(/สบู่ทดสอบ ข ซ้ำ/) && /—/.test(row(/สบู่ทดสอบ ข ซ้ำ/).b), JSON.stringify(rows.filter((x) => /สบู่/.test(x.t))));
    t(P + 'ตัวนับ: ทั้งหมด 10 · ทั้งสองฝั่ง 3 · เฉพาะ Choice 3 · เฉพาะบีดี 4', /ทั้งหมด 10/.test(h) && /มีทั้งสองฝั่ง 3/.test(h) && /เฉพาะ Choice 3/.test(h) && /เฉพาะบีดี 4/.test(h), h.slice(0, 300));
    const col = await ev(() => { const g = (s) => getComputedStyle(document.querySelector(s)).color;
      return { c: g('.pboth-t tbody td.ch span:not(.nil):not(.neg)'), b: g('.pboth-t tbody td.bd span:not(.nil):not(.neg)'), k: g('.pboth-t tbody td.tot') }; });
    t(P + 'สี: Choice แดง', col.c === 'rgb(208, 46, 41)', col.c);
    t(P + 'สี: บีดี น้ำเงิน', col.b === 'rgb(22, 82, 184)', col.b);
    t(P + 'สี: รวม ดำ', col.k === 'rgb(20, 27, 38)', col.k);
    await pg.click('.pboth-f button:nth-child(2)');
    let n = await ev(() => document.querySelectorAll('.pboth-t tbody tr').length);
    t(P + 'ตัวกรอง "มีทั้งสองฝั่ง" เหลือ 3 แถว', n === 3, n);
    await pg.click('.pboth-f button:nth-child(1)');
    await pg.fill('#ptnQ', 'สบู่');
    n = await ev(() => document.querySelectorAll('.pboth-t tbody tr').length);
    t(P + 'ค้นหา "สบู่" ด้วย bdHit เหลือ 3 แถว (ไม่วาดทั้งหน้าใหม่)', n === 3 && (await ev(() => document.activeElement && document.activeElement.id === 'ptnQ')), n);
    await pg.fill('#ptnQ', 'ไม่มีแน่นอน');
    t(P + 'ค้นไม่เจอบอกเป็นคำพูด', /ไม่พบสินค้าที่ค้นหา/.test(await ev(() => document.getElementById('ptnList').innerText)), '');
    await pg.fill('#ptnQ', '');
    if (W === 390) {
      const over = await ev(() => [...document.querySelectorAll('#ptnBody *')].filter((e) => { const r = e.getBoundingClientRect(); return r.width && r.right > innerWidth + 1; }).length);
      t(P + 'มือถือ: ไม่มีอะไรล้นขอบขวา', over === 0, over);
      t(P + 'มือถือ: เป็นการ์ด (ซ่อนหัวตาราง)', (await ev(() => getComputedStyle(document.querySelector('.pboth-t thead')).display)) === 'none', '');
      await pg.locator('.pboth-t').screenshot({ path: path.join(process.env.SHOT_DIR || '/tmp', 'ptnboth-390.png') }).catch(() => {});
    } else {
      await pg.locator('#ptnBody').screenshot({ path: path.join(process.env.SHOT_DIR || '/tmp', 'ptnboth-1280.png') }).catch(() => {});
    }
    t(P + '⛔ ไม่มี [object Object] / undefined / NaN บนจอ', !/\[object Object\]|undefined|NaN/.test(await ev(() => document.getElementById('ptnBody').innerText)), '');
    await pg.click('.pboth-btn');
    t(P + 'กดอีกครั้งกลับมาหน้าเดิม', await ev(() => !!document.querySelector('.ptn-stk') && !document.querySelector('.pboth-t')));
    const posts = await ev(() => window.__posts.filter((x) => !/act=read/.test(x)));
    t(P + '⛔ อ่านอย่างเดียว — ไม่มีคำขออื่นนอกจากอ่านกระจก', posts.length === 0, posts.join(','));
    await ev(() => { STOCKD = { rows: [] }; if (typeof stkBust === 'function') stkBust(); PTNV.both = 1; ptnPaint(); });
    h = await ev(() => document.getElementById('ptnBody').innerText);
    t(P + 'ยังไม่มีไฟล์สต็อกบีดี: บอกเป็นคำพูด และยังเห็นฝั่ง Choice', /ยังไม่มีไฟล์สต็อกของบีดี/.test(h) && /ผงซักฟอก ทดสอบ ก/.test(h), '');
    t(P + 'ไม่มี error ในหน้า', errs.length === 0, errs.join(' | ').slice(0, 300));
    await ctx.close();
  }
  await b.close();
  const bad = A.filter((x) => !x[0]);
  for (const x of bad) console.log('✗ ' + x[1] + (x[2] ? '  → ' + x[2].slice(0, 300) : ''));
  console.log(`${A.length} checks · ${A.length - bad.length} pass · ${bad.length} fail`);
  console.log(bad.length ? 'FAIL' : 'ALL PASS');
  process.exit(bad.length ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
