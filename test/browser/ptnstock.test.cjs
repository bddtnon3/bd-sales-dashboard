/* 📦 feed `stock` **ของบีดี** — ตัวสร้าง payload ในเบราว์เซอร์ (`ptnStockRows`/`ptnPublish`)
   เจ้าของสั่ง 12 ธ.ค. 69: *"เริ่มขั้น stock ของบีดีได้เลย"*

   ⚠️ ชื่อเส้นต้องระบุฝั่งทุกครั้ง (กฎข้อ 16 ใน PLAN.md): นี่คือสต็อกใน **คลังของบีดี**
      ⛔ ไม่ใช่ `stock` ของ Choice ซึ่งเป็นสต็อกในร้านเขาจาก Zort — ชื่อซ้ำ ความหมายคนละเรื่อง

   ทำไม payload สร้างที่เบราว์เซอร์: จำนวน "ขายได้ตอนนี้" / ขนาดบรรจุ / สั่งได้ไหมรอบนี้ คิดด้วย
   `stkIdx`/`stkPs`/`stkParse`/`poWhy` ซึ่งอยู่ในเทมเพลต — เขียนสูตรซ้ำฝั่งเซิร์ฟเวอร์คือ
   **สองรูลบุ๊ก** แล้ววันหนึ่งหน้าสต็อกกับ feed จะบอกเลขไม่ตรงกันเงียบ ๆ
   ⇒ ไฟล์นี้จึงตรวจ **ตัวสร้าง** ส่วน `test/partner.test.mjs` §⑩ §⑪ ตรวจสองประตูฝั่งเซิร์ฟเวอร์

   สิ่งที่ต้องพิสูจน์ (ทุกข้อวัดจากไฟล์จริงไว้ใน tools/partner-choice/FIELDS-STOCK.md):
     • ขอบเขต = สต็อก ∪ รหัสในใบสั่งซื้อรอบนี้ — รหัสที่สั่งได้แต่ไม่มีของต้องส่งด้วย (วัดได้ 666)
     • คลังขายเท่านั้น ⛔ ไม่มีคลังของแถม (Free) และของเสีย (Damaged) ซึ่งขายไม่ได้
     • ไม่รู้ขนาดบรรจุ ⇒ จำนวน `null` ทั้งสามช่อง + เหตุผล ⛔ ไม่เดา 1 (วัดได้ 5.0% ของรหัส)
     • `0` กับ `null` คนละข้อเท็จจริง · ยอดติดลบส่งค่าจริง ⛔ ไม่ clamp เป็น 0
     • `bd_can_restock` สามสถานะ — ไม่อยู่ในใบรอบนี้ = `null` ⛔ ไม่ใช่ `false` (ก้อนใหญ่สุด 899 แถว)
     • ค่า `poWhy` ที่ยังไม่รู้จัก ส่งดิบตามนั้น ⛔ ไม่ยัดเข้าค่าที่ใกล้เคียงที่สุด
     • ทุกแถวพก `as_of_order_round` และ **คนละวันกับวันของไฟล์สต็อก**
     • ⛔ ไม่มีต้นทุน/มาร์จิ้น/รหัสร้าน/ชื่อลูกค้า/ข้อมูลพนักงานหลุดไปในแถวเลย
     • `ptnPublish` แอดมินเท่านั้น · ไม่มีสต็อก = ไม่ส่ง (ห้ามเขียนทับด้วยลิสต์ว่าง) · อ่านอย่างเดียว
   ⛔ รหัส/ชื่อสินค้าในเทสต์สมมติขึ้นเองทั้งหมด — รีโปเป็นสาธารณะ ห้าม commit สต็อกจริงของศูนย์
   ต้องติดตั้งก่อน:  npm i --no-save playwright-core
   รัน:  node test/browser/ptnstock.test.cjs   ต้องขึ้น ALL PASS */
