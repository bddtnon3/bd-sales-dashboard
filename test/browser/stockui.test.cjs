/* 📦 หน้าสต็อกบนมือถือ — ของบีดีและของ Choice (เจ้าของสั่ง 22 ธ.ค. 69)
   *"ปรับให้เวปซุปสามารถเข้าไปดูสต็อคของบีดีได้หน่อยสิ และตอนนี้ถ้าไล่ดูในมือถือมันดูสต้อคยาก
     ปรับหน้าให้มันไล่ดูทีละรายการได้ง่ายๆหน่อย ทั้งสตอคบีดี และ choice ในเวปบีดีเลย …
     **แต่ขอให้แสดงผลแบบไล่ลงเป็นรายการไปแบบนี้เหมือนเดิมนะ** … ปรับให้ช่องเสิจดูสินค้า เห็นง่ายๆ
     ตอนนี้มันกลืนไปกับหน้าอื่นเลย และในหน้าที่มีแสดงของหมด ให้ปรับให้เวลากดที่ตัวมัน จะขึ้นแสดง
     ตัวที่หมดอย่างเดียวด้วย ปรับให้หน้าสต้อคอ่านง่าย แยกสีชัดเจน เลื่อนง่าย"*

   📏 วัดก่อนแก้ที่ 390px: ตารางบีดี **1,089px ในกรอบ 320px ⇒ ต้องเลื่อนข้าง 769px** และ
      **8 ใน 10 คอลัมน์หลุดนอกจอ** รวมทั้ง "ขายได้ตอนนี้" กับ "✅ คงเหลือล่าสุด" ซึ่งเป็นสองเลข
      ที่คนเปิดหน้านี้มาดู · ช่องค้น 244x37px ขอบ 1px สีเทาอ่อน · ไม่มีการ์ดใบไหนกดได้เลย

   สิ่งที่ต้องพิสูจน์:
     • 👤 `sup` เปิด "สต็อคปัจจุบัน" ได้ ⛔ แต่ไม่ได้เปิด 📊 รายงานสต็อค (ข้อมูลต้นทุน) และ 🧊 สต็อคกลาง
     • 📱 ที่ 390px ทั้งสองตารางพับเป็น "การ์ดละสินค้า" — ไม่มีการเลื่อนข้าง ทุก `<td>` มีป้ายกำกับ
       และสองเลขหลักอยู่คู่กันแถวเดียว ⛔ ไม่ใช่คนละบรรทัด
     • 🖥 ที่ 1280px ยังเป็น **ตารางจริง** หัวตารางโชว์ — การพับเป็นเรื่องของมือถือเท่านั้น
     • 🎨 สีแดง/เขียวของตัวเลขต้องรอดจาก `.stk-tbl tbody td{color:…}` (specificity 0,3,1)
     • 🔍 ช่องค้นเป็น `.stk-find` ขอบน้ำเงิน 2px ฟอนต์ 16px (กันไอโฟนซูมเองตอนโฟกัส)
     • 🖱 การ์ดสรุปเป็นปุ่มจริงที่กดแล้วกรอง · กดซ้ำเลิกกรอง · **ใบที่กดต้องติดคลาส `on` จริง**
     • 🔁 ช่องติ๊ก "เฉพาะคงเหลือ ≤ 0" เดิมกับการ์ดต้องไม่สู้กัน (เคยล็อกมุมมองไว้ตลอดกาล)
     • 🛟 ทั้งหน้าอ่านอย่างเดียว — กดทุกปุ่มแล้ว state ต้องเหมือนเดิมทุกไบต์ และไม่ยิงอะไรออก

   ⛔ รหัส/ชื่อ/ตัวเลขในเทสต์สมมติขึ้นเองทั้งหมด — รีโปเป็นสาธารณะ
   ต้องติดตั้งก่อน:  npm i --no-save playwright-core */
const fs = require('fs'); const path = require('path');
const { chromium } = require('playwright-core');
const ROOT = path.resolve(__dirname, '..', '..');
const PAGE = path.join(ROOT, 'public', 'index.html');
const BROWSER = require('./_chrome.cjs').chromePath();
const ORIGIN = 'https://bd-stockui.test/';

const BAD = 'rgb(214, 69, 69)';   /* --bad  */
const GOOD = 'rgb(30, 158, 90)';  /* --good */

