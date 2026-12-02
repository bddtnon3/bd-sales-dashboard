/* 🧾 สถานะคำขอต้องตอบทันทีที่อัพ "ใบสั่งเปล่า" — ไม่ต้องรอให้ศูนย์สั่งก่อน
 *
 * เจ้าของเจอ 2 ธ.ค. 69 พร้อมภาพหน้าจอสองใบ:
 *   *"ทำไมตัวนี้ไม่ขึ้นว่าของขาดสั่งไม่ได้ ทั้ง ๆ ที่ผมอัพใบสั่งเปล่าของวันนี้ไปแล้ว
 *     มันต้องคำนวณแล้ววิเคราะห์สถานะให้ทันทีนะ"*
 * ในใบสั่ง รหัส 64911343 ถูกคาดสีเทา (= ของขาด) แต่ในเวปทุกแถวขึ้นเหมือนกันหมดว่า
 * "⏳ รอผล — ยังไม่ได้อัพใบสั่งรอบนี้"
 *
 * สาเหตุ: `reqStatusCell` ถาม `ordRoundKnown()` ซึ่งอ่าน **ORDERS** (ใบสั่งจริง BD_ddmmyy)
 * อย่างเดียว ตอนเช้าที่ศูนย์ยังไม่ได้สั่งจึงเป็น false เสมอ แล้วบล็อกไม่ให้เรียก `poWhy`
 * ซึ่งเป็นตัวที่อ่านสีจาก **POSTATUS** (ใบสั่งเปล่า) — คำตอบที่รู้อยู่แล้วเลยไม่ขึ้น
 *
 * กฎที่ต้องจริง (ดู poWhyNow):
 *  1) ใบเปล่าตอบได้เอง 4 แบบ ไม่ต้องรอศูนย์ — เทา=ของขาด · ฟ้า=ยังไม่เปิด · ชมพู=เลิกขาย · ไม่มีในใบ
 *  2) เหลือแบบเดียวที่ต้องรอจริง ๆ คือ "ศูนย์ไม่ได้สั่ง" (ช่องเปิดอยู่แต่ศูนย์ไม่สั่ง)
 *     — ประตูเดิมมีไว้กันเรื่องนี้ ห้ามถอดทิ้ง
 *  3) ช่องเปิดอยู่ + ศูนย์ยังไม่สั่ง = "🟢 เปิดให้สั่ง — รอศูนย์สั่ง" ไม่ใช่ "ยังไม่ได้อัพใบสั่ง"
 *     (อัพแล้วจริง ๆ — บอกว่ายังไม่อัพคือโกหกคนใช้งาน)
 *  4) ยังไม่ได้อัพใบเปล่าเลย = "⏳ รอผล — ยังไม่ได้อัพใบสั่งรอบนี้" เหมือนเดิม
 *  5) ตัวนับสรุป (soAgg) ต้องใช้ตรรกะตัวเดียวกัน ไม่งั้นตัวเลขกับตารางขัดกันเอง
 *  6) 🛟 อ่านอย่างเดียว — ห้ามแตะข้อมูลแม้ไบต์เดียว และห้ามยิงเซิร์ฟเวอร์
 *
 * สร้างข้อมูลเองทั้งหมด (รหัสสมมติ — รีโปเป็นสาธารณะ)
 * ต้องติดตั้งก่อน:  npm i --no-save playwright-core
 * แล้วรัน:  node build.cjs && node test/browser/reqstatus.test.cjs
 */
const fs = require('fs'); const path = require('path');
const { chromium } = require('playwright-core');
const BROWSER = require('./_chrome.cjs').chromePath();
const PAGE = path.resolve(__dirname, '..', '..', 'public', 'index.html');
/* ⚠️ ต้องเปิดผ่าน origin จริง ไม่ใช่ setContent ไม่งั้น localStorage ถูกห้าม
   แล้ว UQ/บันทึกค่าในเครื่องจะโยน SecurityError (กฎเดียวกับ sreq / cstock) */
const ORIGIN = 'https://bd-reqstatus.test/';
const D = '2026-12-02';

const BLOBS = `JSON.stringify({DATA,STORE,KPI,ORDERS,STOCKD,REQUESTS,MASTER,ANALYTICS,STOREPROD,
  STOREDAILY,PSTORE,EB2B,POSTATUS,LEADS,DCI,MINSTOCK,PLAN,PROMO,PJP})`;