const fs = require('fs'); const path = require('path');
const { chromium } = require('playwright-core');
const ROOT = path.resolve(__dirname, '..', '..');
const PAGE = path.join(ROOT, 'public', 'index.html');
const BROWSER = require('./_chrome.cjs').chromePath();
/* ⚠️ ต้องเปิดผ่าน origin จริง ไม่ใช่ setContent — ไม่งั้นเบราว์เซอร์ปิด localStorage
   แล้วโค้ดที่อ่าน preference ของเครื่องจะโยน SecurityError (บทเรียนเดียวกับ sreq/cstock) */
const ORIGIN = 'https://bd-ptnstock.test/';

/* รหัสสมมติ — ตั้งให้ครบทุกสถานะที่วัดได้จากไฟล์จริง */
const C = {
  open:  '99990001',   /* มีของ · ใบสั่งซื้อเปิดให้สั่ง                       */
  grey:  '99990002',   /* มีของ · แถบเทา = ยูนิลีเวอร์ของขาดรอบนี้            */
  cyan:  '99990003',   /* มีของ · ฟ้า = ปิดชั่วคราวรอบนี้                     */
  mag:   '99990004',   /* มีของ · ชมพู = เลิกขายถาวร                         */
  notin: '99990005',   /* มีของ · ไม่อยู่ในใบรอบนี้ ⇒ bd_can_restock null         */
  zero:  '99990006',   /* มีแถวในคลัง แต่ของหมดจริง (0)                      */
  nops:  '99990007',   /* มีของ แต่ไม่รู้ขนาดบรรจุ ⇒ จำนวน null              */
  neg:   '99990008',   /* ยอดติดลบ — ไฟล์สต็อกเขียน "- 46/12" จริง            */
  nostk: '99990009',   /* อยู่ในใบสั่งซื้อ แต่ไม่มีแถวในคลังเลย               */
  gift:  '99990010',   /* อยู่คลังของแถม — ขายไม่ได้ ⛔ ต้องไม่หลุดออกไป      */
  dmg:   '99990011',   /* อยู่คลังของเสีย — ขายไม่ได้ ⛔ ต้องไม่หลุดออกไป     */
};
const DAY = '2026-12-11';      /* วันของใบสั่งซื้อ (รอบ)        */
const STKD = '2026-12-12';     /* วันของไฟล์สต็อก — คนละวันกัน */