/* ───────── ฟิกซ์เจอร์สต็อกบีดี — 40 รหัส · หมด 6 (i%7) · กำลังขนส่ง 14 (i%3) ───────── */
const SETUP = `
  document.getElementById('login').classList.add('hidden');
  document.getElementById('app').classList.remove('hidden');
  window.Chart=function(){return{destroy(){}}};
  window.__posts=[];window.ulog=()=>{};window.syncToServer=()=>{window.__posts.push('sync')};
  window.fetch=(u,o)=>{window.__posts.push(String(u)+'|'+String((o&&o.method)||'GET'));
    return new Promise(()=>{});};
  window.bdPost=(u,o,m)=>{window.__posts.push(String(u)+'|'+String(m||'POST'));
    if(String(u).indexOf('act=read')>=0)
      return Promise.resolve({ok:true,status:200,json:()=>Promise.resolve(window.__read)});
    return Promise.resolve({ok:true,status:200,json:()=>Promise.resolve({ok:true})});};
  S.user={id:'manager',role:'manager',name:'ผู้จัดการ'};
  DATA.lines={};DATA.focus_order=[];DATA.daily={};DATA.monthly={};DATA.targets={};
  STORE={months:[],stores:[]};KPI={};ANALYTICS={months:[],lines:{},data:{}};
  MASTER={items:{},det:{}};MINSTOCK={man:{}};PLAN={items:{},done:{},del:{}};
  PROMO={items:{},res:{},del:{}};REQUESTS={data:{}};PRICE={};
  ORDERS={dates:[],data:{},names:{},cat:{},catN:{}};POSTATUS={dates:[],data:{}};
  ISL={rows:{},up:0};
  const nm=['ซันซิลแชม+ทรีทเม้นชมพู6(325+240)มล','ซันซิล แชมพู สีแดง N 6(2X325)มล',
    'โอโม ซันชายน์ FO99 6X2600G','บรีส เอกเซล น้ำยาซักผ้า 6X1250มล','คอมฟอร์ท สีชมพู 580มล 12X1'];
  STOCKD={date:'2026-12-22',up:Date.now(),src:'dcode',names:{},rows:[]};
  for(let i=0;i<40;i++)STOCKD.rows.push({c:String(64875144+i),n:nm[i%5],wh:'sale',
    e:(10+i)+'/3',h:(i%4)+'/0',i:(i%7===0?'0/0':(5+i)+'/2'),po:(i%3===0?'2/0':'0/0'),
    v:1000+i*37,j:120+i,lo:(i%7===0)});
  STK={wh:'sale',rwh:'sale',vsec:'cat',vcat:'',vbr:'',only:'all',view:'all'};
  _switchTab('stock');
`;

/* ───────── ฟิกซ์เจอร์กระจกของ Choice — 12 รหัส · หมด 4 ───────── */
const CH_ROWS = [];
for (let i = 0; i < 12; i++) {
  const low = i % 3 === 0;
  CH_ROWS.push({ code: '9000' + (1000 + i), name: 'สินค้าทดสอบ ' + (i + 1) + ' ขนาด 400 มล.',
    brand: 'แบรนด์ทดสอบ', in_zort: true, pack_size: 12,
    qty_pieces: low ? 0 : 120 + i, qty_cases: low ? 0 : 10,
    available_pieces: low ? 0 : 90 + i, qty_unknown_reason: '' });
}
const READ = {
  ok: true, as_of: '2026-12-22', contract: 'v1',
  env: { PARTNER_BASE_CHOICE: true, PARTNER_TOKEN_OUT: true },
  last: { at: Date.now(), by: 'ผู้จัดการ', pending: [], meta: { http: 200, source: 'live' },
    feeds: { stock: { http: 200, skipped: '', saved: true, rows: 12, retry_at: 0, why: '', kept_old: false } } },
  feeds: {
    meta: { state: 'never' }, promo: { state: 'never' }, sales: { state: 'never' },
    stock: { state: 'ok', rec: { at: Date.now(), http: 200, rows: 12, feed: 'stock',
      params: null, pii_stripped: [], odd_keys: [], checks: {},
      body: { ok: true, as_of: '2026-12-22T09:00:00+07:00', unit: 'piece',
        complete_through: null, rows: CH_ROWS } } },
  },
};

