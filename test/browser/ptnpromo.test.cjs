/* 🎁 feed `promo` **ของบีดี** — ตัวสร้าง payload ในเบราว์เซอร์ (`ptnPromoRows`/`ptnPromoPublish`)
   เจ้าของสั่ง 13 ธ.ค. 69: *"เริ่มทำ promo ของบีดีต่อเลย"*

   ⚠️ ชื่อเส้นต้องระบุฝั่งทุกครั้ง (กฎข้อ 16 ใน PLAN.md): นี่คือโปรที่ **บีดีซื้อจากยูนิลีเวอร์**
      ⛔ ไม่ใช่ `promo` ของ Choice (ทะเบียนที่ทีมงานเขากรอก) และ ⛔ ไม่ใช่โปรที่บีดีให้ Choice

   ทำไม payload สร้างที่เบราว์เซอร์: เงื่อนไขโปรเขียน **ปนอยู่ในช่องชื่อสินค้า** ของใบสั่งซื้อ
   และตัวแปลคือ `poPromo` ซึ่งอยู่ในเทมเพลต (`POSTATUS` เก็บข้อความดิบ แปลตอนอ่าน)
   ⇒ เขียนตัวแปลซ้ำฝั่งเซิร์ฟเวอร์ = **สองรูลบุ๊ก** แล้ววันหนึ่งหน้า 📅 รายการสั่งก่อนหมดโปร
     กับ feed จะบอกเงื่อนไขไม่ตรงกันเงียบ ๆ
   ⇒ ไฟล์นี้ตรวจ **ตัวสร้าง** ส่วน `test/partner.test.mjs` §⑭ §⑮ ตรวจสองฝั่งของเซิร์ฟเวอร์

   สิ่งที่ต้องพิสูจน์ (ผลวัดทุกข้ออยู่ใน tools/partner-choice/FIELDS-PROMO.md):
     • ขอบเขต = **ทุกรหัสในใบรอบนั้น รวมรหัสที่ไม่มีโปร** — `day.items` คือแมป *ธง* ไม่ใช่
       รายชื่อรหัสทั้งใบ ⇒ ต้องอ่าน `day.all` ด้วย ไม่งั้น "หมดโปรแล้ว" หายไปจาก feed ทั้งหมด
       (วัดใบจริง 24 → 25 พ.ย. 69: 113 รหัสหมดโปรทุกช่อง · 31 ได้ใหม่ · 91 เปลี่ยนเงื่อนไข)
     • **หนึ่งรหัสมีหลายช่องทางพร้อมกันได้** (on + off + ftr ในแถวเดียว) ⇒ ช่องต้องแยกช่องทาง
     • `extra_terms` นับเงื่อนไขชนิดเดียวกันที่เกินมา ⛔ ไม่ตัดทิ้งเงียบ ๆ
     • `F/O` และ `Rebate` ที่ใบไม่ได้บอกจำนวน ⇒ **ธงอย่างเดียว ⛔ ไม่เดาตัวเลข**
     • ไฟล์ BUM เป็น **ตัวทาน** · ช่องรหัสของแถมที่ว่าง = **การอนุมาน ต้องติดป้าย**
     • ยังไม่โหลด BUM ⇒ `bum_loaded:false` = **ไม่รู้ ⛔ ไม่ใช่ "ไม่มี"**
     • อ่านอย่างเดียว — `POSTATUS` ต้องเหมือนเดิมทุกไบต์ และไม่โพสต์อะไรนอกจากก้อนของ feed นี้
     • `ptnPromoPublish` แอดมินเท่านั้น · ไม่มีใบสั่งซื้อ = ไม่ส่ง · ส่งไม่สำเร็จ **ต้องรายงานในล็อก**
   ⛔ รหัส/ชื่อสินค้าในเทสต์สมมติขึ้นเองทั้งหมด — รีโปเป็นสาธารณะ
   ต้องติดตั้งก่อน:  npm i --no-save playwright-core
   รัน:  node test/browser/ptnpromo.test.cjs   ต้องขึ้น ALL PASS */
const fs = require('fs'); const path = require('path');
const { chromium } = require('playwright-core');
const ROOT = path.resolve(__dirname, '..', '..');
const PAGE = path.join(ROOT, 'public', 'index.html');
const BROWSER = require('./_chrome.cjs').chromePath();
/* ⚠️ ต้องเปิดผ่าน origin จริง ไม่ใช่ setContent — ไม่งั้นเบราว์เซอร์ปิด localStorage */
const ORIGIN = 'https://bd-ptnpromo.test/';