function setup(a) {
  const C = a.C;
  DATA.lines = {}; DATA.focus_order = []; DATA.daily = {}; DATA.monthly = {}; DATA.targets = {};
  STORE = { months: [], stores: [] }; KPI = {}; ANALYTICS = { months: [], lines: {}, data: {} };
  MINSTOCK = { man: {} }; PLAN = { items: {}, done: {}, del: {} };
  PROMO = { items: {}, res: {}, del: {} }; REQUESTS = { data: {} }; PRICE = {};
  PJP = { out: {}, plan: {}, done: {}, cfg: {} };
  ORDERS = { dates: [], names: {}, cat: {}, catN: {}, data: {} };
  ISL = { rows: {}, up: 0 };
  /* ขนาดบรรจุมาจากมาสเตอร์ (spPsOf) — `nops` ตั้งใจไม่มี เพื่อให้ตอบ null */
  MASTER = { items: {}, det: {
    [C.open]: { ps: 12 }, [C.grey]: { ps: 12 }, [C.cyan]: { ps: 6 }, [C.mag]: { ps: 12 },
    [C.notin]: { ps: 24 }, [C.zero]: { ps: 12 }, [C.neg]: { ps: 12 }, [C.nostk]: { ps: 8 },
    [C.gift]: { ps: 12 }, [C.dmg]: { ps: 12 },
  } };
  const row = (c, n, wh, i, po) => ({ c: c, n: n, i: i, po: po, wh: wh, d: '', v: 0, e: i });
  STOCKD = { date: a.STKD, src: 'dcode', up: 1765853820000, names: {}, rows: [
    row(C.open,  'สินค้าทดสอบ เปิดปกติ 12X100ก.',  'sale', '5/0',    '2/0'),
    row(C.grey,  'สินค้าทดสอบ เทา 12X100ก.',       'sale', '3/6',    '0/0'),
    row(C.cyan,  'สินค้าทดสอบ ฟ้า 6X250มล.',       'sale', '1/2',    '0/0'),
    row(C.mag,   'สินค้าทดสอบ ชมพู 12X100ก.',      'sale', '2/0',    '0/0'),
    row(C.notin, 'สินค้าทดสอบ ไม่อยู่ในใบ 24X50ก.', 'sale', '10/0',   '0/0'),
    row(C.zero,  'สินค้าทดสอบ ของหมด 12X100ก.',    'sale', '0/0',    '0/0'),
    row(C.nops,  'สินค้าทดสอบ ไม่รู้ขนาดลัง',       'sale', '4/0',    '0/0'),
    row(C.neg,   'สินค้าทดสอบ ยอดติดลบ 12X100ก.',  'sale', '- 46/12', '0/0'),
    row(C.gift,  'สินค้าทดสอบ ของแถม 12X100ก.',    'gift', '9/0',    '0/0'),
    row(C.dmg,   'สินค้าทดสอบ ของเสีย 12X100ก.',   'damage', '7/0',  '0/0'),
  ] };
  /* ใบสั่งซื้อเปล่าของรอบนี้ — `all` คือรหัสทั้งหมดที่อยู่ในใบ (ไม่มี C.notin) */
  POSTATUS = { dates: [a.DAY], data: { [a.DAY]: {
    all: [C.grey, C.cyan, C.mag, C.open, C.zero, C.nops, C.neg, C.nostk].join(','), allSeq: 1,
    items: {
      [C.grey]: { s: 1 },          /* แถบเทา = ของขาด             */
      [C.cyan]: { x: '00FFFF' },   /* ฟ้า = ปิดชั่วคราวรอบนี้      */
      [C.mag]:  { x: 'FF00FF' },   /* ชมพู = เลิกขายถาวร          */
      [C.open]: {}, [C.zero]: {}, [C.nops]: {}, [C.neg]: {}, [C.nostk]: {},
    } } } };
  if (typeof stkIdx === 'function' && stkIdx.cache) stkIdx.cache = null;
}
const byCode = (d) => { const m = {}; (d.rows || []).forEach(r => { m[r.uni_code] = r; }); return m; };

