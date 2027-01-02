/* 🤝 แท็บ "คู่ค้า Choice" — หน้าจอของกระจกที่ `api/ptnpull.js` ดึงมาเก็บไว้

   เจ้าของสั่ง 15 ธ.ค. 69: *"ทำหน้าจอแท็บคู่ค้า Choice ต่อเลย"*

   สิ่งที่ต้องพิสูจน์ (ทุกข้อเป็นกฎใน tools/partner-choice/PLAN.md):
     • ทางเข้า: หมวดใหม่ `ptn` อยู่ในปุ่มใหญ่ 📎 อื่น ๆ · อยู่บนเว็บแอดมินด้วย · role manager
       เท่านั้น (เซลล์/ซุป/คลัง เปิดไม่ได้เลย)
     • **อ่านอย่างเดียวทั้งหน้า** — กดทุกปุ่ม/พิมพ์ค้น แล้ว state เหมือนเดิมเป๊ะ และไม่ POST อะไร
     • 🔌 สถานะท่อ แยก **สามคำถาม** (กฎข้อ 45): ตั้งค่าครบ · เขาเปิดเส้นไหน · รอบล่าสุดได้อะไร
       และ ⛔ ไม่มีที่ไหนเขียนว่า "เชื่อมแล้ว" จากอะไรที่ไม่ใช่ 200 จริง (กฎข้อ 66)
     • รหัสสถานะของเขา **แยกกันคนละเรื่อง ห้ามยุบ** (401 ⇒ เช็ก IN/OUT สลับ · 404 ⇒ เขายังไม่สร้าง ·
       503 ⇒ env **ของเขา** · 429 ⇒ รอ) — กฎข้อ 18 · 65
     • สามสถานะของกระจก ห้ามยุบเป็นสอง: `never` · `unreadable` · `ok`
     • `null` = "ไม่รู้" ⛔ ไม่เคยเป็นศูนย์ (กฎข้อ 52) · **ค่าติดลบคงไว้** ⛔ ไม่ clamp (กฎข้อ 11)
     • หกกฎการอ่าน `promo` (กฎข้อ 51): `free_codes: []` = ไม่ได้กรอก ⛔ ไม่ใช่แถมตัวเอง ·
       `*_pieces` ว่าง ⇒ ⛔ ห้ามใช้ค่าดิบแทน · `promo_type:"unknown"` เป็น *ค่า* ·
       `promo_name` ⛔ ไม่แยกวิเคราะห์ · `products.ok:false` ⇒ คนละข้อความ · ตัวทานเท่านั้น
     • `qty_cases` ว่าง ⇒ ⛔ ไม่คำนวณจาก `pack_size` (ตัวหาร — กฎข้อ 24) ·
       `gift_pieces` ว่าง = ไม่เคยเก็บ ⛔ ไม่ใช่ 0 (กฎข้อ 34)
     • เงินสองฝั่งเทียบต่อรหัสตรง ๆ ไม่ได้ (กฎข้อ 33) · ขอบเขตร้านอ่านจาก `meta` (กฎข้อ 14)
     • `rows` **ไม่มีคีย์เลย** ≠ `rows: []` (503 ของเขาไม่มีคีย์นั้น)
     • ช่องที่ feed ส่งมาเกิน ⇒ ขึ้นด้วยชื่อดิบ ⛔ ไม่ตัดทิ้ง · ช่องที่หายไป ⇒ รายงาน
     • ⛔ **`[object Object]` ห้ามโผล่บนจอ** (บทเรียนที่ฝั่ง Choice เตือนมาเองรอบ 11)
     • ค้นด้วย `bdHit` ที่เดียวของเว็บ (ยุบช่องว่าง + ทุกคำต้องเจอ) · miss บอกเป็นคำพูด
     • 390px: ไม่มีอะไรเลยขอบการ์ด
   ⛔ รหัส/ชื่อ/ตัวเลขสมมติขึ้นเองทั้งหมด — รีโปเป็นสาธารณะ
   ต้องติดตั้งก่อน:  npm i --no-save playwright-core */
const fs = require('fs'); const path = require('path');
const { chromium } = require('playwright-core');
const ROOT = path.resolve(__dirname, '..', '..');
const PAGE = path.join(ROOT, 'public', 'index.html');
const BROWSER = require('./_chrome.cjs').chromePath();
const ORIGIN = 'https://bd-ptntab.test/';
const AT = Date.parse('2026-12-15T09:00:00+07:00');

/* ───────── สัญญา (meta) ของฝั่ง Choice — สมมติ แต่รูปตรงกับของจริง ───────── */
const META = () => ({
  ok: true, party: 'choice', contract: 'v1', as_of: '2026-12-15T09:00:00+07:00',
  rows: [{ r: 'ping', status: 'open' }, { r: 'meta', status: 'open' },
    { r: 'sales', status: 'open' }, { r: 'stock', status: 'open' },
    { r: 'promo', status: 'planned' }],
  same_name_both_sides: { stock: 'คลังบีดี ↔ ร้านคู่ค้า', sales: 'sell-in ↔ sell-out' },
  sell_out_scope: 'ทุกร้านในบัญชีคลังของเขา รวมร้านตัวแทน',
  complete_through: null, unit: null,
});
/* ───────── สต็อกร้านเขา — ชื่อช่อง **ตามตารางที่เขาเคาะมารอบที่ 18** (9 ช่อง)
   ⚠️ จงใจไม่มี `pack_size` (ต้องถูกรายงานว่าหาย) และมีช่องเกิน `warehouse` (ต้องขึ้นชื่อดิบ)
   🔻 **แก้ 15 ธ.ค. 69** — ฟิกซ์เจอร์นี้เคยใช้ `stock`/`availablestock` ซึ่งเป็น **ชื่อคอลัมน์ใน
      ระบบคลังของเขา ⛔ ไม่ใช่ชื่อช่องของ feed** คือเข้าใจผิดแบบเดียวกับ `PTN_COLS` พอดี ⇒ ถ้าไม่แก้
      ฟิกซ์เจอร์ด้วย การแก้โค้ดจะ "ผ่าน" กับความเข้าใจผิดชุดเดียวกัน (ฟิกซ์เจอร์ที่ขัดกับสิ่งที่
      วัดมาได้ คือบั๊กของฟิกซ์เจอร์) ───────── */
const STOCK = () => ({
  ok: true, as_of: '2026-12-15T09:00:00+07:00', unit: 'piece', complete_through: null,
  rows: [
    { code: '90000001', name: 'สินค้าทดสอบ ก 6X2600G', brand: 'แบรนด์ทดสอบ', in_zort: true,
      qty_pieces: 120, qty_cases: 10, available_pieces: 90, qty_unknown_reason: '', warehouse: 'A' },
    /* ⚠️ เคสจริงที่เขาวัดมาเอง: `qty_pieces` 0 แต่ `available_pieces` ติดลบหลักพัน */
    { code: '90000002', name: 'สินค้าทดสอบ ข ซันชายน์ 530 มล.', brand: 'Others', in_zort: true,
      qty_pieces: 0, qty_cases: 0, available_pieces: -9600, qty_unknown_reason: '', warehouse: 'A' },
    { code: '90000003', name: '', brand: '', in_zort: false,
      qty_pieces: null, qty_cases: null, available_pieces: null, qty_unknown_reason: 'not_in_zort', warehouse: '' },
  ],
});
/* ───────── ทะเบียนโปรของเขา — ครบ 18 ช่อง + ช่องเกิน 1 ช่อง ───────── */
const PROMO = () => ({
  ok: true, as_of: '2026-12-15T09:00:00+07:00', unit: null, complete_through: null,
  rows: [
    { code: '90000001', name: 'สินค้าทดสอบ ก', brand: 'แบรนด์ทดสอบ', pack_size: 12, in_master: true,
      promo_id: 'P001', promo_name: 'ซื้อ 6 แถม 1 ธันวา', promo_type: 'buy_get',
      from: '2026-12-01', to: '2026-12-31', qty_unit: 'case', buy_qty: 6, free_qty: 1,
      buy_pieces: 72, free_pieces: 12, free_codes: ['90000009'],
      discount_baht_per_unit: null, discount_pct: null, note_free_text: 'ช่องเกินของเขา' },
    { code: '90000002', name: 'สินค้าทดสอบ ข', brand: '', pack_size: null, in_master: false,
      promo_id: 'P002', promo_name: 'ลดราคา', promo_type: 'discount',
      from: null, to: null, qty_unit: null, buy_qty: 160, free_qty: null,
      buy_pieces: null, free_pieces: null, free_codes: [],
      discount_baht_per_unit: 25, discount_pct: 5, note_free_text: '' },
    { code: '90000003', name: 'สินค้าทดสอบ ค', brand: 'แบรนด์ทดสอบ', pack_size: 6, in_master: true,
      promo_id: 'P003', promo_name: '???', promo_type: 'unknown',
      from: '2026-12-10', to: null, qty_unit: 'piece', buy_qty: null, free_qty: null,
      buy_pieces: null, free_pieces: null, free_codes: [],
      discount_baht_per_unit: null, discount_pct: null, note_free_text: '' },
  ],
  meta: { products: { ok: true, columns_locked: true }, registry: { key_present: true, last_edited: null },
    coverage: { earliest_from: '2026-12-01', latest_to: '2026-12-31' } },
  health: { no_free_codes: 2, no_dates: 1, bad_dates: 0 },
});
/* ───────── ยอดขายออกของเขา ───────── */
const SALES = () => ({
  ok: true, as_of: '2026-12-15T09:00:00+07:00', unit: null, complete_through: '2026-12-14',
  rows: [
    { code: '90000001', name: 'สินค้าทดสอบ ก', qty_pieces: 120, pack_size: 12, qty_cases: 10,
      gift_pieces: null, amount_baht: 3210, by_channel: { ช่องทางก: 70, ช่องทางข: 50 } },
    { code: '90000002', name: 'สินค้าทดสอบ ข', qty_pieces: 7, pack_size: null, qty_cases: null,
      gift_pieces: 0, amount_baht: null, by_channel: null },
    { code: '90000003', name: '', qty_pieces: -5, pack_size: 6, qty_cases: null,
      gift_pieces: 3, amount_baht: 0, by_channel: {} },
  ],
  totals: { order_lines: 3, amount_baht: 3210, gift_pieces: 3 },
  unjoinable: { codes: 2, order_lines: 1, amount_baht: 180 },
  /* ⚠️ ลิสต์ถูกตัด แต่ `missing_count` คือจำนวนจริง — ฟิกซ์เจอร์จงใจให้ **ไม่เท่ากัน**
     เพื่อขับด่าน "อ่านจาก `*_count` ⛔ ไม่ใช่ความยาวลิสต์" ได้จริง (ถ้าเท่ากันก็พิสูจน์อะไรไม่ได้) */
  health: { missing: ['2026-12-01', '2026-12-02'], missing_count: 7, zero: [], partial: [], capped: false },
  meta: { sell_out_scope: 'ทุกร้านในบัญชีคลังของเขา รวมร้านตัวแทน',
    amount_basis: { includes_vat: true, returns_deducted: false, platform_fee_deducted: null },
    gift_basis: { cached_since: '2026-11-25', max_codes_per_day: 400 },
    products: { ok: true, columns_locked: true }, days: [] },
});
/* ───────── 🛒 sell-in ของบีดีเอง (`act=sellin`) — แถวเป็นราย (วัน · รหัส) และใช้ `uni_code`
   ⚠️ ชื่อช่องสองฝั่งต่างกันโดยตั้งใจ: ของเขา `code` · ของเรา `uni_code` (กฎข้อ 32) ───────── */
