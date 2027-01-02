/* ============================================================================
 * 🏭 แปลนคลังพาเลท — ทดสอบ "หน้าจอจริง" ในเบราว์เซอร์ (โกดัง 12 · 13 · 14)
 *
 * ชุด `test/wplan.test.mjs` ดูตัวคิดเลข · ชุดนี้ดูสิ่งที่ทีมคลังเห็นและกดจริง:
 *   §① ผังขึ้นครบ — แถว A B C D เป็นแนวตั้ง · ล็อก 1–6 เป็นแนวนอน · ไม่มีคำว่า "ทางเดิน"
 *   §② กดสลับชั้น 3 / ชั้น 4 ได้ และสองชั้นไม่ปนกัน
 *   §③ ของในช่องขึ้นแค่ โลโก้ · ปริมาตร · จำนวน — "ยังไม่ได้นับ" ไม่ขึ้นเป็น 0
 *   §④ ค้นสินค้าจากรหัส/ชื่อ แล้วกดเลือกได้ · รหัสสินค้าถูกส่งไปกับพาเลท
 *   §⑤ สามอย่างที่ทีมคลังทำได้ ส่งคำสั่งถูกประตู (api/wplan) และส่งค่าถูก
 *   §⑥ ใครเห็นหน้านี้ได้บ้าง (ทีมคลัง + ผู้จัดการ · เซลล์/สายส่ง/หัวหน้าเซลล์ ไม่เห็น)
 *   §⑦ ป้าย "ขนาดยังเป็นค่าประมาณ" ต้องขึ้นจนกว่าจะใส่ขนาดจริง
 *   §⑧ ช่องที่พิมพ์ได้ทุกช่อง ≥ 16px (ไม่งั้นไอโฟนซูมทั้งหน้า) วัดที่ 390px และ 820px
 *
 * รัน: node test/browser/wplan.test.cjs   ต้องขึ้น ALL PASS
 * ==========================================================================*/
const fs = require('fs'); const path = require('path');
const { chromium } = require('playwright-core');
const ROOT = path.resolve(__dirname, '..', '..');
const PAGE = path.join(ROOT, 'public', 'index.html');
const BROWSER = require('./_chrome.cjs').chromePath();
const ORIGIN = 'https://bd-wplan.test/';

/* ผังตัวอย่าง — ของปลอมล้วน ๆ ไม่มีข้อมูลจริงของใคร (repo นี้เป็น public)
   รหัสช่อง = <โกดัง>-<แถว><ล็อก>-<ชั้น> เช่น 13-A4-3 = โกดัง 13 แถว A ล็อก 4 ชั้น 3 */
const PLAN = () => ({
  pallets: {
    '13-A4-3': { brand: 'OMO', pcode: 'TST-01', size: '3000G', cases: 40, at: 1, up: 1 },
    '13-B2-3': { brand: 'Breeze', pcode: '', size: '800ML', cases: null, at: 1, up: 1 },  /* ยังไม่ได้นับ */
    '13-C5-3': { brand: 'Dove', pcode: '', size: '100G', cases: 0, at: 1, up: 1 },        /* นับแล้วได้ 0 */
    '13-D6-4': { brand: 'Clear', pcode: '', size: '900ML', cases: 12, at: 1, up: 1 },     /* อยู่ชั้น 4 */
    '12-B1-4': { brand: 'Comfort', pcode: '', size: '1000ML', cases: 5, at: 1, up: 1 },
  },
  del: {}, brands: {}, moves: [], cfg: {}, up: 1,
});
/* ไฟล์สต็อก/Product Master จำลอง — ⛔ รหัสและชื่อสมมุติทั้งหมด ห้ามใช้ของจริงใน repo สาธารณะ */
const ISLFIX = () => ({ up: 1, rows: {
  'TST-01|sale': { n: 'OMO PLUS TEST 3000G', f: 6 },
  'TST-02|sale': { n: 'BREEZE TEST LIQUID 800ML', f: 12 },
  'TST-03|gift': { n: 'DOVE TEST BAR', f: 24 },
} });
/* 🇹🇭 ชื่อสินค้าจริงในไฟล์ของ dcode เป็นภาษาไทย (เจ้าของส่งภาพหน้าจอมา 2 ม.ค. 70)
   TST-05 เลียนรูปแบบนั้น — แต่เป็นสินค้าสมมุติทั้งรหัสและชื่อ ⛔ ห้ามใส่ของจริง repo นี้ public */
const MASTFIX = () => ({ date: '2570-01-02', items: {
  'TST-04': 'SUNLIGHT TEST 1.8L',
  'TST-05': 'โอโมน้ำยาล้างจานสูตรทดสอบ12X3X400มล',
  'TST-06': 'สบู่ทดสอบไม่มียี่ห้อที่รู้จัก',
} });

