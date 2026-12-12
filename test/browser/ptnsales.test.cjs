/* 💰 feed `sales` **ของบีดี** — ตัวสร้าง payload ในเบราว์เซอร์ (`ptnSalesStage`/`ptnSalesPublish`)
   เจ้าของสั่ง 12 ธ.ค. 69: *"ไฟล์สต็อค เริ่มขั้น sales"*

   ⚠️ ชื่อเส้นต้องระบุฝั่งทุกครั้ง (กฎข้อ 16 ใน PLAN.md): นี่คือ **sell-in ของบีดี** — ยอดที่บีดี
      ออกบิลขายให้ร้านของ H&C ⛔ ไม่ใช่ sell-out ของ Choice (ยอดที่ร้านเขาขายต่อ)

   ทำไม payload สร้างที่เบราว์เซอร์: รายละเอียด "วัน × ร้าน × รหัสสินค้า" **มีอยู่แค่ในไฟล์ที่
   กำลังอ่าน** — `STOREDAILY.data` เก็บรายร้านแต่ไม่มีรหัสสินค้า และ `PROMO.sales` กรองเหลือ
   แค่รหัสที่อยู่ในโปร ⇒ ต้องเก็บตอนอ่านไฟล์ แล้วส่งให้ `api/ptnpub.js` **กรองด้วย HC_OUTLETS
   ที่เซิร์ฟเวอร์** (ค่า env ไม่ลงมาในเบราว์เซอร์ และไคลเอนต์ที่ถูกแก้ไขเผยแพร่ยอดร้านอื่นไม่ได้)
   ⇒ ไฟล์นี้ตรวจ **ตัวสร้าง** ส่วน `test/partner.test.mjs` §⑫ §⑬ ตรวจสองประตูฝั่งเซิร์ฟเวอร์

   สิ่งที่ต้องพิสูจน์:
     • จำนวนใช้ช่อง **(Pcs) ช่องเดียว** ⛔ ห้ามบวกกับ (CS) — วัดแล้ว (CS)×PackSize = (Pcs)
       เป๊ะ 12,322/12,322 แถว ⇒ บวกกัน = นับซ้ำสองเท่า (tools/distrib/README §④)
     • ของแถมอยู่ **คนละช่อง** และไม่มีมูลค่า ⇒ แยกช่อง ⛔ ไม่บวกเข้ากับจำนวนขายหรือยอดเงิน
     • ไฟล์ไม่มีช่องของแถม ⇒ `gift_known:false` ⇒ เซิร์ฟเวอร์เก็บเป็น null ⛔ ไม่ใช่ 0
     • ส่ง `days` = วันที่ไฟล์ครอบ ⇒ วันที่ H&C ไม่ได้ซื้อ อ่านว่า "0 จริง" ⛔ ไม่ใช่ "ไม่มีข้อมูล"
     • ขนาดบรรจุ: มาสเตอร์ → (Pcs)÷(CS) ของไฟล์เอง → ไม่รู้ (null) ⛔ ไม่เดา 1 · มี `pack_size_src`
     • ไฟล์ไม่มีคอลัมน์ (Product Code) ⇒ ไม่ส่งอะไรเลย **และบอกในล็อก** ⛔ ไม่เงียบ
     • ⛔ ไม่มีสายเซลล์/ชื่อพนักงาน/ยอดรายสายหลุดไปใน payload
     • `ptnSalesPublish` แอดมินเท่านั้น · ส่งไม่สำเร็จต้อง **รายงานในล็อก** · ล้างคิวเมื่อ ok เท่านั้น
     • `ptnPublish()` ต้องส่ง **ทั้งสองเส้น** — เครื่องที่ยังไม่มีไฟล์สต็อกก็ต้องส่งยอดขายได้
   ⛔ รหัส/ชื่อสินค้า/รหัสร้านในเทสต์สมมติขึ้นเองทั้งหมด — รีโปเป็นสาธารณะ
   ต้องติดตั้งก่อน:  npm i --no-save playwright-core
   รัน:  node test/browser/ptnsales.test.cjs   ต้องขึ้น ALL PASS */