const SELLIN = () => ({
  ok: true, route: 'sales', side: 'bd_sell_in', as_of: '2026-12-15T09:00:00+07:00',
  from: '2026-11-10', to: '2026-12-14', complete_through: '2026-12-14',
  unit: 'piece', row_count: 4, days_count: 2,
  rows: [
    { date: '2026-12-13', uni_code: '90000001', name: 'สินค้าทดสอบ ก 6X2600G', pack_size: 6,
      pack_size_src: 'master', qty_pieces: 90, gift_pieces: 6, amount_baht: 2000, return_pieces: -5, return_baht: -100 },
    { date: '2026-12-14', uni_code: '90000001', name: 'สินค้าทดสอบ ก 6X2600G', pack_size: 6,
      pack_size_src: 'master', qty_pieces: 60, gift_pieces: null, amount_baht: 1300, return_pieces: null, return_baht: null },
    { date: '2026-12-14', uni_code: '90000002', name: 'สินค้าทดสอบ ข', pack_size: null,
      pack_size_src: null, qty_pieces: 7, gift_pieces: null, amount_baht: 150, return_pieces: null, return_baht: null },
    { date: '2026-12-14', uni_code: '90000004', name: 'สินค้าทดสอบ ง', pack_size: 12,
      pack_size_src: 'file', qty_pieces: 24, gift_pieces: 0, amount_baht: 500, return_pieces: 0, return_baht: 0 },
  ],
  health: { ok: true, missing_count: 0, missing: [], zero_count: 0, zero: [] },
});
const CHK = (r, extra) => Object.assign({ envelope_ok: true, rows: 3, complete_through: null,
  unit_shape: 'null' }, extra || {});
const REC = (r, body, extra) => ({ feed: r, at: AT, as_of: '2026-12-15', http: 200,
  params: r === 'sales' ? { from: '2026-11-10', to: '2026-12-14' } : null,
  pii_stripped: r === 'sales' ? ['customer_name'] : [], odd_keys: r === 'sales' ? ['order_no'] : [],
  checks: CHK(r, extra), body: body });

/* คำตอบของ `GET /api/ptnpull?act=read` ที่หน้าจอกิน */
function READ(o) {
  const x = o || {};
  const f = {};
  f.meta = x.noMeta ? { state: 'never' } : { state: 'ok', rec: REC('meta', META()) };
  f.stock = x.stock || { state: 'ok', rec: REC('stock', STOCK()) };
  f.promo = x.promo || { state: 'never' };
  f.sales = x.sales || { state: 'ok',
    rec: REC('sales', SALES(), { line_sum_check: 'cannot_check', row_count_check: 'cannot_check',
      lines: 3, lines_unjoinable: 1, skus_unjoinable: 2,
      products_ok: true, columns_locked: true, sell_out_scope: 'ทุกร้านในบัญชีคลังของเขา รวมร้านตัวแทน',
      health: { missing: 2 } }) };
  return {
    ok: true, as_of: '2026-12-15', contract: 'v1',
    env: x.env || { PARTNER_BASE_CHOICE: true, PARTNER_TOKEN_OUT: true },
    last: x.last === null ? null : (x.last || {
      at: AT, by: 'ผู้จัดการ', pending: [],
      meta: { http: 200, source: 'live' },
      feeds: {
        sales: { http: 200, skipped: '', saved: true, rows: 3, retry_at: 0, why: '', kept_old: false },
        stock: { http: 401, skipped: '', saved: false, rows: null, retry_at: 0, kept_old: true,
          why: 'รหัสผ่านข้ามฝั่งไม่ตรงกัน — เช็ก PARTNER_TOKEN_OUT ของบีดี กับ PARTNER_TOKEN_IN ของ Choice ว่าสลับกันหรือเปล่า ก่อนอย่างอื่น' },
        promo: { http: 0, skipped: 'planned', saved: false, rows: null, retry_at: 0, kept_old: false,
          why: 'ฝั่ง Choice ยังไม่เปิดเส้นนี้ (planned) ⇒ ไม่เรียก ⛔ ไม่ใช่ความผิดพลาด' },
      },
    }),
    feeds: f,
  };
}