/* รหัสสมมติ — ครบทุกไวยากรณ์ที่ `poPromo` รองรับ ตามที่คอมเมนต์ของมันวัดไว้จากใบจริง */
const C = {
  onF:   '99990001',   /* On-inv 6F1 — แถมบนบิล                              */
  onW:   '99990002',   /* On-inv W% 152.64 — ลดบนบิล บาท/ลัง                 */
  fo:    '99990003',   /* F/O 45B. — คืนเงินนอกบิล                           */
  reb:   '99990004',   /* Rebate — ใบไม่ได้บอกจำนวน ⇒ ธงอย่างเดียว           */
  bbf:   '99990005',   /* BBF 12F1 — แถมนอกบิล                               */
  fp:    '99990006',   /* F/P                                                */
  ftr:   '99990007',   /* FTR — ใบไม่ได้บอกจำนวน ⇒ ธงอย่างเดียว              */
  multi: '99990008',   /* On-inv 6F1 + F/O 30B. + FTR + ช่วงวัน — สามอย่างพร้อมกัน */
  dup:   '99990009',   /* On-inv 6F1 ซ้ำสองครั้ง ⇒ extra_terms 1              */
  none:  '99990010',   /* อยู่ในใบ **ไม่มีโปร** ⇒ has_promo:false (ต้องมีแถว) */
  grey:  '99990011',   /* มีธง (ของขาด) แต่ไม่มีโปร ⇒ has_promo:false         */
  nops:  '99990012',   /* ไม่รู้ขนาดบรรจุ ⇒ pack_size null + src null         */
  fo0:   '99990013',   /* F/O แบบไม่บอกจำนวน ⇒ ธง has_rebate ⛔ ไม่มีตัวเลข   */
  bumF:  '99990014',   /* BUM ระบุรหัสของแถม ⇒ bbf_free_code_source bum_file  */
  bumS:  '99990015',   /* BUM ไม่ระบุรหัส ⇒ assumed_self (เป็นการอนุมาน)      */
  /* 🔴 สามรหัสนี้เพิ่ม 14 ธ.ค. 69 — ข้อความที่ `ORD_PROMO` รับ แต่ `poPromo` **แปลไม่ออก**
     ⇒ เก็บไว้ที่ `pmu` (ช่องพี่น้องของ `pm`) ⛔ ไม่ใช่ `pm` ซึ่งหน้าเว็บทั้งเว็บอ่าน */
  twin:  '99990016',   /* "Twin Pack" ล้วน ⇒ ไม่มีโปร แต่ธงแพ็คคู่ต้องเป็น true */
  bare:  '99990017',   /* "(6+1)" — **โปรแถมจริง** ที่ตัวแปลอ่านไม่ออก ⇒ ต้องไม่เงียบ */
  winOnly:'99990018',  /* ช่วงวันล้วน ⇒ ไม่มีโปร แต่ต้องได้ช่วงวันต้น–ปลาย      */
  /* 🟨 เพิ่ม 14 ธ.ค. 69 — **ใบระบายสีช่องชื่อเองว่าแถมในบิล (`p`) แต่ไม่มีข้อความให้แปลเลย**
     ⇒ ออกไปว่า has_promo:false + terms_unreadable:false ซึ่งอ่านว่า "ไม่มีโปรจริง ๆ"
     ⇒ ต้องถูกนับไว้ที่ health ⛔ ไม่ใช่เงียบ · ตัวคุมคือ `onF` ซึ่งมีทั้งแถบสีและข้อความที่อ่านออก */
  band:  '99990019',
};
const DAY = '2026-12-08';     /* รอบใบสั่งซื้อ          */
const OLD = '2026-11-25';     /* รอบก่อน — ต้องไม่ถูกเลือกเมื่อไม่ได้ระบุ */
/* 🔴 รอบที่อยู่ **ไกลจากวันนี้** — จำเป็นเพื่อแยก "ยึดปีจากรอบ" ออกจาก "ยึดปีจากนาฬิกา"
   ⚠️ ถ้ารอบอยู่ใกล้วันนี้ สองกฎให้คำตอบเดียวกัน แล้วด่านจะผ่านทั้งสองแบบโดยไม่ได้ตรวจอะไร
      (บทเรียน `salesOldMonths` เป๊ะ ๆ: fixture ที่ใช้เดือนปัจจุบันพิสูจน์อะไรไม่ได้) */
const FAR = '2026-02-25';