const fs = require('fs'); const path = require('path');
const { chromium } = require('playwright-core');
const ROOT = path.resolve(__dirname, '..', '..');
const PAGE = path.join(ROOT, 'public', 'index.html');
const BROWSER = require('./_chrome.cjs').chromePath();
/* ⚠️ ต้องเปิดผ่าน origin จริง ไม่ใช่ setContent — ไม่งั้น localStorage ถูกปิดแล้วโค้ดที่อ่าน
   preference ของเครื่องจะโยน SecurityError (บทเรียนเดียวกับ sreq/cstock/ptnstock) */
const ORIGIN = 'https://bd-ptnsales.test/';

/* รหัสสมมติ */
const C = {
  a: '99990001',   /* ขนาดบรรจุมาจากมาสเตอร์                          */
  b: '99990002',   /* มาสเตอร์ไม่รู้ แต่หาจาก (Pcs)÷(CS) ของไฟล์ได้     */
  c: '99990003',   /* ไม่รู้ทั้งสองทาง ⇒ pack_size null ⛔ ไม่เดา 1    */
  g: '99990004',   /* แถวของแถมล้วน — ขาย 0 · NIV 0 ⛔ ต้องไม่หายไป   */
  r: '99990005',   /* 🔻 ใบคืนของล้วน — ไม่มีแถวขายคู่กันเลย           */
  u: '99990006',   /* ประเภทเอกสารที่ยังไม่รู้จัก ⇒ นับเป็นยอดขาย+รายงาน */
};
const SH = { x: '7000001', y: '7000002' };   /* รหัสร้านสมมติ */

/* หัวตารางไฟล์ยอดขาย dcode — ชื่อจริงลงท้ายด้วย (label) ตามที่ `dsColOf` หา */
const H_FULL = ['รหัสสาย (PJP Code)', 'วันที่ (Invoice Date)', 'รหัสร้าน (Outlet Code)',
  'ชื่อร้าน (Outlet Name)', 'ลัง (Sale Quantity in Aggr(CS))', 'ชิ้น (Sale Quantity in Aggr(Pcs))',
  'ยอดเงิน (NIV)', 'รหัสสินค้า (Product Code)', 'แถมลัง (Free Quantity in Aggr.CS)',
  'แถมชิ้น (Free Quantity in Aggr.PC)',
  /* 🔻 ต่อท้ายไว้ ⛔ ห้ามแทรกกลาง — ดัชนีของแถวในไฟล์นี้อ้างตำแหน่งอยู่ */
  'ประเภทเอกสาร (Document Type)'];