/* รหัสสมมติ — ชื่อสื่อว่าแต่ละตัวอยู่สถานะไหนในใบสั่ง */
const C = { grey: '90000001', cyan: '90000002', mag: '90000003', miss: '90000004', open: '90000005' };

function setup(a) {
  document.getElementById('login').classList.add('hidden');
  document.getElementById('app').classList.remove('hidden');
  window.Chart = function () { return { destroy() { } }; }; window.ulog = () => { };
  window.__posts = []; window.fetch = (u) => { window.__posts.push(String(u));
    return Promise.resolve({ ok: true, status: 200, json: () => Promise.resolve({ ok: true }) }); };
  window.__sync = 0; window.syncToServer = () => { window.__sync++; };
  window.alert = () => { }; window.confirm = () => true; TOKEN = null;
  S.user = { id: 'm', role: 'manager', name: 'ผู้จัดการ' };
  DATA = { lines: { '209616': { display: 'CT16' } }, focus_order: ['209616'], targets: {}, daily: {}, monthly: {} };
  STORE = { months: [], stores: [] }; KPI = {}; ANALYTICS = { months: [], data: {} };
  STOREPROD = { months: [], cat: {}, stores: {}, data: {} };
  STOREDAILY = {}; PSTORE = { rounds: {} }; EB2B = { asof: null, up: 0, lines: {}, data: {} };
  LEADS = { meta: {}, sales: {}, del: {} }; DCI = {}; MINSTOCK = {};
  PLAN = { items: {}, done: {}, del: {} }; PROMO = { items: {}, res: {}, del: {} };
  PJP = { out: {}, plan: {}, done: {}, cfg: {} }; MASTER = { items: {} };
  STOCKD = { date: a.D, rows: [], names: {
    [a.C.grey]: 'โอโมพลัส ซากุระ 10B 12X12X85ก.',
    [a.C.cyan]: 'สินค้าทดสอบ ฟ้า 12X100ก.',
    [a.C.mag]: 'สินค้าทดสอบ ชมพู 12X100ก.',
    [a.C.miss]: 'สินค้าทดสอบ ไม่มีในใบ 12X100ก.',
    [a.C.open]: 'สินค้าทดสอบ เปิดปกติ 12X100ก.' } };
  /* ❗ ยังไม่มีรอบสั่งจริง — ศูนย์ยังไม่ได้สั่งวันนี้ (เช้าวันทำงาน) */
  ORDERS = { dates: [], names: {}, cat: {}, catN: {}, data: {} };
  /* ✅ แต่ใบสั่งเปล่าของวันนี้อัพแล้ว — สีอยู่ครบ
     all = รายการรหัสทั้งหมดที่อยู่ในใบรอบนี้ (ไม่มี C.miss) */
  POSTATUS = { dates: [a.D], data: { [a.D]: {
    all: [a.C.grey, a.C.cyan, a.C.mag, a.C.open].join(','), allSeq: 1,
    items: {
      [a.C.grey]: { s: 1 },            /* คาดเทา = ของขาด */
      [a.C.cyan]: { x: '00FFFF' },     /* ฟ้า = ยังไม่เปิดให้สั่งรอบนี้ */
      [a.C.mag]:  { x: 'FF00FF' },     /* ชมพู = เลิกขายถาวร */
      [a.C.open]: {}                   /* เปิดปกติ ไม่มีสี */
    } } } };
  REQUESTS = { data: { [a.D]: { '209616': { by: 'เอกรัตน์', at: 1, items: {
    [a.C.grey]: { cs: 15, pc: 0 }, [a.C.cyan]: { cs: 10, pc: 0 }, [a.C.mag]: { cs: 4, pc: 0 },
    [a.C.miss]: { cs: 20, pc: 0 }, [a.C.open]: { cs: 8, pc: 0 } } } } } };
  ORD.date = a.D; ORD.sec = 'req'; ORD.rqOff = {}; ORD.rqDay = null;
  PS2.month = 'all';
}

/* อ่านสถานะของแต่ละรหัสจากตารางรวมคำขอที่เรนเดอร์จริง */
const readRows = () => {
  const el = document.getElementById('salesRequests');
  const out = {};
  [...el.querySelectorAll('.req-combined table tbody tr')]
    .filter(tr => !tr.classList.contains('grp-row'))
    .forEach(tr => { const td = [...tr.children].map(x => x.innerText.replace(/\s+/g, ' ').trim());
      if (td[0]) out[td[0]] = tr.innerText.replace(/\s+/g, ' ').trim(); });
  return out;
};

