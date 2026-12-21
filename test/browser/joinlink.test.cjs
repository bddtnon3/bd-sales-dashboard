/* 🏷 กดโลโก้แบรนด์ในหน้าใบสมัคร → เปิดหน้าแคตาลอคที่กรองแบรนด์นั้นไว้แล้ว
 *   (public/join.html → public/pricelist.html)
 *
 * เจ้าของสั่ง 21 ธ.ค. 69 พร้อมภาพหน้าจอหน้าใบสมัครบนมือถือ:
 *   *"บนโลโก้แบรนด์แต่ละอันให้ลิงก์ไปยังหน้าแคตตาล็อกราคาสินค้า ที่อยู่ในส่วนของราคาหัวเสือ
 *     ที่ฝังอยู่ในเว็บ และขึ้นเป็นลิงก์ที่ทำให้ลูกค้ากดดูได้"*
 *
 * สิ่งที่ต้องพิสูจน์:
 *   ① โลโก้ทุกอันเป็น **ลิงก์จริง** พกคีย์แบรนด์ไปด้วย ⛔ ไม่เปิดแท็บใหม่
 *   ② กดแล้วหน้าแคตาลอค **กรองให้เหลือแบรนด์นั้นจริง** และ **บอกบนหน้าว่ากำลังกรองอยู่**
 *   ③ ⚠️ ชื่อแบรนด์ในไฟล์ราคาเป็นอังกฤษและสะกดไม่เหมือนกันทุกที่
 *      (`POND'S` · `TRESEMMÉ` · `BEST FOODS`) ⇒ ต้องจับคู่ได้โดยไม่ต้องรู้ตัวสะกดเป๊ะ
 *   ④ ไม่เจอแบรนด์นั้นในรอบนี้ ⇒ **โชว์ทุกแบรนด์แล้วบอกเหตุผล** ⛔ ไม่ใช่หน้าว่าง
 *   ⑤ คีย์ที่ชี้ได้หลายแบรนด์ ⇒ **ไม่เดา** และบอกชื่อที่ชนกันทั้งหมด
 *   ⑥ ชั้นการจับคู่กว้างขึ้นทีละชั้น และ **ตรงเป๊ะต้องชนะ** (breeze ≠ breeze excel)
 *   ⑦ กด "ดูทุกแบรนด์" แล้วกลับมาเห็นครบ และแถบหายไป
 *
 * ⚠️ ชุดนี้ **ไม่ใช้ไฟล์ราคาจริง** (รีโปเป็นสาธารณะ — รหัสสินค้า/ราคา/ชื่อสินค้าสมมติทั้งหมด)
 *    ชื่อแบรนด์ยูนิลีเวอร์ใช้ของจริงได้ เพราะโลโก้กับชื่อไทยอยู่ใน src/join.html ที่ commit ไว้แล้ว
 * ⚠️ ชื่อรอบคิดจาก "วันนี้" ของเครื่องที่รัน ⛔ ไม่ hard-code เดือน
 *
 * ต้องติดตั้งก่อน:  npm i --no-save playwright-core
 * แล้วรัน:  node test/browser/joinlink.test.cjs
 */
const fs = require('fs'); const path = require('path'); const http = require('http');
const { chromium } = require('playwright-core');
const BROWSER = require('./_chrome.cjs').chromePath();
const ROOT = path.resolve(__dirname, '..', '..');
const P_PRICE = path.join(ROOT, 'public', 'pricelist.html');
const P_JOIN = path.join(ROOT, 'public', 'join.html');
const PORT = 8759;
const BASE = 'http://127.0.0.1:' + PORT;

/* ---------- รอบราคา: 25 ของเดือนก่อน → 24 ของเดือนที่ตั้งชื่อ ---------- */
const EN = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const pad = (n) => String(n).padStart(2, '0');
function curRound() {
  const d = new Date(); let y = d.getFullYear(), m = d.getMonth() + 1;
  if (d.getDate() >= 25) { m++; if (m > 12) { m = 1; y++; } }
  return { y: y, m: m };
}
function enLab(r) { return EN[r.m - 1] + "'" + pad(r.y % 100); }