function setup(a) {
  const C = a.C;
  DATA.lines = {}; DATA.focus_order = []; DATA.daily = {}; DATA.monthly = {}; DATA.targets = {};
  STORE = { months: [], stores: [] }; KPI = {}; ANALYTICS = { months: [], lines: {}, data: {} };
  MINSTOCK = { man: {} }; PLAN = { items: {}, done: {}, del: {} };
  PROMO = { items: {}, res: {}, del: {} }; REQUESTS = { data: {} };
  PJP = { out: {}, plan: {}, done: {}, cfg: {} };
  ORDERS = { dates: [], names: {}, cat: {}, catN: {}, data: {} };
  ISL = { rows: {}, up: 0 };
  STOCKD = { date: '2026-12-08', src: 'dcode', names: {}, rows: [] };
  /* ขนาดบรรจุจากมาสเตอร์ (spPsOf) — `nops` ตั้งใจไม่มี เพื่อให้ตอบ null */
  const det = {}; Object.keys(C).forEach(k => { if (k !== 'nops') det[C[k]] = { ps: 12 }; });
  const items = {}; Object.keys(C).forEach(k => { items[C[k]] = 'สินค้าทดสอบ ' + k; });
  MASTER = { items: items, det: det };
  /* ไฟล์ BUM — **ตัวทาน** · วัดจริงแล้วบล็อก BBF มีแค่ 24 แถวและแถมตัวเองทั้งหมด
     `ex` = [ws,pack,tpr,on,rb,cf,sp,x,y,rspN,rspP,rem,bbf,p9tpr,p9on,p9rb,ex] (PB_F) */
  const bumRow = (ex) => { const r = new Array(16).fill(0); r[16] = ex; return r; };
  PRICE = a.noBum ? { loaded: true, hs: null, bum: null } : { loaded: true, hs: null, bum: { items: {
    [C.bumF]: bumRow({ fb: 12, fq: 1, fc: '99990099', fe: '31/12/2026' }),
    [C.bumS]: bumRow({ fb: 6, fq: 1, fe: '31/12/2026' }),   /* ไม่ระบุรหัส ⇒ อนุมานว่าแถมตัวเอง */
  } } };
  /* ใบสั่งซื้อสองรอบ — `all` = ทุกรหัสในใบ · `items` = แมป **ธง** เท่านั้น
     ⚠️ `C.none` อยู่ใน `all` แต่ไม่อยู่ใน `items` เลย = รหัสเปิดปกติที่ไม่มีโปร */
  const pm = (t) => ({ pm: t });
  POSTATUS = { dates: [a.FAR, a.OLD, a.DAY], data: {
    /* 🔴 รอบไกล — ช่วงวันของมันต้องได้ปีของ **รอบ** ไม่ใช่ปีที่ใกล้นาฬิกา */
    [a.FAR]: { all: [C.onF].join(','), allSeq: 1, pmr: 1,
      items: { [C.onF]: pm('สินค้าเก่า onF On-inv 6F1 (25กพ-24มีค)') } },
    [a.OLD]: { all: [C.onF].join(','), allSeq: 1, items: { [C.onF]: pm('สินค้าเก่า On-inv 9F1') } },
    [a.DAY]: {
      all: Object.keys(C).map(k => C[k]).join(','), allSeq: 1, file: 'Confirm_081226.xlsm',
      items: {
        /* ⚠️ `p`/`b`/`f` = อัตราส่วนที่อ่านได้จาก **แถบสีเหลืองของใบเอง** — แถวนี้คือ **ตัวคุม**:
           มีทั้งแถบสีและข้อความที่อ่านออก ⇒ ⛔ ห้ามถูกนับใน form_marked_unexplained_rows */
        [C.onF]:   { pm: 'สินค้าทดสอบ onF 12X500ML On-inv 6F1', p: '6F1', b: 6, f: 1 },
        [C.onW]:   pm('สินค้าทดสอบ onW 6X1000ML On-inv W% 152.64'),
        [C.fo]:    pm('สินค้าทดสอบ fo 6X2600G F/O 45B.'),
        [C.reb]:   pm('สินค้าทดสอบ reb 12X400ML Rebate'),
        [C.bbf]:   pm('สินค้าทดสอบ bbf 6X900ML BBF 12F1'),
        [C.fp]:    pm('สินค้าทดสอบ fp 24X65G F/P'),
        [C.ftr]:   pm('สินค้าทดสอบ ftr 12X180ML FTR'),
        [C.multi]: pm('สินค้าทดสอบ multi 6X1250ML On-inv 6F1 F/O 30B. FTR (25พย-24ธค)'),
        [C.dup]:   pm('สินค้าทดสอบ dup On-inv 6F1 On-inv 12F2'),
        [C.grey]:  { s: 1 },                 /* มีธงของขาด แต่ไม่มีข้อความโปร */
        [C.nops]:  pm('สินค้าทดสอบ nops On-inv 6F1'),
        [C.fo0]:   pm('สินค้าทดสอบ fo0 F/O'),
        [C.bumF]:  pm('สินค้าทดสอบ bumF On-inv 6F1'),
        [C.bumS]:  pm('สินค้าทดสอบ bumS On-inv 6F1'),
        /* 🔴 สามแถวที่ `poPromo` แปลไม่ออก ⇒ ตัวเขียนเก็บไว้ที่ `pmu` ไม่ใช่ `pm` */
        [C.twin]:    { pmu: 'สินค้าทดสอบ twin 2X6X200ML Twin Pack' },
        [C.bare]:    { pmu: 'สินค้าทดสอบ bare 6X750ML (6+1)' },
        [C.winOnly]: { pmu: 'สินค้าทดสอบ winOnly 12X90G (25ธค-24มค)' },
        /* 🟨 ใบระบายสีเองว่าแถมในบิล แต่อ่านอัตราส่วนไม่ออกและไม่มีข้อความเก็บไว้เลย */
        [C.band]:    { p: '?' },
        /* ⚠️ `C.none` **ไม่อยู่ในนี้** โดยตั้งใจ */
      },
      /* 🏷 `pmr:1` = รอบนี้อ่านด้วยกฎที่เก็บข้อความที่แปลไม่ออกไว้ด้วย
         ⚠️ รอบ `a.OLD` **จงใจไม่มี** ⇒ ต้องอ่านว่า "ไม่รู้" ⛔ ไม่ใช่ "สะอาดทั้งใบ" */
      pmr: a.noPmr ? 0 : 1,
      } } };
}
const byCode = (d) => { const m = {}; ((d && d.rows) || []).forEach(r => { m[r.uni_code] = r; }); return m; };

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
      window.__posted=[];window.__log=[];
      window.__postOk=true;
      window.bdPost=(u,b)=>{window.__posted.push({u:u,b:b});
        return Promise.resolve({ok:window.__postOk,status:window.__postOk?200:500,
          json:()=>Promise.resolve(window.__postOk?{ok:true}:{ok:false,error:"จำลองพัง"})});};
      window.fetch=()=>Promise.resolve({ok:true,json:()=>Promise.resolve({})});
      const _ul=window.ulog;window.ulog=function(s){window.__log.push(String(s));if(_ul)try{_ul(s);}catch(e){}};
      S.user={id:'manager',role:'manager',name:'ผู้จัดการ'};
    `);
    const load = (extra, noBum, noPmr, round) => pg.evaluate(`(()=>{
      (${setup.toString()})({C:${JSON.stringify(C)},DAY:${JSON.stringify(DAY)},OLD:${JSON.stringify(OLD)},FAR:${JSON.stringify(FAR)},noBum:${!!noBum},noPmr:${!!noPmr}});
      ${extra || ''}
      return ptnPromoRows(${round ? JSON.stringify(round) : ''});
    })()`);

    /* ───────── ① ขอบเขต: ทุกรหัสในใบรอบนั้น **รวมรหัสที่ไม่มีโปร** ───────── */
    const d = await load();
    const R = byCode(d);
    t('① รอบที่ใช้คือรอบใบสั่งซื้อล่าสุด ⛔ ไม่ใช่รอบเก่า', d.round === DAY, d.round);
    t('① จำนวนแถว = ทุกรหัสในใบ (15 รหัส) ⛔ ไม่ใช่เฉพาะรหัสที่มีโปร',
      d.rows.length === Object.keys(C).length, d.rows.length + ' vs ' + Object.keys(C).length);
    t('① 🔑 รหัสที่ไม่มีธงเลยใน items **ต้องมีแถว** และเป็น has_promo:false',
      !!R[C.none] && R[C.none].has_promo === false,
      JSON.stringify(R[C.none] && R[C.none].has_promo));
    t('① รหัสที่มีธงของขาดแต่ไม่มีข้อความโปร ⇒ has_promo:false เช่นกัน',
      !!R[C.grey] && R[C.grey].has_promo === false, JSON.stringify(R[C.grey] && R[C.grey].has_promo));
    /* ⚠️ 6 แถวที่ไม่มีโปร: `none` · `grey` · สามแถวที่ **ใบเขียนไว้แต่แปลไม่ออก**
       (`twin` · `bare` · `winOnly`) · และ `band` ที่ **ใบระบายสีไว้แต่ไม่มีข้อความเลย**
       ⇒ แถวพวกนี้ต้องอยู่ในก้อน แต่ไม่นับเป็นโปร */
    t('① promo_rows นับเฉพาะรหัสที่มีโปรจริง ⛔ ไม่ใช่จำนวนแถว',
      d.promo_rows === d.rows.length - 6, d.promo_rows + '/' + d.rows.length);
    t('① ทุกแถวพก as_of_order_round ของรอบนั้น',
      d.rows.every(r => r.as_of_order_round === DAY), '');
    t('① เรียงตามรหัส ⇒ คำตอบคงที่ เทียบรอบต่อรอบได้',
      d.rows.map(r => r.uni_code).join(',') === d.rows.map(r => r.uni_code).slice().sort().join(','), '');

    /* ───────── ② ช่องแยกตามช่องทาง — หนึ่งรหัสมีได้หลายอย่างพร้อมกัน ───────── */
    t('② On-inv 6F1 ⇒ ซื้อ 6 แถม 1 บนบิล',
      R[C.onF].on_invoice_free_buy === 6 && R[C.onF].on_invoice_free_get === 1,
      JSON.stringify([R[C.onF].on_invoice_free_buy, R[C.onF].on_invoice_free_get]));
    t('② On-inv W% 152.64 ⇒ ลดบนบิล 152.64 บาท/ลัง (ช่องคนละช่องกับแถม)',
      R[C.onW].on_invoice_discount_baht_per_case === 152.64 &&
      R[C.onW].on_invoice_free_buy === null,
      JSON.stringify(R[C.onW].on_invoice_discount_baht_per_case));
    t('② F/O 45B. ⇒ คืนนอกบิล 45 บาท/ลัง — **ช่อง off ไม่ใช่ on**',
      R[C.fo].off_invoice_rebate_baht_per_case === 45 &&
      R[C.fo].on_invoice_discount_baht_per_case === null,
      JSON.stringify(R[C.fo].off_invoice_rebate_baht_per_case));
    t('② BBF 12F1 ⇒ แถมนอกบิล 12 แถม 1 (ช่อง off_invoice_free_*)',
      R[C.bbf].off_invoice_free_buy === 12 && R[C.bbf].off_invoice_free_get === 1,
      JSON.stringify([R[C.bbf].off_invoice_free_buy, R[C.bbf].off_invoice_free_get]));
    t('② F/P ⇒ ธง has_free_price', R[C.fp].has_free_price === true, '');
    t('② FTR ⇒ ธง is_fighting_rate **และไม่มีตัวเลขเงินเลย** (ใบไม่ได้เขียนมา)',
      R[C.ftr].is_fighting_rate === true &&
      R[C.ftr].on_invoice_discount_baht_per_case === null &&
      R[C.ftr].off_invoice_rebate_baht_per_case === null, '');
    t('② 🔑 หนึ่งรหัสมี on + off + ftr พร้อมกันได้ — ทั้งสามช่องต้องมาครบ',
      R[C.multi].on_invoice_free_buy === 6 && R[C.multi].off_invoice_rebate_baht_per_case === 30 &&
      R[C.multi].is_fighting_rate === true,
      JSON.stringify([R[C.multi].on_invoice_free_buy, R[C.multi].off_invoice_rebate_baht_per_case, R[C.multi].is_fighting_rate]));
    t('② ช่วงวันที่ใบเขียนเอง ⇒ promo_window_text + วันสิ้นสุดเป็น YYYY-MM-DD',
      R[C.multi].promo_window_text === '(25พย-24ธค)' &&
      /^\d{4}-12-24$/.test(String(R[C.multi].promo_window_end || '')),
      JSON.stringify([R[C.multi].promo_window_text, R[C.multi].promo_window_end]));

    /* ───────── ③ Rebate / F/O ที่ไม่มีจำนวน ⇒ ธงอย่างเดียว ⛔ ไม่เดาตัวเลข ───────── */
    t('③ Rebate ⇒ ธง has_rebate และ **ไม่มีตัวเลข** (ใบไม่ได้บอกจำนวน)',
      R[C.reb].has_rebate === true && R[C.reb].off_invoice_rebate_baht_per_case === null,
      JSON.stringify([R[C.reb].has_rebate, R[C.reb].off_invoice_rebate_baht_per_case]));
    t('③ 🔑 F/O แบบไม่บอกจำนวน = เรื่องเดียวกับ Rebate ⇒ ธง ⛔ ไม่ใช่ 0',
      R[C.fo0].has_rebate === true && R[C.fo0].off_invoice_rebate_baht_per_case === null,
      JSON.stringify([R[C.fo0].has_rebate, R[C.fo0].off_invoice_rebate_baht_per_case]));
    t('③ F/O ที่บอกจำนวน ⇒ ลงช่องตัวเลข ไม่ต้องติดธงซ้ำ',
      R[C.fo].has_rebate === false, String(R[C.fo].has_rebate));

    /* ───────── ④ extra_terms — เงื่อนไขที่เกินมา ต้องนับ ⛔ ไม่ตัดเงียบ ───────── */
    t('④ เงื่อนไขชนิดเดียวกันซ้ำ ⇒ ช่องสเกลาร์เก็บอันแรก และ extra_terms นับที่เหลือ',
      R[C.dup].on_invoice_free_buy === 6 && R[C.dup].extra_terms === 1,
      JSON.stringify([R[C.dup].on_invoice_free_buy, R[C.dup].extra_terms]));
    t('④ แถวปกติ extra_terms = 0', R[C.onF].extra_terms === 0, String(R[C.onF].extra_terms));
    t('④ health.multi_term_rows นับแถวแบบนั้นไว้ ⇒ การอัพไฟล์จริงครั้งแรกคือการวัด',
      d.health.multi_term_rows === 1, String(d.health.multi_term_rows));
    t('④ terms_text = ข้อความดิบจากใบ ⇒ ตัวแปลพลาดก็ยังไม่เงียบ',
      /On-inv 12F2/.test(String(R[C.dup].terms_text || '')), String(R[C.dup].terms_text));
    t('④ รหัสที่ไม่มีโปร ⇒ terms_text เป็น null (ไม่มีอะไรให้อ่าน)',
      R[C.none].terms_text === null, String(R[C.none].terms_text));

    /* ───────── ⑤ ขนาดบรรจุ + ที่มา (กฎข้อ 32) ───────── */
    t('⑤ รู้ขนาดบรรจุ ⇒ ส่งเลขพร้อมบอกว่ามาจากมาสเตอร์',
      R[C.onF].pack_size === 12 && R[C.onF].pack_size_src === 'master',
      JSON.stringify([R[C.onF].pack_size, R[C.onF].pack_size_src]));
    t('⑤ ไม่รู้ขนาดบรรจุ ⇒ null **และที่มาเป็น null ด้วย** ⛔ ไม่เดา 1',
      R[C.nops].pack_size === null && R[C.nops].pack_size_src === null,
      JSON.stringify([R[C.nops].pack_size, R[C.nops].pack_size_src]));
    t('⑤ health.no_pack_size_rows นับไว้ ⇒ คู่ค้ารู้ว่าแปลงเงินต่อชิ้นไม่ได้กี่รหัส',
      d.health.no_pack_size_rows === 1, String(d.health.no_pack_size_rows));

    /* ───────── ⑥ ตัวทานจาก BUM — การอนุมานต้องติดป้าย (กฎข้อ 42 กลับทิศ) ───────── */
    t('⑥ BUM ระบุรหัสของแถม ⇒ bbf_free_code_source = bum_file',
      R[C.bumF].bbf_free_code === '99990099' && R[C.bumF].bbf_free_code_source === 'bum_file' &&
      R[C.bumF].bbf_buy_cases === 12 && R[C.bumF].bbf_free_cases === 1,
      JSON.stringify([R[C.bumF].bbf_free_code, R[C.bumF].bbf_free_code_source]));
    t('⑥ 🔑 BUM ไม่ระบุรหัส ⇒ บีดี *อนุมาน* ว่าแถมตัวเอง และ **ติดป้าย assumed_self**',
      R[C.bumS].bbf_free_code === C.bumS && R[C.bumS].bbf_free_code_source === 'assumed_self',
      JSON.stringify([R[C.bumS].bbf_free_code, R[C.bumS].bbf_free_code_source]));
    t('⑥ รหัสที่ BUM ไม่มีบล็อก BBF ⇒ ทุกช่องตัวทานเป็น null (ไม่รู้ ⛔ ไม่ใช่ "ไม่มี")',
      R[C.onF].bbf_free_code === null && R[C.onF].bbf_free_code_source === null &&
      R[C.onF].bbf_buy_cases === null, JSON.stringify(R[C.onF].bbf_free_code_source));
    t('⑥ health นับแถวตัวทาน และแถวที่เป็นการอนุมานแยกกัน',
      d.health.bbf_rows === 2 && d.health.bbf_assumed_rows === 1,
      JSON.stringify([d.health.bbf_rows, d.health.bbf_assumed_rows]));
    {
      const nb = await load('', true);
      const NR = byCode(nb);
      t('⑥ ⛔ ยังไม่ได้โหลดไฟล์ BUM ⇒ bum:false และช่องตัวทานเป็น null ทุกแถว — **ไม่รู้ ไม่ใช่ไม่มี**',
        nb.bum === false && NR[C.bumF].bbf_free_code === null && nb.health.bbf_rows === 0,
        JSON.stringify([nb.bum, nb.health.bbf_rows]));
    }

    /* ───────── ⑦ นับชนิดของโปร — ไว้ทานว่าก้อนสมเหตุสมผล ───────── */
    t('⑦ kinds นับแต่ละช่องทางแยกกัน (on_free 6 · on_discount 1 · off_rebate 2 · off_free 1)',
      d.kinds.on_free === 6 && d.kinds.on_discount === 1 && d.kinds.off_rebate === 2 &&
      d.kinds.off_free === 1, JSON.stringify(d.kinds));
    t('⑦ ธงที่ใบไม่ได้บอกจำนวน ถูกนับเป็นชนิดของตัวเอง (rebate_flag 2 · free_price 1 · ftr 2)',
      d.kinds.rebate_flag === 2 && d.kinds.free_price === 1 && d.kinds.fighting_rate === 2,
      JSON.stringify(d.kinds));

    /* ───────── ⑧ ⛔ ไม่มีอะไรที่ห้ามข้ามฝั่งอยู่ในแถวเลย ───────── */
    {
      const j = JSON.stringify(d.rows);
      t('⑧ 🔒 ไม่มีรหัส/ชื่อร้าน · ไม่มีต้นทุน/มาร์จิ้น · ไม่มีข้อมูลพนักงาน ในแถว',
        !/outlet|shop_|ร้าน|cost|margin|markup|salesman|พนักงาน/i.test(j), '');
      const keys = [...new Set(d.rows.flatMap(r => Object.keys(r)))].sort();
      t('⑧ ทุกแถวมีชุดช่องเดียวกันเป๊ะ ๆ 26 ช่อง (ซองรูปเดียว — กฎข้อ 54)',
        keys.length === 26 && d.rows.every(r => Object.keys(r).length === 26),
        keys.length + ' ' + keys.join(','));
    }

    /* ───────── ⑨ อ่านอย่างเดียว — สร้าง payload ต้องไม่แตะข้อมูลเลย ───────── */
    {
      const same = await pg.evaluate(`(()=>{
        (${setup.toString()})({C:${JSON.stringify(C)},DAY:${JSON.stringify(DAY)},OLD:${JSON.stringify(OLD)},FAR:${JSON.stringify(FAR)}});
        const a=JSON.stringify(POSTATUS), b=JSON.stringify(PRICE), c=JSON.stringify(MASTER);
        ptnPromoRows(); ptnPromoRows(${JSON.stringify(OLD)});
        return [a===JSON.stringify(POSTATUS), b===JSON.stringify(PRICE), c===JSON.stringify(MASTER)];
      })()`);
      t('⑨ POSTATUS / PRICE / MASTER เหมือนเดิมทุกไบต์หลังสร้าง payload (อ่านอย่างเดียว)',
        same[0] && same[1] && same[2], JSON.stringify(same));
    }

    /* ───────── ⑩ ขอรอบเก่าได้ตรง ๆ และไม่ปนรอบ ───────── */
    {
      const o = await pg.evaluate(`(()=>{
        (${setup.toString()})({C:${JSON.stringify(C)},DAY:${JSON.stringify(DAY)},OLD:${JSON.stringify(OLD)},FAR:${JSON.stringify(FAR)}});
        return ptnPromoRows(${JSON.stringify(OLD)});
      })()`);
      t('⑩ ระบุรอบได้ ⇒ ตอบรอบนั้น และทุกแถวเป็นรอบนั้น ⛔ ไม่ปนรอบล่าสุด',
        o.round === OLD && o.rows.length === 1 && o.rows[0].as_of_order_round === OLD,
        o.round + ' n=' + o.rows.length);
      t('⑩ เงื่อนไขของรอบเก่าอ่านจากข้อความของรอบนั้นเอง (9F1 ⛔ ไม่ใช่ 6F1)',
        o.rows[0].on_invoice_free_buy === 9 && o.rows[0].on_invoice_free_get === 1,
        JSON.stringify([o.rows[0].on_invoice_free_buy, o.rows[0].on_invoice_free_get]));
    }

    /* ───────── ⑪ ตัวส่ง: แอดมินเท่านั้น · ไม่มีใบ = ไม่ส่ง · ส่งไม่สำเร็จต้องรายงาน ───────── */
    /* ⚠️⚠️ ต้องคืน `S.user` ทุกครั้ง — `setup()` ไม่ได้แตะมัน ⇒ บล็อกที่ตั้งเป็นบัญชีเซลล์
       จะทำให้ **บล็อกถัดไปออกตั้งแต่ด่านสิทธิ์** แล้ว "ไม่ส่ง" กลายเป็นผ่านด้วยเหตุผลผิด
       (เจอจริงรอบแรก: 2 ด่านพัง 1 ด่านผ่านทั้งที่ไม่ได้ตรวจอะไร)
       🔑 **ชุดทดสอบที่พังเพราะชุดทดสอบอีกอัน คือบั๊กของชุดทดสอบ** — กฎเดิมของโปรเจกต์ (dtd §⑧.5) */
    const pub = (extra) => pg.evaluate(`(async()=>{
      (${setup.toString()})({C:${JSON.stringify(C)},DAY:${JSON.stringify(DAY)},OLD:${JSON.stringify(OLD)},FAR:${JSON.stringify(FAR)}});
      S.user={id:'manager',role:'manager',name:'ผู้จัดการ'};
      window.__posted=[];window.__log=[];window.__postOk=true;
      ${extra || ''}
      await ptnPromoPublish();
      return {posted:window.__posted,log:window.__log};
    })()`);
    {
      const r = await pub();
      t('⑪ แอดมินเผยแพร่ได้ — โพสต์ไป /api/ptnpub ครั้งเดียว พร้อม feed:"promo"',
        r.posted.length === 1 && r.posted[0].u === '/api/ptnpub' && r.posted[0].b.feed === 'promo',
        JSON.stringify(r.posted.map(p => p.u + ':' + (p.b && p.b.feed))));
      t('⑪ ส่ง order_round · rows · health · kinds · bum_loaded ครบ',
        r.posted[0].b.order_round === DAY && (r.posted[0].b.rows || []).length === 19 &&
        !!r.posted[0].b.health && !!r.posted[0].b.kinds && r.posted[0].b.bum_loaded === true,
        JSON.stringify(Object.keys(r.posted[0].b)));
      t('⑪ 🏷 ส่ง terms_kept ขึ้นไปด้วย ⇒ เซิร์ฟเวอร์รู้ว่าเลข "แปลไม่ออก" เชื่อถือได้ไหม',
        r.posted[0].b.terms_kept === true, String(r.posted[0].b.terms_kept));
      t('⑪ รายงานผลสำเร็จลงล็อกการอัพไฟล์ ⛔ ไม่เงียบ',
        r.log.some(s => /ส่งเงื่อนไขโปร/.test(s) && /2026-12-08/.test(s)), r.log.join(' | ').slice(0, 120));
    }
    {
      const r = await pub(`S.user={id:'CT11',role:'sales',name:'เซลล์'};`);
      t('⑪ บัญชีเซลล์ ⇒ ไม่ส่งอะไรเลย (เซิร์ฟเวอร์เช็กอีกชั้น)', r.posted.length === 0, r.posted.length);
    }
    {
      const r = await pub(`POSTATUS={dates:[],data:{}};`);
      t('⑪ ยังไม่มีใบสั่งซื้อเลย ⇒ ไม่ส่ง ⛔ ไม่เขียนทับด้วยลิสต์ว่าง', r.posted.length === 0, r.posted.length);
    }
    {
      /* ⚠️ เคสที่แยกชั้นด่านออกจากกันจริง ๆ: **มีรอบ แต่ใบไม่มีรหัสเลย**
         ⇒ `ds.length` ผ่าน (มีรอบ) แล้วด่านที่ต้องรับคือ `ptnPromoRows` คืน null + `rows.length`
         🔑 ถ้าไม่มีเคสนี้ สองชั้นนั้นจะเป็นโค้ดที่ไม่มีใครตรวจ (พิสูจน์แล้วด้วยการถอดทั้งคู่) */
      const r = await pub(`POSTATUS={dates:[${JSON.stringify(DAY)}],data:{[${JSON.stringify(DAY)}]:{all:'',items:{}}}};`);
      t('⑪ 🔑 มีรอบ แต่ใบไม่มีรหัสเลย ⇒ **ไม่ส่งลิสต์ว่าง** (ลิสต์ว่างอ่านว่า "ไม่มีโปรเลย")',
        r.posted.length === 0, r.posted.length + ' ' + JSON.stringify(r.posted.map(p => (p.b.rows || []).length)));
    }
    {
      const r = await pub(`window.__postOk=false;`);
      t('⑪ 🔑 ส่งไม่สำเร็จ ⇒ **รายงานในล็อก** และบอกว่าข้อมูลในเว็บไม่ได้หาย',
        r.posted.length === 1 && r.log.some(s => /ไม่สำเร็จ/.test(s) && /ไม่ได้หาย/.test(s)),
        r.log.join(' | ').slice(0, 160));
    }
    {
      const r = await pub(`const d=POSTATUS.data[${JSON.stringify(DAY)}];
        const big=[];for(let i=0;i<6000;i++)big.push('8'+String(1000000+i));
        d.all=big.join(',');`);
      t('⑪ เกินเพดานแถว ⇒ ไม่ส่ง และบอกในล็อก ⛔ ห้ามส่งไปครึ่ง ๆ',
        r.posted.length === 0 && r.log.some(s => /เกิน/.test(s)), r.log.join(' | ').slice(0, 140));
    }
    {
      /* ⚠️ ด่านสำคัญ: `ptnPublish` (หางของตัวอ่าน *ยอดขาย*) ต้อง **ไม่** ยิงเส้นโปร */
      const r = await pg.evaluate(`(()=>{
        (${setup.toString()})({C:${JSON.stringify(C)},DAY:${JSON.stringify(DAY)},OLD:${JSON.stringify(OLD)},FAR:${JSON.stringify(FAR)}});
        window.__posted=[];
        ptnPublish();
        return window.__posted.map(p=>String((p.b&&p.b.feed)||'stock'));
      })()`);
      t('⑪ ⛔ ptnPublish (หางไฟล์ยอดขาย) ไม่ยิงเส้นโปร — โปรมากับใบสั่งซื้อ ไม่ใช่ยอดขาย',
        r.indexOf('promo') < 0, JSON.stringify(r));
    }

    /* ───────── ⑫ 🔑 **hook ต้องอยู่ที่ตัวอ่านใบสั่งซื้อ** — ด่านที่สำคัญที่สุดของทั้งเส้น ─────────
       ถ้าไม่มี hook นี้ เส้นจะ "เปิดสวิตช์แล้วแต่ไม่มีข้อมูล" **ตลอดไป** ซึ่งเป็นกับดักที่ feed
       `stock` เจอมาแล้วจริง ๆ (ฝั่ง Choice ทักมาเองรอบที่ 9 — กฎข้อ 45)
       ⚠️ รอบแรกชุดทดสอบนี้ **ไม่ได้ตรวจ hook เลย** เพราะเรียก `ptnPromoPublish()` ตรง ๆ ทุกเคส
          ⇒ ถอด hook ออกแล้วยังผ่านหมด ⇒ อ่าน **ซอร์สของฟังก์ชันเอง** แบบเดียวกับที่
          `savesize.test.cjs` อ่านซอร์สของทุกตัวเขียนเพื่อหา `syncBig(` */
    {
      const src = await pg.evaluate(`(()=>({
        order: String(parseOrderForm),
        drop: String(parseDrop),
        push: String(prPush),
        pub: String(ptnPublish),
        done: String(upDone),
      }))()`);
      const hits = (s) => (String(s).match(/ptnPromoGo\(/g) || []).length;
      t('⑫ 🔑 parseOrderForm เรียก ptnPromoGo() **ทั้งสองกิ่ง** (ใบเปล่า + ใบสั่งของ)',
        hits(src.order) === 2, hits(src.order));
      t('⑫ และอยู่หลัง syncToServer() ⇒ งานเสริมไม่ขวางการบันทึก',
        /syncToServer\(\);[\s\S]{0,400}?ptnPromoGo\(/.test(src.order), '');
      t('⑫ ⛔ parseDrop ไม่เรียก — ใบ Drop ไม่ได้อ่านสีและไม่เขียน pm',
        hits(src.drop) === 0, hits(src.drop));
      t('⑫ prPush เรียกเมื่อไฟล์ BUM เข้ามาใหม่ ⇒ ช่องตัวทานถูกเติมโดยไม่ต้องอัพใบซ้ำ',
        hits(src.push) === 1 && /kind==="bum"/.test(src.push), hits(src.push));
      t('⑫ ⛔ ptnPublish / upDone ไม่เรียก — โปรไม่ได้มากับไฟล์ยอดขาย',
        hits(src.pub) === 0 && hits(src.done) === 0, hits(src.pub) + '/' + hits(src.done));
    }

    /* ───────── ⑬ 🔴 **ใบเขียนไว้แต่แปลไม่ออก** — สามสถานะ ห้ามยุบเป็นสอง ─────────
       ฝั่ง Choice จับได้ 14 ธ.ค. 69 จากการอ่านซอร์สของเราเอง: ตัวเขียนใช้ `poPromo` เป็นด่าน
       ⇒ ข้อความที่แปลไม่ออก **ไม่เคยถูกเก็บ** ⇒ `has_promo:false` + `terms_text:null` พร้อมกัน
       = ตาข่ายนิรภัยเงียบในกรณีเดียวที่มันถูกสร้างมาเพื่อกัน
       📏 วัดแล้ว `ORD_PROMO` รับ **8 แบบ** ที่ `poPromo` อ่านไม่ออก และ **สองแบบคือโปรแถมจริง** */
    {
      const d = await load();
      const R = byCode(d);
      t('⑬ 🔴 "Twin Pack" ล้วน ⇒ has_promo:false **แต่ terms_unreadable:true และมี terms_text**',
        !!R[C.twin] && R[C.twin].has_promo === false && R[C.twin].terms_unreadable === true &&
        /Twin Pack/.test(R[C.twin].terms_text || ''), JSON.stringify(R[C.twin]));
      t('⑬ 🏷 และ **ธงแพ็คคู่ต้องเป็น true** ทั้งที่ไม่มีโปร (อ่านจากข้อความดิบ ⛔ ไม่ใช่จาก p)',
        !!R[C.twin] && R[C.twin].promo_is_twin_pack === true,
        JSON.stringify(R[C.twin] && R[C.twin].promo_is_twin_pack));
      t('⑬ 🔴 "(6+1)" = โปรแถมจริงที่แปลไม่ออก ⇒ ต้องส่งข้อความดิบไปให้คู่ค้าอ่านเอง',
        !!R[C.bare] && R[C.bare].terms_unreadable === true &&
        /\(6\+1\)/.test(R[C.bare].terms_text || ''), JSON.stringify(R[C.bare]));
      t('⑬ รหัสที่ไม่มีโปรจริง ๆ ⇒ terms_unreadable:false ⇒ **สองสถานะนี้แยกจากกันได้**',
        !!R[C.none] && R[C.none].terms_unreadable === false && R[C.none].terms_text === null,
        JSON.stringify(R[C.none]));
      t('⑬ health นับรหัสที่แปลไม่ออกไว้ ⛔ ไม่เงียบ',
        d.health.terms_unreadable_rows === 3, d.health.terms_unreadable_rows);
      t('⑬ 🏷 `pmr` บนเรคอร์ดวัน ⇒ terms_kept:true = เลขข้างบนเชื่อถือได้',
        d.terms_kept === true, String(d.terms_kept));
      t('⑬ 🔑 นับแพ็คคู่ใน promo_kinds จากข้อความดิบด้วย ⛔ ไม่ใช่จาก p',
        d.kinds.twin_pack === 1, d.kinds.twin_pack);
      /* ⚠️ รอบที่อ่านด้วยกฎเก่า: `terms_unreadable_rows:0` **แปลว่าไม่รู้** ⛔ ไม่ใช่สะอาด */
      const old = await load('', false, true);
      t('⑬ ⚠️ รอบที่อ่านด้วยกฎเก่า ⇒ terms_kept:false = **ไม่รู้** ⛔ ไม่ใช่ "ใบสะอาดทั้งใบ"',
        old.terms_kept === false, String(old.terms_kept));
      /* 🟨 **สถานะที่ห้า** — ใบระบายสีเองว่าแถมในบิล แต่ไม่มีข้อความให้แปลเลย ⇒ ไม่เข้าแม้แต่
         `terms_unreadable` ⇒ ถ้าไม่นับไว้ แถวนี้จะอ่านว่า "ยูนิลีเวอร์ไม่ให้โปร" เงียบ ๆ
         ⚠️ `onF` เป็น **ตัวคุม**: มีแถบสี + ข้อความที่อ่านออก ⇒ ต้องไม่ถูกนับ ⇒ เลขจึงเป็น 1 ไม่ใช่ 2 */
      t('⑬ 🟨 ใบระบายสีว่าแถม แต่ไม่มีข้อความเลย ⇒ has_promo:false + terms_unreadable:false',
        !!R[C.band] && R[C.band].has_promo === false &&
        R[C.band].terms_unreadable === false && R[C.band].terms_text === null,
        JSON.stringify(R[C.band]));
      t('⑬ 🟨 และ health นับไว้ **1 รหัส** ⛔ ไม่เงียบ · ตัวคุม (แถบสี + อ่านออก) ไม่ถูกนับ',
        d.health.form_marked_unexplained_rows === 1, d.health.form_marked_unexplained_rows);
    }

    /* ───────── ⑭ 📅 ช่วงวันของโปร — ต้นช่วง และปีที่ยึดจาก **รอบ** ไม่ใช่นาฬิกา ───────── */
    {
      const d = await load();
      const R = byCode(d);
      t('⑭ 📅 ส่งต้นช่วงด้วย — `PM_RX.win` จับไว้ 4 กลุ่มอยู่แล้ว แต่เดิมทิ้งวันเริ่มไป',
        !!R[C.multi] && R[C.multi].promo_window_start === '2026-11-25' &&
        R[C.multi].promo_window_end === '2026-12-24',
        JSON.stringify([R[C.multi] && R[C.multi].promo_window_start,
          R[C.multi] && R[C.multi].promo_window_end]));
      t('⑭ 📅 ช่วงที่คร่อมปี `(25ธค-24มค)` ⇒ ปลายช่วงข้ามไปปีถัดไป ⛔ ไม่กลับหัว',
        !!R[C.winOnly] && R[C.winOnly].promo_window_start === '2026-12-25' &&
        R[C.winOnly].promo_window_end === '2027-01-24',
        JSON.stringify([R[C.winOnly] && R[C.winOnly].promo_window_start,
          R[C.winOnly] && R[C.winOnly].promo_window_end]));
      t('⑭ 📅 และช่วงวันอยู่บนแถวที่ **ไม่มีโปร** ได้ ถ้าใบเขียนไว้',
        !!R[C.winOnly] && R[C.winOnly].has_promo === false, '');
      /* 🔴 ด่านของปี: เรียก `pmFlags` ตรง ๆ ด้วยหมุดสองแบบ — ยึดรอบเก่า vs ยึดวันนี้
         📏 วัดแล้ว ยึดนาฬิกาเพี้ยนปี **4 จาก 12 เดือน** ตอนเผยแพร่รอบเก่าซ้ำ */
      const yr = await pg.evaluate(`(()=>({
        byRound: pmFlags('ของเก่า (25กพ-24มีค)','2026-02-25').wEnd,
        byClock: pmFlags('ของเก่า (25กพ-24มีค)').wEnd,
      }))()`);
      t('⑭ 🔴 ยึดปีจาก **รอบ** ⇒ รอบ ก.พ. 69 ได้ปลายช่วง 2026 ⛔ ไม่ใช่ปีของนาฬิกา',
        yr.byRound === '2026-03-24' && yr.byClock !== yr.byRound,
        yr.byRound + ' (นาฬิกา=' + yr.byClock + ')');
      /* 🔴 และต้องขับผ่าน **ทางเดินจริง** ด้วย ไม่ใช่เรียก pmFlags ตรง ๆ อย่างเดียว */
      const far = byCode(await load('', false, false, FAR));
      t('⑭ 🔴 ขอรอบไกล (ก.พ. 69) ⇒ ช่วงวันได้ปีของรอบนั้น ⛔ ไม่ใช่ปีที่ใกล้วันนี้',
        !!far[C.onF] && far[C.onF].promo_window_start === '2026-02-25' &&
        far[C.onF].promo_window_end === '2026-03-24',
        JSON.stringify([far[C.onF] && far[C.onF].promo_window_start,
          far[C.onF] && far[C.onF].promo_window_end]));
      /* ⛔ ช่วงกลับหัว ⇒ null ทั้งคู่ · กฎขยับปีที่คู่ค้าเสนอถูกตัดออกเพราะวัดแล้วให้ช่วง 336 วัน */
      const rv = await pg.evaluate(`(()=>{const f=pmFlags('x (24ธค-25พย)','2026-12-08');
        return {s:f.wStart,e:f.wEnd};})()`);
      t('⑭ ⛔ ใบเขียนช่วงกลับหัว ⇒ **null ทั้งคู่** ⛔ ไม่เดาด้วยการขยับปี (ได้ช่วง 336 วัน)',
        rv.s === null && rv.e === null, JSON.stringify(rv));
    }

    /* ───────── ⑮ 🔑 **ตัวเขียนต้องเก็บข้อความที่แปลไม่ออกไว้** — ไม่มีเคสขับ ก็ไม่มีด่าน ─────────
       ⚠️ อ่าน **ซอร์สของ `parseOrderForm` เอง** แบบเดียวกับที่ `savesize.test.cjs` อ่านทุกตัวเขียน
          เพื่อหา `syncBig(` — เพราะชุดทดสอบนี้เรียก `ptnPromoRows` ตรง ๆ จึงไม่ได้ขับตัวเขียนเลย */
    {
      const src = await pg.evaluate(`(()=>({
        order: String(parseOrderForm),
        flags: String(pmFlags),
        promo: String(poPromo),
      }))()`);
      t('⑮ 🔑 ตัวเขียนเก็บข้อความที่แปลไม่ออกไว้ที่ `pmu` ⛔ ไม่ใช่ `pm`',
        /fl\.pmu\s*=\s*ptx/.test(src.order) && /fl\.pm\s*=\s*ptx/.test(src.order),
        '');
      t('⑮ และด่านของมันคือ `ORD_PROMO` — ตัวตัดชื่อสินค้าในไฟล์เดียวกัน (one rulebook)',
        /ORD_PROMO\.test\(ptx\)/.test(src.order), '');
      t('⑮ 🏷 เขียนหมุด `pmr` ลงเรคอร์ดวัน ⇒ รอบเก่าอ่านว่า "ไม่รู้" ได้',
        /pmr:\s*1/.test(src.order), '');
      t('⑮ 🏷 รายงานคำที่แปลไม่ออกในล็อกการอัพไฟล์ ⇒ **การอัพใบจริงคือการวัด**',
        /pmUnk\[ptx\]/.test(src.order) && /Object\.keys\(pmUnk\)/.test(src.order) &&
        /แปลไม่ออก/.test(src.order), '');
      /* 🟨 ด่านของสถานะที่ห้าฝั่งตัวเขียน — เก็บรหัสไว้ **และ** รายงานในล็อก
         ⚠️ ล็อกต้องบอก **ผลที่ตามมาฝั่งคู่ค้า** ไม่ใช่แค่ "อ่านไม่ออก" (คำเตือนที่ไม่บอกผล
            คือคำเตือนที่ไม่มีใครทำอะไรต่อ) ⇒ เช็กว่าพูดถึง "ใบบอกเองว่ามี" ด้วย */
      t('⑮ 🟨 ตัวเขียนเก็บรหัสที่ใบระบายสีแต่แปลเงื่อนไขไม่ออก และรายงานในล็อก',
        /pmBand\.push\(code\)/.test(src.order) && /pmBand\.length/.test(src.order) &&
        /อ่านเงื่อนไขโปรของแถวพวกนี้ไม่ออก/.test(src.order), '');
      t('⑮ 🔑 `pmFlags` เป็น **ที่เดียว** ที่อ่าน regex แพ็คคู่/ช่วงวัน และ `poPromo` เรียกมัน',
        /PM_RX\.twin/.test(src.flags) && /PM_RX\.win/.test(src.flags) &&
        /pmFlags\(/.test(src.promo) && !/PM_RX\.twin/.test(src.promo), '');
    }
  } catch (e) {
    t('⚠️ ชุดทดสอบหยุดกลางทาง: ' + String((e && e.message) || e), false, '');
  }

  t('ไม่มี JS error ระหว่างทดสอบ', errs.length === 0, errs.join(' | ').slice(0, 300));
  await b.close();
  let p = 0, f = 0;
  A.forEach(([ok, n, x]) => { if (ok) { p++; console.log('  ✓ ' + n); } else { f++; console.log('  ✗ ' + n + (x ? '  → ' + x : '')); } });
  console.log('\n' + (f === 0 ? 'ALL PASS (' + p + ' checks)' : f + ' FAILED of ' + (p + f)));
  process.exit(f === 0 ? 0 : 1);
})();