(async () => {
  const b = await chromium.launch({ executablePath: BROWSER, args: ['--no-sandbox'] });
  const ctx = await b.newContext({ viewport: { width: 1280, height: 1000 }, timezoneId: 'Asia/Bangkok' });
  const pg = await ctx.newPage();
  const errs = []; pg.on('pageerror', e => errs.push(String(e)));
  const html = fs.readFileSync(PAGE, 'utf8');
  await pg.route(ORIGIN + '**', r => r.fulfill({ status: 200, contentType: 'text/html; charset=utf-8', body: html }));
  await pg.goto(ORIGIN, { waitUntil: 'domcontentloaded' });
  const A = []; const t = (n, c, x) => A.push([!!c, n, x === undefined ? '' : String(x)]);

  /* ───────── §1 อัพใบเปล่าแล้ว แต่ศูนย์ยังไม่สั่ง — ต้องตอบได้เลย ───────── */
  const S1 = await pg.evaluate(`(()=>{
    (${setup.toString()})({D:${JSON.stringify(D)},C:${JSON.stringify(C)}});
    const before=${BLOBS};
    renderOrder();
    const rows=(${readRows.toString()})();
    return {rows:rows, same:before===${BLOBS}, posts:window.__posts.length, sync:window.__sync};
  })()`);
  t('⚠️ รหัสที่คาดเทาในใบ ขึ้น "ของขาดชั่วคราว" ทันที ไม่ต้องรอศูนย์สั่ง',
    /ของขาดชั่วคราว/.test(S1.rows[C.grey] || ''), S1.rows[C.grey]);
  t('🔄 รหัสที่ถมฟ้า ขึ้น "ยังไม่เปิดให้สั่ง"',
    /ยังไม่เปิดให้สั่ง/.test(S1.rows[C.cyan] || ''), S1.rows[C.cyan]);
  t('⛔ รหัสที่ถมชมพู ขึ้น "เลิกขายแล้ว"',
    /เลิกขายแล้ว/.test(S1.rows[C.mag] || ''), S1.rows[C.mag]);
  t('📭 รหัสที่ไม่มีในใบรอบนี้ ขึ้น "ไม่มีในใบสั่งรอบนั้น"',
    /ไม่มีในใบสั่งรอบนั้น/.test(S1.rows[C.miss] || ''), S1.rows[C.miss]);
  t('🟢 รหัสที่ช่องเปิดอยู่ ขึ้น "เปิดให้สั่ง — รอศูนย์สั่ง"',
    /เปิดให้สั่ง — รอศูนย์สั่ง/.test(S1.rows[C.open] || ''), S1.rows[C.open]);
  t('…และไม่มีแถวไหนเหลือข้อความ "ยังไม่ได้อัพใบสั่งรอบนี้" (อัพไปแล้วจริง)',
    !Object.values(S1.rows).some(x => /ยังไม่ได้อัพใบสั่งรอบนี้/.test(x)),
    Object.values(S1.rows).join(' | ').slice(0, 120));
  t('🛟 วาดตารางแล้วข้อมูลไม่เปลี่ยนแม้ไบต์เดียว', S1.same);
  t('🛟 …และไม่ยิงเซิร์ฟเวอร์เลย', S1.posts === 0 && S1.sync === 0, S1.posts + '/' + S1.sync);

  /* ───────── §2 ยังไม่ได้อัพใบเปล่าเลย — ต้องบอกว่ายังไม่รู้ ไม่ใช่โทษศูนย์ ───────── */
  const S2 = await pg.evaluate(`(()=>{
    (${setup.toString()})({D:${JSON.stringify(D)},C:${JSON.stringify(C)}});
    POSTATUS={dates:[],data:{}};
    renderOrder();
    return (${readRows.toString()})();
  })()`);
  t('⏳ ไม่มีใบเปล่าเลย → ทุกแถวบอกว่ายังไม่ได้อัพใบสั่งรอบนี้',
    Object.keys(C).every(k => /ยังไม่ได้อัพใบสั่งรอบนี้/.test(S2[C[k]] || '')),
    Object.values(S2).join(' | ').slice(0, 120));
  t('…และต้องไม่ขึ้น "ศูนย์ไม่ได้สั่ง" (ยังไม่ถึงตาศูนย์ ห้ามโทษ)',
    !Object.values(S2).some(x => /ศูนย์ไม่ได้สั่ง/.test(x)));

  /* ───────── §3 ศูนย์สั่งแล้ว — ทางเดิมต้องไม่เปลี่ยน ───────── */
  const S3 = await pg.evaluate(`(()=>{
    (${setup.toString()})({D:${JSON.stringify(D)},C:${JSON.stringify(C)}});
    /* ศูนย์เปิดใบสั่งของวันนี้แล้ว แต่สั่งเฉพาะตัวที่ช่องเปิด */
    ORDERS.dates=[${JSON.stringify(D)}];
    ORDERS.data={[${JSON.stringify(D)}]:{rounds:{main:{[${JSON.stringify(C.open)}]:8}},dropped:null,hasResult:false}};
    renderOrder();
    return (${readRows.toString()})();
  })()`);
  t('🕓 ตัวที่ศูนย์สั่งไปแล้ว ขึ้น "สั่งแล้ว รอผล" ตามเดิม',
    /สั่งแล้ว รอผล/.test(S3[C.open] || ''), S3[C.open]);
  t('⚠️ ตัวที่คาดเทายังขึ้น "ของขาดชั่วคราว" เหมือนเดิม',
    /ของขาดชั่วคราว/.test(S3[C.grey] || ''), S3[C.grey]);

  /* ───────── §4 ศูนย์สั่งแล้วแต่ไม่สั่งตัวที่ช่องเปิด → "ศูนย์ไม่ได้สั่ง" ───────── */
  const S4 = await pg.evaluate(`(()=>{
    (${setup.toString()})({D:${JSON.stringify(D)},C:${JSON.stringify(C)}});
    ORDERS.dates=[${JSON.stringify(D)}];
    ORDERS.data={[${JSON.stringify(D)}]:{rounds:{main:{'90009999':1}},dropped:null,hasResult:false}};
    renderOrder();
    return (${readRows.toString()})();
  })()`);
  t('💰 ช่องเปิด + ศูนย์เปิดใบสั่งแล้วแต่ไม่สั่ง → "ศูนย์ไม่ได้สั่ง"',
    /ศูนย์ไม่ได้สั่ง/.test(S4[C.open] || ''), S4[C.open]);
  t('…และตอนนี้ต้องไม่ใช่ "เปิดให้สั่ง — รอศูนย์สั่ง" แล้ว',
    !/เปิดให้สั่ง — รอศูนย์สั่ง/.test(S4[C.open] || ''), S4[C.open]);

  /* ───────── §5 ตัวนับสรุปต้องใช้ตรรกะเดียวกับตาราง ───────── */
  const S5 = await pg.evaluate(`(()=>{
    (${setup.toString()})({D:${JSON.stringify(D)},C:${JSON.stringify(C)}});
    const r=soAgg().rows||soAgg();
    const o=(Array.isArray(r)?r:r.rows||[]).filter(x=>x.line==='209616')[0]||{};
    return {none:o.none,pending:o.pending,why:o.why||{}};
  })()`);
  t('📊 สรุป: 4 ตัวที่ใบเปล่าตอบได้ นับเป็น "รู้ผลแล้ว" ไม่ใช่ "รอผล"',
    S5.none === 4 && S5.pending === 1, 'none=' + S5.none + ' pending=' + S5.pending);
  t('…และนับเหตุผลถูกตัว (ของขาด 1 · ยังไม่เปิด 1 · เลิกขาย 1 · ไม่มีในใบ 1)',
    S5.why.oos === 1 && S5.why.closed === 1 && S5.why.dropped === 1 && S5.why.notin === 1,
    JSON.stringify(S5.why));

  t('ไม่มี error ในหน้าเว็บตลอดการเทส', errs.length === 0, errs.join(' | '));

  await b.close();
  let bad = 0; A.forEach(([ok, n, x]) => { if (!ok) bad++; console.log((ok ? '  ✓ ' : '  ✗ FAIL: ') + n + (x ? ' → ' + x : '')); });
  console.log(bad ? ('\n' + bad + ' FAILED of ' + A.length) : ('\nALL PASS (' + A.length + ' checks)'));
  process.exit(bad ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