/* ---------- สินค้าสมมติ ----------
   แบรนด์ที่เลือกมาขับทุกชั้นของตัวจับคู่:
     BREEZE + BREEZE EXCEL  → `breeze` ต้องได้ BREEZE (ตรงเป๊ะชนะ) · `bree` ต้องกำกวม
     POND'S                 → `ponds`    (ตัดเครื่องหมาย ')
     TRESEMMÉ               → `tresemme` (ตัดสระกำกับ É)
     OMO                    → คุมไว้ว่าของแบรนด์อื่นไม่หลุดมา */
const PRODS = [
  { code: '99000011', b: 'BREEZE', o: 'บรีสสูตรหนึ่ง 100มล' },
  { code: '99000012', b: 'BREEZE', o: 'บรีสสูตรสอง 200มล' },
  { code: '99000021', b: 'BREEZE EXCEL', o: 'บรีสเอกเซลสูตรหนึ่ง 300มล' },
  { code: '99000031', b: 'OMO', o: 'โอโมสูตรหนึ่ง 400มล' },
  { code: '99000032', b: 'OMO', o: 'โอโมสูตรสอง 500มล' },
  { code: '99000041', b: "POND'S", o: 'พอนด์สสูตรหนึ่ง 50ก' },
  { code: '99000051', b: 'TRESEMMÉ', o: 'เทรซาเม่สูตรหนึ่ง 450มล' },
];
const NTT = 16.40;
function payload(rounds) {
  const items = {};
  PRODS.forEach((p) => {
    const m = [];
    for (let k = 0; k < rounds.length; k++) {       /* ws · rt · tpr · w · ntt · fl · rspN · rspP · rem */
      m.push([900 + k, 0, 10, 2, NTT, 0, Math.round(NTT * 1.25 * 100) / 100, 0, '']);
    }
    items[p.code] = { n: p.o, v: '', b: p.b, c: 'FAB SOL', s: '', p: 12, ip: 0, nt: '', o: p.o, m: m };
  });
  return { items: items, rounds: rounds.map(enLab), up: 1760000000000, n: PRODS.length };
}
const nOf = (brand) => PRODS.filter((p) => p.b === brand).length;