/* r = [pjp, date, shop, shopName, cs, pcs, niv, code, freeCs, freePc, docType] */
const ROWS = (c) => [
  /* 1 ธ.ค. — ร้าน x ซื้อ a 2 ลัง (ลังละ 12 = 24 ชิ้น) · ไฟล์ลง (CS) 2 และ (Pcs) 24 ทั้งคู่ */
  ['209611', '01/12/2026', SH.x, 'ร้านทดสอบ หนึ่ง', 2, 24, 1200, c.a, 0, 0, 'Sales'],
  ['209611', '01/12/2026', SH.y, 'ร้านทดสอบ สอง', 1, 12, 600, c.a, 0, 2, 'Sales'],
  ['209611', '01/12/2026', SH.x, 'ร้านทดสอบ หนึ่ง', 1, 6, 300, c.b, 0, 0, 'Sales'],
  /* แถวของแถมล้วน — ขาย 0 · NIV 0 (วัดจากไฟล์จริง 713 แถว) ⛔ ต้องไม่ถูกตัดทิ้ง */
  ['209611', '01/12/2026', SH.x, 'ร้านทดสอบ หนึ่ง', 0, 0, 0, c.g, 0, 5, 'Sales'],
  /* แถวที่ไม่มีอะไรเลย — ตัดได้ (ไม่ให้ข้อมูลอะไร ลดขนาด payload) */
  ['209611', '01/12/2026', SH.y, 'ร้านทดสอบ สอง', 0, 0, 0, c.c, 0, 0, 'Sales'],
  /* 2 ธ.ค. — มีบิล แต่เป็นรหัสที่ไม่รู้ขนาดบรรจุ */
  ['209611', '02/12/2026', SH.y, 'ร้านทดสอบ สอง', 0, 7, 70, c.c, 0, 0, 'Sales'],
  /* 🔻 2 ธ.ค. — ใบคืนของ **ล้วน** ไม่มีแถวขายของรหัสนี้เลย (90 จาก 91 แถวในไฟล์จริง)
     ทุกช่องติดลบตามที่ไฟล์จริงลงมา รวมช่องของแถมด้วย */
  ['209611', '02/12/2026', SH.y, 'ร้านทดสอบ สอง', -0.5, -6, -53.84, c.r, 0, -2, 'Fresh Sales Return'],
  /* 🔻 2 ธ.ค. — ใบคืนของของรหัสที่ **ขายในวันเดียวกันร้านเดียวกัน** (1 จาก 91 แถว)
     ⇒ ด่านสำคัญ: ต้องไม่ถูกหักออกจาก 7 ชิ้น / 70 บาท ข้างบน */
  ['209611', '02/12/2026', SH.y, 'ร้านทดสอบ สอง', 0, -1, -10, c.c, 0, 0, 'Fresh Sales Return'],
  /* ⚠️ 2 ธ.ค. — ประเภทเอกสารที่ยังไม่รู้จัก ⇒ นับเป็นยอดขายไว้ก่อน **และรายงาน** */
  ['209611', '02/12/2026', SH.y, 'ร้านทดสอบ สอง', 0, 3, 30, c.u, 0, 0, 'Something New'],
];