(async () => {
  const b = await chromium.launch({ executablePath: BROWSER, args: ['--no-sandbox'] });
  const ctx = await b.newContext({ viewport: { width: 1280, height: 1000 }, timezoneId: 'Asia/Bangkok' });
  const pg = await ctx.newPage();
  const errs = []; pg.on('pageerror', (e) => errs.push(String(e)));
  const HTML = fs.readFileSync(PAGE, 'utf8');
  await pg.route(ORIGIN + '**', (rq) => rq.fulfill({ status: 200, contentType: 'text/html; charset=utf-8', body: HTML }));
  await pg.goto(ORIGIN);
  const A = []; const t = (n, c, x) => A.push([!!c, n, x === undefined ? '' : String(x)]);
  const ev = (f, a) => pg.evaluate(f, a);
  const txt = (h) => String(h).replace(/<[^>]*>/g, ' ').replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/\s+/g, ' ');

  const reset = `
    document.getElementById('login').classList.add('hidden');
    document.getElementById('app').classList.remove('hidden');
    window.Chart=function(){return{destroy(){}}};
    window.__posts=[];window.__read=null;
    window.fetch=(u,o)=>{window.__posts.push(String(u)+'|'+String((o&&o.method)||'GET'));
      return Promise.resolve({ok:true,status:200,json:()=>Promise.resolve({})});};
    window.bdPost=(u,o,m)=>{window.__posts.push(String(u)+'|'+String(m||'POST'));
      if(String(u).indexOf('act=read')>=0)
        return Promise.resolve({ok:true,status:200,json:()=>Promise.resolve(window.__read)});
      if(String(u).indexOf('act=sellin')>=0){
        const s=window.__sellin;
        if(s&&s.__http)return Promise.resolve({ok:false,status:s.__http,json:()=>Promise.resolve(s)});
        return Promise.resolve({ok:true,status:200,json:()=>Promise.resolve(s)});}
      return Promise.resolve({ok:true,status:200,json:()=>Promise.resolve({ok:true})});};
    S.user={id:'manager',role:'manager',name:'ผู้จัดการ',code:''};
  `;
  await pg.evaluate(reset);

  /* เปิดแท็บด้วยคำตอบที่กำหนด แล้วคืน innerHTML ดิบของ #ptnBody */
  const open = async (read, sec) => {
    /* ⚠️ `PTNV` เป็น top-level `let` ⇒ **ต้องกำหนดค่าแบบไม่มี `window.`** ไม่งั้นได้ตัวแปรตัวที่สอง
       ที่ไม่มีใครอ่าน แล้วทุกบล็อกถัดไปจะเทสฟิกซ์เจอร์ของบล็อกแรกโดยไม่รู้ตัว
       (กฎเดิมของโปรเจกต์ — เคยเจอกับ `ANALYTICS` มาแล้ว) */
    await ev(([r, s]) => {
      window.__read = r;
      PTNV = { sec: s || 'pipe', q: '', d: null, busy: 0, err: '', load: 0 };
      _switchTab('ptn');
    }, [read, sec || 'pipe']);
    await pg.waitForFunction(() => !!(PTNV.d || PTNV.err), null, { timeout: 8000 });
    await ev(() => ptnPaint());
    return ev(() => document.getElementById('ptnBody').innerHTML);
  };

  /* เปิดหน้า ⚖️ เทียบ — ⚠️ ต้องรีเซ็ต **`PTNSI` ด้วย** (คนละตัวแปรกับ `PTNV` เพราะเป็นคำตอบของ
     คำขอคนละใบ) และ ⛔ ไม่มี `window.` เหมือนกัน ไม่งั้นได้ตัวแปรตัวที่สองที่ไม่มีใครอ่าน */
  const openCmp = async (read, si) => {
    await ev(([r, s]) => {
      window.__read = r; window.__sellin = s;
      /* ⚠️ ล้างรายการคำขอทุกครั้ง — ไม่งั้นด่าน "⛔ ไม่ยิงขอ sell-in เลย" จะนับของบล็อกก่อน
         แล้วพังทั้งที่โค้ดถูก (ชุดทดสอบที่พังเพราะชุดทดสอบอีกอัน คือบั๊กของชุดทดสอบ) */
      window.__posts = [];
      PTNV = { sec: 'cmp', q: '', d: null, busy: 0, err: '', load: 0 };
      PTNSI = { busy: 0, err: '', b: null, from: '', to: '', code: 0 };
      _switchTab('ptn');
    }, [read, si === undefined ? null : si]);
    await pg.waitForFunction(() => !!(PTNV.d || PTNV.err), null, { timeout: 8000 });
    await pg.waitForFunction(() => !PTNSI.busy, null, { timeout: 8000 });
    await ev(() => ptnPaint());
    return ev(() => document.getElementById('ptnBody').innerHTML);
  };

  /* ════════════ ① ทางเข้า — หมวด / ปุ่มใหญ่ / เว็บแอดมิน / สิทธิ์ ════════════ */
  {
    const g = await ev(() => {
      const grp = TAB_GROUPS.filter((x) => x.k === 'ptn')[0] || null;
      return { has: !!grp, nm: grp ? grp.nm : '', tabs: grp ? grp.tabs.map((x) => x.t + ':' + (x.role || '')) : [],
        sup: tabSupOf('ptn'), admin: ADMIN_SITE_GROUPS.indexOf('ptn') >= 0 };
    });
    t('① มีหมวด `ptn` ชื่อ 🤝 คู่ค้า Choice', g.has && /คู่ค้า Choice/.test(g.nm), g.nm);
    t('① อยู่ในปุ่มใหญ่ 📎 อื่น ๆ', g.sup === 'etc', g.sup);
    /* ⚠️ **การใส่ชื่อลง `TAB_SUPERS` ไม่ใช่ "ด่าน"** — `tabSupOf` คืน "etc" ให้ทุกหมวดที่ไม่อยู่ใน
       ตารางอยู่แล้ว ⇒ ถอดชื่อออกก็ยังไปอยู่ 📎 อื่น ๆ · ที่กันไว้จริงคือ **กิ่ง fallthrough** นั้น
       ⇒ ปักหมุดที่กิ่งนั้นตรง ๆ ⛔ ไม่ปล่อยให้คนอ่านคิดว่าเราพึ่งรายชื่อ (โค้ดตายที่หน้าตาเหมือนด่าน) */
    const fall = await ev(() => tabSupOf('หมวดที่ไม่มีอยู่จริง'));
    t('① หมวดที่ไม่อยู่ในตารางปุ่มใหญ่ ตกไป 📎 อื่น ๆ เอง ⛔ ไม่หายไปไหน', fall === 'etc', fall);
    t('① อยู่บนเว็บแอดมินด้วย', g.admin === true);
    t('① แท็บเดียว role manager + sup', g.tabs.join(',') === 'ptn:manager,sup', g.tabs.join(','));
    const seen = await ev(() => {
      const out = {};
      for (const r of ['manager', 'sales', 'sup', 'wh', 'ds']) {
        S.user = { id: r === 'manager' ? 'manager' : r + '1', role: r, name: r, code: '' };
        out[r] = TAB_GROUPS.filter((x) => x.k === 'ptn').some((gr) => gr.tabs.some((x) => tabOk(x)));
      }
      S.user = { id: 'manager', role: 'manager', name: 'ผู้จัดการ', code: '' };
      return out;
    });
    /* 👤 เจ้าของสั่ง 21 ธ.ค. 69 ให้ sup เห็นด้วย — แต่ **เซลล์ห้ามเห็น** และทีมคลัง/สายส่ง
       ไม่ได้ถูกเอ่ยถึง จึงยังไม่เห็น (team role ที่ไม่ถูกระบุชื่อ = ไม่ผ่าน `tabOk`) */
    t('① manager + sup เห็นแท็บนี้ — เซลล์/คลัง/สายส่ง ไม่เห็นเลย',
      seen.manager === true && seen.sup === true && !seen.sales && !seen.wh && !seen.ds,
      JSON.stringify(seen));
    const deny = await ev(async () => {
      S.user = { id: 'CT11', role: 'sales', name: 'เซลล์', code: '209611' };
      window.PTNV = { sec: 'pipe', q: '', d: null, busy: 0, err: '', load: 0 };
      renderPartner();
      const h = document.getElementById('ptnBody').innerHTML;
      S.user = { id: 'manager', role: 'manager', name: 'ผู้จัดการ', code: '' };
      return { h: h, posts: window.__posts.length };
    });
    t('① บัญชีเซลล์เปิดตรง ๆ ก็ถูกปฏิเสธในฟังก์ชัน ⛔ ไม่ใช่แค่ซ่อนปุ่ม',
      /บัญชีนี้เปิดส่วนนี้ไม่ได้/.test(deny.h), txt(deny.h).slice(0, 80));
    t('① และไม่ยิงอะไรออกไปเลยตอนถูกปฏิเสธ', deny.posts === 0, deny.posts);
    /* 👤 …และหัวหน้าเซลล์ต้องได้ "หน้าจริง" ไม่ใช่แค่เห็นปุ่มแล้วเปิดไม่ได้ (เจ้าของสั่ง 21 ธ.ค. 69) */
    const sup = await ev(async () => {
      S.user = { id: 'sup', role: 'sup', name: 'หัวหน้าเซลล์', code: '' };
      window.PTNV = { sec: 'pipe', q: '', d: null, busy: 0, err: '', load: 0 };
      renderPartner();
      const h = document.getElementById('ptnBody').innerHTML;
      const tb = (document.getElementById('ptnTabs') || {}).innerHTML || '';
      S.user = { id: 'manager', role: 'manager', name: 'ผู้จัดการ', code: '' };
      return { h: h, tabs: tb };
    });
    /* ⏸ 2 ม.ค. 70 เจ้าของสั่ง "ในหมวดคู่ค้า choice เหลือแค่ สต็อคร้าน choice ไปเลยก็พอ"
       ⇒ PTN_SECS เหลือหน้าเดียว และแถบปุ่มถูกซ่อน (ปุ่มเดียวโดด ๆ คือขยะบนจอ)
       ⛔ โค้ดของอีกสี่หน้ายังอยู่ครบ — ด่านข้างล่างที่เปิดหน้าตรง ๆ ยังเฝ้ามันอยู่เหมือนเดิม */
    t('① หัวหน้าเซลล์ (sup) เปิดได้จริง — ไม่ขึ้นข้อความปฏิเสธ',
      !/บัญชีนี้เปิดส่วนนี้ไม่ได้/.test(sup.h), txt(sup.h).slice(0, 80));
    t('① เหลือหน้าเดียว จึงไม่มีแถบปุ่มให้กด',
      (sup.tabs.match(/ptnSetSec\(/g) || []).length === 0,
      'ปุ่ม=' + (sup.tabs.match(/ptnSetSec\(/g) || []).length);

    /* ⚡ ดึงเดี๋ยวนี้ — เจ้าของสั่งเปิดให้ sup เอง 21 ธ.ค. 69 (ดูด่านเต็มใน §⑩) */
    t('① …และ sup เห็นปุ่ม ⚡ ดึงเดี๋ยวนี้ ด้วย', /ptnForce/.test(sup.h), txt(sup.h).slice(0, 60));
  }

  /* ════════════ ② 🔌 สถานะท่อ — สามคำถามแยกกัน ════════════
     🔻 15–19 ธ.ค. 69: ข้อความอธิบายหลังบ้านถูกตัดออกจากหน้าจอตามคำสั่งเจ้าของ
     ⇒ ด่านตรวจ "ความหมายเดิมด้วยถ้อยคำใหม่" และตรวจว่าคำอธิบายหลังบ้าน **ไม่อยู่** บนจอ */
  let pipe = '';
  {
    pipe = await open(READ(), 'pipe');
    const T = txt(pipe);
    t('② ถามสามชั้น: ① ตั้งค่า ② เขาเปิดเส้นไหน ③ รอบล่าสุด (กฎข้อ 45)',
      /① การตั้งค่าการเชื่อมต่อ/.test(T) && /② ข้อมูลที่ Choice เปิดให้ดู/.test(T) && /③ ดึงข้อมูลล่าสุด/.test(T), T.slice(0, 160));
    t('② env บอกเป็น "ตั้งหรือยัง" ⛔ ไม่มีค่าจริงบนจอ',
      /PARTNER_TOKEN_OUT ตั้งไว้แล้ว/.test(T) && !/tok_|Bearer /.test(pipe), T.slice(0, 200));
    const todo = await ev(() => Array.from(document.querySelectorAll('#ptnBody .ptn-tdo')).map((e) => e.textContent).join(' | '));
    t('② 401 ⇒ กล่อง "ต้องทำอะไรต่อ" บอกให้เช็ก IN\/OUT สลับกันก่อนอย่างอื่น',
      /สลับกัน/.test(todo) && /PARTNER_TOKEN_OUT/.test(todo), todo.slice(0, 160));
    t('② 401 ⇒ บอกว่ายังแสดงข้อมูลรอบก่อนหน้าไว้ (อ่านไม่ได้ ≠ ข้อมูลหาย)',
      /ยังแสดงข้อมูลรอบก่อนหน้าไว้/.test(T), '');
    t('② เส้นที่เขายังไม่เปิด ขึ้นว่า "Choice ยังไม่เปิด" ⛔ ไม่ใช่ความผิดพลาด',
      /Choice ยังไม่เปิด/.test(T) && !/ดึงไม่สำเร็จ/.test(T), '');
    t('② สัญญาของเขาขึ้นเป็นชิป เปิดแล้ว/ยังไม่เปิด',
      /sales · เปิดแล้ว/.test(T) && /promo · ยังไม่เปิด/.test(T), '');
    t('② ⛔ ไม่มีที่ไหนเขียนว่า "เชื่อมแล้ว/เชื่อมครบ" (กฎข้อ 66)', !/เชื่อมแล้ว|เชื่อมสำเร็จ|เชื่อมครบ/.test(T), '');
    t('② ทิศทางเขียนกำกับทุกหน้า (กฎข้อ 16)', /เป็นของ ร้าน Choice/.test(T) && /ไม่ใช่ของบีดี/.test(T), '');
    t('② ⛔ คำอธิบายหลังบ้านไม่อยู่บนจอแล้ว',
      !/ค่าจริงไม่เคยออกมาจากเซิร์ฟเวอร์|ไม่ใช่สารบัญของทั้งระบบ|หน้านี้มองไม่เห็นว่าทำไปหรือยัง|กฎข้อ|sell-in ↔ sell-out|planned/.test(T), T.slice(0, 300));
  }
  {
    const h = await open(READ({ env: { PARTNER_BASE_CHOICE: false, PARTNER_TOKEN_OUT: true } }), 'pipe');
    const T = txt(h);
    t('② env ขาด ⇒ 🔴 บอกชื่อตัวแปร และว่าต้องไปตั้งที่ Vercel',
      /PARTNER_BASE_CHOICE ยังไม่ได้ตั้ง/.test(T) && /ต้องตั้ง PARTNER_BASE_CHOICE ใน Vercel/.test(T), T.slice(0, 160));
    t('② และมีกล่อง "ต้องทำอะไรต่อ" ขึ้นบนสุด', /ต้องทำอะไรต่อ/.test(T), '');
  }
  {
    const h = await open(READ({ last: null }), 'pipe');
    const T = txt(h);
    t('② ไม่เคยมีรอบดึงเลย ⇒ บอกเป็นคำพูด ⛔ ไม่ใช่ตารางเปล่า',
      /ยังไม่เคยดึงข้อมูล/.test(T) && /รีเฟรชหน้าเว็บ/.test(T), T.slice(0, 160));
  }
  {
    const L = { at: AT, by: '', pending: ['stock'], meta: { http: 200, source: 'cache' },
      feeds: {
        sales: { http: 404, saved: false, why: 'x' },
        promo: { http: 503, saved: false, why: 'x' },
        stock: { http: 429, saved: false, retry_at: AT + 900000, why: 'x' },
      } };
    const h = await open(READ({ last: L }), 'pipe');
    const T = txt(h);
    t('② 404 · 503 · 429 คนละรหัส ⛔ ไม่ยุบรวมกัน',
      /ดึงไม่สำเร็จ \(404\)/.test(T) && /ดึงไม่สำเร็จ \(503\)/.test(T) && /ดึงไม่สำเร็จ \(429\)/.test(T), T.slice(0, 400));
    t('② 503 ของเขา ⇒ บอกว่าฝั่ง Choice ยังตั้งค่าไม่ครบ ⛔ ไม่ใช่ของบีดี (กฎข้อ 65)',
      /ฝั่ง Choice ยังตั้งค่าไม่ครบ/.test(T), T.slice(0, 400));
    t('② 429 ⇒ บอกเวลาที่ต้องรอ', /ลองใหม่หลัง/.test(T), '');
    t('② เส้นที่ยกยอดไปรอบหน้า ถูกบอกไว้', /จะดึงต่อในรอบถัดไป/.test(T) && /stock/.test(T), '');
    t('② สัญญาที่ใช้สำเนาเก่า ⇒ บอกว่าใช้ข้อมูลรอบก่อนหน้า', /ใช้ข้อมูลรอบก่อนหน้า/.test(T), '');
  }

  /* ════════════ ③ สามสถานะของกระจก ห้ามยุบเป็นสอง ════════════ */
  {
    const a = await open(READ({ stock: { state: 'never' } }), 'stock');
    t('③ `never` ⇒ ยังไม่มีข้อมูล และบอกว่าไม่ได้แปลว่าไม่มีสต็อก',
      /ยังไม่มีข้อมูลสต็อกจากร้าน Choice/.test(txt(a)) && /ไม่ได้แปลว่าไม่มีสต็อก/.test(txt(a)), txt(a).slice(0, 200));
    const c = await open(READ({ stock: { state: 'unreadable' } }), 'stock');
    t('③ `unreadable` ⇒ คนละข้อความ และบอกว่าข้อมูลสต็อกไม่ได้หาย',
      /ยังอ่านข้อมูลรอบล่าสุดไม่ได้/.test(txt(c)) && /ข้อมูลสต็อกไม่ได้หาย/.test(txt(c)), txt(c).slice(0, 200));
    t('③ สองสถานะนี้ไม่ใช่ข้อความเดียวกัน', txt(a) !== txt(c));
    const noRows = { state: 'ok', rec: REC('stock', { ok: true, as_of: 'x' }) };
    const d = await open(READ({ stock: noRows }), 'stock');
    t('③ ไม่มีคีย์ `rows` เลย ⇒ บอกว่ารอบล่าสุดไม่มีรายการมาด้วย ⛔ ไม่ใช่ "ไม่มีสต็อก"',
      /ข้อมูลรอบล่าสุดไม่มีรายการมาด้วย/.test(txt(d)), txt(d).slice(0, 220));
    const e = await open(READ({ stock: { state: 'ok', rec: REC('stock', { ok: true, rows: [] }) } }), 'stock');
    t('③ `rows: []` ⇒ "ยังไม่มีรายการสต็อก" เป็นข้อเท็จจริง ⛔ ไม่ใช่ความผิดพลาด',
      /ยังไม่มีรายการสต็อก/.test(txt(e)) && !/⚠️/.test(txt(e)), txt(e).slice(0, 200));
    t('③ สี่ข้อความนี้ต่างกันครบ ⛔ ไม่มีคู่ไหนยุบเป็นอันเดียว',
      new Set([txt(a), txt(c), txt(d), txt(e)]).size === 4);
  }

  /* ════════════ ④ 📦 สต็อกร้าน Choice — หน้าตาเดียวกับสต็อกของบีดี ════════════
     เจ้าของสั่ง 19 ธ.ค. 69: *"หน้าตาเหมือนกับสต้อคของบีดี โดยให้ขึ้นแสดงผล ชิ้น/ลัง เหมือนแบบของบีดี"* */
  let st = '';
  {
    st = await open(READ(), 'stock');
    const T = txt(st);
    const tb = await ev(() => {
      const tbl = document.querySelector('#ptnBody table.stk-tbl.ptn-stk');
      if (!tbl) return null;
      const rows = Array.from(tbl.querySelectorAll('tbody tr')).map((r) => Array.from(r.children).map((c) => c.textContent.trim()));
      return { heads: Array.from(tbl.querySelectorAll('thead th')).map((e) => e.textContent.trim()), rows };
    });
    t('④ ใช้ตาราง `.stk-tbl` แบบเดียวกับหน้าสต็อกของบีดี', !!tb, '');
    const heads = (tb && tb.heads) || [];
    t('④ หัวคอลัมน์ รหัส · สินค้า · ขนาดบรรจุ · คงเหลือในคลัง · ขายได้ตอนนี้',
      heads.join('|') === 'รหัส|สินค้า|ขนาดบรรจุ|คงเหลือในคลัง|ขายได้ตอนนี้', heads.join('|'));
    t('④ ⛔ ไม่มีชื่อช่องดิบของ feed/คลังบนจอ',
      !/qty_pieces|available_pieces|availablestock|in_zort|qty_unknown_reason/.test(T), '');
    const R = (tb && tb.rows) || [];
    const r0 = R[0] || [], r1 = R[1] || [], r2 = R[2] || [];
    t('④ ไม่รู้ขนาดบรรจุ ⇒ แสดงเป็นชิ้น + * ⛔ ไม่เดาเป็นลัง',
      r0[3] === '120 ชิ้น*' && r0[4] === '90 ชิ้น*', JSON.stringify(r0));
    t('④ ค่าติดลบคงไว้ตามจริง ⛔ ไม่ปัดเป็น 0', r1[4] === '-9,600 ชิ้น*' && r1[3] === '0 ชิ้น*', JSON.stringify(r1));
    t('④ ไม่มีในระบบคลัง ⇒ ป้ายบอก + จำนวนเป็น "-" ⛔ ไม่ใช่ 0',
      /ไม่มีในระบบคลัง/.test(r2[1] || '') && r2[3] === '-' && r2[4] === '-', JSON.stringify(r2));
    t('④ ⛔ ไม่มีลังที่เป็นทศนิยม', !/\d+\.\d+ ลัง/.test(T), '');
    t('④ การ์ดสรุป: จำนวนรายการ · หมด/ติดลบ · ผลค้นหา',
      /สินค้าในร้าน Choice\s*3 รายการ/.test(T) && /หมด \/ ติดลบ\s*1/.test(T) && /ผลค้นหา\s*3/.test(T), T.slice(0, 300));
    t('④ บรรทัดบอกหน่วยและความหมายสองช่องจำนวนสั้น ๆ',
      /ทุกช่องเป็น ลัง\/ชิ้น/.test(T) && /หักที่ลูกค้าจองแล้ว/.test(T), '');
    t('④ เตือนว่ากี่รายการยังไม่รู้ขนาดบรรจุ', /3 รายการยังไม่รู้ขนาดบรรจุ/.test(T), '');
    t('④ บอกวันที่ข้อมูล', /อัปเดตล่าสุด/.test(T), '');
    t('④ ⛔ คำอธิบายหลังบ้านไม่อยู่บนจอแล้ว',
      !/เป็นสองคำถาม|ห้ามบวกกัน|feed|ไม่ใช่ตกหล่น|ช่องที่เราเคยรู้จัก|สำเนานี้ดึงมาเมื่อ|กฎข้อ/.test(T), T.slice(0, 400));
  }
  /* ขนาดบรรจุรู้ ⇒ ลัง/ชิ้น แบบบีดี (เครื่องหมายลบครั้งเดียว) */
  {
    const rec = REC('stock', { ok: true, as_of: '2026-12-15T09:00:00+07:00', rows: [
      { code: '90000011', name: 'มีขนาดบรรจุ', pack_size: 12, qty_pieces: 566, qty_cases: null, available_pieces: -566, in_zort: true, qty_unknown_reason: '', brand: '' },
    ] });
    await open(READ({ stock: { state: 'ok', rec } }), 'stock');
    const r = await ev(() => { const tr = document.querySelector('#ptnBody table.stk-tbl.ptn-stk tbody tr'); return tr ? Array.from(tr.children).map((c) => c.textContent.trim()) : []; });
    t('④ รู้ขนาดบรรจุ ⇒ "ลัง/ชิ้น" แบบบีดี · ติดลบแปลงจากค่าสัมบูรณ์แล้วติดลบครั้งเดียว',
      r[2] === '12' && r[3] === '47/2' && r[4] === '-47/2', JSON.stringify(r));
  }
  /* ════════════ ⑤ 🎁 โปรของ Choice — หกกฎของกฎข้อ 51 ════════════ */
  let pr = '';
  {
    pr = await open(READ({ promo: { state: 'ok', rec: REC('promo', PROMO()) } }), 'promo');
    const T = txt(pr);
    t('⑤ ประกาศว่าเป็นทะเบียนที่ทีมงาน Choice บันทึก ใช้ตรวจทาน',
      /ทะเบียนโปรที่ทีมงาน Choice บันทึกไว้/.test(T) && /ตรวจทาน/.test(T), '');
    const cellTi = async (s) => ev((x) => {
      const td = Array.from(document.querySelectorAll('#ptnBody .ptn-t tbody td'));
      return td.some((e) => (e.innerHTML || '').indexOf(x) >= 0);
    }, s);
    t('⑤ ① `free_codes: []` ⇒ ช่องนั้นขึ้น "ไม่ได้กรอก" ⛔ ห้ามอ่านว่าแถมตัวเอง',
      await cellTi('title="ร้าน Choice ไม่ได้กรอกรหัสของแถม">ไม่ได้กรอก'), '');
    t('⑤ ② `buy_pieces: null` ⇒ ช่องนั้นขึ้น "แปลงไม่ได้" และ ⛔ ไม่เอาค่าดิบ 160 มาแทน',
      await cellTi('จึงคิดเป็นชิ้นไม่ได้">แปลงไม่ได้'), '');
    t('⑤ ② `qty_unit: null` ⇒ ช่องนั้นขึ้น "ไม่รู้หน่วย" ⛔ ไม่เดาเป็นลัง',
      await cellTi('title="ไม่ได้ระบุหน่วย">ไม่รู้หน่วย'), '');
    t('⑤ ③ `promo_type:"unknown"` ขึ้นเป็นค่าในช่องนั้น และนับไว้ด้วย',
      await cellTi('title="ไม่ทราบชนิดโปร">ไม่ทราบชนิด') && /ไม่ทราบชนิดโปร/.test(T), '');
    t('⑤ นับช่องว่างให้เห็นเป็นการ์ด (ไม่ได้กรอกรหัสของแถม · ไม่ได้ระบุหน่วย)',
      /ไม่ได้กรอกรหัสของแถม/.test(T) && /ไม่ได้ระบุหน่วย/.test(T), '');
    t('⑤ ⛔ ห้ามเอาช่องส่วนลดไปคำนวณ',
      /อย่านำไปคำนวณ/.test(T) && /ยังไม่ทราบหน่วยแน่ชัด/.test(T), '');
    t('⑤ ⛔ ไม่มีข้อความหลังบ้าน (กฎข้อ / ตัวทาน / ตัวตั้ง / ชื่อช่องในโค้ด) บนหน้า',
      !/กฎข้อ|ไม่ใช่ตัวตั้ง|complete_through|last_edited|columns_locked|key_present|โดยตั้งใจ/.test(T), T.slice(0, 300));
    t('⑤ `promo_name` ขึ้นตามที่คนพิมพ์',
      /ซื้อ 6 แถม 1 ธันวา/.test(T), '');
    const bad = await open(READ({ promo: { state: 'ok', rec: REC('promo',
      Object.assign(PROMO(), { meta: { products: { ok: false, columns_locked: false },
        registry: { key_present: false, last_edited: null } } })) } }), 'promo');
    const B = txt(bad);
    t('⑤ `products.ok:false` ⇒ เตือนว่าขนาดบรรจุ/จำนวนชิ้นรอบนี้ยังไม่แน่นอน',
      /ขนาดบรรจุและจำนวนชิ้นยังไม่แน่นอน/.test(B), B.slice(0, 300));
    t('⑤ `key_present:false` ⇒ "ร้าน Choice ยังไม่ได้บันทึกโปรสักรายการ"',
      /ร้าน Choice ยังไม่ได้บันทึกโปรสักรายการ/.test(B), '');
    t('⑤ ⛔ หน้าโปรตอนข้อมูลไม่ครบก็ไม่พูดเรื่องหลังบ้าน',
      !/columns_locked|key_present|กฎข้อ/.test(B), '');
  }

  /* ════════════ ⑥ 💰 ขายออกของ Choice ════════════ */
  let sa = '';
  {
    sa = await open(READ(), 'sales');
    const T = txt(sa);
    t('⑥ ประกาศว่าเป็นยอดที่ร้าน Choice ขายออก ⛔ ไม่ใช่ยอดที่บีดีขายให้',
      /ร้าน Choice ขายออก/.test(T) && /ไม่ใช่ยอดที่บีดีขายให้ Choice/.test(T), '');
    t('⑥ ขอบเขตร้านอ่านจากสัญญาของเขา', /นับรวมร้าน/.test(T) && /รวมร้านตัวแทน/.test(T), '');
    t('⑥ บอกว่าเงินรวม VAT ยังไม่หักส่วนลดท้ายบิล และให้เทียบที่จำนวนชิ้น',
      /รวม VAT/.test(T) && /ยังไม่หักส่วนลดท้ายบิล/.test(T) && /จำนวนชิ้น/.test(T), '');
    t('⑥ `returns_deducted:false` ⇒ บอกว่ายังไม่หักของที่ลูกค้าคืน',
      /ยังไม่หักของที่ลูกค้าคืน/.test(T), '');
    const cellSa = async (x) => ev((s) => {
      const td = Array.from(document.querySelectorAll('#ptnBody .ptn-t tbody td'));
      return td.some((e) => (e.innerHTML || '').indexOf(s) >= 0);
    }, x);
    t('⑥ `gift_pieces: null` ⇒ ช่องนั้นขึ้น "ไม่มีข้อมูล" ⛔ ไม่ใช่แถม 0',
      await cellSa('ไม่ใช่แถม 0)">ไม่มีข้อมูล'), '');
    t('⑥ ของแถมแยกไว้ต่างหาก ไม่รวมในจำนวนขายและยอดเงิน',
      /ของแถมแยกไว้ต่างหาก/.test(T) && /ไม่รวมในจำนวนขายและยอดเงิน/.test(T), '');
    t('⑥ `qty_cases: null` ⇒ ช่องนั้นขึ้น "คิดเป็นลังไม่ได้"',
      await cellSa('จึงคิดเป็นลังไม่ได้">คิดเป็นลังไม่ได้'), '');
    t('⑥ บอกวันที่ไม่มีข้อมูล นับจาก *_count ⛔ ไม่ใช่ความยาวลิสต์ และไม่ได้แปลว่าขายได้ 0',
      /2026-12-01/.test(T) && /ยังไม่มีข้อมูล 7 วัน/.test(T) && !/ยังไม่มีข้อมูล 2 วัน/.test(T) &&
      /ไม่ได้แปลว่าขายได้ 0/.test(T), T.slice(0, 400));
    t('⑥ ตัวตรวจ `cannot_check` ⇒ ⛔ ไม่ขึ้นว่าตรง และไม่ขึ้นแถบแดง',
      !/✅/.test(T) && !/ข้อมูลรอบนี้มาไม่ครบ/.test(T), '');
    t('⑥ ค่าติดลบของจำนวนขายคงไว้ ⛔ ไม่ clamp', /-5/.test(T), '');
    t('⑥ บอกช่วงวันที่ของข้อมูล', /ช่วงวันที่ 2026-11-10 ถึง 2026-12-14/.test(T), '');
    t('⑥ ⛔ ไม่มีข้อความหลังบ้าน (กฎข้อ / ชื่อช่องในโค้ด / ส่วนบุคคล / ข้อตกลง) บนหน้า',
      !/กฎข้อ|cannot_check|line_sum|row_count|order_no|ข้อมูลส่วนบุคคล|เกินข้อตกลง|ห้ามนับความยาวลิสต์/.test(T), T.slice(0, 300));
    t('⑥ ชี้ไปที่หน้าเทียบ', /เทียบ sell-in \/ sell-out/.test(T), '');
    const noSc = JSON.parse(JSON.stringify(SALES()));
    delete noSc.meta.sell_out_scope;
    const h = await open(READ({ sales: { state: 'ok', rec: REC('sales', noSc,
      { line_sum_check: 'ok', row_count_check: 'ok', lines: 3, lines_unjoinable: 0 }) }, noMeta: true }), 'sales');
    t('⑥ ไม่มีขอบเขตร้านในสัญญา ⇒ ไม่เขียนบรรทัดนับรวมร้าน (ไม่เดา)',
      !/นับรวมร้าน/.test(txt(h)), txt(h).slice(0, 220));
    const hm = await open(READ({ sales: { state: 'ok', rec: REC('sales', noSc,
      { line_sum_check: 'mismatch', row_count_check: 'ok', lines: 3, lines_unjoinable: 0 }) } }), 'sales');
    t('⑥ ตัวตรวจไม่ตรง ⇒ แถบแดง "ข้อมูลรอบนี้มาไม่ครบ" (ด่านนี้ขับได้ทั้งสองทาง)',
      /ข้อมูลรอบนี้มาไม่ครบ/.test(txt(hm)), '');
  }

  /* ════════════ ⑦ ⛔ `[object Object]` ห้ามโผล่ · ค่า object เขียนเอง ════════════ */
  {
    const all = pipe + st + pr + sa;
    t('⑦ ⛔ ไม่มี `[object Object]` ที่ไหนเลยในทั้งสี่หน้า (บทเรียนรอบ 11)',
      all.indexOf('[object Object]') < 0,
      all.indexOf('[object Object]') >= 0 ? all.slice(Math.max(0, all.indexOf('[object Object]') - 80), all.indexOf('[object Object]') + 40) : '');
    t('⑦ ค่า object ถูกเขียนเป็น "คีย์ ค่า" ที่คนอ่านได้ (by_channel)',
      /ช่องทางก 70/.test(txt(sa)), txt(sa).slice(0, 300));
    t('⑦ object ว่าง ⇒ "ว่าง" ⛔ ไม่ใช่ 0', /ว่าง/.test(txt(sa)), '');
  }

  /* ════════════ ⑧ ค้นด้วย `bdHit` ที่เดียวของเว็บ + เพดานแถว ════════════ */
  {
    await open(READ(), 'stock');
    const q = async (v) => ev((x) => { ptnFind(x); return document.getElementById('ptnList').innerHTML; }, v);
    const h1 = await q('ทดสอบ ก');
    t('⑧ ค้นเจอแถวที่ตรง', /90000001/.test(h1) && !/90000002/.test(h1), txt(h1).slice(0, 120));
    const h2 = await q('ซันชายน์530');
    t('⑧ ยุบช่องว่างทั้งสองฝั่ง — พิมพ์ติดกันก็เจอ (กฎ bdHit ①)', /90000002/.test(h2), txt(h2).slice(0, 160));
    const h3 = await q('ทดสอบ 2600');
    t('⑧ ทุกคำต้องเจอครบ (AND) ⇒ พิมพ์เพิ่มแล้วแคบลง', /90000001/.test(h3) && !/90000002/.test(h3), txt(h3).slice(0, 120));
    const h4 = await q('ไม่มีคำนี้แน่นอน');
    t('⑧ ค้นไม่เจอ ⇒ บอกเป็นคำพูดพร้อมจำนวนทั้งหมด ⛔ ไม่ใช่ตารางเปล่า',
      /ไม่พบสินค้าที่ค้นหา/.test(txt(h4)), txt(h4).slice(0, 160));
    await q('');
    const cap = await ev(() => {
      const r = [];
      for (let i = 0; i < 420; i++) r.push({ code: '9' + String(1000000 + i), name: 'สินค้าทดสอบ ' + i, qty_pieces: i, available_pieces: i });
      PTNV.d.feeds.stock = { state: 'ok', rec: { feed: 'stock', at: Date.now(), http: 200, checks: {}, body: { ok: true, rows: r } } };
      ptnPaint();
      const h = document.getElementById('ptnBody').innerHTML;
      return { h: h, rows: (h.match(/<tr>/g) || []).length };
    });
    t('⑧ เกินเพดาน ⇒ ตัดที่ ' + 300 + ' แถว แต่บอก **จำนวนจริง** 420 ⛔ ไม่ให้อ่านความยาวลิสต์เป็นจำนวน',
      /แสดง 300 จาก 420 รายการ/.test(txt(cap.h)),
      txt(cap.h).slice(0, 200));
  }

  /* ════════════ ⑨ อ่านอย่างเดียว — state ไม่ขยับ และไม่ POST อะไร ════════════ */
  {
    await ev(() => {
      window.__posts = [];
      window.__snap = JSON.stringify({ DATA: DATA, CSTOCK: typeof CSTOCK === 'undefined' ? null : CSTOCK,
        ORDERS: ORDERS, POSTATUS: POSTATUS, STOCKD: STOCKD, PROMO: PROMO, MASTER: MASTER });
    });
    const secs = ['pipe', 'stock', 'promo', 'sales', 'pipe'];
    for (const s of secs) await ev((x) => ptnSetSec(x), s);
    await ev(() => { ptnFind('ทดสอบ'); ptnFind(''); });
    const after = await ev(() => ({
      same: window.__snap === JSON.stringify({ DATA: DATA, CSTOCK: typeof CSTOCK === 'undefined' ? null : CSTOCK,
        ORDERS: ORDERS, POSTATUS: POSTATUS, STOCKD: STOCKD, PROMO: PROMO, MASTER: MASTER }),
      posts: window.__posts.slice(),
    }));
    t('⑨ กดทุกหน้าย่อย + ค้น แล้วข้อมูลเหมือนเดิมเป๊ะทุกไบต์', after.same === true, '');
    t('⑨ และไม่ยิงอะไรออกไปเลย (ไม่มีแม้แต่คำขออ่าน)', after.posts.length === 0, after.posts.join(' '));
    const rd = await ev(async () => { window.__posts = []; await ptnLoad(); return window.__posts.slice(); });
    t('⑨ 🔄 อ่านสำเนาใหม่ ใช้ `act=read` ⇒ ⛔ ไม่ยิงออกไปหาคู่ค้า',
      rd.length === 1 && rd[0].indexOf('act=read') > 0 && rd[0].indexOf('|GET') > 0, rd.join(' '));
  }

  /* ════════════ ⑩ ⚡ ดึงเดี๋ยวนี้ — เจ้าของ + sup ════════════
     ⚠️ คนละคำถามกับ "ใครดูข้อมูลได้" (§①) ⛔ ห้ามยุบรวม: อันนั้นคือสิทธิ์ดูข้อมูล
     อันนี้คือการข้ามรอบ 10 นาทีที่เป็นมารยาทกับเครื่องของ Choice
     ⇒ แอดมิน 1-4 **ดูได้แต่ยังไม่ได้ปุ่มนี้** เพราะเจ้าของไม่ได้สั่ง */
  {
    const own = await ev(() => {
      S.user = { id: 'manager', role: 'manager', name: 'ผู้จัดการ', code: '' };
      ptnPaint(); return document.getElementById('ptnBody').innerHTML;
    });
    const adm = await ev(() => {
      S.user = { id: 'admin2', role: 'manager', name: 'แอดมิน 2', code: '' };
      ptnPaint(); return document.getElementById('ptnBody').innerHTML;
    });
    t('⑩ เจ้าของเห็นปุ่ม ⚡ ดึงเดี๋ยวนี้', /ดึงเดี๋ยวนี้/.test(own));
    t('⑩ แอดมินไม่เห็นปุ่มนั้น (ปุ่มที่กดไม่ได้ ไม่ต้องขึ้น)', !/ดึงเดี๋ยวนี้/.test(adm));
    t('⑩ แต่แอดมินยังเปิดหน้าและกด 🔄 อ่านสำเนาใหม่ ได้', /อ่านสำเนาใหม่/.test(adm));
    const blocked = await ev(async () => {
      window.__posts = []; window.__alert = '';
      const oa = window.alert; window.alert = (m) => { window.__alert = String(m); };
      await ptnForce();
      window.alert = oa;
      S.user = { id: 'manager', role: 'manager', name: 'ผู้จัดการ', code: '' };
      return { posts: window.__posts.slice(), al: window.__alert };
    });
    t('⑩ แอดมินเรียก ptnForce ตรง ๆ ก็ถูกปฏิเสธในฟังก์ชัน ⛔ ไม่ยิงออก',
      blocked.posts.length === 0 && /ใช้ส่วนนี้ไม่ได้/.test(blocked.al), blocked.al);
    const forced = await ev(async () => {
      window.__posts = []; await ptnForce(); return window.__posts.slice();
    });
    t('⑩ เจ้าของกดแล้วยิง `force=1` แล้วอ่านสำเนาใหม่ต่อ',
      forced.length === 2 && forced[0].indexOf('force=1') > 0 && forced[1].indexOf('act=read') > 0,
      forced.join(' '));
    /* 👤 เจ้าของสั่งเปิดให้ sup เอง 21 ธ.ค. 69: *"ให้ sup กดปุ่มดึงเดี๋ยวนี้ได้ด้วย"* */
    const sf = await ev(async () => {
      S.user = { id: 'sup', role: 'sup', name: 'หัวหน้าเซลล์', code: '' };
      ptnPaint();
      const h = document.getElementById('ptnBody').innerHTML;
      window.__posts = []; window.__alert = '';
      const oa = window.alert; window.alert = (m) => { window.__alert = String(m); };
      await ptnForce();
      window.alert = oa;
      const p = window.__posts.slice(), al = window.__alert;
      S.user = { id: 'manager', role: 'manager', name: 'ผู้จัดการ', code: '' };
      ptnPaint();
      return { h: h, posts: p, al: al };
    });
    t('⑩ sup เห็นปุ่ม ⚡ ดึงเดี๋ยวนี้ ด้วย', /ดึงเดี๋ยวนี้/.test(sf.h), txt(sf.h).slice(0, 60));
    t('⑩ sup กดแล้วยิง `force=1` จริง ⛔ ไม่โดนปฏิเสธในฟังก์ชัน',
      sf.posts.length === 2 && sf.posts[0].indexOf('force=1') > 0 && !sf.al,
      sf.posts.join(' ') + ' | ' + sf.al);
    t('⑩ ปุ่มไม่มีคำอธิบายหลังบ้าน (แค่ชื่อปุ่ม)',
      !/ไม่มีปุ่มไหนบนหน้านี้แก้ข้อมูลของใคร|กฎข้อ/.test(txt(own)), '');
  }

  /* ════════════ ⑪ 📱 390px — ไม่มีอะไรเลยขอบการ์ด ════════════ */
  {
    await pg.setViewportSize({ width: 390, height: 900 });
    await open(READ({ promo: { state: 'ok', rec: REC('promo', PROMO()) } }), 'promo');
    const m = await ev(() => {
      const v = document.getElementById('ptnView');
      const box = v.getBoundingClientRect();
      let worst = 0, who = '';
      v.querySelectorAll('.panel,.ptn-side,.ptn-note,.ptn-warn,.ptn-bad,.ptn-good,.ptn-card,.ptn-chip,.tblwrap,table,button').forEach((el) => {
        const r = el.getBoundingClientRect();
        if (!r.width) return;
        const over = Math.round(r.right - box.right);
        if (over > worst) { worst = over; who = (el.className || el.tagName) + ''; }
      });
      return { over: worst, who: who, doc: document.documentElement.scrollWidth,
        win: window.innerWidth, tabs: document.getElementById('ptnTabs').children.length };
    });
    t('⑪ 390px: ไม่มีกล่องไหนล้นขอบ #ptnView', m.over <= 1, m.over + 'px ' + m.who);
    t('⑪ 390px: หน้าไม่เลื่อนซ้ายขวา', m.doc <= m.win + 1, m.doc + '/' + m.win);
    t('⑪ ไม่มีแถบปุ่มแท็บย่อยแล้ว (เหลือหน้าเดียว)', m.tabs === 0, m.tabs);
    const fold = await ev(() => {
      const th = document.querySelector('#ptnBody .ptn-t thead');
      const td = document.querySelector('#ptnBody .ptn-t tbody td');
      return { hid: th ? getComputedStyle(th).display : 'none',
        lbl: td ? getComputedStyle(td, ':before').content : '' };
    });
    t('⑪ 390px: ตารางพับเป็นการ์ด (ซ่อนหัวตาราง และติดป้ายชื่อช่องในแต่ละช่อง)',
      fold.hid === 'none' && /รหัส|ชื่อ|แบรนด์/.test(String(fold.lbl)), fold.hid + ' | ' + fold.lbl);
    await pg.setViewportSize({ width: 1280, height: 1000 });
  }

  /* ════════════ ⑫ ⚖️ เทียบ sell-in กับ sell-out — หัวใจของโปรเจกต์ (กฎข้อ 75–78) ════════════ */
  {
    const h = await openCmp(READ(), SELLIN());
    const T = txt(h);
    /* ⏸ หน้าเทียบถูกปิดไม่ให้กดเข้าจากแถบปุ่ม 2 ม.ค. 70 — แต่ **โค้ดยังอยู่ครบ**
       ด่านนี้เปิดหน้าตรง ๆ แล้ววัดว่ายังวาดได้จริง จะได้รู้ทันทีถ้ามันพังระหว่างปิดอยู่
       (ทั้งหมวด ⑫ ข้างล่างนี้คือด่านของหน้าเทียบ ยังทำงานเหมือนเดิมทุกข้อ) */
    t('⑫ หน้าเทียบยังวาดได้อยู่ แม้จะปิดไม่ให้กดเข้าแล้ว',
      (await ev(() => PTN_SECS.map((x) => x[0]).indexOf('cmp'))) < 0 && T.length > 50,
      'ยาว ' + T.length + ' ตัวอักษร');
    /* ① ช่วงวันมาจาก **คำตอบของเขา** ⛔ ไม่ใช่นาฬิกาวันนี้ และถูกส่งไปในคำขอจริง */
    t('⑫ ช่วงที่เทียบมาจากคำตอบ sell-out ที่ดึงมาได้ ⛔ ไม่ใช่นาฬิกาวันนี้',
      /ช่วงที่เทียบ: 2026-11-10 ถึง 2026-12-14/.test(T), T.slice(0, 300));
    const posts = await ev(() => window.__posts.slice());
    t('⑫ และขอ sell-in ด้วยช่วงเดียวกันนั้นเป๊ะ ๆ',
      posts.some((p) => /act=sellin&from=2026-11-10&to=2026-12-14\|GET$/.test(p)), posts.join(' , '));
    t('⑫ ⛔ ไม่มีคำขอไหนเป็น POST เลย (อ่านอย่างเดียวทั้งหน้า)',
      posts.every((p) => /\|GET$/.test(p)), posts.join(' , '));
    /* ② จำนวนรวม — ฝั่งบีดีรวมหลายวันต่อรหัสเอง (90+60=150) · ของเขาเป็นรายรหัสอยู่แล้ว */
    t('⑫ รวมแถวราย (วัน · รหัส) ของบีดีเป็นรายรหัส ⇒ 181 ชิ้น',
      /181/.test(T) && /122/.test(T), T.slice(0, 400));
    /* 🔻 ด่านนี้เคยบังคับว่า "ผลต่าง = 181 − 122 = 59" ซึ่ง **ผิด** — ดูเหตุผลที่ ③.5 ข้างล่าง
       (ชุดทดสอบที่ขัดกับกฎที่แก้แล้ว คือชุดทดสอบที่ต้องแก้) ⇒ ย้ายไปวัดที่การ์ดโดยตรง */
    t('⑫ ⛔ ไม่มี "+59" (ผลต่างยอดรวมทุกแถว) อยู่บนหน้านี้เลย', !/\+59/.test(T), '');
    /* ③ หกสถานะ ห้ามยุบ — ขับครบทุกอันจากฟิกซ์เจอร์เดียว */
    const st = await ev(() => Array.from(document.querySelectorAll('#ptnBody .ptn-t tbody tr'))
      .map((r) => { const c = r.children; return (c[0] ? c[0].textContent.trim() : '') + '=' +
        (c[4] ? c[4].textContent.trim() : '') + '|' + (c[7] ? c[7].textContent.trim() : ''); }));
    t('⑫ 🔵 บีดีส่งเข้ามากกว่า (รหัสที่มีทั้งสองฝั่ง เข้า 150 ออก 120)',
      st.some((x) => /^90000001=\+30/.test(x) && /บีดีส่งเข้ามากกว่า/.test(x)), st.join(' , '));
    t('⑫ 🟢 ตรงกัน ⇒ ผลต่าง 0', st.some((x) => /^90000002=0\|/.test(x) && /ตรงกัน/.test(x)), st.join(' , '));
    t('⑫ ⚫️ มีแต่ฝั่ง Choice (เขาขายของที่มีอยู่ก่อน) ⛔ ไม่ใช่ความผิดพลาด',
      st.some((x) => /^90000003=/.test(x) && /มีแต่ฝั่ง Choice/.test(x)), st.join(' , '));
    t('⑫ ⚪️ มีแต่ฝั่งบีดี (ส่งเข้าแล้วแต่ยังไม่ขายออก)',
      st.some((x) => /^90000004=/.test(x) && /มีแต่ฝั่งบีดี/.test(x)), st.join(' , '));
    /* ⚠️ ต้องวัด **ช่องนั้นจริง ๆ** ทั้งสองฝั่ง — วัดข้อความทั้งตารางจะผ่านทั้งที่ถอดด่านฝั่งเดียว
       และต้อง **ไม่ throw** เมื่อตารางหายไป ไม่งั้นด่านที่ถอดจะฆ่าชุดทดสอบแทนที่จะรายงาน */
    const nr = await ev(() => { const o = {};
      document.querySelectorAll('#ptnBody .ptn-t tbody tr').forEach((r) => { const c = r.children;
        if (c[0]) o[c[0].textContent.trim()] = [c[2] ? c[2].textContent.trim() : '', c[3] ? c[3].textContent.trim() : '']; });
      return o; });
    t('⑫ ฝั่งบีดีไม่มีแถวของรหัสนั้น ⇒ "ไม่มีแถว" ⛔ ไม่ใช่ 0 (ไม่รู้ ≠ ศูนย์)',
      /ไม่มีแถว/.test((nr['90000003'] || [''])[0]), JSON.stringify(nr));
    t('⑫ ฝั่ง Choice ไม่มีแถวของรหัสนั้น ⇒ "ไม่มีแถว" เหมือนกัน',
      /ไม่มีแถว/.test((nr['90000004'] || ['', ''])[1]), JSON.stringify(nr));
    /* ③.5 ⚖️⚖️ **ผลต่างต้องนับเฉพาะรหัสที่มีทั้งสองฝั่ง** ⛔ ไม่ใช่ผลต่างของยอดรวมทุกแถว
       🔻 บั๊กจริงที่ **ข้อมูลจริงเป็นคนจับ ฟิกซ์เจอร์เดิมจับไม่ได้** (วัด 7–11 ธ.ค. 69):
          ยอดรวมทุกแถว 5,035 − 554 = +4,481 ขณะที่รหัสที่เทียบได้จริง = −4 (คนละเครื่องหมาย)
          ⇒ ฟิกซ์เจอร์เดิมมีตัวเลขต่างกันอยู่แล้ว (59 vs 30) **แต่ไม่มีด่านไหนวัดค่าบนการ์ดเลย**
             §⑭ วัดแค่ "สี" ของมัน ⇒ บทเรียน: ด่านที่วัดแค่สี ไม่ใช่ด่านของตัวเลข
       ฟิกซ์เจอร์: บีดี 90+60+7+24 = 181 · Choice 120+7+(−5) = 122
         ทั้งสองฝั่ง = 90000001 (150 vs 120) + 90000002 (7 vs 7) ⇒ 157 − 127 = **+30**
         ข้างเดียว  = ⚪️ 90000004 (24) · ⚫️ 90000003 (−5) */
    const cd = await ev(() => Array.from(document.querySelectorAll('#ptnBody .ptn-cards .ptn-card'))
      .map((x) => x.textContent.replace(/\s+/g, ' ').trim()));
    const cdAll = cd.join(' | ');
    t('⑫ ⚖️ ผลต่างบนการ์ด = เฉพาะรหัสที่มีทั้งสองฝั่ง (+30) ⛔ ไม่ใช่ผลต่างยอดรวมทุกแถว (59)',
      /\+30\b/.test(cdAll) && !/\b59\b/.test(cdAll), cdAll);
    t('⑫ และการ์ดผลต่างบอกเองว่า ⛔ ไม่ใช่ผลต่างของยอดรวมสองช่องซ้ายมือ',
      /ไม่ใช่ผลต่างของยอดรวมสองช่องซ้ายมือ/.test(cdAll), cdAll);
    t('⑫ ยอดรวมสองช่องกำกับว่า (ทุกรหัส) และโชว์ยอดเฉพาะรหัสที่เทียบได้คู่กัน',
      (cdAll.match(/ทุกรหัส/g) || []).length === 2 &&
      /เฉพาะรหัสที่เทียบได้ 157/.test(cdAll) && /เฉพาะรหัสที่เทียบได้ 127/.test(cdAll), cdAll);
    /* ⚠️ `txt()` แทนแท็กด้วย **ช่องว่าง** ⇒ `<small>ชิ้น</small>)` กลายเป็น `ชิ้น )`
       ⇒ regex ต้องยอมให้มีช่องว่างได้ ไม่งั้นด่านจะ fail ทั้งที่หน้าจอถูก (บั๊กของเทส ไม่ใช่ของโค้ด) */
    t('⑫ กองข้างเดียวบอก **จำนวนชิ้น** ด้วย ⛔ ไม่ใช่นับแค่จำนวนรหัส',
      /1 รหัส\s*\(\s*24\s*ชิ้น\s*\)/.test(T) && /1 รหัส\s*\(\s*-5\s*ชิ้น\s*\)/.test(T), T.slice(1200, 2600));
    /* 🔑 ด่านที่สำคัญที่สุด: ตัวเลขบนจอต้องกระทบยอดกันเองได้ — เฉพาะที่เทียบได้ + ข้างเดียว = ยอดรวม */
    t('⑫ 🔑 ตัวเลขกระทบยอดกันเอง: 157+24 = 181 และ 127+(−5) = 122',
      /181/.test(cdAll) && /122/.test(cdAll), cdAll);
    /* ④ 🚫 เงินสองฝั่งห้ามลบกัน (กฎข้อ 33) */
    const th = await ev(() => Array.from(document.querySelectorAll('#ptnBody .ptn-t thead th')).map((x) => x.textContent.trim()));
    t('⑫ มีเงินสองฝั่งคนละคอลัมน์ พร้อมนิยามกำกับในหัวตาราง',
      th.indexOf('บีดี ฿ (NIV)') >= 0 && th.indexOf('Choice ฿ (รวม VAT)') >= 0, th.join(' | '));
    t('⑫ 🚫 ⛔ ไม่มีคอลัมน์ "ส่วนต่างเงิน" และมีผลต่างคอลัมน์เดียวคือชิ้น',
      !th.some((x) => /ส่วนต่าง|ต่างกัน.*฿|฿.*ต่าง/.test(x)) &&
      th.filter((x) => /ต่างกัน/.test(x)).length === 1, th.join(' | '));
    t('⑫ และบอกเหตุผลว่าปรับให้เท่ากันคำนวณไม่ได้ · จำนวนชิ้นคือตัวเทียบ',
      /นับคนละแบบ/.test(T) && /ให้เทียบกันที่ จำนวนชิ้น/.test(T), '');
    t('⑫ ⛔ ไม่เทียบเป็นลังเลยสักคอลัมน์ (ขนาดบรรจุสองฝั่งต่างกันจริง)',
      !th.some((x) => /ลัง/.test(x)), th.join(' | '));
    /* ⑤ วันที่ขาดของทั้งสองฝั่ง ⇒ ผลต่างยังไม่สะอาด */
    t('⑫ นับวันที่ขาดแยกทั้งสองฝั่ง และบอกว่าผลต่างยังไม่ใช่ตัวเลขสะอาด',
      /บีดี 0 วัน/.test(T) && /Choice 7 วัน/.test(T) && !/Choice 2 วัน/.test(T) && /ยังไม่ใช่ตัวเลขสุดท้าย/.test(T) &&
      /ไม่ได้แปลว่าขายได้ 0/.test(T), T.slice(0, 500));
    t('⑫ ⛔ ไม่มีข้อความหลังบ้านบนหน้าเทียบ (กฎข้อ / ความยาวลิสต์ / โดยโครงสร้าง)',
      !/กฎข้อ|ความยาวลิสต์|โดยโครงสร้าง|เงินคือบริบท/.test(T), '');
    /* ⑥ ผลต่าง ≠ ของคงเหลือ */
    t('⑫ ⛔ บอกว่าผลต่างไม่ใช่ของคงเหลือในร้าน',
      /ไม่ใช่ของคงเหลือในร้าน/.test(T) && !th.some((x) => /คงเหลือ/.test(x)), '');
    /* ⑦ ของแถม / ของคืน เป็นกองแยก พร้อมจำนวนที่ "ไม่รู้" */
    t('⑫ ของแถมและของคืนเป็นกองแยก ⛔ ไม่บวกเข้ายอดขาย และบอกจำนวนแถวที่ไม่รู้',
      /ของแถมและของคืนไม่รวมในยอดขาย/.test(T) &&
      /อีก 2 แถวไม่ทราบ/.test(T) && /อีก 2 แถวยังรวมของคืนอยู่/.test(T), T.slice(0, 900));
    /* ⑧ ชุดรวมหลายรหัสของเขา (กฎข้อ 25) */
    t('⑫ บอกว่ารายการที่จับคู่รหัสไม่ได้ ⛔ ไม่ได้นับรวมในตาราง ⇒ ยอดขายออกต่ำกว่าจริง',
      /ไม่ได้อยู่ในตาราง/.test(T) && /ต่ำกว่าจริง/.test(T), '');
    /* ⑨ ไม่มี [object Object] */
    t('⑫ ⛔ ไม่มี [object Object] บนหน้าเทียบ', h.indexOf('[object Object]') < 0, '');
    /* ⑩ อ่านอย่างเดียว — state เหมือนเดิมเป๊ะ */
    const same = await ev(() => {
      const a = JSON.stringify({ C: CSTOCK, D: DATA, O: ORDERS, P: POSTATUS });
      ptnFind('ก'); ptnSetSec('cmp'); ptnFind('');
      return a === JSON.stringify({ C: CSTOCK, D: DATA, O: ORDERS, P: POSTATUS });
    });
    t('⑫ อ่านอย่างเดียว — state เหมือนเดิมทุกไบต์หลังกด/ค้น', same, '');
    /* ⑪ ค้นด้วย `bdHit` */
    /* ⚠️ `(el||{}).textContent||''` ทั้งที่ปกติมีอยู่ — เพราะตอน **ถอดด่านเพื่อพิสูจน์** กล่องนี้
       หายไป แล้ว `null.textContent` จะฆ่าชุดทดสอบทั้งไฟล์ ทำให้ด่านที่เหลือดูเหมือนไม่มีใครตรวจ
       (บทเรียน `borrow`/`butgt` — ต้องใช้ตั้งแต่ตอนเขียนเทส ไม่ใช่ตอนถอดด่าน) */
    const f = await ev(() => { ptnFind('90000001'); const n = document.querySelectorAll('#ptnList .ptn-t tbody tr').length;
      ptnFind('ไม่มีรหัสนี้'); const el = document.getElementById('ptnList');
      const miss = String((el && el.textContent) || ''); ptnFind('');
      return { n: n, miss: miss }; });
    t('⑫ ค้นแล้วแคบลงเหลือแถวเดียว และเขียนทับเฉพาะ #ptnList', f.n === 1, f.n);
    t('⑫ ค้นไม่เจอ ⇒ บอกเป็นคำพูด ⛔ ไม่ปล่อยว่าง', /ไม่เจอ|ไม่พบ/.test(f.miss), f.miss.slice(0, 120));
  }

  /* ════════════ ⑬ หน้าเทียบ: สถานะที่เหลือ และกรณีที่ยังเทียบไม่ได้ ════════════ */
  {
    /* ⚠️ ฝั่งเขาส่งจำนวนมาเป็นค่าว่าง ⇒ **เทียบไม่ได้** ⛔ ไม่ใช่ 0 (สถานะที่หก) */
    const s = SALES(); s.rows[0].qty_pieces = null;
    const h = await openCmp(READ({ sales: { state: 'ok', rec: REC('sales', s,
      { line_sum_check: 'ok', row_count_check: 'ok', lines: 3, lines_unjoinable: 0 }) } }), SELLIN());
    const T = txt(h);
    t('⑬ ฝั่งหนึ่งส่งจำนวนเป็นค่าว่าง ⇒ "เทียบไม่ได้" ⛔ ไม่ใช่ลบกันเป็น 0',
      /เทียบไม่ได้/.test(T), T.slice(0, 400));
    t('⑬ และนับไว้ในแถบ "แถวที่ไม่ได้อยู่ในตัวเลขต่างกัน" ⛔ ไม่หายไปเงียบ ๆ',
      /รหัสที่ไม่ได้นับใน/.test(T) && /1 รหัส.{0,80}เทียบไม่ได้/.test(T), T.slice(0, 1200));
    t('⑬ ตัวตรวจตรงทั้งสองตัว ⇒ ไม่มีแถบแดงข้อมูลไม่ครบ',
      !/ข้อมูลรอบนี้มาไม่ครบ/.test(T), '');

    /* 🛒 ฝั่งบีดียังไม่เคยเผยแพร่ ⇒ ต้องบอกว่า **แอดมินอัพไฟล์** ⛔ ไม่ใช่แก้โค้ด (กฎข้อ 45) */
    const h2 = await openCmp(READ(), { __http: 503, ok: false, error: 'not_published_yet',
      why: 'ฝั่งบีดียังไม่ได้เผยแพร่ยอดขายรอบแรก' });
    const T2 = txt(h2);
    t('⑬ sell-in ยังไม่ได้เผยแพร่ ⇒ บอกให้แอดมินอัพไฟล์ยอดขาย ⛔ ไม่ใช่แก้โค้ด',
      /ยังโหลดยอดที่บีดีขายให้ Choice ไม่ได้/.test(T2) && /แอดมินอัพไฟล์ยอดขายรายวันหนึ่งครั้ง/.test(T2) &&
      !/แก้โค้ด/.test(T2), T2.slice(0, 400));
    t('⑬ ⛔ ไม่วาดตารางเทียบทั้งที่อ่านได้ข้างเดียว',
      await ev(() => !document.querySelector('#ptnBody .ptn-t')), '');

    /* ⏳ ยังไม่เคยดึง sell-out สำเร็จ ⇒ ไม่มีช่วงวัน ⇒ ⛔ ไม่เดาช่วงจากนาฬิกา */
    const h3 = await openCmp(READ({ sales: { state: 'never' } }), SELLIN());
    const T3 = txt(h3);
    t('⑬ ไม่มีสำเนา sell-out ⇒ "ยังไม่มีช่วงวันให้เทียบ" ⛔ ไม่เดาช่วงจากนาฬิกาวันนี้',
      /ยังไม่มีข้อมูลยอดขายออกของร้าน Choice ให้เทียบ/.test(T3), T3.slice(0, 300));
    const p3 = await ev(() => window.__posts.filter((p) => /act=sellin/.test(p)).length);
    t('⑬ และ ⛔ ไม่ยิงขอ sell-in เลยเมื่อยังไม่รู้ช่วง', p3 === 0, p3);

    /* 🕓 หางของช่วงยังไม่นิ่ง — ของเขาเขียนวันละครั้ง + ซ่อมย้อนหลัง 7 วัน */
    const s4 = SALES(); s4.complete_through = '2026-12-11';
    const h4 = await openCmp(READ({ sales: { state: 'ok', rec: REC('sales', s4) } }), SELLIN());
    const T4 = txt(h4);
    t('⑬ ข้อมูลฝั่งหนึ่งยังไม่ถึงปลายช่วง ⇒ บอกว่าหางของช่วงยังไม่นิ่ง',
      /ข้อมูลถึงวันที่/.test(T4) && /ช่วงท้ายยังอาจเปลี่ยนได้/.test(T4), T4.slice(0, 600));
    t('⑬ ⛔ หน้านี้ไม่เขียนคำว่า "วันนี้" ที่ไหนเลย',
      !/(^|[^ก-๙a-zA-Z])วันนี้([^ก-๙a-zA-Z]|$)/.test(T4.replace(/นาฬิกาวันนี้/g, '')) ||
      /ไม่เขียนคำว่า "วันนี้"/.test(T4), T4.slice(0, 200));
  }

  /* ════════════ ⑭ หน้าเทียบที่ 390px ════════════ */
  {
    await pg.setViewportSize({ width: 390, height: 820 });
    await openCmp(READ(), SELLIN());
    const m = await ev(() => {
      const v = document.getElementById('ptnView');
      const r = v.getBoundingClientRect(); let over = 0, who = '';
      v.querySelectorAll('div,table,input,button,span,td,th').forEach((e) => {
        const b = e.getBoundingClientRect();
        if (b.width && b.right - r.right > over) { over = b.right - r.right; who = e.className || e.tagName; }
      });
      return { over: Math.round(over), who: who, doc: document.documentElement.scrollWidth,
        win: window.innerWidth, tabs: document.querySelectorAll('#ptnTabs button').length };
    });
    t('⑭ 390px: หน้าเทียบไม่มีกล่องไหนล้นขอบ', m.over <= 1, m.over + 'px ' + m.who);
    t('⑭ 390px: หน้าไม่เลื่อนซ้ายขวา', m.doc <= m.win + 1, m.doc + '/' + m.win);
    t('⑭ ไม่มีแถบปุ่มแท็บย่อยแล้ว (เหลือหน้าเดียว)', m.tabs === 0, m.tabs);
    const fold = await ev(() => {
      const th = document.querySelector('#ptnBody .ptn-t thead');
      const td = document.querySelector('#ptnBody .ptn-t tbody td');
      return { hid: th ? getComputedStyle(th).display : 'none',
        lbl: td ? getComputedStyle(td, ':before').content : '' };
    });
    t('⑭ 390px: ตารางเทียบพับเป็นการ์ด พร้อมป้ายชื่อช่อง',
      fold.hid === 'none' && /รหัส/.test(String(fold.lbl)), fold.hid + ' | ' + fold.lbl);
    /* 🎨 สีของผลต่างต้องพูดเรื่องเดียวกับไอคอนสถานะ ⛔ "เข้ามากกว่า" ไม่ใช่สีแดงของ `.ptn-b`
       ⇒ วัดเทียบกับสีแดงจริงที่หน้าอื่นใช้แทน "ผิดพลาด" ⛔ ไม่ใช่แค่ "ไม่ใช่เทา" */
    const col = await ev(() => {
      const el = document.querySelector('#ptnBody .ptn-cards .ptn-card b span');
      const ref = document.createElement('span'); ref.className = 'ptn-b';
      document.body.appendChild(ref); const bad = getComputedStyle(ref).color; ref.remove();
      return { got: el ? getComputedStyle(el).color : '', bad: bad };
    });
    t('⑭ ตัวเลขผลต่างบนการ์ดไม่โดนกฎ .ptn-card span ทับจนกลายเป็นเทา',
      col.got !== '' && col.got !== 'rgb(90, 102, 120)', col.got);
    t('⑭ และ "บีดีส่งเข้ามากกว่า" ⛔ ไม่ใช่สีแดงของความผิดพลาด (เป็นเรื่องปกติ)',
      col.got !== col.bad, col.got + ' vs ' + col.bad);
    await pg.setViewportSize({ width: 1280, height: 1000 });
  }

  t('⚠️ ไม่มี JS error ระหว่างทาง', errs.length === 0, errs.join(' | '));

  await b.close();
  let bad = 0;
  for (const [ok, n, x] of A) { if (!ok) bad++; console.log((ok ? '✓ ' : '✗ ') + n + (ok ? '' : '   → ' + x)); }
  console.log('\n' + A.length + ' checks · ' + (A.length - bad) + ' pass · ' + bad + ' fail');
  console.log(bad ? 'FAIL' : 'ALL PASS');
  process.exit(bad ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
