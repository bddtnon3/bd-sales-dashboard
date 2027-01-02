/* ============================================================================
 * 🏭 แปลนคลังพาเลท — ทดสอบ "หน้าจอจริง" ในเบราว์เซอร์ (โกดัง 12 · 13 · 14)
 *
 * ชุด `test/wplan.test.mjs` ดูตัวคิดเลข · ชุดนี้ดูสิ่งที่ทีมคลังเห็นและกดจริง:
 *   §① ผังขึ้นครบทุกช่อง และพลิกซ้าย-ขวาถูกหลัง
 *   §② ของในช่องขึ้นตรงช่อง · "ยังไม่ได้นับ" ไม่ขึ้นเป็น 0
 *   §③ สามอย่างที่ทีมคลังทำได้ ส่งคำสั่งถูกประตู (api/wplan) และส่งค่าถูก
 *   §④ ใครเห็นหน้านี้ได้บ้าง (ทีมคลัง + ผู้จัดการ · เซลล์/สายส่ง/หัวหน้าเซลล์ ไม่เห็น)
 *   §⑤ ป้าย "ขนาดยังเป็นค่าประมาณ" ต้องขึ้นจนกว่าจะใส่ขนาดจริง
 *   §⑥ ช่องที่พิมพ์ได้ทุกช่อง ≥ 16px (ไม่งั้นไอโฟนซูมทั้งหน้า) วัดที่ 390px และ 820px
 *
 * รัน: node test/browser/wplan.test.cjs   ต้องขึ้น ALL PASS
 * ==========================================================================*/
const fs = require('fs'); const path = require('path');
const { chromium } = require('playwright-core');
const ROOT = path.resolve(__dirname, '..', '..');
const PAGE = path.join(ROOT, 'public', 'index.html');
const BROWSER = require('./_chrome.cjs').chromePath();
const ORIGIN = 'https://bd-wplan.test/';