(async () => {
  const b = await chromium.launch({ executablePath: BROWSER, args: ['--no-sandbox'] });
  const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, timezoneId: 'Asia/Bangkok' });
  const pg = await ctx.newPage();
  const errs = []; pg.on('pageerror', (e) => errs.push(String(e)));
  const HTML = fs.readFileSync(PAGE, 'utf8');
  await pg.route(ORIGIN + '**', (rq) => rq.fulfill({ status: 200, contentType: 'text/html; charset=utf-8', body: HTML }));
  await pg.goto(ORIGIN);
  const A = []; const t = (n, c, x) => A.push([!!c, n, x === undefined ? '' : String(x)]);
  const ev = (f, a) => pg.evaluate(f, a);
  await pg.evaluate(SETUP);
  await pg.waitForTimeout(350);

  /* กดการ์ดของหน้าบีดี — ⚠️ จับจาก onclick ⛔ ไม่ใช่ข้อความ เพราะใบแรกมีคำว่า "ทั้งหมด"
     ซึ่งมีคำว่า "หมด" อยู่ข้างใน (เทสรอบแรกพลาดข้อนี้แล้วรายงานว่าโค้ดพัง ทั้งที่โค้ดถูก) */
  const tapBd = (v) => ev((k) => {
    const el = [...document.querySelectorAll('#stockCards button.card')]
      .find((x) => (x.getAttribute('onclick') || '').indexOf("stkSetView('" + k + "')") >= 0);
    if (!el) return 'ไม่เจอปุ่ม ' + k;
    el.click(); return 'ok';
  }, v);
  const bdState = () => ev(() => {
    const tb = document.querySelector('#stockTable table.stk-tbl');
    const rs = tb ? [...tb.querySelectorAll('tbody tr')] : [];
    return { n: rs.length,
      low: rs.filter((r) => r.classList.contains('stk-low')).length,
      tr: rs.filter((r) => r.classList.contains('stk-tr')).length,
      view: STK.view, chk: (document.getElementById('stockZero') || {}).checked,
      on: [...document.querySelectorAll('#stockCards button.card')]
        .filter((x) => x.classList.contains('on'))
        .map((x) => (x.getAttribute('onclick') || '').replace(/[^']*'([^']*)'.*/, '$1')).join(',') };
  });

  /* ───────────────── ① สิทธิ์: `sup` เปิดหน้าสต็อกได้ ───────────────── */
  {
    const r = await ev(() => {
      /* ⚠️⚠️ `tabOk` รับ **อ็อบเจกต์แท็บ** ⛔ ไม่ใช่คีย์ที่เป็นสตริง — ส่งสตริงไปจะได้
         `x.role === undefined` ซึ่งทำให้ role ที่ไม่ใช่ทีม (manager/sales) ผ่านหมดทุกแท็บ
         และ role ทีม (sup/wh/ds) ตกหมดทุกแท็บ ⇒ เช็กผ่านโดยบังเอิญ ไม่ได้ตรวจอะไรเลย
         (เจอตอนเขียนรอบแรก — กฎ "0 พัง ⇒ ตรวจเทสต์ก่อน") */
      const keep = S.user; const out = {};
      const tabs = {};
      TAB_GROUPS.forEach((g) => (g.tabs || []).forEach((x) => { tabs[x.t] = x; }));
      const roles = { manager: { id: 'manager', role: 'manager' }, sales: { id: '2096_11', role: 'sales', code: '209611' },
        sup: { id: 'sup', role: 'sup' }, wh: { id: 'wh1', role: 'wh' }, ds: { id: 'ds1', role: 'ds' } };
      for (const k in roles) {
        S.user = roles[k];
        out[k] = ['stock', 'strep', 'cstock'].filter((n) => tabs[n] && tabOk(tabs[n])).join(',');
      }
      S.user = keep;
      out.found = ['stock', 'strep', 'cstock'].filter((n) => !!tabs[n]).join(',');
      const g = TAB_GROUPS.filter((x) => x.k === 'stock')[0] || { tabs: [] };
      out.decl = g.tabs.map((x) => x.t + ':' + [].concat(x.role || 'ทุกคน').join('+')).join(' · ');
      return out;
    });
    t('① หาแท็บทั้งสามเจอจริง (กันเทสต์ที่ส่งคีย์ผิดแล้วผ่านโดยบังเอิญ)',
      r.found === 'stock,strep,cstock', r.found);
    t('① `sup` เปิด "สต็อคปัจจุบัน" ได้', /(^|,)stock(,|$)/.test(r.sup), r.sup);
    t('① `sup` ⛔ ไม่ได้เปิด 📊 รายงานสต็อค (ข้อมูลต้นทุน)', r.sup.indexOf('strep') < 0, r.sup);
    t('① `sup` ⛔ ไม่ได้เปิด 🧊 สต็อคกลาง (คนละเรื่อง)', r.sup.indexOf('cstock') < 0, r.sup);
    t('① เซลล์ยังเปิดสต็อคปัจจุบันได้เหมือนเดิม', /(^|,)stock(,|$)/.test(r.sales), r.sales);
    t('① ผู้จัดการยังเห็นครบทั้งสามหน้า', r.manager.split(',').length === 3, r.manager);
    t('① ทีมคลัง/สายส่งยังไม่เห็นหน้าสต็อก', !r.wh && !r.ds, 'wh=' + r.wh + ' ds=' + r.ds);
    t('① ระบุ role ของแท็บไว้ตรง ๆ (team role ต้องเขียนชื่อ)', /stock:manager\+sales\+sup/.test(r.decl), r.decl);
  }

  /* ───────────────── ② มือถือ 390px: ตารางบีดีพับเป็นการ์ด ───────────────── */
  {
    const r = await ev(() => {
      const tb = document.querySelector('#stockTable table.stk-tbl');
      const wrap = tb.closest('.tblwrap');
      const tr = tb.querySelector('tbody tr');
      const tds = [...tr.querySelectorAll('td')];
      const now = tr.querySelector('td.stk-now'); const key = tr.querySelector('td.stk-key');
      const rn = now ? now.getBoundingClientRect() : null;
      const rk = key ? key.getBoundingClientRect() : null;
      const nm = tds[1] ? tds[1].getBoundingClientRect() : null;
      return {
        disp: getComputedStyle(tb).display,
        head: getComputedStyle(tb.querySelector('thead')).display,
        scroll: Math.round(wrap.scrollWidth - wrap.clientWidth),
        wrapOv: getComputedStyle(wrap).overflowX,
        page: document.documentElement.scrollWidth - document.documentElement.clientWidth,
        nTd: tds.length,
        noLabel: tds.filter((x) => !x.getAttribute('data-l')).length,
        hasNow: !!now, hasKey: !!key,
        sameRow: rn && rk ? Math.abs(rn.top - rk.top) < 4 : false,
        halfW: rn && rk ? (rn.width > 120 && rk.width > 120 && rn.width < 200) : false,
        nameFull: nm ? nm.width > 250 : false,
        rowH: Math.round(tr.getBoundingClientRect().height),
      };
    });
    t('② 390px: ตารางบีดีพับเป็นบล็อก', r.disp === 'block', r.disp);
    t('② 390px: หัวตารางถูกซ่อน (ป้ายย้ายไปอยู่ในแต่ละช่อง)', r.head === 'none', r.head);
    t('② 390px: ⛔ ไม่ต้องเลื่อนข้างเลย', r.scroll === 0, r.scroll + 'px');
    t('② 390px: กรอบตารางไม่ใช่ตัวเลื่อนอีกแล้ว', r.wrapOv === 'visible', r.wrapOv);
    t('② 390px: หน้าไม่ล้นออกนอกจอ', r.page <= 0, r.page + 'px');
    t('② ทุก `<td>` มีป้ายกำกับ `data-l`', r.noLabel === 0, 'ไม่มีป้าย ' + r.noLabel + ' จาก ' + r.nTd);
    t('② มีช่อง "ขายได้ตอนนี้" (stk-now) และ "คงเหลือล่าสุด" (stk-key)', r.hasNow && r.hasKey);
    t('② สองเลขหลักอยู่บรรทัดเดียวกัน ⛔ ไม่ใช่คนละบรรทัด', r.sameRow);
    t('② สองเลขหลักกว้างคนละครึ่ง', r.halfW);
    t('② ชื่อสินค้าได้บรรทัดเต็ม', r.nameFull);
    t('② การ์ดหนึ่งใบสูงไม่เกิน 230px', r.rowH > 0 && r.rowH <= 230, r.rowH + 'px');
  }

  /* ───────────────── ③ แยกสีชัดเจน — สีแดง/เขียวต้องรอด ───────────────── */
  {
    const r = await ev(() => {
      const tb = document.querySelector('#stockTable table.stk-tbl');
      const rs = [...tb.querySelectorAll('tbody tr')];
      const low = rs.find((x) => x.classList.contains('stk-low'));
      const tr = rs.find((x) => x.classList.contains('stk-tr'));
      const dn = tb.querySelector('tbody td.down'); const up = tb.querySelector('tbody td.up');
      const bar = low ? getComputedStyle(low) : null;
      return {
        nLow: rs.filter((x) => x.classList.contains('stk-low')).length,
        nTr: rs.filter((x) => x.classList.contains('stk-tr')).length,
        down: dn ? getComputedStyle(dn).color : '', up: up ? getComputedStyle(up).color : '',
        lowBg: bar ? bar.backgroundColor : '', lowBar: bar ? bar.borderLeftColor : '',
        trBar: tr ? getComputedStyle(tr).borderLeftColor : '',
      };
    });
    t('③ แถวที่หมดติดคลาส stk-low', r.nLow === 6, r.nLow);
    t('③ แถวที่ของกำลังมาติดคลาส stk-tr', r.nTr === 12, r.nTr);
    t('③ ตัวเลขติดลบยังเป็นสีแดง (ไม่โดน tbody td{color} กิน)', r.down === BAD, r.down);
    t('③ ตัวเลขขาเข้ายังเป็นสีเขียว', r.up === GOOD, r.up);
    t('③ แถวที่หมดมีพื้นหลังต่างจากแถวปกติ', r.lowBg && r.lowBg !== 'rgb(255, 255, 255)', r.lowBg);
    t('③ แถวที่หมดมีแถบแดงด้านซ้าย', r.lowBar === BAD, r.lowBar);
    t('③ แถวที่ของกำลังมามีแถบน้ำเงินด้านซ้าย', /^rgb\(2[0-9], 8[0-9], 1[0-9][0-9]\)$/.test(r.trBar), r.trBar);
  }

  /* ───────────────── ④ ช่องค้นหาต้องเห็นชัด ───────────────── */
  {
    const r = await ev(() => {
      const el = document.getElementById('stockSearch');
      const box = el.closest('.stk-find'); const cs = getComputedStyle(el);
      const mg = box ? getComputedStyle(box, '::before').content : '';
      return { box: !!box, bw: cs.borderLeftWidth, bc: cs.borderLeftColor, fs: cs.fontSize,
        w: Math.round(el.getBoundingClientRect().width), h: Math.round(el.getBoundingClientRect().height),
        mg: mg, ph: el.getAttribute('placeholder') || '' };
    });
    t('④ ช่องค้นอยู่ในกรอบ .stk-find', r.box);
    t('④ ขอบหนา 2px', r.bw === '2px', r.bw);
    t('④ ขอบเป็นสีน้ำเงินของเว็บ ⛔ ไม่ใช่เทาอ่อน', /^rgb\(2[0-9], 8[0-9], 1[0-9][0-9]\)$/.test(r.bc), r.bc);
    t('④ ฟอนต์ 16px (กันไอโฟนซูมเองตอนโฟกัส)', r.fs === '16px', r.fs);
    t('④ มีแว่นขยายนำหน้า', /🔍/.test(r.mg), r.mg);
    t('④ ช่องกว้างเต็มและสูงพอให้นิ้วกด', r.w >= 300 && r.h >= 44, r.w + 'x' + r.h);
    t('④ บอกว่าค้นอะไรได้บ้าง', /ชื่อ/.test(r.ph) && /รหัส/.test(r.ph), r.ph);
  }

  /* ───────────────── ⑤ การ์ดสรุปกดแล้วกรอง (บีดี) ───────────────── */
  {
    const c0 = await ev(() => [...document.querySelectorAll('#stockCards .card')]
      .map((x) => x.tagName + (x.getAttribute('onclick') ? '+' : '-')).join(' '));
    t('⑤ การ์ดสามใบแรกเป็นปุ่มจริง ใบ "ผลค้นหา" ไม่ใช่',
      c0 === 'BUTTON+ BUTTON+ BUTTON+ DIV-', c0);
    const s0 = await bdState();
    t('⑤ เริ่มต้นเห็นครบ 40 รายการ', s0.n === 40 && s0.view === 'all', s0.n + '/' + s0.view);
    t('⑤ เริ่มต้นใบ "ทั้งหมด" ติดกรอบว่ากำลังดูอยู่', s0.on === 'all', s0.on);

    await tapBd('low'); await pg.waitForTimeout(150);
    const s1 = await bdState();
    t('⑤ กด "หมด / ติดลบ" ⇒ เหลือเฉพาะที่หมด', s1.n === 6 && s1.low === 6, s1.n + ' แถว · low ' + s1.low);
    t('⑤ ใบที่กดติดคลาส `on` จริง ⛔ ไม่ใช่ตกไปอยู่ใน style', s1.on === 'low', s1.on || '(ไม่มีใบไหนติดเลย)');
    /* 🔑 ด่านนี้คือสิ่งที่ทำให้ช่องติ๊กกับการ์ดเป็นเรื่องเดียวกันจริง (ไม่ใช่แค่หน้าตา) */
    t('⑤ กดการ์ด ⇒ ช่องติ๊กเดิมต้องติดตาม', s1.chk === true, 'ติ๊ก=' + s1.chk);
    const pick = await ev(() => {
      const el = [...document.querySelectorAll('#stockCards button.card')]
        .find((x) => (x.getAttribute('onclick') || '').indexOf("stkSetView('low')") >= 0);
      return (el.querySelector('.pick') || {}).textContent || '';
    });
    t('⑤ บอกวิธีเลิกกรองไว้บนการ์ด', /กดอีกครั้ง/.test(pick), pick);

    await tapBd('low'); await pg.waitForTimeout(150);
    const s2 = await bdState();
    t('⑤ กดซ้ำ ⇒ กลับมาเห็นทั้งหมด', s2.n === 40 && s2.view === 'all', s2.n + '/' + s2.view);

    await tapBd('tr'); await pg.waitForTimeout(150);
    const s3 = await bdState();
    t('⑤ กด "กำลังขนส่ง" ⇒ เหลือเฉพาะที่ของกำลังมา', s3.n === 14 && s3.view === 'tr', s3.n + '/' + s3.view);
    t('⑤ ใบ "กำลังขนส่ง" ติดกรอบ', s3.on === 'tr', s3.on);
    await tapBd('all'); await pg.waitForTimeout(150);
    const s4 = await bdState();
    t('⑤ กดใบ "ทั้งหมด" ⇒ กลับมาครบ', s4.n === 40 && s4.view === 'all', s4.n + '/' + s4.view);
  }

  /* ───────────────── ⑥ ช่องติ๊กเดิมกับการ์ดต้องไม่สู้กัน ───────────────── */
  {
    await ev(() => { const z = document.getElementById('stockZero'); z.checked = true; z.dispatchEvent(new Event('change', { bubbles: true })); });
    await pg.waitForTimeout(150);
    const s1 = await bdState();
    t('⑥ ติ๊กช่องเดิม ⇒ กรองเหมือนกดการ์ด', s1.n === 6 && s1.view === 'low', s1.n + '/' + s1.view);
    t('⑥ การ์ด "หมด / ติดลบ" ติดกรอบตาม', s1.on === 'low', s1.on);

    await tapBd('low'); await pg.waitForTimeout(150);
    const s2 = await bdState();
    t('⑥ กดการ์ดเลิกกรอง ⇒ ช่องติ๊กต้องหลุดตาม ⛔ ห้ามล็อกค้าง',
      s2.n === 40 && s2.view === 'all' && s2.chk === false, s2.n + '/' + s2.view + '/ติ๊ก=' + s2.chk);

    await ev(() => { const z = document.getElementById('stockZero'); z.checked = true; z.dispatchEvent(new Event('change', { bubbles: true })); });
    await pg.waitForTimeout(150);
    await ev(() => { const z = document.getElementById('stockZero'); z.checked = false; z.dispatchEvent(new Event('change', { bubbles: true })); });
    await pg.waitForTimeout(150);
    const s3 = await bdState();
    t('⑥ ปลดติ๊กเอง ⇒ กลับมาเห็นทั้งหมด', s3.n === 40 && s3.view === 'all', s3.n + '/' + s3.view);

    await tapBd('tr'); await pg.waitForTimeout(150);
    const s4 = await bdState();
    t('⑥ เลือกการ์ดอื่น ⇒ ช่องติ๊กต้องไม่ติด', s4.chk === false && s4.view === 'tr', s4.view + '/ติ๊ก=' + s4.chk);
    await tapBd('all'); await pg.waitForTimeout(150);
  }

  /* ───────────────── ⑦ อ่านอย่างเดียว (บีดี) ───────────────── */
  {
    const before = await ev(() => { window.__posts = []; return JSON.stringify({ STOCKD: STOCKD, ISL: ISL, MASTER: MASTER, ORDERS: ORDERS }); });
    for (const v of ['low', 'tr', 'all', 'low', 'low']) { await tapBd(v); await pg.waitForTimeout(80); }
    await ev(() => { const s = document.getElementById('stockSearch'); s.value = 'บรีส'; s.dispatchEvent(new Event('input', { bubbles: true })); });
    await pg.waitForTimeout(200);
    const found = await ev(() => document.querySelectorAll('#stockTable table.stk-tbl tbody tr').length);
    await ev(() => { const s = document.getElementById('stockSearch'); s.value = ''; s.dispatchEvent(new Event('input', { bubbles: true })); });
    await pg.waitForTimeout(200);
    const r = await ev(() => ({ now: JSON.stringify({ STOCKD: STOCKD, ISL: ISL, MASTER: MASTER, ORDERS: ORDERS }), posts: window.__posts.slice() }));
    t('⑦ ค้นหาแล้วกรองได้จริง', found > 0 && found < 40, found + ' แถว');
    t('⑦ กดทุกปุ่มแล้ว state เหมือนเดิมทุกไบต์', r.now === before, r.now === before ? '' : 'เปลี่ยน');
    t('⑦ ⛔ ไม่ยิงอะไรออกเลย', r.posts.length === 0, r.posts.join(' '));
  }

  /* ───────────────── ⑧ คอม 1280px: ยังเป็นตารางจริง ───────────────── */
  {
    await pg.setViewportSize({ width: 1280, height: 1000 });
    await ev(() => renderStock());
    await pg.waitForTimeout(250);
    const r = await ev(() => {
      const tb = document.querySelector('#stockTable table.stk-tbl');
      const tr = tb.querySelector('tbody tr');
      const tds = [...tr.querySelectorAll('td')];
      const wrap = tb.closest('.tblwrap');
      const lbl = getComputedStyle(tds[2], '::before').content;
      return { disp: getComputedStyle(tb).display, head: getComputedStyle(tb.querySelector('thead')).display,
        trDisp: getComputedStyle(tr).display, nCol: tb.querySelectorAll('thead th').length,
        oneLine: Math.round(tr.getBoundingClientRect().height) < 80,
        scroll: Math.round(wrap.scrollWidth - wrap.clientWidth), lbl: lbl };
    });
    t('⑧ 1280px: ยังเป็น <table> จริง', r.disp === 'table', r.disp);
    t('⑧ 1280px: หัวตารางโชว์', r.head !== 'none', r.head);
    t('⑧ 1280px: แถวยังเป็น table-row', r.trDisp === 'table-row', r.trDisp);
    t('⑧ 1280px: หนึ่งสินค้าหนึ่งบรรทัด', r.oneLine, r.oneLine);
    t('⑧ 1280px: ป้าย data-l ไม่โผล่บนจอ', r.lbl === 'none' || r.lbl === 'normal' || !r.lbl, r.lbl);
    t('⑧ 1280px: ไม่ต้องเลื่อนข้าง', r.scroll === 0, r.scroll + 'px');
    await pg.setViewportSize({ width: 390, height: 844 });
  }

  /* ───────────────── ⑨ สต็อกของ Choice — พับเหมือนกัน และการ์ดกดได้ ───────────────── */
  {
    await ev((rd) => {
      window.__read = rd; window.__posts = [];
      PTNV = { sec: 'stock', q: '', d: null, busy: 0, err: '', load: 0, low: 0 };
      _switchTab('ptn');
    }, READ);
    await pg.waitForFunction(() => !!(PTNV.d || PTNV.err), null, { timeout: 8000 });
    await ev(() => ptnPaint());
    await pg.waitForTimeout(250);

    const r = await ev(() => {
      const tb = document.querySelector('.stk-tbl.ptn-stk');
      if (!tb) return { miss: 1 };
      const wrap = tb.closest('.tblwrap');
      const tr = tb.querySelector('tbody tr');
      const tds = [...tr.querySelectorAll('td')];
      const now = tr.querySelector('td.stk-now'); const key = tr.querySelector('td.stk-key');
      const rn = now ? now.getBoundingClientRect() : null; const rk = key ? key.getBoundingClientRect() : null;
      return { n: tb.querySelectorAll('tbody tr').length,
        disp: getComputedStyle(tb).display, head: getComputedStyle(tb.querySelector('thead')).display,
        scroll: Math.round(wrap.scrollWidth - wrap.clientWidth),
        noLabel: tds.filter((x) => !x.getAttribute('data-l')).length, nTd: tds.length,
        sameRow: rn && rk ? Math.abs(rn.top - rk.top) < 4 : false,
        srch: !!document.querySelector('.stk-find #ptnQ'),
        cards: [...document.querySelectorAll('#ptnStkCards .card')]
          .map((x) => x.tagName + (x.getAttribute('onclick') ? '+' : '-')).join(' '),
        obj: /\[object Object\]/.test(document.getElementById('ptnBody').innerHTML) };
    });
    t('⑨ Choice: ตารางสต็อกใช้ .stk-tbl ตัวเดียวกับของบีดี', !r.miss && r.n === 12, r.miss ? 'ไม่เจอตาราง' : r.n);
    t('⑨ Choice 390px: พับเป็นการ์ดเหมือนกัน', r.disp === 'block' && r.head === 'none', r.disp + '/' + r.head);
    t('⑨ Choice 390px: ⛔ ไม่ต้องเลื่อนข้าง', r.scroll === 0, r.scroll + 'px');
    t('⑨ Choice: ทุก `<td>` มีป้ายกำกับ', r.noLabel === 0, 'ไม่มีป้าย ' + r.noLabel + ' จาก ' + r.nTd);
    t('⑨ Choice: สองเลขหลักอยู่บรรทัดเดียวกัน', r.sameRow);
    t('⑨ Choice: ช่องค้นใช้กรอบ .stk-find เดียวกัน', r.srch);
    t('⑨ Choice: การ์ดสองใบแรกกดได้ ใบที่สามไม่ใช่', r.cards === 'BUTTON+ BUTTON+ DIV-', r.cards);
    t('⑨ Choice: ⛔ ไม่มี [object Object] โผล่บนจอ', !r.obj);

    const tapCh = (v) => ev((k) => {
      const el = [...document.querySelectorAll('#ptnStkCards button.card')]
        .find((x) => (x.getAttribute('onclick') || '').indexOf('ptnStkLow(' + k + ')') >= 0);
      if (!el) return 'ไม่เจอปุ่ม'; el.click(); return 'ok';
    }, v);
    const chState = () => ev(() => {
      const tb = document.querySelector('.stk-tbl.ptn-stk');
      const rs = tb ? [...tb.querySelectorAll('tbody tr')] : [];
      return { n: rs.length, allLow: rs.length > 0 && rs.every((x) => x.classList.contains('stk-low')),
        on: !!document.querySelector('#ptnStkCards button[onclick*="ptnStkLow(1)"].on'), low: PTNV.low };
    });
    await tapCh(1); await pg.waitForTimeout(200);
    const c1 = await chState();
    t('⑨ Choice: กด "หมด / ติดลบ" ⇒ เหลือเฉพาะที่หมด', c1.n === 4 && c1.allLow, c1.n + ' แถว · ทุกแถวหมด=' + c1.allLow);
    t('⑨ Choice: ใบที่กดติดคลาส `on` จริง', c1.on, c1.on);
    await tapCh(0); await pg.waitForTimeout(200);
    const c2 = await chState();
    t('⑨ Choice: กดใบ "ทั้งหมด" ⇒ กลับมาครบ', c2.n === 12 && c2.low === false, c2.n + '/' + c2.low);
  }

  /* ───────────────── ⑩ อ่านอย่างเดียว (Choice) ───────────────── */
  {
    const before = await ev(() => { window.__posts = []; return JSON.stringify({ STOCKD: STOCKD, ORDERS: ORDERS, MASTER: MASTER }); });
    await ev(() => { const el = [...document.querySelectorAll('#ptnStkCards button.card')][1]; el && el.click(); });
    await pg.waitForTimeout(150);
    await ev(() => { const q = document.getElementById('ptnQ'); if (q) { q.value = 'ทดสอบ'; q.dispatchEvent(new Event('input', { bubbles: true })); } });
    await pg.waitForTimeout(250);
    await ev(() => { const el = [...document.querySelectorAll('#ptnStkCards button.card')][0]; el && el.click(); });
    await pg.waitForTimeout(150);
    const r = await ev(() => ({ now: JSON.stringify({ STOCKD: STOCKD, ORDERS: ORDERS, MASTER: MASTER }), posts: window.__posts.slice() }));
    t('⑩ Choice: กดทุกปุ่มแล้ว state เหมือนเดิมทุกไบต์', r.now === before, r.now === before ? '' : 'เปลี่ยน');
    t('⑩ Choice: ⛔ ไม่ยิงอะไรออกเลย', r.posts.length === 0, r.posts.join(' '));
  }

  let bad = 0; A.forEach(([c, n, x]) => { if (!c) bad++; console.log((c ? '  ✓ ' : '  ✗ FAIL: ') + n + (x && !c ? ' → ' + x : '')); });
  const real = errs.filter((e) => !/localStorage/.test(e));
  if (real.length) { console.log('PAGE ERRORS:'); real.forEach((e) => console.log('   ' + e)); bad += real.length; }
  await b.close();
  console.log('\n' + (bad ? bad + ' FAILED of ' + A.length : 'ALL PASS (' + A.length + ' checks)'));
  process.exit(bad ? 1 : 0);
})();