(async () => {
  const b = await chromium.launch({ executablePath: BROWSER, args: ['--no-sandbox'] });
  const pg = await (await b.newContext({ viewport: { width: 1280, height: 1000 },
    timezoneId: 'Asia/Bangkok' })).newPage();
  const errs = []; pg.on('pageerror', e => errs.push(String(e)));
  const html = fs.readFileSync(PAGE, 'utf8');
  await pg.route(ORIGIN + '**', r => r.fulfill({ status: 200,
    contentType: 'text/html; charset=utf-8', body: html }));
  await pg.goto(ORIGIN);
  const A = []; const t = (n, c, x) => A.push([!!c, n, x === undefined ? '' : String(x)]);

  /* ครอบทั้งไฟล์ด้วย try เดียว — ด่านที่ถอดกฎออกแล้วต้อง **รายงาน** ไม่ใช่ทำให้ชุดทดสอบตาย
     แล้วด่านที่เหลือดูเหมือน "ไม่มีใครตรวจ" (บทเรียน borrow/butgt) */
  try {
    await pg.evaluate(`
      document.getElementById('login').classList.add('hidden');
      document.getElementById('app').classList.remove('hidden');
      window.Chart=function(){return{destroy(){}}};
      window.__posted=[];
      window.bdPost=(u,b)=>{window.__posted.push({u:u,b:b});return Promise.resolve({ok:true,json:()=>Promise.resolve({ok:true})});};
      window.fetch=()=>Promise.resolve({ok:true,json:()=>Promise.resolve({})});
      S.user={id:'manager',role:'manager',name:'ผู้จัดการ'};
    `);
    const load = (extra) => pg.evaluate(`(()=>{
      (${setup.toString()})({C:${JSON.stringify(C)},DAY:${JSON.stringify(DAY)},STKD:${JSON.stringify(STKD)}});
      ${extra || ''}
      return ptnStockRows();
    })()`);

    /* ───────── ① ขอบเขต: สต็อก ∪ ใบสั่งซื้อรอบนี้ · คลังขายเท่านั้น ───────── */
    const d = await load();
    const R = byCode(d);
    t('① รอบที่ใช้ตัดสินคือรอบใบสั่งซื้อล่าสุด', d.round === DAY, d.round);
    t('① รหัสที่ "อยู่ในใบสั่งซื้อแต่ไม่มีของในคลัง" ต้องส่งด้วย (วัดได้ 666 รหัส)',
      !!R[C.nostk] && R[C.nostk].in_warehouse === false, JSON.stringify(R[C.nostk]));
    t('① ⛔ คลังของแถม (Free) ไม่หลุดออกไป — ของแถมแจกได้ ขายไม่ได้',
      !R[C.gift], Object.keys(R).join(','));
    t('① ⛔ คลังของเสีย (Damaged) ไม่หลุดออกไป',
      !R[C.dmg], Object.keys(R).join(','));
    t('① จำนวนแถว = 9 (สต็อกคลังขาย 8 + รหัสในใบที่ไม่มีของ 1)',
      d.rows.length === 9, d.rows.length);

    /* ───────── ② 0 กับ null คนละข้อเท็จจริง · ติดลบส่งค่าจริง ───────── */
    t('② มีของในคลัง — คิดเป็นชิ้นด้วยขนาดลังของรหัสนั้นเอง (5 ลัง ลังละ 12 = 60 ชิ้น)',
      R[C.open].available_pieces === 60 && R[C.open].pack_size === 12,
      JSON.stringify(R[C.open]));
    t('② กำลังขนส่งแยกช่อง และคงเหลือล่าสุด = ขายได้ + กำลังขนส่ง',
      R[C.open].in_transit_pieces === 24 && R[C.open].available_plus_transit_pieces === 84,
      JSON.stringify(R[C.open]));
    t('② ลัง+ชิ้นรวมกันถูก (3 ลัง 6 ชิ้น ลังละ 12 = 42)',
      R[C.grey].available_pieces === 42, R[C.grey].available_pieces);
    t('② มีแถวในคลังแต่ของหมดจริง ⇒ in_warehouse true + 0 (ไม่ใช่ null)',
      R[C.zero].in_warehouse === true && R[C.zero].available_pieces === 0,
      JSON.stringify(R[C.zero]));
    /* ⚠️ `stkParse` ติดลบ **ทั้งลังและชิ้น** (`{cs:-46,pc:-12}`) ⇒ -46×12 + -12 = -564
       ไม่ใช่ -540 · นี่คือกฎที่หน้าสต็อกใช้อยู่แล้ว feed ต้องตอบเลขเดียวกัน (one rulebook)
       ⇒ เลขที่คาดไว้ตอนแรก (-540) เป็นการเดา เลขจริงคือ -564 */
    t('② ⛔ ยอดติดลบส่งค่าจริง ไม่ clamp เป็น 0 (ไฟล์สต็อกเขียน "- 46/12" ⇒ -564 ชิ้น)',
      R[C.neg].available_pieces === -564, R[C.neg].available_pieces);
    t('② ไม่รู้ขนาดบรรจุ ⇒ จำนวน null ทั้งสามช่อง + บอกเหตุผล ⛔ ไม่เดา 1',
      R[C.nops].pack_size === null && R[C.nops].available_pieces === null &&
      R[C.nops].in_transit_pieces === null && R[C.nops].available_plus_transit_pieces === null &&
      R[C.nops].qty_unknown_reason === 'pack_size_unknown', JSON.stringify(R[C.nops]));
    t('② รหัสที่รู้ขนาดบรรจุต้องไม่ติด qty_unknown_reason มาด้วย',
      R[C.open].qty_unknown_reason === null, R[C.open].qty_unknown_reason);

    /* ───────── ③ bd_can_restock สามสถานะ — คำศัพท์มาจาก poWhy ของบีดีเอง ───────── */
    t('③ ใบสั่งซื้อเปิดให้สั่ง ⇒ bd_can_restock true และไม่มีเหตุผลติดมา',
      R[C.open].bd_can_restock === true && R[C.open].bd_can_restock_reason === null,
      JSON.stringify(R[C.open]));
    t('③ แถบเทา ⇒ false · out_of_stock_this_round',
      R[C.grey].bd_can_restock === false && R[C.grey].bd_can_restock_reason === 'out_of_stock_this_round',
      JSON.stringify(R[C.grey]));
    t('③ ฟ้า ⇒ false · not_open_this_round',
      R[C.cyan].bd_can_restock === false && R[C.cyan].bd_can_restock_reason === 'not_open_this_round',
      JSON.stringify(R[C.cyan]));
    t('③ ชมพู ⇒ false · discontinued',
      R[C.mag].bd_can_restock === false && R[C.mag].bd_can_restock_reason === 'discontinued',
      JSON.stringify(R[C.mag]));
    t('③ 🔑 ไม่อยู่ในใบรอบนี้ ⇒ bd_can_restock **null** ⛔ ไม่ใช่ false (ก้อนใหญ่สุด 899 แถว)',
      R[C.notin].bd_can_restock === null && R[C.notin].bd_can_restock_reason === 'not_in_order_round',
      JSON.stringify(R[C.notin]));
    t('③ …และยังบอกจำนวนในคลังของรหัสนั้นตามปกติ (บีดีขายให้ได้ แค่สั่งเติมรอบนี้ไม่ได้)',
      R[C.notin].in_warehouse === true && R[C.notin].available_pieces === 240,
      JSON.stringify(R[C.notin]));
    t('③ ทุกแถวพก as_of_order_round ของรอบที่ตัดสิน',
      d.rows.every(r => r.as_of_order_round === DAY), JSON.stringify(d.rows[0]));
    t('③ ⚠️ as_of_order_round ไม่เท่ากับวันของไฟล์สต็อก (สองวันคนละไฟล์)',
      DAY !== STKD && d.rows[0].as_of_order_round !== STKD, DAY + ' vs ' + STKD);

    /* ───────── ④ ยังไม่มีใบสั่งซื้อเลย ≠ ใบมีแต่ไม่มีรหัสนี้ ───────── */
    const d0 = await load('POSTATUS={dates:[],data:{}};');
    const R0 = byCode(d0);
    t('④ ยังไม่เคยอัพใบสั่งซื้อ ⇒ bd_can_restock null · no_order_round_uploaded',
      d0.round === null && R0[C.open].bd_can_restock === null &&
      R0[C.open].bd_can_restock_reason === 'no_order_round_uploaded', JSON.stringify(R0[C.open]));
    t('④ ⛔ สองเหตุผลนี้ห้ามยุบเป็นค่าเดียว (ใบมีอยู่แต่ไม่มีรหัสนี้ ≠ ยังไม่มีใบ)',
      R0[C.open].bd_can_restock_reason !== R[C.notin].bd_can_restock_reason,
      R0[C.open].bd_can_restock_reason + ' / ' + R[C.notin].bd_can_restock_reason);
    t('④ …แต่จำนวนในคลังยังบอกได้ตามปกติ (สองคำถามคนละเรื่อง)',
      R0[C.open].available_pieces === 60, R0[C.open].available_pieces);
    t('④ as_of_order_round เป็น null ⛔ ไม่ใช่วันของไฟล์สต็อก',
      R0[C.open].as_of_order_round === null, R0[C.open].as_of_order_round);

    /* ───────── ⑤ ค่าที่ poWhy ยังไม่รู้จัก ส่งดิบตามนั้น (กฎ poClosedKind) ───────── */
    const dU = await load(`window.poWhy=function(){return {why:"brand_new_state_2027"};};`);
    const RU = byCode(dU);
    t('⑤ ค่าที่ยังไม่รู้จัก ส่งดิบตามนั้น ⛔ ไม่ยัดเข้าค่าที่ใกล้เคียงที่สุด',
      RU[C.open].bd_can_restock_reason === 'brand_new_state_2027' && RU[C.open].bd_can_restock === false,
      JSON.stringify(RU[C.open]));

    /* ───────── ⑥ ⛔ ไม่มีช่องต้องห้ามหลุดไปในแถว ───────── */
    const OUT = ['uni_code', 'name', 'pack_size', 'in_warehouse', 'available_pieces',
      'in_transit_pieces', 'available_plus_transit_pieces', 'qty_unknown_reason', 'bd_can_restock',
      'bd_can_restock_reason', 'as_of_order_round'];
    t('⑥ ทุกแถวมีช่องตรงตาม FIELDS-STOCK.md เป๊ะ ๆ ไม่ขาดไม่เกิน',
      d.rows.every(r => Object.keys(r).sort().join(',') === OUT.slice().sort().join(',')),
      Object.keys(d.rows[0]).join(','));
    /* 🔤 ชื่อที่เลิกใช้ 12 ธ.ค. 69 — เทมเพลตต้องส่งชื่อใหม่เท่านั้น (ฝั่งเซิร์ฟเวอร์ยังรับชื่อเก่า
       ไว้สำหรับแท็บที่เปิดค้าง แต่แท็บที่โหลดใหม่ต้องไม่ส่งชื่อเก่าอีก) */
    t('⑥ 🔤 ⛔ ไม่มีชื่อช่องเดิม (orderable / on_hand_pieces) หลุดมาเลย',
      d.rows.every(r => !('orderable' in r) && !('orderable_reason' in r) &&
        !('on_hand_pieces' in r)), Object.keys(d.rows[0]).join(','));
    t('⑥ 🔢 available_plus_transit_pieces = ผลบวกทุกแถว (null ข้างใด ⇒ null)',
      d.rows.every(r => (r.available_pieces === null || r.in_transit_pieces === null)
        ? r.available_plus_transit_pieces === null
        : r.available_plus_transit_pieces === r.available_pieces + r.in_transit_pieces), '');
    const txt = JSON.stringify(d.rows);
    t('⑥ ⛔ ไม่มีต้นทุน/ราคา/มูลค่า/มาร์จิ้นหลุดไปเลย',
      !/cost|price|margin|value|ntt|bum/i.test(txt), '');
    t('⑥ ⛔ ไม่มีรหัสร้าน/ชื่อลูกค้า/สาย/พนักงานหลุดไปเลย',
      !/outlet|shop|customer|line|emp|pjp/i.test(txt), '');

    /* ───────── ⑦ ptnPublish — แอดมินเท่านั้น · ว่าง = ไม่ส่ง · อ่านอย่างเดียว ───────── */
    const pub = await pg.evaluate(`(()=>{
      (${setup.toString()})({C:${JSON.stringify(C)},DAY:${JSON.stringify(DAY)},STKD:${JSON.stringify(STKD)}});
      const before=JSON.stringify([STOCKD,POSTATUS,MASTER]);
      const o={};
      window.__posted=[];S.user={id:'209611',role:'sales',name:'CT11'};ptnPublish();o.sales=window.__posted.length;
      window.__posted=[];S.user={id:'sup',role:'sup',name:'ซุป'};ptnPublish();o.sup=window.__posted.length;
      window.__posted=[];S.user={id:'admin2',role:'manager',name:'แอดมิน 2'};ptnPublish();
      o.adminN=window.__posted.length;o.sent=window.__posted[0]||null;
      window.__posted=[];const keep=STOCKD.rows;STOCKD.rows=[];ptnPublish();o.noStock=window.__posted.length;STOCKD.rows=keep;
      o.same=(JSON.stringify([STOCKD,POSTATUS,MASTER])===before);
      return o;
    })()`);
    t('⑦ บัญชีเซลล์ไม่ส่งอะไรเลย', pub.sales === 0, pub.sales);
    t('⑦ บัญชีซุปไม่ส่งอะไรเลย (ไม่ใช่ role manager)', pub.sup === 0, pub.sup);
    t('⑦ แอดมิน (role manager) ส่งได้ — ไม่ใช่เจ้าของคนเดียว (กฎ 🧑)',
      pub.adminN === 1, pub.adminN);
    t('⑦ ส่งไปที่ /api/ptnpub', pub.sent && pub.sent.u === '/api/ptnpub', pub.sent && pub.sent.u);
    t('⑦ ส่ง rows ครบ 9 แถว + รอบใบสั่งซื้อ',
      pub.sent && pub.sent.b.rows.length === 9 && pub.sent.b.order_round === DAY,
      pub.sent && pub.sent.b.rows.length + ' / ' + (pub.sent && pub.sent.b.order_round));
    t('⑦ วันของไฟล์สต็อกอ่านจาก STOCKD.date ⛔ ไม่ใช่ STOCKD.day/d (ผิดชื่อจะได้ null เงียบ ๆ)',
      pub.sent && pub.sent.b.stock_file_date === STKD, pub.sent && pub.sent.b.stock_file_date);
    {
      const b = (pub.sent && pub.sent.b) || {}; const dr = b.display_rows || [];
      const whs = dr.map(x => x.wh).join(',');
      const neg = dr.find(x => x.code === C.neg) || {}; const np = dr.find(x => x.code === C.nops) || {};
      t('⑦ 🕒 ส่งเวลาอัพไฟล์สต็อก (STOCKD.up) + ที่มาของไฟล์ไปด้วย',
        b.stock_uploaded_at === 1765853820000 && b.stock_source === 'dcode', b.stock_uploaded_at + ' ' + b.stock_source);
      t('⑦ 🖥 display_rows ครบทุกคลังตามลำดับไฟล์ (ขาย + แถม + เสีย)',
        dr.length === 10 && /gift/.test(whs) && /damage/.test(whs) && dr[0].seq === 0, dr.length + ' ' + whs);
      t('⑦ 🖥 ค่าในหน้าจอเป็นข้อความแบบเดียวกับหน้าบีดี · ติดลบ = is_low · ไม่รู้ขนาดลัง = null',
        neg.available_text === '- 46/12' && neg.is_low === true && np.pack_size === null, JSON.stringify([neg, np]));
    }
    t('⑦ ⛔ ยังไม่มีสต็อกเลย = ไม่ส่ง (ห้ามเขียนทับของดีด้วยลิสต์ว่าง)',
      pub.noStock === 0, pub.noStock);
    t('⑦ อ่านอย่างเดียว — STOCKD/POSTATUS/MASTER เหมือนเดิมทุกไบต์', pub.same === true, pub.same);

    /* ⑧ 16 ธ.ค. 69: เจ้าของอัพไฟล์สต็อกทุกวันแต่ Choice อ่านไม่เจอ — ตัวอ่านไฟล์สต็อกไม่เคยเรียกตัวส่ง */
    const hook = await pg.evaluate(() => ({
      dc: String(parseStockDcode).indexOf('ptnStockPublish(') >= 0,
      old: String(parseStock).split('parseStockDcode(').slice(1).join('').indexOf('ptnStockPublish(') >= 0,
      isl: String(parseISL).indexOf('ptnStockPublish(') >= 0,
      boot: typeof bdPtnPubGo === 'function' }));
    t('⑧ อัพไฟล์สต็อก (dcode) แล้วส่งให้คู่ค้าทันที', hook.dc, hook.dc);
    t('⑧ อัพไฟล์สต็อกแบบเดิมแล้วส่งให้คู่ค้าทันที', hook.old, hook.old);
    t('⑧ อัพไฟล์ ISL (ขนาดบรรจุ) แล้วส่งสต็อกใหม่', hook.isl, hook.isl);
    t('⑧ เปิดหน้าเว็บแล้วส่งของที่อยู่ในระบบให้เอง (ไม่ต้องอัพซ้ำ)', hook.boot, hook.boot);
    t('⚙️ ไม่มี JS error บนหน้า', errs.length === 0, errs.join(' | ').slice(0, 200));
  } catch (e) {
    A.push([false, '⚠️ ชุดทดสอบหยุดกลางทาง: ' + String((e && e.message) || e), '']);
  }

  await b.close();
  let p = 0, f = 0;
  A.forEach(([ok, n, x]) => { if (ok) { p++; console.log('  ✓ ' + n); }
    else { f++; console.log('  ✗ ' + n + (x ? '  → ' + x : '')); } });
  console.log('\n' + (f === 0 ? 'ALL PASS (' + p + ' checks)' : f + ' FAILED of ' + (p + f)));
  process.exit(f === 0 ? 0 : 1);
})();