/* ผังตัวอย่าง — ของปลอมล้วน ๆ ไม่มีข้อมูลจริงของใคร (repo นี้เป็น public) */
const PLAN = () => ({
  pallets: {
    '13-A4-3': { brand: 'OMO', size: '18x500ml', cases: 40, at: 1, up: 1 },
    '13-A4-4': { brand: 'Breeze', size: '12x800ml', cases: null, at: 1, up: 1 },   /* ยังไม่ได้นับ */
    '13-C2-3': { brand: 'Dove', size: '24x100g', cases: 0, at: 1, up: 1 },          /* นับแล้วได้ 0 */
    '12-B1-4': { brand: 'Clear', size: '6x900ml', cases: 12, at: 1, up: 1 },
  },
  del: {}, brands: {}, moves: [], cfg: {}, up: 1,
});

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

  /* ⚠️ WPLAN / WP_CUR / WP_SEL / WP_MV เป็น top-level `let` ⇒ **ห้ามใส่ `window.`**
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

  const open = async (wh, plan) => {
    await ev(([w, p]) => {
      WPLAN = p || { pallets: {}, del: {}, brands: {}, moves: [], cfg: {}, up: 0 };
      WP_CUR = w; WP_SEL = null; WP_MV = null; WP_BRAND = '';
      _switchTab('wplan');
    }, [wh, plan || null]);
    return ev(() => document.getElementById('wplanBody').innerHTML);
  };

  /* ======================================================================
   * §① ผังขึ้นครบ และพลิกซ้าย-ขวาถูกหลัง
   * ==================================================================== */
  {
    const h = await open('13', PLAN());
    const n = await ev(() => document.querySelectorAll('#wplanBody .wp-slot').length);
    t('① ผังโกดัง 13 ขึ้นครบ 32 ช่อง (4 แถว × 4 ทางเดิน × 2 ชั้น)', n === 32, n);
    t('① มีหัวแถว A B C D ครบ', /\bA\b/.test(txt(h)) && /\bD\b/.test(txt(h)));
    t('① บอกว่าด้านไหนคือประตูคลัง', /ประตูคลัง/.test(txt(h)));

    /* ผังแม่ (13) ทางเดินเรียง 4·3·2·1 ซ้าย→ขวา — ใบโจทย์ห้ามสลับเลข */
    const ais13 = await ev(() => Array.from(document.querySelectorAll('#wplanBody .wp-aisles div'))
      .map((e) => e.textContent.trim()).filter(Boolean));
    t('① โกดัง 13 ทางเดินเรียง 4·3·2·1 ซ้าย→ขวา',
      ais13.join('|') === 'ทางเดิน 4|ทางเดิน 3|ทางเดิน 2|ทางเดิน 1', ais13.join(','));

    await open('12', PLAN());
    const ais12 = await ev(() => Array.from(document.querySelectorAll('#wplanBody .wp-aisles div'))
      .map((e) => e.textContent.trim()).filter(Boolean));
    t('① โกดัง 12 เป็นผังพลิก ทางเดินเรียงกลับกัน',
      ais12.join('|') === 'ทางเดิน 1|ทางเดิน 2|ทางเดิน 3|ทางเดิน 4', ais12.join(','));
    t('① พลิกแล้วจำนวนช่องเท่าเดิม',
      (await ev(() => document.querySelectorAll('#wplanBody .wp-slot').length)) === 32);

    /* 🔑 พลิกแค่ภาพ — รหัสช่องห้ามเปลี่ยน: ของที่คีย์ไว้ที่ 12-B1-4 ต้องยังอยู่ที่ 12-B1-4 */
    const where = await ev(() => {
      const el = Array.from(document.querySelectorAll('#wplanBody .wp-slot'))
        .find((e) => /Clear/.test(e.textContent));
      if (!el) return null;
      const cell = el.parentElement, row = cell.parentElement;
      return { rk: row.querySelector('.wp-rk').textContent.trim(),
        col: Array.from(row.children).indexOf(cell) };
    });
    t('① ของที่คีย์ไว้ช่อง 12-B1-4 ยังอยู่แถว B',
      !!where && where.rk === 'B', where ? JSON.stringify(where) : '(หาไม่เจอ)');
    t('① และทางเดิน 1 ของหลังที่พลิกไปโผล่ซ้ายสุด',
      !!where && where.col === 1, where ? String(where.col) : '');
  }

  /* ======================================================================
   * §② ของในช่อง · ไม่รู้ ≠ ศูนย์
   * ==================================================================== */
  {
    const h = await open('13', PLAN());
    t('② แบรนด์ในช่องขึ้นครบ', /OMO/.test(h) && /Breeze/.test(h) && /Dove/.test(h));
    t('② ขนาดสินค้าขึ้นด้วย', /18x500ml/.test(h));
    t('② พาเลทที่ยังไม่ได้นับ เขียนว่า "ยังไม่ได้นับ" ไม่ใช่ 0 ลัง',
      /ยังไม่ได้นับ/.test(txt(h)));
    t('② พาเลทที่นับแล้วได้ 0 เขียนว่า 0 ลัง จริง ๆ', /0 ลัง/.test(txt(h)));
    t('② สรุปบนหัวบอกจำนวนพาเลทและลังรวม', /3 พาเลท/.test(txt(h)) && /40 ลัง/.test(txt(h)), txt(h).slice(0, 0));
    t('② สรุปบอกด้วยว่ามีกี่พาเลทที่ยังไม่ได้นับ', /อีก 1 พาเลทยังไม่ได้นับ/.test(txt(h)));
    t('② บอกจำนวนช่องว่าง', /29 ช่อง จาก 32/.test(txt(h)));

    const empty = await ev(() => document.querySelectorAll('#wplanBody .wp-slot.empty').length);
    t('② ช่องว่าง 29 ช่องขึ้นเป็นช่องว่าง', empty === 29, empty);

    /* สีป้ายแบรนด์ต้องมาจากสีที่วัดจากป้ายจริง */
    const omo = await ev(() => {
      const el = Array.from(document.querySelectorAll('#wplanBody .wp-bn')).find((e) => e.textContent === 'OMO');
      return el ? getComputedStyle(el).backgroundColor : '';
    });
    t('② ป้าย OMO ใช้สีแดงที่วัดมาจากป้ายจริง', omo === 'rgb(209, 2, 28)', omo);
  }

  /* ======================================================================
   * §③ สามอย่างที่ทีมคลังทำได้
   * ==================================================================== */
  {
    await open('13', PLAN());
    await ev(() => { window.__posts = []; });

    /* ① ใส่ขนาด + จำนวนลัง */
    await ev(() => { wpPick('13-B3-3'); wpSetBrand('Comfort'); });
    await ev(() => {
      document.getElementById('wpSize').value = '9x1000ml';
      document.getElementById('wpCs').value = '24';
      return wpSave();
    });
    let p = await ev(() => window.__posts.slice());
    t('③ บันทึกช่อง ส่งไปที่ประตู /api/wplan', p.length === 1 && p[0].u === '/api/wplan', JSON.stringify(p[0] || {}));
    t('③ ส่งคำสั่ง pallet พร้อมรหัสช่องที่ถูกต้อง',
      p[0] && p[0].body.act === 'pallet' && p[0].body.code === '13-B3-3', JSON.stringify((p[0] || {}).body));
    t('③ ส่งแบรนด์ ขนาด และจำนวนลังครบ',
      p[0] && p[0].body.item.brand === 'Comfort' && p[0].body.item.size === '9x1000ml' &&
      String(p[0].body.item.cases) === '24', JSON.stringify((p[0] || {}).body.item));

    /* ยังไม่เลือกแบรนด์ = ไม่ยิงอะไรเลย */
    await ev(() => { window.__posts = []; WP_BRAND = ''; wpPick('13-D1-4'); });
    await ev(() => { WP_BRAND = ''; return wpSave(); });
    t('③ ยังไม่ได้เลือกแบรนด์ = ไม่ส่งอะไรออกไปเลย',
      (await ev(() => window.__posts.length)) === 0);

    /* ② ย้ายพาเลท */
    await open('13', PLAN());
    await ev(() => { window.__posts = []; wpPick('13-A4-3'); wpStartMove(); wpPick('13-B2-3'); });
    const mvHtml = await ev(() => document.getElementById('wplanBody').innerHTML);
    t('③ ตอนกำลังย้าย หน้าจอบอกว่าย้ายจากช่องไหนไปช่องไหน',
      /ย้ายจากช่อง 13-A4-3 มาที่ช่อง 13-B2-3/.test(txt(mvHtml)), txt(mvHtml).match(/ย้ายจากช่อง[^ ]* [^ ]* [^ ]* [^ ]*/));
    await ev(() => wpDoMove());
    p = await ev(() => window.__posts.slice());
    t('③ ย้ายพาเลท ส่งคำสั่ง move พร้อมต้นทาง-ปลายทาง',
      p.length === 1 && p[0].body.act === 'move' && p[0].body.from === '13-A4-3' && p[0].body.to === '13-B2-3',
      JSON.stringify((p[0] || {}).body));

    /* ปลายทางมีของอยู่แล้ว = ไม่มีปุ่มให้กดย้ายทับ */
    await open('13', PLAN());
    await ev(() => { wpPick('13-A4-3'); wpStartMove(); wpPick('13-C2-3'); });
    const busy = await ev(() => document.getElementById('wplanBody').innerHTML);
    t('③ ปลายทางมีพาเลทอยู่แล้ว = บอกเหตุผล ไม่มีปุ่มย้ายทับ',
      /ช่องนี้มีพาเลทอยู่แล้ว/.test(txt(busy)) && !/ย้ายมาที่ช่องนี้/.test(txt(busy)));

    /* ③ สร้างแบรนด์ */
    await open('13', PLAN());
    await ev(() => { window.__posts = []; });
    await ev(() => {
      document.getElementById('wpBrName').value = 'แบรนด์ใหม่';
      document.getElementById('wpBrBg').value = '#112233';
      return wpAddBrand();
    });
    p = await ev(() => window.__posts.slice());
    t('③ สร้างแบรนด์ ส่งคำสั่ง brand พร้อมชื่อและสี',
      p.length === 1 && p[0].body.act === 'brand' && p[0].body.name === 'แบรนด์ใหม่' &&
      p[0].body.color.bg === '#112233', JSON.stringify((p[0] || {}).body));
    await ev(() => { window.__posts = []; document.getElementById('wpBrName').value = '   '; return wpAddBrand(); });
    t('③ แบรนด์ไม่มีชื่อ = ไม่ส่งอะไรออกไป', (await ev(() => window.__posts.length)) === 0);

    /* ล้างช่อง — ต้องถามก่อน แล้วค่อยส่ง */
    await open('13', PLAN());
    await ev(() => { window.__posts = []; window.confirm = () => false; wpPick('13-A4-3'); return wpClear(); });
    t('③ กดเอาของออกแล้วตอบ "ไม่" = ไม่ส่งอะไรออกไป', (await ev(() => window.__posts.length)) === 0);
    await ev(() => { window.confirm = () => true; return wpClear(); });
    p = await ev(() => window.__posts.slice());
    t('③ ยืนยันแล้วส่งคำสั่ง clear ของช่องนั้น',
      p.length === 1 && p[0].body.act === 'clear' && p[0].body.code === '13-A4-3', JSON.stringify((p[0] || {}).body));

    /* ⛔ ไม่มีเส้นทางไหนในหน้านี้ไปแตะ /api/save */
    t('③ ไม่มีคำสั่งไหนของหน้านี้ยิงไปที่ /api/save',
      (await ev(() => window.__posts.every((x) => x.u === '/api/wplan'))) === true);
  }

  /* ======================================================================
   * §④ ใครเห็นหน้านี้ได้บ้าง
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
    t('④ ทีมคลังเห็นหน้าแปลนคลัง', seen.wh === true);
    t('④ ผู้จัดการ/เจ้าของเห็นด้วย', seen.manager === true);
    t('④ เซลล์ไม่เห็น', seen.sales === false);
    t('④ ทีมสายส่งไม่เห็น', seen.ds === false);
    t('④ หัวหน้าเซลล์ไม่เห็น', seen.sup === false);

    /* ทีมคลังแก้ได้ · คนที่เปิดดูได้แต่ไม่ใช่ทีมคลัง/ผู้จัดการ ต้องไม่มีปุ่มบันทึก */
    await open('13', PLAN());
    await ev(() => { wpPick('13-A4-3'); });
    t('④ ทีมคลังมีปุ่มบันทึก', /บันทึกช่องนี้/.test(txt(await ev(() => document.getElementById('wplanBody').innerHTML))));
    const ro = await ev(() => {
      S.user = { id: 'CT11', role: 'sales', name: 'เซลล์', code: '209611' };
      renderWplan();
      const h = document.getElementById('wplanBody').innerHTML;
      S.user = { id: 'wh1', role: 'wh', name: 'ทีมคลัง 1', code: '' };
      return h;
    });
    t('④ บัญชีที่ไม่ใช่ทีมคลัง/ผู้จัดการ ไม่มีปุ่มบันทึกและไม่มีช่องกรอก',
      !/บันทึกช่องนี้/.test(txt(ro)) && !/wpSize/.test(ro));
  }

  /* ======================================================================
   * §⑤ ป้าย "ขนาดยังเป็นค่าประมาณ"
   * ==================================================================== */
  {
    let h = await open('13', PLAN());
    t('⑤ ยังไม่ได้ใส่ขนาดจริง = ขึ้นป้ายว่าเป็นค่าประมาณ', /ค่าประมาณ/.test(txt(h)));
    t('⑤ ป้ายบอกตรง ๆ ว่ายืมขนาดโกดัง 15 มา และบอกตัวเลข',
      /โกดัง 15/.test(txt(h)) && /14/.test(txt(h)) && /18\.67/.test(txt(h)));
    t('⑤ ป้ายบอกด้วยว่าตำแหน่งพาเลทยังถูกต้อง (คนอ่านจะได้ไม่เข้าใจผิดว่าข้อมูลเพี้ยน)',
      /ตำแหน่งพาเลทในผังถูกต้อง/.test(txt(h)));

    const p2 = PLAN(); p2.cfg = { w: 16, d: 20, dimKnown: true, up: 9 };
    h = await open('13', p2);
    t('⑤ พอใส่ขนาดจริงแล้ว ป้ายหายไป', !/ค่าประมาณ/.test(txt(h)));
  }

  /* ======================================================================
   * §⑥ ช่องที่พิมพ์ได้ต้อง ≥ 16px — วัดสองขนาดจอ
   *    (ไอโฟนซูมทั้งหน้าถ้าต่ำกว่า 16px · ไอแพดแนวตั้ง 820px ก็เป็น iOS เหมือนกัน)
   * ==================================================================== */
  for (const W of [390, 820]) {
    await pg.setViewportSize({ width: W, height: 1200 });
    await open('13', PLAN());
    await ev(() => { wpPick('13-A4-3'); });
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
    t('⑥ ช่องที่พิมพ์ได้ทุกช่อง ≥ 16px ที่จอ ' + W + 'px', cnt >= 4 && small.length === 0,
      'มี ' + cnt + ' ช่อง' + (small.length ? ' · เล็กไป: ' + small.join(', ') : ''));
    const wide = await ev(() => document.documentElement.scrollWidth > document.documentElement.clientWidth + 1);
    t('⑥ ไม่มีแถบเลื่อนซ้าย-ขวาของทั้งหน้าที่จอ ' + W + 'px', wide === false);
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
