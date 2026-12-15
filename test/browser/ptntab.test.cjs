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
    t('① แท็บเดียว role manager เท่านั้น', g.tabs.join(',') === 'ptn:manager', g.tabs.join(','));
    const seen = await ev(() => {
      const out = {};
      for (const r of ['manager', 'sales', 'sup', 'wh', 'ds']) {
        S.user = { id: r === 'manager' ? 'manager' : r + '1', role: r, name: r, code: '' };
        out[r] = TAB_GROUPS.filter((x) => x.k === 'ptn').some((gr) => gr.tabs.some((x) => tabOk(x)));
      }
      S.user = { id: 'manager', role: 'manager', name: 'ผู้จัดการ', code: '' };
      return out;
    });
    t('① เฉพาะ manager เห็นแท็บนี้ — เซลล์/ซุป/คลัง/สายส่ง ไม่เห็นเลย',
      seen.manager === true && !seen.sales && !seen.sup && !seen.wh && !seen.ds, JSON.stringify(seen));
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
  }

  /* ════════════ ② 🔌 สถานะท่อ — สามคำถามแยกกัน ════════════ */
  let pipe = '';
  {
    pipe = await open(READ(), 'pipe');
    const T = txt(pipe);
    t('② ถามสามชั้น: ① ตั้งค่า ② เขาเปิดเส้นไหน ③ รอบล่าสุด (กฎข้อ 45)',
      /① ตั้งค่าขาออกของบีดี/.test(T) && /② สัญญาของ Choice/.test(T) && /③ รอบดึงล่าสุด/.test(T), T.slice(0, 120));
    t('② env บอกเป็น "ตั้งหรือยัง" และบอกชัดว่าค่าจริงไม่ออกมา',
      /PARTNER_TOKEN_OUT ตั้งไว้แล้ว/.test(T) && /ค่าจริงไม่เคยออกมาจากเซิร์ฟเวอร์/.test(T), T.slice(0, 200));
    /* ⚠️ ต้องวัดในกล่อง "ต้องทำอะไรต่อ" จริง ⛔ ไม่ใช่ข้อความทั้งหน้า — เพราะเหตุผลของแถวในตาราง
       ก็เอ่ยคำเดียวกัน ⇒ ถอดรายการที่ต้องทำออกแล้วด่านจะยังผ่าน */
    const todo = await ev(() => Array.from(document.querySelectorAll('#ptnBody .ptn-tdo')).map((e) => e.textContent).join(' | '));
    t('② 401 ⇒ กล่อง "ต้องทำอะไรต่อ" บอกให้เช็ก IN\/OUT สลับกันก่อนอย่างอื่น',
      /สลับกัน/.test(todo) && /PARTNER_TOKEN_OUT/.test(todo), todo.slice(0, 160));
    t('② 401 ⇒ บอกด้วยว่าไม่ได้เขียนทับสำเนาเดิม (อ่านไม่ได้ ≠ ข้อมูลหาย)',
      /ไม่ได้เขียนทับสำเนาเดิม/.test(T), '');
    t('② เส้นที่เขายังไม่เปิด ขึ้นว่า "ข้าม: planned" ⛔ ไม่ใช่ความผิดพลาด',
      /ข้าม: planned/.test(T) && /ไม่ใช่ความผิดพลาด/.test(T), '');
    t('② สัญญาของเขาขึ้นเป็นชิป และกำกับว่าไม่ใช่สารบัญทั้งระบบ',
      /sales · open/.test(T) && /promo · planned/.test(T) && /ไม่ใช่สารบัญของทั้งระบบ/.test(T), '');
    t('② บอกว่าตารางนี้คือ "รอบล่าสุด" ⛔ ไม่ใช่สถานะตอนนี้', /ไม่ได้แปลว่าตอนนี้ยังเป็นอย่างนั้น/.test(T), '');
    t('② ⛔ ไม่มีที่ไหนเขียนว่า "เชื่อมแล้ว" (กฎข้อ 66)', !/เชื่อมแล้ว|เชื่อมสำเร็จ|เชื่อมครบ/.test(T), '');
    t('② บอกว่าทิศกลับกันต้องให้ "คน" อัพไฟล์ ⛔ ไม่ใช่แก้โค้ด',
      /ให้แอดมินอัพ/.test(T) && /ไฟล์สต็อก/.test(T) && /ใบเปล่า\/Confirm|ใบเปล่า/.test(T), '');
    t('② และยอมรับตรง ๆ ว่าหน้านี้มองไม่เห็นว่าอัพไปหรือยัง (กฎข้อ 30)',
      /หน้านี้มองไม่เห็นว่าทำไปหรือยัง/.test(T), '');
    t('② ทิศทางเขียนกำกับทุกหน้า (กฎข้อ 16)', /เป็นของ ร้าน Choice/.test(T) && /ไม่ใช่ของบีดี/.test(T), '');
    t('② ตารางความหมายอ่านจากสัญญาของเขา ⛔ ไม่พิมพ์ซ้ำในโค้ดเรา',
      /sell-in ↔ sell-out/.test(T), '');
  }
  /* env ไม่ครบ ⇒ บอกชื่อตัวแปรที่ขาด และขึ้นในรายการต้องทำ */
  {
    const h = await open(READ({ env: { PARTNER_BASE_CHOICE: false, PARTNER_TOKEN_OUT: true } }), 'pipe');
    const T = txt(h);
    t('② env ขาด ⇒ 🔴 บอกชื่อตัวแปร และบอกว่าใครต้องไปตั้ง',
      /PARTNER_BASE_CHOICE ยังไม่ได้ตั้ง/.test(T) && /เจ้าของ ต้องตั้ง/.test(T), T.slice(0, 160));
    t('② และมีกล่อง "ต้องทำอะไรต่อ" ขึ้นบนสุด', /ต้องทำอะไรต่อ/.test(T), '');
  }
  /* ยังไม่เคยมีรอบดึงเลย */
  {
    const h = await open(READ({ last: null }), 'pipe');
    const T = txt(h);
    t('② ไม่เคยมีรอบดึงเลย ⇒ บอกเป็นคำพูด ⛔ ไม่ใช่ตารางเปล่า',
      /ยังไม่เคยมีรอบดึงเลย/.test(T) && /รีเฟรชหน้าเว็บ/.test(T), T.slice(0, 160));
  }
  /* รหัสสถานะอื่น ๆ — 404 / 503 / 429 / 0 ต้องคนละข้อความ */
  {
    const L = { at: AT, by: '', pending: ['stock'], meta: { http: 200, source: 'cache' },
      feeds: {
        sales: { http: 404, saved: false, why: 'ฝั่ง Choice ยังไม่ได้สร้างเส้นนี้ ⛔ ไม่ใช่ระบบพัง และ ⛔ ไม่ใช่ที่อยู่ผิด' },
        promo: { http: 503, saved: false, why: 'ฝั่ง Choice ยังไม่ได้ตั้งค่า env ของเขา หรือรหัสสั้นกว่า 20 ตัวอักษร' },
        stock: { http: 429, saved: false, retry_at: AT + 900000, why: 'ยิงถี่เกินเพดานของเขา' },
      } };
    const h = await open(READ({ last: L }), 'pipe');
    const T = txt(h);
    t('② 404 · 503 · 429 คนละเหตุผล ⛔ ไม่ยุบรวมกัน',
      /ยังไม่ได้สร้างเส้นนี้/.test(T) && /ยังไม่ได้ตั้งค่า env ของเขา/.test(T) && /ยิงถี่เกินเพดาน/.test(T), '');
    t('② 503 ของเขา ⇒ บอกว่าเป็น env **ของเขา** ⛔ ไม่ใช่ของบีดี (กฎข้อ 65)',
      /ฝั่งเขา ยังไม่ได้ตั้ง env ของเขา/.test(T) || /ฝั่งเขา.{0,20}env ของเขา/.test(T), T.slice(0, 400));
    t('② 429 ⇒ บอกเวลาที่ต้องรอ', /รอถึง/.test(T), '');
    t('② เส้นที่ยกยอดไปรอบหน้า ถูกบอกว่าข้อมูลไม่ได้หาย',
      /ยิงเป็นคิวแรกของรอบหน้า/.test(T) && /ข้อมูลไม่ได้หาย/.test(T), '');
    t('② สัญญาที่ใช้สำเนาเก่า ⇒ บอกว่าใช้ของเก่า', /ใช้สำเนาเก่า/.test(T), '');
  }

  /* ════════════ ③ สามสถานะของกระจก ห้ามยุบเป็นสอง ════════════ */
  {
    const a = await open(READ({ stock: { state: 'never' } }), 'stock');
    t('③ `never` ⇒ "ยังไม่เคยดึงเส้นนี้สำเร็จ" และบอกว่าไม่ได้แปลว่าไม่มีสต็อก',
      /ยังไม่เคยดึงเส้นนี้สำเร็จ/.test(txt(a)) && /ไม่ได้แปลว่าไม่มีสต็อก/.test(txt(a)), txt(a).slice(0, 200));
    const c = await open(READ({ stock: { state: 'unreadable' } }), 'stock');
    t('③ `unreadable` ⇒ คนละข้อความ และบอกว่า ⛔ ไม่ได้แปลว่าสต็อกหาย',
      /อ่านสำเนาที่เก็บไว้ไม่ได้/.test(txt(c)) && /ไม่ได้แปลว่าสต็อกหาย/.test(txt(c)), txt(c).slice(0, 200));
    t('③ สองสถานะนี้ไม่ใช่ข้อความเดียวกัน', txt(a) !== txt(c));
    const noRows = { state: 'ok', rec: REC('stock', { ok: true, as_of: 'x' }) };
    const d = await open(READ({ stock: noRows }), 'stock');
    t('③ ไม่มีคีย์ `rows` เลย ⇒ บอกว่าคนละเรื่องกับ `rows: []`',
      /ไม่มีคีย์/.test(txt(d)) && /rows: \[\]/.test(txt(d)), txt(d).slice(0, 220));
    const e = await open(READ({ stock: { state: 'ok', rec: REC('stock', { ok: true, rows: [] }) } }), 'stock');
    t('③ `rows: []` ⇒ "ดึงมาได้ แต่ไม่มีแถว" เป็นข้อเท็จจริง ⛔ ไม่ใช่ความผิดพลาด',
      /ไม่มีแถวสักแถว/.test(txt(e)) && /ไม่ใช่ความผิดพลาด/.test(txt(e)), txt(e).slice(0, 200));
    t('③ สี่ข้อความนี้ต่างกันครบ ⛔ ไม่มีคู่ไหนยุบเป็นอันเดียว',
      new Set([txt(a), txt(c), txt(d), txt(e)]).size === 4);
  }

  /* ════════════ ④ 📦 สต็อกร้าน Choice ════════════ */
  let st = '';
  {
    st = await open(READ(), 'stock');
    const T = txt(st);
    t('④ ⛔ บอกว่าคงเหลือกับขายได้ตอนนี้เป็นสองคำถาม ห้ามบวก ห้ามใช้แทนกัน (กฎข้อ 11)',
      /เป็นสองคำถาม/.test(T) && /ห้ามบวกกัน/.test(T) && /ห้ามใช้แทนกัน/.test(T), '');
    t('④ ค่าติดลบคงไว้ตามจริง ⛔ ไม่ปัดเป็น 0', /-9,600/.test(T), T.slice(0, 400));
    t('④ และบอกบนจอว่าค่าติดลบเป็นของจริง', /ค่าติดลบเป็นของจริง/.test(T), '');
    t('④ `null` ขึ้นว่า "ไม่รู้" ⛔ ไม่ใช่ 0', /ไม่รู้/.test(T), '');
    /* 🔻 **เปลี่ยน 15 ธ.ค. 69** — ด่านเดิมบังคับให้หน้าจอเขียนว่าหน่วย "ยังไม่เคยเคาะกัน" ซึ่ง
       **ผิดเองไปแล้วตั้งแต่รอบที่ 18** ที่เขาเคาะมาเป็นตารางว่าสองช่องจำนวนเป็นชิ้นทั้งคู่
       ⇒ ชุดทดสอบที่ขัดกับกฎที่แก้แล้ว **คือชุดทดสอบที่ต้องแก้** (กฎข้อ 30 ตระกูลเดียวกัน
          แต่เกิดกับ *ด่าน* ไม่ใช่กับข้อความ — บทเรียนเดียวกับ §⑮ ของ `partner.test.mjs`) */
    t('④ บอกว่าสองช่องจำนวนเป็น "ชิ้น" ทั้งคู่ ⛔ ไม่ใช่ "ยังไม่เคาะหน่วย" อีกต่อไป',
      /เป็น "ชิ้น" ทั้งคู่/.test(T) && !/ยังไม่เคยเคาะกัน/.test(T), T.slice(0, 500));
    t('④ บอกว่า "ขายได้ตอนนี้" คือยอดหลังหักที่ลูกค้าจองไว้ ⛔ ไม่ใช่ของบนชั้น',
      /หักที่ลูกค้าจองไว้/.test(T) && /ไม่ใช่ของบนชั้น/.test(T), '');
    t('④ บอกว่ารหัสที่ไม่มีแถวเลย = ไม่อยู่ในชีทเขา ⛔ ไม่ใช่ของหมด ⛔ ไม่ใช่ตกหล่น',
      /ไม่มีแถวเลย/.test(T) && /ไม่ใช่ตกหล่น/.test(T), '');
    t('④ ช่องที่เรารู้จักแต่ feed ไม่ส่งมา ถูกรายงาน (pack_size)',
      /ช่องที่เราเคยรู้จักแต่รอบนี้ feed ไม่ได้ส่งมา/.test(T) && /pack_size/.test(T), '');
    /* ⚠️ ต้องวัด **หัวคอลัมน์และเซลล์ที่เรนเดอร์จริง** ⛔ ไม่ใช่แค่บรรทัดหมายเหตุ ไม่งั้นถอด
       คอลัมน์ออกแล้วด่านยังผ่าน เพราะหมายเหตุยังเอ่ยชื่อช่องนั้นอยู่ (บทเรียนกฎข้อ 74 ②) */
    const cells = await ev(() => {
      const rows = Array.from(document.querySelectorAll('#ptnBody .ptn-t tbody tr'));
      const cellOf = (i, l) => { const e = rows[i] && rows[i].querySelector('td[data-l="' + l + '"]'); return e ? e.innerHTML : ''; };
      const titleOf = (i, l) => { const e = rows[i] && rows[i].querySelector('td[data-l="' + l + '"] span'); return e ? (e.getAttribute('title') || '') : ''; };
      return {
        heads: Array.from(document.querySelectorAll('#ptnBody .ptn-t thead th')).map((e) => e.textContent),
        qty0: cellOf(0, 'คงเหลือในคลังหลัก'), av0: cellOf(0, 'ขายได้ตอนนี้ (หักที่จองแล้ว)'),
        cases0: cellOf(0, 'คิดเป็นลัง'), why0: titleOf(0, 'เหตุผลที่ไม่รู้จำนวน'),
        why2: cellOf(2, 'เหตุผลที่ไม่รู้จำนวน'), zort2: cellOf(2, 'อยู่ในระบบคลัง'),
      };
    });
    const heads = cells.heads;
    /* 🔴 **ด่านของบั๊กที่เพิ่งแก้** — `PTN_COLS.stock` เคยตั้งชื่อไทยไว้บน `stock`/`availablestock`
       ซึ่งเป็นชื่อคอลัมน์ในระบบคลังของเขา ⇒ ถ้ากลับไปผิด สองช่องนี้จะถูกฟ้องว่า "หายไป" และ
       ขึ้นเป็นคอลัมน์ชื่อดิบแทน ⇒ ด่านนี้จับทั้งสองอาการพร้อมกัน */
    t('④ ใช้ชื่อช่องของ feed จริง ⛔ ไม่ใช่ชื่อคอลัมน์ในระบบคลังของเขา',
      heads.indexOf('คงเหลือในคลังหลัก') >= 0 && heads.indexOf('ขายได้ตอนนี้ (หักที่จองแล้ว)') >= 0 &&
      !/qty_pieces|available_pieces/.test(heads.join(',')) && !/qty_pieces|available_pieces/.test(T),
      heads.join(','));
    t('④ เติมหน่วย "ชิ้น" ให้สองช่องจำนวน (เขาเคาะมาแล้ว) ⛔ ไม่เติมให้ช่องลังที่หัวคอลัมน์บอกหน่วยอยู่แล้ว',
      /ชิ้น/.test(cells.qty0) && /ชิ้น/.test(cells.av0) && !/ลัง/.test(cells.cases0),
      cells.qty0 + ' | ' + cells.av0 + ' | ' + cells.cases0);
    t('④ ช่องเหตุผลที่ว่าง = "รู้จำนวนอยู่แล้ว" ⛔ ไม่ใช่ "ไม่ได้กรอก" (กลับทางกับช่องอื่นใน feed เดียวกัน)',
      /รู้จำนวนอยู่แล้ว/.test(cells.why0), cells.why0);
    t('④ เหตุผลที่มีข้อความ ขึ้นค่าดิบ + บอกว่า ⛔ ไม่ได้แปลว่าของหมด',
      /not_in_zort/.test(cells.why2) && /ไม่ได้แปลว่าของหมด/.test(cells.why2), cells.why2);
    t('④ `in_zort:false` ⇒ "ไม่เจอในระบบคลัง" พร้อมบอกว่าจำนวนทุกช่องเป็น null',
      /ไม่เจอในระบบคลัง/.test(cells.zort2), cells.zort2);
    t('④ ช่องที่ feed ส่งมาเกิน ขึ้นเป็นคอลัมน์จริงด้วยชื่อดิบ ⛔ ไม่ตัดทิ้ง',
      heads.indexOf('warehouse') >= 0 && /ช่องที่ feed ส่งมาเกิน/.test(T), heads.join(','));
    t('④ บอกวันที่ของสำเนา', /สำเนานี้ดึงมาเมื่อ/.test(T), '');
  }

  /* ════════════ ⑤ 🎁 โปรของ Choice — หกกฎของกฎข้อ 51 ════════════ */
  let pr = '';
  {
    pr = await open(READ({ promo: { state: 'ok', rec: REC('promo', PROMO()) } }), 'promo');
    const T = txt(pr);
    t('⑤ ⛔ ประกาศว่าเป็น "ตัวทานเท่านั้น ไม่ใช่ตัวตั้ง" (กฎข้อ 20)',
      /ตัวทาน/.test(T) && /ไม่ใช่ตัวตั้งในการคำนวณ/.test(T), '');
    /* ⚠️ ด่านพวกนี้ต้องวัด **ช่องในตาราง** ⛔ ไม่ใช่ข้อความทั้งหน้า — ไม่งั้นแถบอธิบายด้านบน
       จะทำให้ด่านผ่านทั้งที่ช่องในตารางพังไปแล้ว (บทเรียน "วัด DOM ที่เรนเดอร์จริง") ⇒ ใช้
       `title` ของแต่ละช่อง ซึ่งเขียนอยู่ใน `ptnCell` ที่เดียวและไม่ซ้ำกับที่ไหนในหน้า */
    const cellTi = async (s) => ev((x) => {
      const td = Array.from(document.querySelectorAll('#ptnBody .ptn-t tbody td'));
      return td.some((e) => (e.innerHTML || '').indexOf(x) >= 0);
    }, s);
    t('⑤ ① `free_codes: []` ⇒ ช่องนั้นขึ้น "ไม่ได้กรอก" ⛔ ห้ามอ่านว่าแถมตัวเอง',
      /⛔ ไม่ได้กรอก/.test(T) && await cellTi('title="กฎข้อ 51 ①'), '');
    t('⑤ ② `buy_pieces: null` ⇒ ช่องนั้นขึ้น "แปลงไม่ได้" และ ⛔ ไม่เอาค่าดิบ 160 มาแทน',
      await cellTi('title="แปลงเป็นชิ้นไม่ได้') && /แปลงไม่ได้/.test(T), '');
    t('⑤ ② `qty_unit: null` ⇒ ช่องนั้นขึ้น "ไม่รู้หน่วย" ⛔ ไม่เดาเป็นลัง',
      await cellTi('title="ทีมงานเขาไม่ได้เลือกหน่วย'), '');
    t('⑤ ③ `promo_type:"unknown"` ขึ้นเป็น *ค่า* ในช่องนั้น และนับไว้ด้วย',
      /unknown/.test(T) && await cellTi('title="เป็น *ค่า* ไม่ใช่ความว่าง') && /อ่านชนิดโปรไม่ออก/.test(T), '');
    t('⑤ นับช่องว่างให้เห็นเป็นการ์ด (ไม่ได้กรอกรหัสของแถม 2 · ไม่ได้เลือกหน่วย 1)',
      /ไม่ได้กรอกรหัสของแถม/.test(T) && /ไม่ได้เลือกหน่วย/.test(T), '');
    t('⑤ ⛔ ห้ามเอาช่องส่วนลดไปคำนวณ (หน่วย/ฐานยังไม่ยืนยัน — กฎข้อ 43)',
      /ห้ามเอาไปคำนวณ/.test(T) && /ยังไม่ยืนยัน/.test(T), '');
    t('⑤ `complete_through` ว่าง ⇒ บอกว่าถูกต้องแล้วโดยตั้งใจ (กฎข้อ 40)',
      /ถูกต้องแล้วโดยตั้งใจ/.test(T) && /ยังไม่มีใครพิมพ์/.test(T), '');
    t('⑤ `last_edited` ว่าง ⇒ ⛔ อย่าสรุปว่าไม่เคยแก้',
      /อย่าสรุปว่าไม่เคยแก้/.test(T), '');
    t('⑤ `promo_name` ขึ้นตามที่คนพิมพ์ และกำกับว่าคนพิมพ์',
      /ซื้อ 6 แถม 1 ธันวา/.test(T) && /ชื่อโปร \(คนพิมพ์\)/.test(T), '');
    const bad = await open(READ({ promo: { state: 'ok', rec: REC('promo',
      Object.assign(PROMO(), { meta: { products: { ok: false, columns_locked: false },
        registry: { key_present: false, last_edited: null } } })) } }), 'promo');
    const B = txt(bad);
    t('⑤ ⑤ `products.ok:false` ⇒ คนละข้อความ และบอกว่า ⛔ ไม่ใช่ชีทไม่ได้กรอก',
      /อ่านรายชื่อสินค้าของตัวเองไม่สำเร็จ/.test(B) && /ไม่ใช่ เพราะทีมงานไม่ได้กรอก/.test(B), B.slice(0, 300));
    t('⑤ `columns_locked:false` ⇒ เตือนว่าขนาดบรรจุรอบนั้นเชื่อไม่ได้',
      /columns_locked:false/.test(B) && /เชื่อถือไม่ได้/.test(B), '');
    t('⑤ `key_present:false` ⇒ "ยังไม่เคยกรอกสักรายการ" เป็นข้อเท็จจริง',
      /ยังไม่เคยกรอกสักรายการ/.test(B), '');
  }

  /* ════════════ ⑥ 💰 ขายออกของ Choice ════════════ */
  let sa = '';
  {
    sa = await open(READ(), 'sales');
    const T = txt(sa);
    t('⑥ ประกาศว่าเป็น sell-out ของเขา ⛔ ไม่ใช่ sell-in ของบีดี (กฎข้อ 16)',
      /sell-out ของ Choice/.test(T) && /ไม่ใช่ sell-in ของบีดี/.test(T), '');
    t('⑥ ขอบเขตร้านอ่านจากสัญญาของเขา (กฎข้อ 14)',
      /เลขนี้คือยอดของร้านอะไรรวมกัน/.test(T) && /รวมร้านตัวแทน/.test(T), '');
    t('⑥ 🚫 ห้ามเอาเงินสองฝั่งมาหักกันต่อรหัส และบอกว่าจำนวนชิ้นคือตัวเทียบ (กฎข้อ 33)',
      /ห้ามเอาเงินสองฝั่งมาหักกันต่อรหัส/.test(T) && /จำนวนชิ้นคือตัวเทียบ เงินคือบริบท/.test(T), '');
    t('⑥ บอกว่ายอดเขารวม VAT และยังไม่หักส่วนลดระดับบิล',
      /รวม VAT/.test(T) && /ไม่หักส่วนลดระดับบิล/.test(T), '');
    t('⑥ `returns_deducted:false` ⇒ บอกว่าเป็นยอดก่อนหักของคืน (กฎข้อ 27)',
      /ก่อนหักของที่ลูกค้าคืน/.test(T), '');
    const cellSa = async (x) => ev((s) => {
      const td = Array.from(document.querySelectorAll('#ptnBody .ptn-t tbody td'));
      return td.some((e) => (e.innerHTML || '').indexOf(s) >= 0);
    }, x);
    t('⑥ `gift_pieces: null` ⇒ ช่องนั้นขึ้น "ไม่เคยเก็บ" ⛔ ไม่ใช่แถม 0 (กฎข้อ 34)',
      await cellSa('title="แคชของเขาไม่เคยเก็บของแถมไว้') && /ไม่ใช่ "แถม 0"/.test(sa), '');
    t('⑥ ของแถมเป็นกองแยก ⛔ ไม่บวกเข้าจำนวนขายและไม่บวกเข้ายอดเงิน',
      /ของแถมเป็นกองแยก/.test(T) && /ไม่บวกเข้ากับยอดเงิน/.test(T), '');
    t('⑥ `qty_cases: null` ⇒ ช่องนั้นขึ้น "คิดเป็นลังไม่ได้" ⛔ ไม่คำนวณจาก pack_size (กฎข้อ 24)',
      await cellSa('title="ไม่รู้ขนาดบรรจุ') && /คิดเป็นลังไม่ได้/.test(T), '');
    t('⑥ สามอย่างห้ามยุบเป็นสอง: ไม่มีข้อมูล / 0 จริง / มีตัวเลข (กฎข้อ 23)',
      /สามอย่างนี้ห้ามยุบเป็นสอง/.test(T) && /ไม่ได้แปลว่าขายได้ 0/.test(T), '');
    /* ⚠️ จำนวนต้องเป็น 7 (ตัวเลขของเขา) ⛔ ไม่ใช่ 2 (ความยาวลิสต์ที่ถูกตัด) */
    t('⑥ บอกวันที่ไม่มีข้อมูลเป็นรายวัน และนับจาก *_count ⛔ ไม่ใช่ความยาวลิสต์',
      /2026-12-01/.test(T) && /ไม่มีข้อมูล 7 วัน/.test(T) && !/ไม่มีข้อมูล 2 วัน/.test(T), T.slice(0, 400));
    t('⑥ ⚠️ เตือนว่าลิสต์วันถูกตัดที่ 60 ⛔ ห้ามนับความยาวลิสต์', /ห้ามนับความยาวลิสต์/.test(T), '');
    /* 🧮 รอบที่ 17: สมการเดิมถูกถอน (ช่อง "ทุกรายการ" ⛔ ไม่ใช่ช่องบนสาย) ⇒ สองตัวนี้แทน */
    t('⑥ ตัวตรวจ `cannot_check` ⇒ "ตรวจไม่ได้" ⛔ ไม่ใช่ ✅ (ไม่รู้ ≠ ผ่าน)',
      /ตรวจไม่ได้/.test(T) && /ไม่รู้ ⛔ ไม่ใช่ผ่าน/.test(T) && !/✅ ตรง/.test(T), '');
    t('⑥ ตรวจทั้งสองมุม: ผลบวกรายการ และจำนวนแถวที่ประกาศ',
      /ผลบวกรายการของทุกแถว/.test(T) && /จำนวนแถวที่ประกาศ/.test(T), '');
    t('⑥ บอกจำนวนรายการที่จับคู่รหัสไม่ได้ และว่า ⛔ ไม่นับเข้ารหัสไหน (กฎข้อ 25)',
      /จับคู่รหัสไม่ได้/.test(T) && /ไม่นับเข้ารหัสไหน/.test(T), '');
    t('⑥ ⚠️ และเตือนว่าจำนวนนั้นอ่านจากตัวเลขของเขา ⛔ ไม่ได้นับความยาวลิสต์',
      /ไม่ได้นับความยาวลิสต์/.test(T), '');
    t('⑥ ค่าติดลบของจำนวนขายคงไว้ ⛔ ไม่ clamp', /-5/.test(T), '');
    t('⑥ บอกว่าช่วงวันที่ขอคือช่วงไหน', /ช่วงที่ขอ 2026-11-10 ถึง 2026-12-14/.test(T), '');
    t('⑥ 🔒 บอกว่าตัดช่องข้อมูลส่วนบุคคลออกก่อนเก็บ', /ตัดช่องข้อมูลส่วนบุคคลออกก่อนเก็บ/.test(T), '');
    t('⑥ ช่องที่เกินข้อตกลงแต่ไม่อันตราย ⇒ รายงานว่าเก็บไว้ ไม่ตัด',
      /เกินข้อตกลงแต่ไม่อันตราย/.test(T) && /order_no/.test(T), '');
    t('⑥ ชี้ไปที่หน้าเทียบ ⛔ และบอกว่าหน้านี้เองไม่สรุปส่วนต่างให้',
      /เทียบ sell-in \/ sell-out/.test(T) && /ไม่สรุปส่วนต่างให้/.test(T), '');
    const noSc = JSON.parse(JSON.stringify(SALES()));
    delete noSc.meta.sell_out_scope;
    const h = await open(READ({ sales: { state: 'ok', rec: REC('sales', noSc,
      { line_sum_check: 'ok', row_count_check: 'ok', lines: 3, lines_unjoinable: 0 }) }, noMeta: true }), 'sales');
    t('⑥ ไม่มีขอบเขตร้านในสัญญา ⇒ บอกว่า ⛔ อย่าเดาว่านับร้านไหน',
      /อย่าเดาว่านับร้านไหน/.test(txt(h)), txt(h).slice(0, 220));
    t('⑥ ตัวตรวจทั้งสองตรง ⇒ ✅ (ด่านนี้ขับได้ทั้งสองทาง)', /✅ ตรง/.test(txt(h)), '');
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
      /ไม่เจอในทั้งหมด 3 แถว/.test(txt(h4)), txt(h4).slice(0, 160));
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
      /แสดง 300 จาก 420 แถว/.test(txt(cap.h)) && /ตัวเลขด้านบนคือจำนวนจริง/.test(txt(cap.h)),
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

  /* ════════════ ⑩ ⚡ ดึงเดี๋ยวนี้ — ของเจ้าของคนเดียว ════════════ */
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
    t('⑩ และปุ่มบอกเป็นคำพูดว่าหน้านี้อ่านอย่างเดียว',
      /ไม่มีปุ่มไหนบนหน้านี้แก้ข้อมูลของใคร/.test(txt(own)), '');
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
    t('⑪ มีแท็บย่อยครบ 5 หน้า', m.tabs === 5, m.tabs);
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
    t('⑫ หน้าเทียบอยู่อันที่สอง ถัดจาก 🔌 สถานะท่อ', await ev(() =>
      Array.from(document.querySelectorAll('#ptnTabs button')).map((b) => b.textContent.trim())[1] || ''
    ) === '⚖️ เทียบ sell-in / sell-out', '');
    /* ① ช่วงวันมาจาก **คำตอบของเขา** ⛔ ไม่ใช่นาฬิกาวันนี้ และถูกส่งไปในคำขอจริง */
    t('⑫ ช่วงที่เทียบมาจากคำตอบ sell-out ที่ดึงมาได้ ⛔ ไม่ใช่นาฬิกาวันนี้',
      /ช่วงที่เทียบ: 2026-11-10 ถึง 2026-12-14/.test(T) && /ช่วงเดียวกันเป๊ะ ๆ โดยโครงสร้าง/.test(T), T.slice(0, 300));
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
      /ปรับให้เท่ากัน.{0,12}คำนวณไม่ได้/.test(T) && /จำนวนชิ้นคือตัวเทียบ เงินคือบริบท/.test(T), '');
    t('⑫ ⛔ ไม่เทียบเป็นลังเลยสักคอลัมน์ (ขนาดบรรจุสองฝั่งต่างกันจริง)',
      !th.some((x) => /ลัง/.test(x)) && /ไม่เทียบเป็นลังเลยสักที่/.test(T), th.join(' | '));
    /* ⑤ วันที่ขาดของทั้งสองฝั่ง ⇒ ผลต่างยังไม่สะอาด */
    t('⑫ นับวันที่ขาดแยกทั้งสองฝั่ง และบอกว่าผลต่างยังไม่ใช่ตัวเลขสะอาด',
      /บีดี 0 วัน/.test(T) && /Choice 7 วัน/.test(T) && !/Choice 2 วัน/.test(T) && /ยังไม่ใช่ตัวเลขสะอาด/.test(T) &&
      /ไม่ได้แปลว่าขายได้ 0/.test(T), T.slice(0, 500));
    t('⑫ ⚠️ และอ่านจำนวนวันจากตัวเลขของแต่ละฝ่าย ⛔ ไม่ได้นับความยาวลิสต์',
      /ไม่ได้นับความยาวลิสต์/.test(T), '');
    /* ⑥ ผลต่าง ≠ ของคงเหลือ */
    t('⑫ ⛔ บอกว่าผลต่างไม่ใช่ของคงเหลือในร้าน',
      /ไม่ใช่ของคงเหลือในร้าน/.test(T) && !th.some((x) => /คงเหลือ/.test(x)), '');
    /* ⑦ ของแถม / ของคืน เป็นกองแยก พร้อมจำนวนที่ "ไม่รู้" */
    t('⑫ ของแถมและของคืนเป็นกองแยก ⛔ ไม่บวกเข้ายอดขาย และบอกจำนวนแถวที่ไม่รู้',
      /ของแถมและของคืนเป็นกองแยก/.test(T) && /ไม่เคยบวกเข้ากับยอดขาย/.test(T) &&
      /2 แถวไฟล์ไม่มีช่องของแถม/.test(T) && /2 แถวยังไม่ได้แยกใบคืนของ/.test(T), T.slice(0, 900));
    /* ⑧ ชุดรวมหลายรหัสของเขา (กฎข้อ 25) */
    t('⑫ บอกว่ารายการที่จับคู่รหัสไม่ได้ ⛔ ไม่ได้นับรวมในตาราง ⇒ ยอดขายออกต่ำกว่าจริง',
      /ไม่ได้นับรวมอยู่ในตารางด้านล่างเลย/.test(T) && /ต่ำกว่าของจริง/.test(T), '');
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
    t('⑫ ค้นไม่เจอ ⇒ บอกเป็นคำพูด ⛔ ไม่ปล่อยว่าง', /ไม่เจอในทั้งหมด/.test(f.miss), f.miss.slice(0, 120));
  }

  /* ════════════ ⑬ หน้าเทียบ: สถานะที่เหลือ และกรณีที่ยังเทียบไม่ได้ ════════════ */
  {
    /* ⚠️ ฝั่งเขาส่งจำนวนมาเป็นค่าว่าง ⇒ **เทียบไม่ได้** ⛔ ไม่ใช่ 0 (สถานะที่หก) */
    const s = SALES(); s.rows[0].qty_pieces = null;
    const h = await openCmp(READ({ sales: { state: 'ok', rec: REC('sales', s,
      { line_sum_check: 'ok', row_count_check: 'ok', lines: 3, lines_unjoinable: 0 }) } }), SELLIN());
    const T = txt(h);
    t('⑬ ฝั่งหนึ่งส่งจำนวนเป็นค่าว่าง ⇒ "เทียบไม่ได้" ⛔ ไม่ใช่ลบกันเป็น 0',
      /เทียบไม่ได้/.test(T) && /ไม่รู้ ⛔ ไม่ใช่ศูนย์/.test(h), T.slice(0, 400));
    t('⑬ และนับไว้ในแถบ "แถวที่ไม่ได้อยู่ในตัวเลขต่างกัน" ⛔ ไม่หายไปเงียบ ๆ',
      /แถวที่ไม่ได้อยู่ในตัวเลข/.test(T) && /1 รหัส.{0,80}เทียบไม่ได้/.test(T), T.slice(0, 1200));
    t('⑬ ตัวตรวจลิสต์ถูกตัดทั้งสองตัวตรง ⇒ ✅ (ด่านนี้ขับได้ทั้งสองทาง)',
      /ลิสต์ของเขาถูกตัดระหว่างทางหรือเปล่า/.test(T) && /✅ ตรง/.test(T), '');

    /* 🛒 ฝั่งบีดียังไม่เคยเผยแพร่ ⇒ ต้องบอกว่า **แอดมินอัพไฟล์** ⛔ ไม่ใช่แก้โค้ด (กฎข้อ 45) */
    const h2 = await openCmp(READ(), { __http: 503, ok: false, error: 'not_published_yet',
      why: 'ฝั่งบีดียังไม่ได้เผยแพร่ยอดขายรอบแรก' });
    const T2 = txt(h2);
    t('⑬ sell-in ยังไม่ได้เผยแพร่ ⇒ บอกให้แอดมินอัพไฟล์ยอดขาย ⛔ ไม่ใช่แก้โค้ด',
      /ยังอ่านยอด sell-in ของบีดีไม่ได้/.test(T2) && /แอดมินต้องอัพไฟล์ยอดขายรายวัน/.test(T2) &&
      /ไม่ใช่แก้โค้ด/.test(T2), T2.slice(0, 400));
    t('⑬ และ ⛔ ไม่ได้แปลว่าบีดีไม่ได้ขายให้ H&C', /ไม่ได้แปลว่าบีดีไม่ได้ขายให้/.test(T2), '');
    t('⑬ ⛔ ไม่วาดตารางเทียบทั้งที่อ่านได้ข้างเดียว',
      await ev(() => !document.querySelector('#ptnBody .ptn-t')), '');

    /* ⏳ ยังไม่เคยดึง sell-out สำเร็จ ⇒ ไม่มีช่วงวัน ⇒ ⛔ ไม่เดาช่วงจากนาฬิกา */
    const h3 = await openCmp(READ({ sales: { state: 'never' } }), SELLIN());
    const T3 = txt(h3);
    t('⑬ ไม่มีสำเนา sell-out ⇒ "ยังไม่มีช่วงวันให้เทียบ" ⛔ ไม่เดาช่วงจากนาฬิกาวันนี้',
      /ยังไม่มีช่วงวันให้เทียบ/.test(T3) && /ไม่ได้คิดจากนาฬิกาวันนี้/.test(T3), T3.slice(0, 300));
    const p3 = await ev(() => window.__posts.filter((p) => /act=sellin/.test(p)).length);
    t('⑬ และ ⛔ ไม่ยิงขอ sell-in เลยเมื่อยังไม่รู้ช่วง', p3 === 0, p3);

    /* 🕓 หางของช่วงยังไม่นิ่ง — ของเขาเขียนวันละครั้ง + ซ่อมย้อนหลัง 7 วัน */
    const s4 = SALES(); s4.complete_through = '2026-12-11';
    const h4 = await openCmp(READ({ sales: { state: 'ok', rec: REC('sales', s4) } }), SELLIN());
    const T4 = txt(h4);
    t('⑬ ข้อมูลฝั่งหนึ่งยังไม่ถึงปลายช่วง ⇒ บอกว่าหางของช่วงยังไม่นิ่ง',
      /ข้อมูลถึงวันไหน/.test(T4) && /หางของช่วงนี้ยังไม่นิ่ง/.test(T4), T4.slice(0, 600));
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
    t('⑭ มีแท็บย่อยครบ 5 หน้า', m.tabs === 5, m.tabs);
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