function setup(a) {
  const C = a.C;
  DATA.lines = {}; DATA.focus_order = []; DATA.daily = {}; DATA.monthly = {}; DATA.targets = {};
  STORE = { months: [], stores: [] }; KPI = {}; ANALYTICS = { months: [], lines: {}, data: {} };
  MINSTOCK = { man: {} }; PLAN = { items: {}, done: {}, del: {} };
  PROMO = { items: {}, res: {}, del: {} }; REQUESTS = { data: {} }; PRICE = {};
  PJP = { out: {}, plan: {}, done: {}, cfg: {} };
  ORDERS = { dates: [], names: {}, cat: {}, catN: {}, data: {} };
  POSTATUS = { dates: [], data: {} };
  STOCKD = { date: '', src: '', names: {}, rows: [] };
  ISL = { rows: {}, up: 0 };
  STOREDAILY = { data: {}, ord: {} };
  /* ขนาดบรรจุมาจากมาสเตอร์เฉพาะ a — b ให้ไฟล์บอกเอง · c ไม่มีทางรู้ */
  MASTER = { items: {}, det: { [C.a]: { ps: 12 } } };
  if (typeof stkIdx === 'function' && stkIdx.cache) stkIdx.cache = null;
  window.__log = [];
  window.ulog = (s) => { window.__log.push(String(s)); };
}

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
      window.__posted=[];window.__ok=true;
      window.bdPost=(u,b)=>{window.__posted.push({u:u,b:JSON.parse(JSON.stringify(b))});
        return Promise.resolve({ok:window.__ok,status:window.__ok?200:500,
          json:()=>Promise.resolve(window.__ok?{ok:true,n:3,days:2,shops:2}:{error:"boom"})});};
      window.fetch=()=>Promise.resolve({ok:true,json:()=>Promise.resolve({})});
      S.user={id:'admin2',role:'manager',name:'แอดมิน 2'};
    `);
    const SET = `(${setup.toString()})({C:${JSON.stringify(C)}});`;
    /* อ่านไฟล์ (array of arrays) ผ่าน parseDailyDcode ตรง ๆ — ไม่ต้องมีไฟล์ xlsx */
    const read = (hdr, rows, extra) => pg.evaluate(`(async()=>{
      ${SET}
      ${extra || ''}
      window.__posted=[];
      const H=${JSON.stringify(hdr)};
      const R=[H].concat(${JSON.stringify(rows)});
      parseDailyDcode('Sales_01-02122026.xlsx',R,0,H);
      await new Promise(r=>setTimeout(r,60));
      return {stage:(typeof PTNSAL==='undefined')?null:PTNSAL,
        posted:window.__posted.filter(p=>p.u==='/api/ptnpub'),
        log:window.__log.join(' | '),
        daily:JSON.parse(JSON.stringify(DATA.daily))};
    })()`);

    /* ───────── ① จำนวนใช้ช่อง (Pcs) ช่องเดียว ⛔ ห้ามบวกกับ (CS) ───────── */
    const r1 = await read(H_FULL, ROWS(C));
    const sent = (r1.posted.filter(p => p.b && p.b.feed === 'sales')[0] || {}).b || null;
    t('① ส่งก้อน feed:"sales" ไปที่ /api/ptnpub', !!sent && sent.feed === 'sales',
      JSON.stringify(r1.posted.map(p => p.b && p.b.feed)));
    const rows = (sent && sent.rows) || [];
    const pick = (d, s, c) => rows.filter(x => x[0] === d && x[1] === s && x[2] === c)[0] || [];
    t('① (CS) 2 + (Pcs) 24 ⇒ ส่ง 24 ชิ้น ⛔ ไม่ใช่ 26 และไม่ใช่ 48 (บวกกัน = นับซ้ำสองเท่า)',
      pick('2026-12-01', SH.x, C.a)[3] === 24, JSON.stringify(pick('2026-12-01', SH.x, C.a)));
    t('① คีย์เป็น (วัน · ร้าน · รหัสสินค้า) — ร้านสองร้านของรหัสเดียวกันไม่รวมกันในเบราว์เซอร์',
      pick('2026-12-01', SH.y, C.a)[3] === 12, JSON.stringify(pick('2026-12-01', SH.y, C.a)));
    t('① ยอดเงินคือ NIV ที่ไฟล์ลงมา ⛔ ไม่คำนวณเอง (กฎ NTT)',
      pick('2026-12-01', SH.x, C.a)[5] === 1200, JSON.stringify(pick('2026-12-01', SH.x, C.a)));

    /* ───────── ② ของแถมแยกช่อง และแถวของแถมล้วนต้องไม่หาย ───────── */
    t('② ของแถมอยู่ช่องของตัวเอง ⛔ ไม่บวกเข้ากับจำนวนขาย',
      pick('2026-12-01', SH.y, C.a)[4] === 2 && pick('2026-12-01', SH.y, C.a)[3] === 12,
      JSON.stringify(pick('2026-12-01', SH.y, C.a)));
    t('② แถวของแถมล้วน (ขาย 0 · NIV 0) **ต้องไม่ถูกตัดทิ้ง** — วัดจากไฟล์จริง 713 แถว',
      pick('2026-12-01', SH.x, C.g)[4] === 5 && pick('2026-12-01', SH.x, C.g)[3] === 0,
      JSON.stringify(pick('2026-12-01', SH.x, C.g)));
    t('② แถวที่ว่างทั้งหมด (ขาย 0 · แถม 0 · เงิน 0) ตัดได้ — ไม่ให้ข้อมูลอะไร',
      pick('2026-12-01', SH.y, C.c).length === 0, JSON.stringify(rows.length));
    t('② ไฟล์มีช่องของแถม ⇒ gift_known true', sent && sent.gift_known === true,
      sent && String(sent.gift_known));

    /* ───────── ③ ส่งรายการวันที่ไฟล์ครอบ — "0 จริง" ต่างจาก "ไม่มีข้อมูล" ───────── */
    t('③ ส่ง days = วันที่ไฟล์ครอบทุกวัน (กฎข้อ 23 ที่บีดีขอจากฝั่ง Choice เอง)',
      sent && (sent.days || []).join(',') === '2026-12-01,2026-12-02',
      sent && JSON.stringify(sent.days));

    /* ───────── ④ ขนาดบรรจุ: มาสเตอร์ → ไฟล์เอง → ไม่รู้ ───────── */
    const prod = (sent && sent.prod) || {};
    t('④ มาสเตอร์รู้ ⇒ ใช้มาสเตอร์ และบอกที่มาว่า master',
      (prod[C.a] || [])[1] === 12 && (prod[C.a] || [])[2] === 'master', JSON.stringify(prod[C.a]));
    t('④ มาสเตอร์ไม่รู้ ⇒ อ่านจาก (Pcs)÷(CS) ของไฟล์เอง (6÷1 = 6) และบอกที่มาว่า file',
      (prod[C.b] || [])[1] === 6 && (prod[C.b] || [])[2] === 'file', JSON.stringify(prod[C.b]));
    t('④ ไม่รู้ทั้งสองทาง ⇒ null ⛔ ไม่เดาเป็น 1 (จำนวนชิ้นยังถูกเสมอ ขาดแต่ตัวหาร)',
      (prod[C.c] || [])[1] === null && (prod[C.c] || [])[2] === null, JSON.stringify(prod[C.c]));
    t('④ และบอกในล็อกว่ายังไม่รู้ขนาดบรรจุกี่รหัส ⛔ ไม่เงียบ',
      /ขนาดบรรจุ/.test(r1.log) && /ยังไม่รู้/.test(r1.log), r1.log.slice(0, 160));

    /* ───────── ⑤ ⛔ ไม่มีข้อมูลสายเซลล์/พนักงาน/ยอดรายสายหลุดไปใน payload ───────── */
    const js = JSON.stringify(sent || {});
    t('⑤ ⛔ ไม่มีรหัสสาย (209611 / CT11) อยู่ใน payload เลย',
      js.indexOf('209611') < 0 && js.indexOf('CT11') < 0, js.slice(0, 160));
    t('⑤ ⛔ ไม่มีชื่อร้านอยู่ใน payload (ส่งแต่รหัสร้าน ซึ่งเซิร์ฟเวอร์จะกรองแล้วทิ้ง)',
      js.indexOf('ร้านทดสอบ') < 0, js.slice(0, 160));
    t('⑤ ยอดขายในเว็บยังถูกต้องครบ (ตัวสร้าง payload ไม่ไปแตะยอดของระบบ)',
      r1.daily['2026-12-01'] && Math.round(r1.daily['2026-12-01']['209611']) === 2100,
      JSON.stringify(r1.daily));

    /* ───────── ⑥ ไฟล์ไม่มีช่องของแถม ⇒ ไม่รู้ ⛔ ไม่ใช่ 0 ───────── */
    {
      const H = H_FULL.filter(h => h.indexOf('Free Quantity') < 0);
      const R = ROWS(C).map(r => r.slice(0, 8));
      const r = await read(H, R);
      const s = (r.posted.filter(p => p.b && p.b.feed === 'sales')[0] || {}).b || {};
      t('⑥ ไฟล์ไม่มีช่องของแถม ⇒ gift_known false (เซิร์ฟเวอร์จะเก็บเป็น null ⛔ ไม่ใช่ 0)',
        s.gift_known === false, String(s.gift_known));
      t('⑥ และบอกในล็อกว่าของแถมจะเป็น "ไม่รู้" ไม่ใช่ 0',
        /ของแถม/.test(r.log) && /ไม่ใช่ 0/.test(r.log), r.log.slice(0, 200));
    }

    /* ───────── ⑦ ไฟล์ไม่มีคอลัมน์รหัสสินค้า ⇒ ไม่ส่งอะไร **และบอก** ───────── */
    {
      const H = H_FULL.filter(h => h.indexOf('Product Code') < 0 && h.indexOf('Free Quantity') < 0);
      const R = ROWS(C).map(r => r.slice(0, 7));
      const r = await read(H, R);
      t('⑦ ไม่มี (Product Code) ⇒ ไม่ส่งก้อน sales เลย',
        r.posted.filter(p => p.b && p.b.feed === 'sales').length === 0 && r.stage === null,
        JSON.stringify(r.posted.map(p => p.b && p.b.feed)));
      t('⑦ และ **บอกในล็อก** ว่าทำไมยังส่งไม่ได้ ⛔ ไม่เงียบ · พร้อมบอกว่ายอดในเว็บครบปกติ',
        /Product Code/.test(r.log) && /ครบปกติ/.test(r.log), r.log.slice(0, 220));
    }

    /* ───────── ⑧ ptnSalesPublish — แอดมินเท่านั้น · รายงานผล · ล้างคิวเมื่อ ok ───────── */
    {
      const o = await pg.evaluate(`(async()=>{
        ${SET}
        const H=${JSON.stringify(H_FULL)};
        const R=[H].concat(${JSON.stringify(ROWS(C))});
        const out={};
        /* เซลล์/ซุป — ไม่ส่งอะไรเลย */
        S.user={id:'209611',role:'sales',name:'CT11'};window.__posted=[];
        parseDailyDcode('x.xlsx',R,0,H);await new Promise(r=>setTimeout(r,60));
        out.salesN=window.__posted.filter(p=>p.u==='/api/ptnpub').length;
        out.stagedForSales=(PTNSAL!==null);
        S.user={id:'sup',role:'sup',name:'ซุป'};window.__posted=[];
        parseDailyDcode('x.xlsx',R,0,H);await new Promise(r=>setTimeout(r,60));
        out.supN=window.__posted.filter(p=>p.u==='/api/ptnpub').length;
        /* แอดมิน + เซิร์ฟเวอร์ตอบ ok ⇒ ล้างคิว และรายงานในล็อก */
        S.user={id:'admin2',role:'manager',name:'แอดมิน 2'};window.__ok=true;window.__posted=[];
        parseDailyDcode('x.xlsx',R,0,H);await new Promise(r=>setTimeout(r,80));
        out.okN=window.__posted.filter(p=>p.u==='/api/ptnpub').length;
        out.clearedOnOk=(PTNSAL===null);out.okLog=window.__log.join(' | ');
        /* เซิร์ฟเวอร์ตอบ error ⇒ **ต้องรายงาน** และไม่ล้างคิว */
        window.__ok=false;window.__log=[];window.__posted=[];
        parseDailyDcode('x.xlsx',R,0,H);await new Promise(r=>setTimeout(r,80));
        out.failLog=window.__log.join(' | ');out.keptOnFail=(PTNSAL!==null);
        window.__ok=true;
        return out;
      })()`);
      t('⑧ บัญชีเซลล์ไม่ส่งอะไรเลย', o.salesN === 0, o.salesN);
      t('⑧ บัญชีซุปไม่ส่งอะไรเลย (ไม่ใช่ role manager)', o.supN === 0, o.supN);
      t('⑧ แอดมิน (role manager) ส่งได้ — ไม่ใช่เจ้าของคนเดียว (กฎ 🧑)', o.okN === 1, o.okN);
      t('⑧ เซิร์ฟเวอร์รับแล้ว ⇒ รายงานในล็อกว่าส่งให้คู่ค้าแล้ว และล้างคิว',
        o.clearedOnOk === true && /ส่งยอดรายสินค้า/.test(o.okLog || ''), (o.okLog || '').slice(-180));
      t('⑧ ⚠️ ส่งไม่สำเร็จ ⇒ **รายงานในล็อก** ⛔ ไม่เงียบ (กฎ a failed save must never be silent)',
        /ส่งยอดให้คู่ค้าไม่สำเร็จ/.test(o.failLog || ''), (o.failLog || '').slice(-180));
      t('⑧ และบอกว่ายอดในเว็บไม่ได้หาย + อัพซ้ำได้',
        /ไม่ได้หาย/.test(o.failLog || '') && /อัพไฟล์นี้ซ้ำ/.test(o.failLog || ''),
        (o.failLog || '').slice(-180));
      t('⑧ ส่งไม่สำเร็จ ⇒ **ไม่ล้างคิว** (อัพซ้ำได้ และคิวยังอยู่)', o.keptOnFail === true,
        String(o.keptOnFail));
    }

    /* ───────── ⑨ ptnPublish ต้องส่งทั้งสองเส้น — เครื่องที่ไม่มีไฟล์สต็อกก็ต้องส่งยอดขาย ───────── */
    {
      const o = await pg.evaluate(`(async()=>{
        ${SET}
        S.user={id:'admin2',role:'manager',name:'แอดมิน 2'};
        /* ⚠️ เคสนี้คือบั๊กที่เจอตอนเขียน: return ของเส้นสต็อกอยู่ในฟังก์ชันเดียวกัน
           เครื่องที่ยังไม่มีไฟล์สต็อก (STOCKD.rows ว่าง) จะไม่เคยส่งยอดขายเลยแบบเงียบ ๆ */
        PTNSAL={feed:'sales',file:'x',days:['2026-12-01'],gift_known:true,
          rows:[['2026-12-01','7000001','99990001',1,0,1]],prod:{'99990001':['ก',12,'master']}};
        window.__posted=[];STOCKD={date:'',src:'',names:{},rows:[]};
        ptnPublish();await new Promise(r=>setTimeout(r,60));
        return {feeds:window.__posted.filter(p=>p.u==='/api/ptnpub').map(p=>p.b.feed||'stock')};
      })()`);
      t('⑨ ยังไม่มีไฟล์สต็อกเลย แต่ยังส่งยอดขายได้ (สองเส้นห้ามคั่นกัน)',
        (o.feeds || []).join(',') === 'sales', JSON.stringify(o.feeds));
    }

    /* ───────── ⑩ เพดานแถว — เกินแล้ว **ไม่ส่งและบอก** ⛔ ไม่ส่งไปครึ่ง ๆ ───────── */
    {
      const o = await pg.evaluate(`(async()=>{
        ${SET}
        S.user={id:'admin2',role:'manager',name:'แอดมิน 2'};
        const big={};const n=PTNSAL_MAX+5;
        for(let i=0;i<n;i++)big['2026-12-01\\u0001S'+i+'\\u0001C'+i]={p:1,g:0,v:1,c:0};
        window.__log=[];window.__posted=[];
        ptnSalesStage('big.xlsx',['2026-12-01'],big,{},true,true,true);
        const staged=(PTNSAL!==null);
        ptnSalesPublish();await new Promise(r=>setTimeout(r,60));
        return {staged:staged,n:window.__posted.length,log:window.__log.join(' | ')};
      })()`);
      t('⑩ แถวเกิน PTNSAL_MAX ⇒ ไม่ส่งเลย ⛔ ไม่ส่งไปครึ่ง ๆ (ลิสต์ที่ขาดอ่านว่า "ขายให้เท่านี้")',
        o.staged === false && o.n === 0, o.staged + '/' + o.n);
      t('⑩ และบอกในล็อกให้แบ่งไฟล์เป็นช่วงสั้นลง · ยอดในเว็บครบปกติ',
        /เกิน/.test(o.log) && /ครบปกติ/.test(o.log), (o.log || '').slice(0, 200));
    }

    /* ───────── ⑪ PTNSAL เป็นตัวแปรของหน้านี้ ⛔ ไม่เคยเข้า state ที่ sync ───────── */
    {
      const o = await pg.evaluate(`(()=>{
        const inSync=(typeof SYNCKEYS!=='undefined')?SYNCKEYS.indexOf('PTNSAL')>=0:null;
        const src=(typeof _doSync==='function')?String(_doSync):'';
        return {inSync:inSync,inDoSync:src.indexOf('PTNSAL')>=0};
      })()`);
      t('⑪ ⛔ PTNSAL ไม่อยู่ในรายการที่ส่งขึ้น state (ไม่เคยแตะ bd-data-*)',
        o.inSync !== true && o.inDoSync === false, JSON.stringify(o));
    }

    /* ───────── ⑫ 🔻 ใบคืนของเป็นกองที่สาม ⛔ ห้ามรวมกับยอดขาย และ ⛔ ห้ามทิ้ง ─────────
       เจอตอนวัดไฟล์ยอดขายจริงใบแรก 12 ธ.ค. 69: ตัวอ่านบวกทุกแถวโดยไม่ดูประเภทเอกสาร
       ⇒ ใบคืนของ 91 แถว (−531 ชิ้น / −22,135.39 บาท) ถูกหักเข้ายอดเงียบ ๆ ทั้งที่
       `SALES_BASIS` ประกาศกับคู่ค้าว่า `returns_deducted:false` */
    {
      const rr = pick('2026-12-02', SH.y, C.r);
      t('⑫ 🔻 แถวใบคืนของล้วน **ต้องไม่ถูกตัดทิ้ง** (90 จาก 91 แถวในไฟล์จริงเป็นแบบนี้)',
        rr.length > 0, JSON.stringify(rows.filter(x => x[0] === '2026-12-02')));
      t('⑫ 🔻 ใบคืนของอยู่สองช่องท้าย และยอดขาย/แถม/เงิน ของแถวนั้นเป็น 0',
        rr[3] === 0 && rr[4] === 0 && rr[5] === 0 && rr[6] === -6 && rr[7] === -53.84,
        JSON.stringify(rr));
      const cc = pick('2026-12-02', SH.y, C.c);
      t('⑫ 🔻 รหัสที่ขายและคืนในวันเดียวกัน ⇒ **ยอดขายไม่ถูกหัก** (7 ชิ้น / 70 บาท คงเดิม)',
        cc[3] === 7 && cc[5] === 70, JSON.stringify(cc));
      t('⑫ 🔻 และยอดคืนของรหัสนั้นอยู่ช่องของตัวเอง (−1 ชิ้น / −10 บาท)',
        cc[6] === -1 && cc[7] === -10, JSON.stringify(cc));
      t('⑫ 🔻 ของแถมในแถวใบคืนของ **ไม่ไปปนกับของแถมที่แจกจริง** (ช่องแถมของแถวนั้นเป็น 0)',
        rr[4] === 0, JSON.stringify(rr));
      t('⑫ 🔻 ส่งธง ret_split มาด้วย ⇒ เซิร์ฟเวอร์รู้ว่าก้อนนี้แยกใบคืนของแล้ว',
        sent && sent.ret_split === true, sent && String(sent.ret_split));
      t('⑫ 🔻 และรายงานจำนวนแถวใบคืนของในล็อก ⛔ ไม่เงียบ',
        /ใบคืนของ/.test(r1.log) && /ไม่หักออกจากยอดขาย/.test(r1.log), r1.log.slice(0, 300));
      /* ⚠️ ประเภทเอกสารที่ไม่รู้จัก — กฎ poClosedKind: ไม่เดา นับไว้ รายงาน */
      const uu = pick('2026-12-02', SH.y, C.u);
      t('⑫ ⚠️ ประเภทเอกสารที่ไม่รู้จัก ⇒ **นับเป็นยอดขายไว้ก่อน** ⛔ ไม่เดาว่าเป็นใบคืนของ',
        uu[3] === 3 && uu[5] === 30 && uu[6] === 0, JSON.stringify(uu));
      t('⑫ ⚠️ และรายงานค่าที่ไม่รู้จักพร้อมจำนวนในล็อก (กฎ poClosedKind)',
        /ยังไม่รู้จัก/.test(r1.log) && /Something New/.test(r1.log), r1.log.slice(0, 400));
    }
    {
      /* 🔻 ไฟล์ที่ไม่มีคอลัมน์ประเภทเอกสารเลย ⇒ **แยกไม่ได้** ต้องบอก ⛔ ไม่เงียบ
         และ `ret_split:false` เพื่อให้ประตูคู่ค้าตอบ `return_*: null` (ไม่รู้ ≠ ศูนย์) */
      const H = H_FULL.slice(0, 10);
      const R = ROWS(C).filter(r => !/return/i.test(String(r[10]))).map(r => r.slice(0, 10));
      const o = await read(H, R);
      const s2 = (o.posted.filter(p => p.b && p.b.feed === 'sales')[0] || {}).b || null;
      t('⑫ 🔻 ไฟล์ไม่มีคอลัมน์ประเภทเอกสาร ⇒ ret_split false (ยอดยังรวมใบคืนของอยู่)',
        !!s2 && s2.ret_split === false, s2 && String(s2.ret_split));
      t('⑫ 🔻 และบอกในล็อกว่าแยกใบคืนของไม่ได้ ⛔ ไม่เงียบ',
        /แยกใบคืนของออกจากยอดขายไม่ได้/.test(o.log), (o.log || '').slice(0, 300));
    }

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