(async () => {
  let DATA = payload([curRound()]);
  const srv = http.createServer((q, res) => {
    const u = String(q.url || '').split('?')[0];
    if (u === '/api/pricelist') {
      res.setHeader('content-type', 'application/json');
      return res.end(JSON.stringify(DATA));
    }
    if (u.startsWith('/img/')) { res.statusCode = 404; return res.end(''); }
    const f = (u === '/join' || u === '/join.html' || u === '/') ? P_JOIN : P_PRICE;
    res.setHeader('content-type', 'text/html; charset=utf-8');
    try { res.end(fs.readFileSync(f)); } catch (e) { res.statusCode = 404; res.end(''); }
  });
  await new Promise((r) => srv.listen(PORT, r));

  const A = []; const t = (n, c, x) => A.push([!!c, n, x === undefined ? '' : String(x)]);
  const b = await chromium.launch({ executablePath: BROWSER, args: ['--no-sandbox'] });
  const errs = [];
  const pg = await (await b.newContext({ viewport: { width: 1280, height: 1000 } })).newPage();
  pg.on('pageerror', (e) => errs.push(String(e)));

  /* อ่านสิ่งที่หน้าแคตาลอควาดออกมา */
  const readPrice = () => pg.evaluate(() => {
    const bn = document.getElementById('bnote');
    const rows = [...document.querySelectorAll('.pl-tbl tr.prow')];
    return {
      url: location.href,
      cnt: (document.getElementById('cnt') || {}).textContent || '',
      rows: rows.length,
      list: (document.getElementById('list') || {}).innerText || '',
      noteShown: !!bn && bn.style.display !== 'none',
      note: bn ? bn.innerText || '' : '',
      noteBtn: !!(bn && bn.querySelector('button')),
      /* ⚠️ `[data-b]` สำคัญ — 21 ธ.ค. 69 เพิ่มชิป "ทุกแบรนด์" ซึ่งติดไฟเมื่อ **ไม่ได้** กรองอะไร
         ถ้าไม่กรองออก ชิปนั้นจะถูกนับว่า "มีแบรนด์ติ๊กอยู่" ทั้งที่ความหมายตรงข้ามกันเลย */
      chipsOn: [...document.querySelectorAll('#bChips .bchip.on[data-b]')].map((x) => x.dataset.b),
    };
  });
  /* ⚠️ ต้องแนบ ?t= ทุกครั้ง — ถ้าต่างกันแค่ hash เบราว์เซอร์จะ **ไม่โหลดหน้าใหม่**
     (นั่นเป็นพฤติกรรมจริงของเบราว์เซอร์ ไม่ใช่ของเทสต์ · หน้าเว็บจึงต้องดัก hashchange ด้วย
      ซึ่งมีด่านของมันเองอยู่ที่ §⑧) */
  async function openPrice(suffix) {
    const u = suffix.charAt(0) === '?'
      ? suffix + '&t=' + Date.now() : '?t=' + Date.now() + suffix;
    await pg.goto(BASE + '/UnileverBDpricelist' + u, { waitUntil: 'networkidle' });
    await pg.waitForTimeout(260);
    return await readPrice();
  }

  /* ════════════ ① หน้าใบสมัคร — โลโก้ทุกอันเป็นลิงก์ ════════════ */
  await pg.goto(BASE + '/join.html', { waitUntil: 'networkidle' });
  await pg.waitForTimeout(200);
  const J = await pg.evaluate(() => {
    const chips = [...document.querySelectorAll('#blist .bchip')];
    return {
      n: chips.length,
      tags: [...new Set(chips.map((x) => x.tagName))],
      hrefs: chips.map((x) => x.getAttribute('href') || ''),
      blank: chips.filter((x) => x.getAttribute('target')).length,
      imgs: chips.filter((x) => x.querySelector('.bmark img')).length,
      ths: chips.map((x) => (x.querySelector('.bth') || {}).textContent || ''),
      gos: chips.filter((x) => /ดูราคา/.test((x.querySelector('.bgo') || {}).textContent || '')).length,
      aria: chips.filter((x) => /ดูราคา/.test(x.getAttribute('aria-label') || '')).length,
      sub: (document.querySelector('.brands .bsub') || {}).textContent || '',
    };
  });
  t('① โลโก้ทุกอันเป็น <a> ⛔ ไม่ใช่ <div> เฉย ๆ',
    J.n >= 16 && J.tags.length === 1 && J.tags[0] === 'A', J.n + ' อัน · ' + J.tags.join(','));
  t('① ทุกลิงก์ชี้ไปหน้าแคตาลอค',
    J.hrefs.length === J.n && J.hrefs.every((h) => h.indexOf('/UnileverBDpricelist') === 0), J.hrefs[0]);
  t('① ทุกลิงก์พกคีย์แบรนด์ไปด้วย (#b=)',
    J.hrefs.every((h) => /#b=[^&]+$/.test(h)) && new Set(J.hrefs).size === J.n,
    J.hrefs.slice(0, 4).join(' | '));
  t('① คีย์มาจากชื่อไฟล์โลโก้ — บรีส=breeze · วิม=vim · เบสท์ฟู้ด=bestfoods',
    J.hrefs.indexOf('/UnileverBDpricelist#b=breeze') >= 0 &&
    J.hrefs.indexOf('/UnileverBDpricelist#b=vim') >= 0 &&
    J.hrefs.indexOf('/UnileverBDpricelist#b=bestfoods') >= 0, J.hrefs.join(' | ').slice(0, 160));
  t('① ⛔ ไม่เปิดแท็บใหม่ (ในแอป Facebook/LINE จะได้หน้าต่างที่ไม่มีปุ่มย้อนกลับ)',
    J.blank === 0, J.blank + ' อันมี target');
  t('① โลโก้กับชื่อไทยยังอยู่ครบเหมือนเดิม',
    J.imgs === J.n && J.ths.indexOf('บรีส') >= 0 && J.ths.indexOf('คนอร์') >= 0, J.imgs + '/' + J.n);
  t('① มีคำว่า "ดูราคา" บนการ์ดทุกใบ ⛔ โลโก้เปล่าไม่มีใครรู้ว่ากดได้', J.gos === J.n, J.gos + '/' + J.n);
  t('① มี aria-label บอกปลายทางให้คนใช้โปรแกรมอ่านหน้าจอ', J.aria === J.n, J.aria + '/' + J.n);
  t('① หัวข้อบอกว่ากดที่แบรนด์เพื่อดูราคาได้', /กดที่แบรนด์เพื่อดูราคา/.test(J.sub), J.sub);

  /* ════════════ ② กดจริงจากหน้าใบสมัคร → ต้องกรองให้ ════════════
     ⚠️ ทุกอย่างในบล็อกนี้ต้อง **ทนต่อการที่ลิงก์ไม่มีอยู่** — ตอนถอดด่าน A/B/D ออก
        ลิงก์จะหาย/เปิดแท็บใหม่ ถ้าปล่อยให้ click หรือ waitForURL โยน ชุดทดสอบจะตายกลางทาง
        แล้วด่านที่เหลือจะดูเหมือน "ไม่มีใครตรวจ" (บทเรียน borrow/butgt — ต้องรายงาน ไม่ใช่ตาย) */
  const lnk = await pg.$('#blist a.bchip[href$="#b=breeze"]');
  if (lnk) {
    await lnk.click().catch(() => {});
    await pg.waitForURL(/UnileverBDpricelist/, { timeout: 6000 }).catch(() => {});
    await pg.waitForTimeout(400);
  }
  const br = await readPrice();
  t('② กดโลโก้บรีสแล้วมาถึงหน้าแคตาลอคพร้อมคีย์แบรนด์',
    /UnileverBDpricelist#b=breeze$/.test(br.url), br.url);
  t('② กรองเหลือเฉพาะ BREEZE จริง', br.rows === nOf('BREEZE'), br.rows + ' แถว (ต้องได้ ' + nOf('BREEZE') + ')');
  t('② ⛔ ไม่มีสินค้าแบรนด์อื่นหลุดมา', br.list.indexOf('โอโม') < 0 && br.list.indexOf('พอนด์ส') < 0,
    br.list.replace(/\n/g, ' ').slice(0, 120));
  t('② ชิปแบรนด์ถูกติ๊กไว้ให้แล้ว', br.chipsOn.length === 1 && br.chipsOn[0] === 'BREEZE', JSON.stringify(br.chipsOn));
  t('② ⚠️ หน้าบอกว่ากำลังกรองอยู่ ⛔ ไม่กรองเงียบ ๆ (ลูกค้าจะอ่านว่าศูนย์มีของแค่นี้)',
    br.noteShown && /กำลังดูเฉพาะ/.test(br.note) && br.note.indexOf('BREEZE') >= 0, br.note);
  t('② …และมีปุ่มกลับไปดูทุกแบรนด์', br.noteBtn && /ดูทุกแบรนด์/.test(br.note), br.note);

  /* ════════════ ⑥ ชั้นการจับคู่ — ตรงเป๊ะต้องชนะ ════════════ */
  t('⑥ ⚠️ `breeze` ได้ BREEZE ⛔ ไม่ใช่ BREEZE EXCEL (ตรงเป๊ะชนะขึ้นต้นด้วย)',
    br.rows === nOf('BREEZE') && br.list.indexOf('เอกเซล') < 0, br.list.replace(/\n/g, ' ').slice(0, 120));
  const xc = await openPrice('#b=xcel');
  t('⑥ ชั้น "มีคำนี้อยู่" ใช้ได้เมื่อชี้แบรนด์เดียว (`xcel` → BREEZE EXCEL)',
    xc.chipsOn.join() === 'BREEZE EXCEL' && xc.rows === nOf('BREEZE EXCEL'), xc.rows + ' · ' + xc.chipsOn.join());
  const ts = await openPrice('#b=tresem');
  t('⑥ ชั้น "ขึ้นต้นด้วย" ใช้ได้เมื่อชี้แบรนด์เดียว (`tresem` → TRESEMMÉ)',
    ts.chipsOn.join() === 'TRESEMMÉ', ts.chipsOn.join());

  /* ════════════ ③ ตัวสะกดที่ไม่มีใครเดาถูก ════════════ */
  const pd = await openPrice('#b=ponds');
  t("③ `ponds` จับคู่กับ POND'S ได้ (ตัดเครื่องหมาย ')",
    pd.chipsOn.join() === "POND'S" && pd.rows === nOf("POND'S"), pd.rows + ' · ' + pd.chipsOn.join());
  const tm = await openPrice('#b=tresemme');
  t('③ `tresemme` จับคู่กับ TRESEMMÉ ได้ (ตัดสระกำกับ É)',
    tm.chipsOn.join() === 'TRESEMMÉ' && tm.rows === nOf('TRESEMMÉ'), tm.rows + ' · ' + tm.chipsOn.join());

  /* ════════════ ④ ไม่เจอแบรนด์นั้น — ห้ามหน้าว่าง ════════════ */
  const nf = await openPrice('#b=sunlight');
  t('④ แบรนด์ที่ไฟล์รอบนี้ไม่มี ⇒ โชว์ราคาทุกแบรนด์ ⛔ ไม่ใช่หน้าว่าง',
    nf.rows === PRODS.length && nf.chipsOn.length === 0, nf.rows + ' แถว (ต้องได้ ' + PRODS.length + ')');
  t('④ …และบอกเหตุผลให้รู้ ⛔ ไม่เงียบ',
    nf.noteShown && /ไม่พบแบรนด์ที่กดมา/.test(nf.note), nf.note);
  t('④ ⛔ ข้อความนั้นไม่โทษลูกค้าและไม่เล่ากลไกภายใน',
    !/error|undefined|null|hash|link/i.test(nf.note), nf.note);

  /* ════════════ ⑤ ชี้ได้หลายแบรนด์ — ห้ามเดา ════════════ */
  const am = await openPrice('#b=bree');
  t('⑤ คีย์ที่ชี้ได้สองแบรนด์ ⇒ ⛔ ไม่เดาเอาตัวแรก',
    am.chipsOn.length === 0 && am.rows === PRODS.length, am.rows + ' · ' + JSON.stringify(am.chipsOn));
  t('⑤ …และบอกชื่อที่ชนกันทั้งหมด ให้ลูกค้าเลือกเอง',
    am.noteShown && am.note.indexOf('BREEZE') >= 0 && am.note.indexOf('BREEZE EXCEL') >= 0, am.note);

  /* ════════════ ⑦ ?b= เป็นทางสำรอง + กดดูทุกแบรนด์ ════════════ */
  const qs = await openPrice('?b=omo');
  t('⑦ ลิงก์แบบ ?b= ก็ใช้ได้ (เผื่อมีคนแชร์ลิงก์แบบนั้น)',
    qs.chipsOn.join() === 'OMO' && qs.rows === nOf('OMO'), qs.rows + ' · ' + qs.chipsOn.join());
  const bbtn = await pg.$('#bnote button');   /* ไม่มีแถบ = ไม่มีปุ่ม — ต้องไม่ตายตรงนี้ */
  if (bbtn) { await bbtn.click().catch(() => {}); await pg.waitForTimeout(220); }
  const cl = await readPrice();
  t('⑦ กด "ดูทุกแบรนด์" แล้วเห็นครบทุกรายการ', cl.rows === PRODS.length, cl.rows + '/' + PRODS.length);
  t('⑦ …และแถบหายไป ⛔ ไม่ค้างบอกว่ากรองอยู่ทั้งที่ไม่ได้กรองแล้ว', !cl.noteShown, cl.note);

  /* ไม่มีคีย์มาเลย = ต้องเหมือนเดิมทุกอย่าง (ลิงก์ตรงจากที่อื่น / พิมพ์ URL เอง) */
  const plain = await openPrice('');
  t('⑦ เปิดหน้าแคตาลอคตรง ๆ ไม่มีคีย์ ⇒ ไม่มีแถบ ไม่กรอง เหมือนเดิมทุกอย่าง',
    !plain.noteShown && plain.rows === PRODS.length && plain.chipsOn.length === 0,
    plain.rows + ' · แถบ=' + plain.noteShown);

  /* ════════════ ⑧ เปลี่ยนแค่ hash — เบราว์เซอร์ไม่โหลดหน้าใหม่ ════════════
     เจอตอนเขียนเทสต์: goto ที่ต่างกันแค่ hash ไม่รันสคริปต์ซ้ำ ⇒ หน้าจอค้างแบรนด์เดิม
     ขณะที่ URL เปลี่ยนไปแล้ว — ค้างเงียบ ๆ ไม่มีอะไรฟ้อง */
  const h0 = await openPrice('#b=breeze');
  t('⑧ ตั้งต้นที่ BREEZE', h0.chipsOn.join() === 'BREEZE', h0.chipsOn.join());
  await pg.evaluate(() => { location.hash = '#b=omo'; });
  await pg.waitForTimeout(300);
  const h1 = await readPrice();
  t('⑧ เปลี่ยน hash เฉย ๆ แล้วหน้าจอตามไปแบรนด์ใหม่ ⛔ ไม่ค้างแบรนด์เดิม',
    h1.chipsOn.join() === 'OMO' && h1.rows === nOf('OMO'), h1.rows + ' · ' + h1.chipsOn.join());
  t('⑧ …และแถบบอกแบรนด์ใหม่ด้วย', /OMO/.test(h1.note), h1.note.replace(/\n/g, ' '));
  await pg.evaluate(() => { location.hash = ''; });
  await pg.waitForTimeout(300);
  const h2 = await readPrice();
  t('⑧ ล้าง hash ⇒ กลับมาเห็นทุกแบรนด์และแถบหายไป',
    h2.rows === PRODS.length && !h2.noteShown, h2.rows + ' · แถบ=' + h2.noteShown);

  /* ════════════ 📱 390px ════════════ */
  const mb = await (await b.newContext({ viewport: { width: 390, height: 844 } })).newPage();
  mb.on('pageerror', (e) => errs.push('mobile: ' + e));
  await mb.goto(BASE + '/join.html', { waitUntil: 'networkidle' });
  await mb.waitForTimeout(260);
  const mj = await mb.evaluate(() => {
    const c = [...document.querySelectorAll('#blist .bchip')].map((x) => {
      const r = x.getBoundingClientRect(); return { r: Math.round(r.right), h: Math.round(r.height) };
    });
    return { c: c, w: document.documentElement.clientWidth, sw: document.documentElement.scrollWidth };
  });
  t('📱 การ์ดแบรนด์ทุกใบอยู่ในจอ 390px', mj.c.every((x) => x.r <= mj.w),
    mj.c.filter((x) => x.r > mj.w).length + ' ใบล้นขอบ · จอ ' + mj.w);
  t('📱 หน้าใบสมัครไม่เลื่อนซ้ายขวา', mj.sw <= mj.w + 1, mj.sw + '/' + mj.w);
  t('📱 การ์ดสูงพอให้นิ้วกด (≥ 44px)', mj.c.every((x) => x.h >= 44),
    Math.min.apply(null, mj.c.map((x) => x.h)) + 'px');
  await mb.goto(BASE + '/UnileverBDpricelist#b=breeze', { waitUntil: 'networkidle' });
  await mb.waitForTimeout(300);
  const mp = await mb.evaluate(() => {
    const bn = document.getElementById('bnote'), bt = bn && bn.querySelector('button');
    const r = bn ? bn.getBoundingClientRect() : null, q = bt ? bt.getBoundingClientRect() : null;
    return { shown: !!bn && bn.style.display !== 'none', right: r ? Math.round(r.right) : 0,
      bh: q ? Math.round(q.height) : 0, w: document.documentElement.clientWidth,
      sw: document.documentElement.scrollWidth };
  });
  t('📱 แถบบอกการกรองอยู่ในจอ', mp.shown && mp.right <= mp.w, mp.right + '/' + mp.w);
  t('📱 ปุ่ม "ดูทุกแบรนด์" สูงพอให้นิ้วกด (≥ 36px)', mp.bh >= 36, mp.bh + 'px');
  t('📱 หน้าแคตาลอคไม่เลื่อนซ้ายขวา', mp.sw <= mp.w + 1, mp.sw + '/' + mp.w);

  t('ไม่มี JS error', errs.length === 0, errs.join(' | ').slice(0, 200));

  await b.close(); srv.close();
  let pass = 0; A.forEach((r) => { if (r[0]) pass++; console.log((r[0] ? '  ok  ' : '  FAIL') + '  ' + r[1] + (r[2] ? '   → ' + r[2] : '')); });
  console.log('\n' + A.length + ' checks · ' + pass + ' pass · ' + (A.length - pass) + ' fail');
  console.log(pass === A.length ? 'ALL PASS' : 'FAILED');
  process.exit(pass === A.length ? 0 : 1);
})().catch((e) => { console.error(e); process.exit(1); });