(async () => {
  const b = await chromium.launch({ executablePath: BROWSER, args: ['--no-sandbox'] });
  const ctx = await b.newContext({ viewport: { width: 1280, height: 1000 }, timezoneId: 'Asia/Bangkok' });
  const pg = await ctx.newPage();
  const errs = []; pg.on('pageerror', (e) => errs.push(String(e)));
  const HTML = fs.readFileSync(PAGE, 'utf8');
  await pg.route(ORIGIN + '**', (rq) => rq.fulfill({ status: 200, contentType: 'text/html; charset=utf-8', body: HTML }));
  /* โลโก้แบรนด์ไม่ได้เสิร์ฟจากไฟล์เดี่ยว ๆ — ตอบเป็นรูป 1px ไว้ จะได้ไม่มี error รูปแตกปนเข้ามา */
  await pg.route('**/img/brand/**', (rq) => rq.fulfill({ status: 200, contentType: 'image/gif',
    body: Buffer.from('R0lGODlhAQABAAAAACH5BAEKAAEALAAAAAABAAEAAAICTAEAOw==', 'base64') }));
  await pg.goto(ORIGIN);
  const A = []; const t = (n, c, x) => A.push([!!c, n, x === undefined ? '' : String(x)]);
  const ev = (f, a) => pg.evaluate(f, a);
  /* 🧯 อ่าน body ของคำสั่งที่ "อาจไม่ถูกส่งเลย" โดยไม่ทำให้ทั้งชุดตาย
     เจอเอง 2 ม.ค. 70 ตอนถอดด่าน "เดาแบรนด์ให้": พอไม่มีแบรนด์ หน้าเว็บก็ไม่ส่งอะไร
     แล้ว ({}).body.item ทำให้ทั้งชุด crash ⇒ ไม่มีสรุปผลออกมาเลย
     กฎบ้านนี้: ด่านที่ถูกถอดต้อง "รายงานว่าไม่ผ่าน" ไม่ใช่ฆ่าทั้งชุด */
  const B = (x) => (x && x.body) || {};
  const IT = (x) => B(x).item || {};
  const txt = (h) => String(h).replace(/<[^>]*>/g, ' ').replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/\s+/g, ' ');

  /* ⚠️ WPLAN / ISL / MASTER / WP_* เป็น top-level `let` ⇒ **ห้ามใส่ `window.`**
     ไม่งั้นได้ตัวแปรใหม่บน window ที่ไม่มีใครอ่าน แล้วฟิกซ์เจอร์ไม่เข้าหน้าเลย
     (กฎเดิมของโปรเจกต์ — เคยเจอกับ ANALYTICS และ PTNV มาแล้ว) */
  await ev(`
    document.getElementById('login').classList.add('hidden');
    document.getElementById('app').classList.remove('hidden');
    window.Chart=function(){return{destroy(){}}};
    window.__posts=[];
    window.bdPost=(u,o,m)=>{window.__posts.push({u:String(u),body:o});
      return Promise.resolve({ok:true,status:200,json:()=>Promise.resolve({ok:true})});};
    S.user={id:'wh1',role:'wh',name:'ทีมคลัง 1',code:''};
  `);

  const open = async (wh, plan, lv, isl, mast) => {
    await ev(([w, p, l, i, m]) => {
      WPLAN = p || { pallets: {}, del: {}, brands: {}, moves: [], cfg: {}, up: 0 };
      ISL = i || { rows: {}, up: 0 };
      MASTER = m || { items: {} };
      WP_CUR = w; WP_LV = l || 3; WP_SEL = null; WP_MV = null; WP_BRAND = ''; WP_PC = ''; WP_PN = ''; WP_Q = '';
      _switchTab('wplan');
    }, [wh, plan || null, lv || 3, isl || null, mast || null]);
    return ev(() => document.getElementById('wplanBody').innerHTML);
  };
  const body = () => ev(() => document.getElementById('wplanBody').innerHTML);

  /* ======================================================================
   * §① โครงผัง — แถว A B C D แนวตั้ง · ล็อก 1–6 แนวนอน
   * ==================================================================== */
  {
    const h = await open('13', PLAN());
    const n = await ev(() => document.querySelectorAll('#wplanBody .wp-slot').length);
    t('① ผังชั้นเดียวมี 24 ช่อง (4 แถว × 6 ล็อก)', n === 24, n);

    const head = await ev(() => Array.from(document.querySelectorAll('#wplanBody .wp-head div'))
      .map((e) => e.textContent.trim()).filter(Boolean));
    t('① หัวคอลัมน์เป็นแถว A B C D', head.join('') === 'ABCD', head.join(','));

    const lk = await ev(() => Array.from(document.querySelectorAll('#wplanBody .wp-lk'))
      .map((e) => e.textContent.trim()));
    t('① เลขล็อกไล่ 1 ถึง 6 ลงมา', lk.join(',') === '1,2,3,4,5,6', lk.join(','));

    t('① ไม่มีคำว่า "ทางเดิน" บนหน้าจอแล้ว', !/ทางเดิน/.test(txt(h)));
    t('① บอกว่าด้านไหนคือประตูคลัง', /ประตูคลัง/.test(txt(h)));
    /* ⚠️ ห้ามเช็คทั้งหน้าว่าไม่มีคำว่า "โกดัง 15" — ป้ายค่าประมาณพูดถึงมันอย่างถูกต้อง
       (ยืมขนาดของหลัง 15 มาใช้) ที่ต้องหายคือ "ปุ่ม" ให้กดเข้าไปดูหลัง 15 */
    const whs = await ev(() => Array.from(document.querySelectorAll('#wplanBody .wp-wh button'))
      .map((e) => e.textContent.trim()));
    t('① ไม่มีปุ่มโกดัง 15 ให้กดแล้ว', whs.every((x) => !/15|Choice/.test(x)), whs.join(','));
    t('① มีแค่โกดัง 12 · 13 · 14', whs.join('|') === 'โกดัง 12|โกดัง 13|โกดัง 14', whs.join(','));

    /* 🔄 เคยพลิกซ้าย-ขวาให้โกดัง 12 · เจ้าของสั่งเลิก 2 ม.ค. 70 "ไล่ A B C D เหมือนคลัง 13"
       ⛔ ด่านพวกนี้เฝ้าไม่ให้การพลิกกลับมาเอง และเฝ้าว่ารหัสช่องไม่ขยับตาม */
    await open('12', PLAN(), 4);
    const head12 = await ev(() => Array.from(document.querySelectorAll('#wplanBody .wp-head div'))
      .map((e) => e.textContent.trim()).filter(Boolean));
    t('① โกดัง 12 ก็เรียง A B C D ซ้าย→ขวา เหมือนโกดัง 13', head12.join('') === 'ABCD', head12.join(','));
    t('① จำนวนช่องยังเท่าเดิม',
      (await ev(() => document.querySelectorAll('#wplanBody .wp-slot').length)) === 24);

    /* ของที่คีย์ไว้ช่อง 12-B1-4 ต้องยังอยู่ที่แถว B ล็อก 1 เหมือนเดิม */
    const where = await ev(() => {
      const el = Array.from(document.querySelectorAll('#wplanBody .wp-slot'))
        .find((e) => e.title === '12-B1-4');
      if (!el) return null;
      const row = el.parentElement;
      return { lock: row.querySelector('.wp-lk').textContent.trim(),
        col: Array.from(row.children).indexOf(el) };
    });
    t('① ของที่คีย์ไว้ช่อง 12-B1-4 ยังอยู่ล็อก 1',
      !!where && where.lock === '1', where ? JSON.stringify(where) : '(หาไม่เจอ)');
    /* ช่องแรกของแถวคือเลขล็อก ⇒ แถว A อยู่ลำดับ 1 · B=2 · C=3 · D=4 */
    t('① แถว B อยู่ช่องที่สองจากซ้าย (ไม่ได้พลิก)',
      !!where && where.col === 2, where ? String(where.col) : '');

    const h13 = await open('13', PLAN(), 4);
    const head13 = await ev(() => Array.from(document.querySelectorAll('#wplanBody .wp-head div'))
      .map((e) => e.textContent.trim()).filter(Boolean));
    t('① หัวคอลัมน์ของ 12 กับ 13 เหมือนกันเป๊ะ', head12.join('') === head13.join(''),
      head12.join('') + ' vs ' + head13.join(''));
    await open('14', PLAN(), 4);
    const head14 = await ev(() => Array.from(document.querySelectorAll('#wplanBody .wp-head div'))
      .map((e) => e.textContent.trim()).filter(Boolean));
    t('① โกดัง 14 ก็เรียงเหมือนกัน ไม่ได้พลิก', head14.join('') === 'ABCD', head14.join(','));
  }

  /* ======================================================================
   * §② กดสลับชั้น 3 / ชั้น 4
   * ==================================================================== */
  {
    let h = await open('13', PLAN(), 3);
    t('② เปิดมาอยู่ชั้น 3 และปุ่มชั้น 3 สว่างอยู่',
      /class="on" onclick="wpLevel\(3\)/.test(h) || /wpLevel\(3\)/.test(h));
    const on3 = await ev(() => { const b = Array.from(document.querySelectorAll('#wplanBody .wp-lvs button'))
      .find((e) => /ชั้น 3/.test(e.textContent)); return b ? b.className : ''; });
    t('② ปุ่มชั้นที่กำลังดูอยู่ถูกไฮไลต์', /on/.test(on3), on3);
    t('② ชั้น 3 เห็นของชั้น 3 (OMO อยู่ 13-A4-3)', /OMO/.test(h) || /title="13-A4-3"/.test(h));
    t('② ชั้น 3 ไม่เห็นของชั้น 4', !/title="13-D6-4"/.test(h));

    /* 🪧 ป้ายใหญ่กลางจอบอกว่ากำลังดูคลังไหน ชั้นไหน (เจ้าของสั่ง 2 ม.ค. 70)
       ปุ่มเล็ก ๆ อย่างเดียวไม่พอ ทีมคลังยืนดูห่าง ๆ ต้องอ่านออกทันที */
    let now = await ev(() => { const e = document.querySelector('.wp-now');
      return e ? { t: e.textContent.replace(/\s+/g, ' ').trim(),
                   px: parseFloat(getComputedStyle(e).fontSize),
                   mid: getComputedStyle(e).textAlign } : null; });
    t('② มีป้ายใหญ่บอกว่าดูคลังไหนชั้นไหน', !!now && /โกดัง 13/.test(now.t) && /ชั้น 3/.test(now.t),
      now ? now.t : '(ไม่มีป้าย)');
    t('② ป้ายนั้นตัวใหญ่จริง (≥ 22px) และอยู่กลางจอ',
      !!now && now.px >= 22 && now.mid === 'center', now ? now.px + 'px · ' + now.mid : '');

    /* 🎨 เจ้าของสั่งซ้ำ 2 ม.ค. 70 "ทำให้ชัดกว่านี้ มีสีกรอบ สีพื้น สีตัวอักษรที่เตะตากว่านี้"
       ⛔ ตัวหนังสือสีเดียวบนพื้นขาวไม่ผ่าน — ต้องมีพื้นทึบ + กรอบ + ตัวอักษรตัดกับพื้นจริง */
    const look = await ev(() => {
      const e = document.querySelector('.wp-now'); if (!e) return null;
      const g = getComputedStyle(e);
      const num = (c) => (String(c).match(/[\d.]+/g) || []).map(Number);
      const lum = (c) => { const [r, gg, b] = num(c).slice(0, 3).map((v) => {
        v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); });
        return 0.2126 * r + 0.7152 * gg + 0.0722 * b; };
      const a = lum(g.backgroundColor), b = lum(g.color);
      const alpha = num(g.backgroundColor)[3];
      return { solid: alpha === undefined || alpha >= 1,
        ratio: +(((Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05)).toFixed(2)),
        bw: parseFloat(g.borderTopWidth) || 0 };
    });
    t('② ป้ายมีพื้นสีทึบ ไม่ใช่ตัวหนังสือลอยบนพื้นขาว', !!look && look.solid === true,
      JSON.stringify(look));
    t('② ตัวอักษรตัดกับพื้นชัด (อัตราส่วน ≥ 4.5 ตามเกณฑ์อ่านง่าย)',
      !!look && look.ratio >= 4.5, look ? look.ratio + ':1' : '');
    t('② มีกรอบรอบป้ายจริง (≥ 2px)', !!look && look.bw >= 2, look ? look.bw + 'px' : '');

    await ev(() => wpLevel(4));
    h = await body();
    t('② กดปุ่มชั้น 4 แล้วผังเปลี่ยนเป็นชั้น 4', /title="13-D6-4"/.test(h));
    t('② ชั้น 4 ไม่เห็นของชั้น 3 แล้ว', !/title="13-A4-3"/.test(h));
    now = await ev(() => { const e = document.querySelector('.wp-now'); return e ? e.textContent : ''; });
    t('② กดเปลี่ยนชั้นแล้วป้ายใหญ่เปลี่ยนตาม', /ชั้น 4/.test(now) && !/ชั้น 3/.test(now), now);
    t('② ชั้น 4 ก็มี 24 ช่องเท่ากัน',
      (await ev(() => document.querySelectorAll('#wplanBody .wp-slot').length)) === 24);
    t('② สรุปบนหัวบอกว่ากำลังดูชั้นไหน', /ชั้น 4/.test(txt(h)));

    /* ตัวเลขสรุปต้องเป็นของชั้นที่กำลังดู ไม่ใช่ของทั้งคลัง */
    t('② สรุปชั้น 4 นับแค่พาเลทของชั้น 4', /1 พาเลท · 12 ลัง/.test(txt(h)), txt(h).slice(0, 0));
    await ev(() => wpLevel(3));
    h = await body();
    t('② สรุปชั้น 3 นับแค่พาเลทของชั้น 3', /3 พาเลท · 40 ลัง/.test(txt(h)));
    t('② และยังบอกยอดรวมทั้งโกดังให้ด้วย', /ทั้งโกดัง 13/.test(txt(h)) && /4 พาเลท · 52 ลัง/.test(txt(h)));
    t('② ช่องว่างนับเฉพาะชั้นนี้', /21 ช่อง จาก 24/.test(txt(h)));

    /* ⚠️ เช็คนี้ต้องอยู่ "ท้ายสุด" ของ §② เพราะมันเปลี่ยนโกดังที่กำลังดู
       เคยวางไว้กลางบล็อก แล้วเช็คสรุปข้างบนไปนับของโกดัง 12 แทน 13 — พังเอง 2 ม.ค. 70 */
    await ev(() => wpGo('12'));
    now = await ev(() => { const e = document.querySelector('.wp-now'); return e ? e.textContent : ''; });
    t('② กดเปลี่ยนโกดังแล้วป้ายใหญ่เปลี่ยนตาม', /โกดัง 12/.test(now), now);
  }

  /* ======================================================================
   * §③ ในช่องขึ้นแค่ โลโก้ · ปริมาตร · จำนวน
   * ==================================================================== */
  {
    const h = await open('13', PLAN(), 3);
    const logos = await ev(() => Array.from(document.querySelectorAll('#wplanBody .wp-slot .wp-logo'))
      .map((e) => e.getAttribute('src')));
    t('③ ช่องที่มีของขึ้นเป็นโลโก้แบรนด์ ไม่ใช่ตัวหนังสือ', logos.length === 3, logos.length);
    t('③ โลโก้ชี้ไปที่ไฟล์รูปของแบรนด์นั้นจริง',
      logos.indexOf('/img/brand/omo.png') >= 0 && logos.indexOf('/img/brand/dove.png') >= 0, logos.join(' '));
    t('③ ปริมาตรขึ้นในช่อง', /3000G/.test(h) && /800ML/.test(h));
    t('③ พาเลทที่ยังไม่ได้นับ เขียนว่า "ยังไม่ได้นับ" ไม่ใช่ 0 ลัง', /ยังไม่ได้นับ/.test(txt(h)));
    t('③ พาเลทที่นับแล้วได้ 0 เขียนว่า 0 ลัง จริง ๆ', /0 ลัง/.test(txt(h)));
    t('③ สรุปบอกด้วยว่ามีกี่พาเลทที่ยังไม่ได้นับ', /อีก 1 พาเลทยังไม่ได้นับ/.test(txt(h)));
    /* ⛔ ชื่อสินค้าเต็ม ๆ ไม่ขึ้นบนผัง — เจ้าของสั่งให้เหลือแค่ โลโก้ ปริมาตร จำนวน */
    const slot = await ev(() => { const e = Array.from(document.querySelectorAll('#wplanBody .wp-slot'))
      .find((x) => x.title === '13-A4-3'); return e ? e.textContent.replace(/\s+/g, ' ').trim() : ''; });
    t('③ ในช่องมีแค่ปริมาตรกับจำนวน ไม่มีชื่อสินค้าหรือรหัส',
      slot === '3000G40 ลัง', slot);

    const empty = await ev(() => document.querySelectorAll('#wplanBody .wp-slot.empty').length);
    t('③ ช่องว่าง 21 ช่องขึ้นเป็นช่องว่าง', empty === 21, empty);
  }

  /* ======================================================================
   * §④ ค้นสินค้าจากรหัส/ชื่อ แล้วกดเลือก
   * ==================================================================== */
  {
    await open('13', PLAN(), 3, ISLFIX(), MASTFIX());
    await ev(() => { wpPick('13-A1-3'); });
    t('④ มีช่องค้นสินค้าในแผงกรอก', (await ev(() => !!document.getElementById('wpQ'))) === true);

    await ev(() => wpSearch('TST'));
    let hits = await ev(() => Array.from(document.querySelectorAll('#wpHits button'))
      .map((e) => e.textContent.replace(/\s+/g, ' ').trim()));
    t('④ พิมพ์รหัสแล้วขึ้นรายการสินค้าจากไฟล์ที่อัปไว้', hits.length === 6, hits.length + ' ตัว');
    t('④ รายการมีทั้งรหัสและชื่อ', /TST-01/.test(hits.join('|')) && /OMO PLUS TEST 3000G/.test(hits.join('|')),
      hits.join(' / '));
    t('④ สินค้าจาก Product Master ก็ขึ้นด้วย', /TST-04/.test(hits.join('|')));

    await ev(() => wpSearch('breeze'));
    hits = await ev(() => Array.from(document.querySelectorAll('#wpHits button')).map((e) => e.textContent));
    t('④ ค้นด้วยชื่อสินค้า (พิมพ์เล็กก็ได้) ก็เจอ', hits.length === 1 && /TST-02/.test(hits[0]), hits.length);

    await ev(() => wpSearch('ไม่มีของแบบนี้'));
    t('④ ค้นไม่เจอ = บอกตรง ๆ ไม่ใช่เงียบ',
      /ไม่เจอรหัสหรือชื่อนี้/.test(txt(await body())));

    /* กดเลือกสินค้า → รหัสติดมา แบรนด์เดาให้ ปริมาตรเติมให้ */
    await ev(() => { wpSearch('TST-01'); wpPickProd('TST-01'); });
    const st = await ev(() => ({ pc: WP_PC, brand: WP_BRAND,
      size: (document.getElementById('wpSize') || {}).value }));
    t('④ กดเลือกแล้วรหัสสินค้าติดมา', st.pc === 'TST-01', JSON.stringify(st));
    t('④ แบรนด์ถูกอ่านจากชื่อสินค้าให้เอง', st.brand === 'OMO', st.brand);
    t('④ ปริมาตรถูกเติมให้จากชื่อสินค้า', st.size === '3000G', st.size);
    t('④ หน้าจอโชว์สินค้าที่เลือกไว้ พร้อมปุ่มเอาออก',
      /TST-01/.test(await body()) && /เอาออก/.test(txt(await body())));

    t('④ มีแบรนด์แล้ว = ไม่มีปุ่มแบรนด์ให้งง (เจ้าของสั่ง 2 ม.ค. 70)',
      (await ev(() => !!document.querySelector('.wp-brauto') &&
                      !document.querySelector('.wp-br'))) === true);
    t('④ แต่ยังเปลี่ยนแบรนด์เองได้อยู่ ไม่ได้ปิดตาย', /เปลี่ยนแบรนด์/.test(txt(await body())));
    /* โลโก้ในแถวนี้ต้องถูกกำหนดขนาด ไม่งั้นรูปต้นฉบับใหญ่เต็มจอ (เจอเองตอนถ่ายภาพหน้าจอ 2 ม.ค. 70) */
    const lg = await ev(() => { const e = document.querySelector('.wp-brauto img');
      return e ? e.getBoundingClientRect().height : -1; });
    t('④ โลโก้ข้างแบรนด์ถูกจำกัดขนาด ไม่ใหญ่ล้นจอ', lg > 0 && lg <= 40, lg + 'px');
    await ev(() => wpOpenBrand());
    t('④ กดเปลี่ยนแบรนด์แล้วปุ่มเลือกกางออกมา',
      (await ev(() => !!document.querySelector('.wp-br'))) === true);

    /* 🇹🇭 ชื่อไทย — ของจริงในไฟล์เป็นแบบนี้ ถ้าอ่านไม่ออกคนต้องกดเองทุกครั้ง */
    await ev(() => { wpPick('13-A2-3'); wpSearch('TST-05'); wpPickProd('TST-05'); });
    const th = await ev(() => ({ brand: WP_BRAND, auto: WP_BRAUTO,
      size: (document.getElementById('wpSize') || {}).value }));
    t('④ ชื่อสินค้าภาษาไทย ก็อ่านแบรนด์ให้เอง', th.brand === 'OMO' && th.auto === true,
      JSON.stringify(th));
    t('④ ชื่อสินค้าภาษาไทย ก็อ่านปริมาตรให้เอง', th.size === '400ML', th.size);

    /* ยังไม่มีแบรนด์เลย + อ่านชื่อสินค้าไม่ออก = ต้องกางปุ่มให้เลือกเอง ⛔ ห้ามตัน
       ⚠️ ต้องเปิดหน้าใหม่ ไม่งั้นแบรนด์ที่เลือกไว้ก่อนหน้ายังค้างอยู่ */
    await open('13', PLAN(), 3, ISLFIX(), MASTFIX());
    await ev(() => { wpPick('13-A3-3'); wpSearch('TST-06'); wpPickProd('TST-06'); });
    const no = await ev(() => ({ brand: WP_BRAND, auto: WP_BRAUTO,
      br: !!document.querySelector('.wp-br') }));
    t('④ ไม่มีแบรนด์ และอ่านไม่ออก = กางปุ่มให้เลือกเอง ไม่ใช่ปล่อยตัน',
      no.brand === '' && no.auto === false && no.br === true, JSON.stringify(no));

    /* กลับมาสภาพมีสินค้าที่อ่านแบรนด์ออก สำหรับด่านข้อถัดไป */
    await ev(() => { wpPick('13-A1-3'); wpSearch('TST-01'); wpPickProd('TST-01'); });

    /* แตะช่องอื่น = แบรนด์ที่ค้างอยู่ไม่ได้มาจากชื่อสินค้าของช่องนี้
       ⛔ ห้ามขึ้นว่า "อ่านจากชื่อสินค้าให้แล้ว" ทั้งที่ไม่ได้อ่านจากช่องนี้ — เป็นการโกหกคนใช้ */
    await ev(() => { wpPick('13-A1-3'); wpSearch('TST-01'); wpPickProd('TST-01'); });
    await ev(() => wpPick('13-B5-3'));
    const moved2 = await ev(() => ({ auto: WP_BRAUTO,
      box: !!document.querySelector('.wp-brauto'),
      why: (document.querySelector('.wp-brauto .why') || {}).textContent || '' }));
    t('④ แตะช่องอื่นแล้วเลิกอ้างว่าแบรนด์มาจากชื่อสินค้า',
      moved2.auto === false && moved2.why === '', JSON.stringify(moved2));
    t('④ แต่ก็ยังไม่กางปุ่มมาให้งง แค่ไม่มีคำอธิบาย', moved2.box === true, JSON.stringify(moved2));

    await ev(() => { wpPick('13-A1-3'); wpSearch('TST-01'); wpPickProd('TST-01'); wpClrProd(); });
    t('④ กดเอาออกแล้วรหัสหลุด', (await ev(() => WP_PC)) === '');

    /* ยังไม่ได้อัปไฟล์สต็อก = บอกให้พิมพ์ปริมาตรเอง ไม่ใช่ช่องค้นเปล่า ๆ ที่กดแล้วไม่มีอะไร */
    await open('13', PLAN(), 3);
    await ev(() => { wpPick('13-A1-3'); });
    const ph = await ev(() => { const e = document.getElementById('wpQ'); return e ? e.placeholder : ''; });
    t('④ ยังไม่มีไฟล์สินค้า = บอกให้พิมพ์ปริมาตรเอง', /ยังไม่ได้อัปไฟล์สต็อก/.test(ph), ph);
  }

  /* ======================================================================
   * §⑤ สามอย่างที่ทีมคลังทำได้
   * ==================================================================== */
  {
    await open('13', PLAN(), 3, ISLFIX(), MASTFIX());
    await ev(() => { window.__posts = []; });

    /* ① ใส่สินค้า + จำนวนลัง */
    await ev(() => { wpPick('13-B3-3'); wpSearch('TST-02'); wpPickProd('TST-02'); });
    await ev(() => { document.getElementById('wpCs').value = '24'; return wpSave(); });
    let p = await ev(() => window.__posts.slice());
    t('⑤ บันทึกช่อง ส่งไปที่ประตู /api/wplan', p.length === 1 && p[0].u === '/api/wplan', JSON.stringify(p[0] || {}));
    t('⑤ ส่งคำสั่ง pallet พร้อมรหัสช่องที่ถูกต้อง',
      B(p[0]).act === 'pallet' && B(p[0]).code === '13-B3-3', JSON.stringify(B(p[0])));
    t('⑤ ส่งแบรนด์ รหัสสินค้า ปริมาตร และจำนวนลังครบ',
      IT(p[0]).brand === 'Breeze' && IT(p[0]).pcode === 'TST-02' &&
      IT(p[0]).size === '800ML' && String(IT(p[0]).cases) === '24',
      JSON.stringify(IT(p[0])));

    /* ยังไม่เลือกแบรนด์ = ไม่ยิงอะไรเลย */
    await open('13', PLAN(), 3);
    await ev(() => { window.__posts = []; wpPick('13-D1-4'); WP_BRAND = ''; return wpSave(); });
    t('⑤ ยังไม่ได้เลือกแบรนด์ = ไม่ส่งอะไรออกไปเลย',
      (await ev(() => window.__posts.length)) === 0);

    /* ② ย้ายพาเลท */
    await open('13', PLAN(), 3);
    await ev(() => { window.__posts = []; wpPick('13-A4-3'); wpStartMove(); wpPick('13-B2-4'); });
    const mvHtml = await body();
    t('⑤ ตอนกำลังย้าย หน้าจอบอกว่าย้ายจากช่องไหนไปช่องไหน',
      /ย้ายจากช่อง 13-A4-3 มาที่ช่อง 13-B2-4/.test(txt(mvHtml)));
    await ev(() => wpDoMove());
    p = await ev(() => window.__posts.slice());
    t('⑤ ย้ายพาเลท ส่งคำสั่ง move พร้อมต้นทาง-ปลายทาง',
      p.length === 1 && B(p[0]).act === 'move' && B(p[0]).from === '13-A4-3' && B(p[0]).to === '13-B2-4',
      JSON.stringify(B(p[0])));

    /* ปลายทางมีของอยู่แล้ว = ไม่มีปุ่มให้กดย้ายทับ */
    await open('13', PLAN(), 3);
    await ev(() => { wpPick('13-A4-3'); wpStartMove(); wpPick('13-C5-3'); });
    const busy = await body();
    t('⑤ ปลายทางมีพาเลทอยู่แล้ว = บอกเหตุผล ไม่มีปุ่มย้ายทับ',
      /ช่องนี้มีพาเลทอยู่แล้ว/.test(txt(busy)) && !/ย้ายมาที่ช่องนี้/.test(txt(busy)));

    /* ③ สร้างแบรนด์ */
    await open('13', PLAN(), 3);
    await ev(() => { window.__posts = []; });
    await ev(() => {
      document.getElementById('wpBrName').value = 'แบรนด์ใหม่';
      document.getElementById('wpBrBg').value = '#112233';
      return wpAddBrand();
    });
    p = await ev(() => window.__posts.slice());
    t('⑤ สร้างแบรนด์ ส่งคำสั่ง brand พร้อมชื่อและสี',
      p.length === 1 && B(p[0]).act === 'brand' && B(p[0]).name === 'แบรนด์ใหม่' &&
      (B(p[0]).color || {}).bg === '#112233', JSON.stringify(B(p[0])));
    await ev(() => { window.__posts = []; document.getElementById('wpBrName').value = '   '; return wpAddBrand(); });
    t('⑤ แบรนด์ไม่มีชื่อ = ไม่ส่งอะไรออกไป', (await ev(() => window.__posts.length)) === 0);

    /* ล้างช่อง — ต้องถามก่อน แล้วค่อยส่ง */
    await open('13', PLAN(), 3);
    await ev(() => { window.__posts = []; window.confirm = () => false; wpPick('13-A4-3'); return wpClear(); });
    t('⑤ กดเอาของออกแล้วตอบ "ไม่" = ไม่ส่งอะไรออกไป', (await ev(() => window.__posts.length)) === 0);
    await ev(() => { window.confirm = () => true; return wpClear(); });
    p = await ev(() => window.__posts.slice());
    t('⑤ ยืนยันแล้วส่งคำสั่ง clear ของช่องนั้น',
      p.length === 1 && B(p[0]).act === 'clear' && B(p[0]).code === '13-A4-3', JSON.stringify(B(p[0])));

    /* ⛔ ไม่มีเส้นทางไหนในหน้านี้ไปแตะ /api/save */
    t('⑤ ไม่มีคำสั่งไหนของหน้านี้ยิงไปที่ /api/save',
      (await ev(() => window.__posts.every((x) => x.u === '/api/wplan'))) === true);
  }

  /* ======================================================================
   * §⑥ ใครเห็นหน้านี้ได้บ้าง
   * ==================================================================== */
  {
    const seen = await ev(() => {
      const out = {};
      for (const r of ['wh', 'manager', 'sales', 'ds', 'sup']) {
        S.user = { id: r === 'manager' ? 'manager' : r + '1', role: r, name: r, code: r === 'sales' ? '209611' : '' };
        out[r] = tabVisible().some((g) => g.tabs.some((x) => x.t === 'wplan'));
      }
      S.user = { id: 'wh1', role: 'wh', name: 'ทีมคลัง 1', code: '' };
      return out;
    });
    t('⑥ ทีมคลังเห็นหน้าแปลนคลัง', seen.wh === true);
    t('⑥ ผู้จัดการ/เจ้าของเห็นด้วย', seen.manager === true);
    t('⑥ เซลล์ไม่เห็น', seen.sales === false);
    t('⑥ ทีมสายส่งไม่เห็น', seen.ds === false);
    t('⑥ หัวหน้าเซลล์ไม่เห็น', seen.sup === false);

    /* ทีมคลังแก้ได้ · คนที่เปิดดูได้แต่ไม่ใช่ทีมคลัง/ผู้จัดการ ต้องไม่มีปุ่มบันทึก */
    await open('13', PLAN(), 3);
    await ev(() => { wpPick('13-A4-3'); });
    t('⑥ ทีมคลังมีปุ่มบันทึก', /บันทึกช่องนี้/.test(txt(await body())));
    const ro = await ev(() => {
      S.user = { id: 'CT11', role: 'sales', name: 'เซลล์', code: '209611' };
      renderWplan();
      const h = document.getElementById('wplanBody').innerHTML;
      S.user = { id: 'wh1', role: 'wh', name: 'ทีมคลัง 1', code: '' };
      return h;
    });
    t('⑥ บัญชีที่ไม่ใช่ทีมคลัง/ผู้จัดการ ไม่มีปุ่มบันทึก ไม่มีช่องกรอก และไม่มีช่องค้นสินค้า',
      !/บันทึกช่องนี้/.test(txt(ro)) && !/wpSize/.test(ro) && !/wpQ/.test(ro));
  }

  /* ======================================================================
   * §⑦ ป้าย "ขนาดยังเป็นค่าประมาณ"
   * ==================================================================== */
  {
    let h = await open('13', PLAN(), 3);
    t('⑦ ยังไม่ได้ใส่ขนาดจริง = ขึ้นป้ายว่าเป็นค่าประมาณ', /ค่าประมาณ/.test(txt(h)));
    t('⑦ ป้ายบอกตรง ๆ ว่ายืมขนาดโกดัง 15 มา และบอกตัวเลข',
      /โกดัง 15/.test(txt(h)) && /14/.test(txt(h)) && /18\.67/.test(txt(h)));
    t('⑦ ป้ายบอกด้วยว่าตำแหน่งพาเลทยังถูกต้อง (คนอ่านจะได้ไม่เข้าใจผิดว่าข้อมูลเพี้ยน)',
      /ตำแหน่งพาเลทในผังถูกต้อง/.test(txt(h)));

    const p2 = PLAN(); p2.cfg = { w: 16, d: 20, dimKnown: true, up: 9 };
    h = await open('13', p2, 3);
    t('⑦ พอใส่ขนาดจริงแล้ว ป้ายหายไป', !/ค่าประมาณ/.test(txt(h)));
  }

  /* ======================================================================
   * §⑧ ช่องที่พิมพ์ได้ต้อง ≥ 16px — วัดสองขนาดจอ
   *    (ไอโฟนซูมทั้งหน้าถ้าต่ำกว่า 16px · ไอแพดแนวตั้ง 820px ก็เป็น iOS เหมือนกัน)
   * ==================================================================== */
  for (const W of [390, 820]) {
    await pg.setViewportSize({ width: W, height: 1200 });
    await open('13', PLAN(), 3, ISLFIX(), MASTFIX());
    await ev(() => { wpPick('13-A4-3'); wpSearch('TST'); });
    const small = await ev(() => {
      const out = [];
      document.querySelectorAll('#wplanBody input, #wplanBody select, #wplanBody textarea').forEach((e) => {
        if (e.type === 'color') return;                /* ช่องเลือกสีไม่ใช่ช่องที่พิมพ์ตัวอักษร */
        const px = parseFloat(getComputedStyle(e).fontSize);
        if (px < 16) out.push((e.id || e.className) + '=' + px);
      });
      return out;
    });
    const cnt = await ev(() => document.querySelectorAll('#wplanBody input, #wplanBody select, #wplanBody textarea').length);
    t('⑧ ช่องที่พิมพ์ได้ทุกช่อง ≥ 16px ที่จอ ' + W + 'px', cnt >= 5 && small.length === 0,
      'มี ' + cnt + ' ช่อง' + (small.length ? ' · เล็กไป: ' + small.join(', ') : ''));
    const wide = await ev(() => document.documentElement.scrollWidth > document.documentElement.clientWidth + 1);
    t('⑧ ไม่มีแถบเลื่อนซ้าย-ขวาของทั้งหน้าที่จอ ' + W + 'px', wide === false);
  }
  await pg.setViewportSize({ width: 1280, height: 1000 });

  t('ไม่มี error ในหน้า', errs.length === 0, errs.slice(0, 2).join(' | '));

  await b.close();
  const bad = A.filter((x) => !x[0]).length;
  for (const [okk, n, x] of A) console.log((okk ? '  ✓ ' : '  ✗ FAIL: ') + n + (x ? '  [' + x + ']' : ''));
  console.log('\n' + A.length + ' checks · ' + (A.length - bad) + ' pass · ' + bad + ' fail');
  console.log(bad === 0 ? 'ALL PASS' : 'FAILED');
  process.exit(bad === 0 ? 0 : 1);
})();
