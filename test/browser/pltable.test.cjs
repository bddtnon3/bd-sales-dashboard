/* 📊 หน้าแคตาลอคสาธารณะ — ตารางเปรียบเทียบราคา (public/pricelist.html)
 *
 * เจ้าของสั่ง 21 ธ.ค. 69 พร้อมภาพหน้าจอมือถือที่เขาขีดเส้นแดงคร่อมคอลัมน์ไว้เอง:
 *   *"ในหน้าราคาสินค้าช่วยแบ่งจำแนกแบรนด์ให้กดดูง่ายง่าย และทำหน้าตารางสินค้าเป็นแดชบอร์ด
 *     ตารางลงมาแบบนี้ ไม่ใช่รายการสินค้าเป็นป๊อบอัพแต่ละสินค้า มันเทียบยาก … รายการสินค้ามันอยู่
 *     ด้านซ้ายสุด ราคาทุนอยู่ขวาถัดมา และขวาไปอีกเป็นราคาขาย และขวาไปอีกเป็นกำไร มันต้องไล่ไป
 *     แบบนี้แล้วเทียบลงมาไล่ตามสินค้า บนหัวตารางใส่ฟิลเตอร์ให้กดไล่ดูได้จากราคาสูงสุดลงมา หรือ
 *     กำไรสูงสุดลงมาต่ำสุด และช่วยปรับแก้ให้ตารางดูง่ายง่าย แยกสินค้าแต่ละชุดออกให้ไล่ดูรายการ
 *     ได้ง่ายง่าย"*
 *
 * 📏 วัดของเดิมที่ 390px ก่อนแก้ (fixture 12 สินค้า):
 *     หัวตาราง `display:none` ⇒ **ไม่มีหัวคอลัมน์ให้กดเรียงเลยบนมือถือ**
 *     สินค้าหนึ่งตัวกินความสูง **350px** ⇒ หน้ายาว 5,151px ⇒ เทียบสินค้าสองตัวไม่ได้จริง ๆ
 *   ⚠️ บนจอคอมมันเป็นตารางหกคอลัมน์ตามลำดับที่เขาต้องการอยู่แล้ว — ที่พังคือ **จอมือถือ**
 *
 * สิ่งที่ต้องพิสูจน์:
 *   ① 390px เป็น "ตารางจริง" ⛔ ไม่ใช่การ์ด (หัวตารางอยู่ · ช่องเป็น table-cell)
 *   ② 390px ไม่ล้นขอบจอ และสินค้าหนึ่งตัวเตี้ยกว่าของเดิมมาก
 *   ③ ลำดับคอลัมน์ ซ้าย→ขวา: สินค้า · ทุนร้าน · แนะนำขาย · กำไร
 *   ④ ทุกแถวคอลัมน์ตรงกันเป๊ะ (นี่คือ "เทียบลงมาไล่ตามสินค้า")
 *   ⑤ กดหัวคอลัมน์บนมือถือแล้วเรียงจริง ทั้งมากไปน้อยและน้อยไปมาก
 *   ⑥ สองคอลัมน์โปรซ่อนบนมือถือ **แต่ค่าไม่หาย** (ย้ายไปเป็นบรรทัดเล็ก 🎉)
 *   ⑦ จอคอมยังเป็นหกคอลัมน์เหมือนเดิม และบรรทัดเล็กต้องไม่ขึ้นซ้ำ
 *   ⑧ แถบแบรนด์ขึ้นในหมวดที่มีหลายแบรนด์ ⛔ ไม่ขึ้นในหมวดที่มีแบรนด์เดียว
 *   ⑨ ชิปแบรนด์เห็นได้โดยไม่ต้องกดอะไรก่อน · มีชิป "ทุกแบรนด์" · มีปุ่มกางเพิ่ม
 *      และแบรนด์ที่ติ๊กไว้ต้องอยู่ในชิปที่เห็นเสมอ แม้จะอยู่อันดับท้าย
 *   ⑩ หัวตารางหนีบอยู่ใต้แถบหัวเว็บจริง ๆ ตอนเลื่อนหน้า (ไม่ใช่เลขตายตัว)
 *   ⑪ หน้านี้ยัง **อ่านอย่างเดียว** — ยิงแค่ /api/pricelist ไม่มี POST
 *   ⑫ 440px (จอของเจ้าของ) ⛔ ไม่มีคอลัมน์ว่างค้างท้ายตาราง และช่องชื่อสินค้าไม่ถูกบีบ
 *      — ทุกคอลัมน์ต้องประกาศความกว้าง (คอลัมน์ที่ซ่อน 1px ⛔ ไม่ใช่ 0)
 *
 * ⚠️ ชุดนี้ **ไม่ใช้ไฟล์ราคาจริง** (รีโปเป็นสาธารณะ รหัส/ชื่อ/ราคาสมมติทั้งหมด)
 *    ⇒ ด่านพวกนี้ **รันได้ทุกครั้ง** ต่างจาก pricelist.test.cjs ที่ข้ามตัวเองเมื่อไม่มี fixture
 *    กฎเดิม: ด่านที่ไม่มีเคสขับ คือด่านที่ไม่มีอยู่
 * ⚠️ ชื่อรอบคิดจาก "วันนี้" ของเครื่องที่รัน ⛔ ไม่ hard-code เดือน (บทเรียน salesOldMonths)
 *
 * ต้องติดตั้งก่อน:  npm i --no-save playwright-core
 * แล้วรัน:  node test/browser/pltable.test.cjs
 */
const fs = require('fs'); const path = require('path'); const http = require('http');
const { chromium } = require('playwright-core');
const BROWSER = require('./_chrome.cjs').chromePath();
const ROOT = path.resolve(__dirname, '..', '..');
const PAGE = path.join(ROOT, 'public', 'pricelist.html');
const PORT = 8761;

const EN = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
const pad = (n) => String(n).padStart(2, '0');
/* รอบที่ครอบ "วันนี้" — รอบราคาตัดวันที่ 25 ของเดือนก่อน */
function curRound() {
  const d = new Date(); let y = d.getFullYear(), m = d.getMonth() + 1;
  if (d.getDate() >= 25) { m++; if (m > 12) { m = 1; y++; } }
  return { y: y, m: m };
}
const r0 = curRound();
const ROUND = EN[r0.m - 1] + "'" + pad(r0.y % 100);

/* ---------- สินค้าสมมติ ----------
 * หมวด FAB SEN มี **แบรนด์เดียว** ⇒ ต้องไม่มีแถบแบรนด์
 * หมวด FAB SOL / H&H มีหลายแบรนด์ ⇒ ต้องมีแถบแบรนด์
 * หมวด PW ใส่แบรนด์ละ 1 รายการ 12 แบรนด์ ⇒ รวมเกิน BR_TOP เพื่อขับปุ่ม "ดูเพิ่ม"
 * [code, brand, cat, variant, size, ทุน, แนะนำขาย, ราคาโปร(0 = ไม่มี)] */
const P = [
  ['99000011', 'แบรนด์เอ', 'FAB SEN', 'ไลท์ ชมพู', '12X420มล', 16.40, 20.50, 0],
  ['99000012', 'แบรนด์เอ', 'FAB SEN', 'อัลตรา ฟ้า สูตรเข้มข้นพิเศษ', '12X580มล', 22.75, 28.00, 25.50],
  ['99000013', 'แบรนด์เอ', 'FAB SEN', 'เนเชอรัล กลิ่นดอกไม้', '6X1200มล', 58.30, 72.00, 0],
  ['99000041', 'แบรนด์ดี', 'FAB SOL', 'ซันไชน์ สูตรมาตรฐาน', '6X2600ก', 148.75, 182.00, 169.00],
  ['99000042', 'แบรนด์ดี', 'FAB SOL', 'ซันไชน์ ฟลอรัล', '6X2600ก', 151.20, 185.00, 0],
  ['99000043', 'แบรนด์ดี', 'FAB SOL', 'ลิควิด', '12X700มล', 44.60, 55.00, 0],
  ['99000051', 'แบรนด์อี', 'FAB SOL', 'เอกเซล', '12X1250มล', 61.80, 76.00, 70.00],
  ['99000052', 'แบรนด์อี', 'FAB SOL', 'เอกเซล ดีพคลีน', '12X1250มล', 63.40, 78.00, 0],
  ['99000053', 'แบรนด์อี', 'FAB SOL', 'ซอฟต์', '20X450ก', 19.95, 25.00, 0],
  ['99000021', 'แบรนด์บี', 'H&H', 'เลมอน', '24X400มล', 11.25, 15.00, 13.50],
  ['99000022', 'แบรนด์บี', 'H&H', 'เอ็กซ์ตร้า', '12X800มล', 24.90, 31.00, 0],
  /* ⚠️ ของชิ้นใหญ่ราคาสามหลัก **ต้องมีใน fixture** — รอบแรกไม่มี ด่านวัดความกว้างจึงผ่าน
     ทั้งที่ของจริงพัง (`148.75` ล้นช่อง · `🎉 169.00` ตกบรรทัด) ผงซักฟอก 6X2600ก ราคานี้จริง */
  ['99000044', 'แบรนด์ดี', 'FAB SOL', 'ยกถัง สำหรับร้าน', '4.5KG', 148.75, 285.00, 269.00],
  ['99000031', 'แบรนด์ซี', 'H&H', 'ฟลอรัล', '12X900มล', 33.10, 42.00, 0],
  ['99000032', 'แบรนด์ซี', 'H&H', 'ฟลอรัล สูตรใหม่', '12X900มล', 35.80, 45.00, 0],
];
for (let i = 1; i <= 12; i++) {
  P.push(['9900' + pad(60 + i) + '0', 'พีแบรนด์' + pad(i), 'PW', 'สูตร' + i, '12X100ก',
    8 + i, Math.round((8 + i) * 1.25 * 100) / 100, 0]);
}
const items = {};
P.forEach(([code, b, c, v, s, ntt, rspN, rspP]) => {
  items[code] = {
    n: v, v: v, b: b, c: c, s: s, p: 12, ip: 0, nt: '', o: b + ' ' + v + ' ' + s,
    /* ws · rt · tpr · w · ntt · fl · rspN · rspP · rem */
    m: [[900, 0, 10, 2, ntt, 0, rspN, rspP, '']],
  };
});
const DATA = { items: items, rounds: [ROUND], up: 1760000000000, n: P.length };

(async () => {
  const hits = [];
  const srv = http.createServer((q, res) => {
    hits.push((q.method || 'GET') + ' ' + q.url.split('?')[0]);
    if (q.url.split('?')[0] === '/api/pricelist') {
      res.setHeader('content-type', 'application/json');
      return res.end(JSON.stringify(DATA));
    }
    if (q.url.startsWith('/img/')) { res.statusCode = 404; return res.end(''); }
    try { res.end(fs.readFileSync(PAGE)); } catch (e) { res.statusCode = 404; res.end(''); }
  });
  await new Promise((r) => srv.listen(PORT, r));

  const A = []; const t = (n, c, x) => A.push([!!c, n, x === undefined ? '' : String(x)]);
  const b = await chromium.launch({ executablePath: BROWSER, args: ['--no-sandbox'] });
  const errs = [];

  /* ⚠️ URL ที่ต่างกันแค่ hash เบราว์เซอร์ **ไม่โหลดหน้าใหม่** ⇒ ต้องเติม ?t= ให้ต่างจริง */
  async function open(pg, suffix) {
    const s = suffix || '';
    const u = 'http://127.0.0.1:' + PORT + '/pricelist.html' +
      (s.charAt(0) === '?' ? s + '&t=' : '?t=') + Date.now() + (s.charAt(0) === '#' ? s : '');
    await pg.goto(u);
    await pg.waitForFunction(() => document.querySelectorAll('tr.prow').length > 0,
      null, { timeout: 15000 });
  }
  async function newPg(w, h) {
    const ctx = await b.newContext({ viewport: { width: w, height: h || 1000 } });
    const pg = await ctx.newPage();
    pg.on('pageerror', (e) => errs.push(w + 'px: ' + e));
    return pg;
  }

  try {
    /* ======================================================================
     * ① ② ③ ④  390px — เป็นตารางจริง ไม่ล้นจอ คอลัมน์ตรงกันทุกแถว
     * ====================================================================*/
    const mp = await newPg(390, 1400);
    await open(mp);

    const shape = await mp.evaluate(() => {
      const row = document.querySelector('tr.prow');
      const thead = document.querySelector('.pl-tbl thead');
      const tds = [].map.call(row ? row.querySelectorAll('td') : [], (td) => ({
        cls: td.className, disp: getComputedStyle(td).display,
        left: Math.round(td.getBoundingClientRect().left),
        w: Math.round(td.getBoundingClientRect().width),
      }));
      const rows = document.querySelectorAll('tr.prow');
      return {
        theadDisp: thead ? getComputedStyle(thead).display : 'missing',
        rowDisp: row ? getComputedStyle(row).display : 'missing',
        tds: tds,
        perProduct: rows.length > 1
          ? Math.round(rows[1].getBoundingClientRect().top - rows[0].getBoundingClientRect().top) : 0,
        over: document.documentElement.scrollWidth > document.documentElement.clientWidth,
        docW: document.documentElement.scrollWidth,
      };
    });
    t('① 390px: หัวตารางยังอยู่ (ของเดิมถูกซ่อน จึงกดเรียงไม่ได้เลย)',
      shape.theadDisp !== 'none' && shape.theadDisp !== 'missing', shape.theadDisp);
    t('① 390px: แถวสินค้าเป็นแถวตาราง ⛔ ไม่ใช่การ์ด (block)',
      shape.rowDisp === 'table-row', shape.rowDisp);
    t('① 390px: ช่องราคาเป็นช่องตาราง ⛔ ไม่ใช่บรรทัดซ้อนกัน',
      shape.tds.filter((x) => x.disp === 'table-cell').length >= 4,
      shape.tds.map((x) => x.disp).join(','));
    t('② 390px: ไม่ล้นขอบจอ', !shape.over, shape.docW + 'px');
    t('② 390px: สินค้าหนึ่งตัวเตี้ยกว่าการ์ดเดิมมาก (เดิมวัดได้ 350px)',
      shape.perProduct > 0 && shape.perProduct < 200, shape.perProduct + 'px/สินค้า');

    const vis = shape.tds.filter((x) => x.disp !== 'none');
    t('③ 390px: เหลือ 4 คอลัมน์ (สินค้า · ทุน · ขาย · กำไร)', vis.length === 4,
      vis.length + ' คอลัมน์');
    t('③ 390px: เรียงซ้าย→ขวา สินค้า → ทุน → ขาย → กำไร',
      vis.length === 4 && /nmcell/.test(vis[0].cls) && /c-cost/.test(vis[1].cls) &&
      /c-rsp/.test(vis[2].cls) && /c-gain/.test(vis[3].cls),
      vis.map((x) => x.cls.replace('cnum ', '')).join(' → '));
    t('③ 390px: และตำแหน่งซ้ายไล่จากน้อยไปมากจริง',
      vis.every((x, i) => i === 0 || x.left > vis[i - 1].left),
      vis.map((x) => x.left).join(' < '));
    /* ⚠️ ความกว้างที่ประกาศใน <colgroup> ต้อง **มีผลจริง** ไม่ใช่โดนเบราว์เซอร์เกลี่ยใหม่
       ⇒ วัดช่องจริงแล้วเทียบกับตัวแปรที่ประกาศไว้ใน CSS ตรง ๆ ตัวต่อตัว
       ⛔ ไม่เทียบกันเองแบบ "ทุนแคบกว่าขาย" — ด่านแบบนั้นผ่านได้ทั้งที่ความกว้างเพี้ยนไปหมด
          และต้องมาแก้ด่านทุกครั้งที่เกลี่ยความกว้างใหม่ */
    const cssW = await mp.evaluate(() => {
      const s = getComputedStyle(document.querySelector('.pl-tbl'));
      const px = (k) => parseFloat(s.getPropertyValue(k));
      return { cost: px('--wcost'), sell: px('--wsell'), gain: px('--wgain'), hide: px('--whide') };
    });
    t('③ 390px: ความกว้างที่ประกาศไว้มีผลจริงทั้งสามช่อง',
      vis.length === 4 && vis[1].w === cssW.cost && vis[2].w === cssW.sell &&
      vis[3].w === cssW.gain,
      'วัดได้ ' + vis.slice(1).map((x) => x.w).join('/') +
      ' · ประกาศไว้ ' + [cssW.cost, cssW.sell, cssW.gain].join('/'));

    const hdr = await mp.evaluate(() => [].map.call(
      document.querySelectorAll('.pl-tbl thead th'),
      (th) => ({ txt: (th.innerText || '').replace(/\s+/g, ' ').trim(),
        disp: getComputedStyle(th).display })).filter((x) => x.disp !== 'none'));
    t('③ 390px: หัวคอลัมน์เขียนชื่อสั้นครบทั้งสี่',
      hdr.length === 4 && /สินค้า/.test(hdr[0].txt) && /ทุน/.test(hdr[1].txt) &&
      /ขาย/.test(hdr[2].txt) && /กำไร/.test(hdr[3].txt),
      hdr.map((x) => x.txt).join(' | '));

    const align = await mp.evaluate(() => {
      const rs = [].slice.call(document.querySelectorAll('tr.prow'));
      const key = (r) => [].map.call(r.querySelectorAll('td'),
        (td) => getComputedStyle(td).display === 'none' ? 'x'
          : Math.round(td.getBoundingClientRect().left)).join(',');
      const ks = rs.map(key);
      return { n: rs.length, same: ks.every((k) => k === ks[0]), k: ks[0] };
    });
    t('④ 390px: ทุกแถวคอลัมน์ตรงกันเป๊ะ — กวาดตาลงมาเทียบได้ (' + align.n + ' แถว)',
      align.same, align.k);

    /* ⚠️⚠️ ช่องตัวเลขกว้างแค่ 62-72px — ต้องกวาด **ทุกตัวเลขในตาราง** ⛔ ไม่ใช่แถวเดียว
       รอบแรกด่านนี้ดูแถวเดียวที่ราคาสองหลัก จึง **ผ่านทั้งที่ของจริงพัง**: วัดแล้วราคา
       `148.75` (ผงซักฟอก 6X2600ก ธรรมดา ๆ) ล้นออกนอกช่อง 4px ไปทับคอลัมน์ข้าง ๆ เงียบ ๆ
       และ `🎉 169.00` ตกบรรทัด — ทั้งคู่มีอยู่ใน fixture นี้ตั้งแต่แรกแล้ว เทสต์แค่ไม่ได้มอง
       ⚠️ ล้นต้องวัดด้วย **Range** ⛔ ไม่ใช่ scrollWidth — td เป็น overflow:visible
          ตัวหนังสือจึงไหลออกไปโดยที่ scrollWidth === clientWidth (บทเรียนใบยืมสินค้า) */
    const fit = await mp.evaluate(() => {
      const spill = [], wrapd = []; let n = 0, tight = null;
      [].forEach.call(document.querySelectorAll('tr.prow td.cnum'), (td) => {
        if (!td.getClientRects().length) return;   /* คอลัมน์โปรที่ถูกซ่อน — ไม่ต้องวัด */
        const tb = td.getBoundingClientRect();
        const cs = getComputedStyle(td);
        const inner = tb.width - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight);
        [].forEach.call(td.querySelectorAll('.v,.u,.pro-m'), (e) => {
          n++;
          const rg = document.createRange(); rg.selectNodeContents(e);
          const rb = rg.getBoundingClientRect();
          const over = Math.round(Math.max(tb.left - rb.left, rb.right - tb.right));
          const h = Math.round(e.getBoundingClientRect().height);
          const lh = parseFloat(getComputedStyle(e).lineHeight) ||
            parseFloat(getComputedStyle(e).fontSize) * 1.3;
          const txt = e.innerText.replace(/\s+/g, ' ').trim();
          if (over > 0) spill.push(txt + ' ล้น ' + over + 'px');
          if (h / lh > 1.4) wrapd.push(txt + ' สูง ' + h + 'px');
          const slack = Math.round(inner - rb.width);
          if (!tight || slack < tight.slack) tight = { txt: txt, slack: slack, w: Math.round(tb.width) };
        });
      });
      return { spill: spill, wrapd: wrapd, n: n, tight: tight };
    });
    t('④ 390px: ⛔ ไม่มีตัวเลขไหนล้นไปทับคอลัมน์ข้าง ๆ (' + fit.n + ' ตัวเลข)',
      fit.spill.length === 0, fit.spill.slice(0, 4).join(' | ') || 'ไม่มี');
    t('④ 390px: และไม่มีตัวเลขไหนตกบรรทัด',
      fit.wrapd.length === 0, fit.wrapd.slice(0, 4).join(' | ') || 'ไม่มี');
    /* ⚠️⚠️ "ไม่ล้น ไม่ตกบรรทัด" ใน Chromium **ยังไม่พอ** — เครื่องของเจ้าของเป็น iOS WebKit
       ซึ่งวัดฟอนต์กว้างกว่าเล็กน้อย ของเดิมช่องทุน 62px เหลือที่ว่างแค่ **3px** ⇒ ผ่านที่นี่
       แต่ `283.49` แตกเป็น `283.4`/`9` จริงบนเครื่องเขา ⇒ ด่านนี้บังคับ **ที่ว่างสำรอง**
       ⛔ ห้ามหดช่องตัวเลขจนเหลือน้อยกว่านี้ (ของจริงตอนนี้ ~9px = ~18% ของความกว้างตัวเลข)
       ⚠️ fixture ตั้งใจไม่มีราคาสี่หลัก — ราคาสี่หลักเป็นเคสที่ยอมให้ตกบรรทัด (ดู @media) */
    t('④ 390px: ตัวเลขที่คับที่สุดยังเหลือที่ว่างสำรองในช่อง ≥ 6px',
      fit.tight && fit.tight.slack >= 6,
      fit.tight ? fit.tight.txt + ' เหลือ ' + fit.tight.slack + 'px ในช่อง ' + fit.tight.w + 'px' : '-');

    /* ⚠️ ความกว้างคอลัมน์ต้อง **ไม่ขยับตามเนื้อหา** — นี่คือสิ่งที่ table-layout:fixed ซื้อมา
       ปล่อยให้เป็น auto เบราว์เซอร์จะเกลี่ยใหม่ตามชื่อสินค้าที่บังเอิญอยู่ในหน้านั้น
       ⇒ ความกว้างที่วัดมาว่าพอดีกับราคาสามหลัก ใช้ไม่ได้อีกต่อไป (ล้นกลับมาเงียบ ๆ)
       ขับด้วยการพิมพ์ค้นหาให้เหลือสินค้าชื่อสั้น แล้วเทียบกับตอนที่มีชื่อยาวอยู่ในตาราง */
    const stable = await mp.evaluate(async () => {
      const read = () => [].map.call(
        document.querySelectorAll('tr.prow')[0].querySelectorAll('td'),
        (td) => Math.round(td.getBoundingClientRect().width)).join(',');
      const before = read();
      const q = document.getElementById('q');
      q.value = 'สูตร1'; q.dispatchEvent(new Event('input'));
      await new Promise((r) => setTimeout(r, 120));
      const after = read();
      q.value = ''; q.dispatchEvent(new Event('input'));
      await new Promise((r) => setTimeout(r, 120));
      return { before: before, after: after };
    });
    t('④ 390px: กรองจนเหลือแต่ชื่อสั้น ความกว้างคอลัมน์ต้องเท่าเดิมเป๊ะ',
      stable.before === stable.after, stable.before + '  vs  ' + stable.after);

    /* ======================================================================
     * ⑤  กดหัวคอลัมน์บนมือถือแล้วเรียงจริง
     * ====================================================================*/
    async function tapGain() {
      const th = await mp.$('.pl-tbl thead th[data-s="gain"]');
      if (th) await th.click().catch(() => {});
      await mp.waitForTimeout(120);
      return mp.evaluate(() => {
        const v = [].map.call(document.querySelectorAll('tr.prow'), (r) => {
          const e = r.querySelectorAll('td.cnum')[2];
          const s = e && e.querySelector('.v');
          return s ? parseFloat(s.textContent.replace(/[^\d.]/g, '')) : null;
        }).filter((x) => x != null);
        return { v: v, note: (document.querySelector('.sortnote') || {}).textContent || '' };
      });
    }
    const s1 = await tapGain();
    t('⑤ 390px: กดหัว "กำไร" ครั้งแรก → เรียงมากไปน้อย',
      s1.v.length > 2 && s1.v.every((x, i) => i === 0 || s1.v[i - 1] >= x),
      'บนสุด ' + s1.v.slice(0, 3).join(' · '));
    t('⑤ และมีแถบบอกว่ากำลังเรียงอะไรอยู่', /กำไร/.test(s1.note) && /มากไปน้อย/.test(s1.note),
      s1.note.replace(/\s+/g, ' ').trim().slice(0, 60));
    const s2 = await tapGain();
    t('⑤ กดซ้ำ → เรียงน้อยไปมาก',
      s2.v.length > 2 && s2.v.every((x, i) => i === 0 || s2.v[i - 1] <= x),
      'บนสุด ' + s2.v.slice(0, 3).join(' · '));
    const s3 = await tapGain();
    t('⑤ กดครั้งที่สาม → เลิกเรียง กลับไปแบ่งตามหมวด', s3.note === '',
      s3.note ? 'ยังมีแถบเรียงอยู่' : 'ok');

    const sCost = await (async () => {
      const th = await mp.$('.pl-tbl thead th[data-s="ntt"]');
      if (th) await th.click().catch(() => {});
      await mp.waitForTimeout(120);
      return mp.evaluate(() => [].map.call(document.querySelectorAll('tr.prow'), (r) => {
        const e = r.querySelectorAll('td.cnum')[0];
        const s = e && e.querySelector('.v');
        return s ? parseFloat(s.textContent.replace(/[^\d.]/g, '')) : null;
      }).filter((x) => x != null));
    })();
    t('⑤ 390px: กดหัว "ทุนร้าน" ก็เรียงได้ (ราคาสูงสุดลงมา)',
      sCost.length > 2 && sCost.every((x, i) => i === 0 || sCost[i - 1] >= x),
      'บนสุด ' + sCost.slice(0, 3).join(' · '));
    await open(mp);  /* คืนค่าเริ่มต้นให้บล็อกถัดไป */

    /* ======================================================================
     * ⑥  สองคอลัมน์โปรซ่อนบนมือถือ แต่ค่าไม่หาย
     * ====================================================================*/
    const pro = await mp.evaluate(() => {
      const r = [].slice.call(document.querySelectorAll('tr.prow'))
        .filter((x) => (x.innerText || '').indexOf('99000012') >= 0)[0];
      if (!r) return { miss: true };
      const cells = r.querySelectorAll('td.cnum');
      const mini = [].map.call(r.querySelectorAll('.pro-m'),
        (e) => ({ txt: e.textContent.trim(), disp: getComputedStyle(e).display }));
      return {
        proHidden: [].slice.call(cells).slice(3).every((c) => getComputedStyle(c).display === 'none'),
        mini: mini,
      };
    });
    t('⑥ 390px: สองคอลัมน์โปรถูกซ่อน (6 คอลัมน์ไม่ลงจอ 390px)', !pro.miss && pro.proHidden,
      pro.miss ? 'หาแถวไม่เจอ' : 'ok');
    t('⑥ 390px: **แต่ราคาโปรไม่หาย** — ย้ายมาเป็นบรรทัดเล็กในช่องข้าง ๆ',
      !pro.miss && pro.mini.length === 2 && pro.mini.every((m) => m.disp !== 'none') &&
      /25\.50/.test(pro.mini[0].txt),
      pro.miss ? '-' : pro.mini.map((m) => m.txt + '(' + m.disp + ')').join(' · '));
    t('⑥ 390px: สินค้าที่ไม่มีโปร ต้องไม่มีบรรทัดเล็กนั้น',
      await mp.evaluate(() => {
        const r = [].slice.call(document.querySelectorAll('tr.prow'))
          .filter((x) => (x.innerText || '').indexOf('99000013') >= 0)[0];
        return !!r && r.querySelectorAll('.pro-m').length === 0;
      }), 'ok');

    /* ======================================================================
     * ⑧  แถบแบรนด์ — ขึ้นเฉพาะหมวดที่มีหลายแบรนด์
     * ====================================================================*/
    const bands = await mp.evaluate(() => {
      const out = []; let cat = null;
      [].forEach.call(document.querySelectorAll('.pl-tbl tbody tr'), (r) => {
        if (r.classList.contains('catrow')) { cat = r.innerText.trim(); out.push({ cat: cat }); }
        else if (r.classList.contains('brandrow')) out.push({ cat: cat, br: r.innerText.trim() });
      });
      return out;
    });
    const brIn = (c) => bands.filter((x) => x.br && x.cat === c).length;
    t('⑧ หมวดที่มี **แบรนด์เดียว** ไม่ขึ้นแถบแบรนด์ (ขึ้นไปก็ไม่ได้แบ่งอะไร)',
      brIn('น้ำยาปรับผ้านุ่ม') === 0, brIn('น้ำยาปรับผ้านุ่ม') + ' แถบ');
    t('⑧ หมวดที่มีสองแบรนด์ ขึ้นแถบแบรนด์ครบทั้งสอง',
      brIn('ผงซักฟอก & น้ำยาซักผ้า') === 2, brIn('ผงซักฟอก & น้ำยาซักผ้า') + ' แถบ');
    t('⑧ แถบแบรนด์บอกจำนวนรายการจริงของกลุ่มนั้น',
      bands.some((x) => x.br && /แบรนด์ดี/.test(x.br) && /4 รายการ/.test(x.br)),
      (bands.filter((x) => x.br && /แบรนด์ดี/.test(x.br))[0] || {}).br || 'ไม่เจอ');
    /* ⚠️ เลขบนแถบต้องนับจากผลลัพธ์ทั้งก้อน ⛔ ไม่ใช่จากที่ตัดหน้ามาแสดง
       ขับกิ่งนี้ด้วยการหรี่ V.show ลง — ปกติ PAGE=300 จึงไม่มีทางเจอเองจาก fixture ขนาดนี้
       (กฎเดิม: กิ่งที่ไม่มีเคสขับ คือกิ่งที่ไม่มีอยู่) */
    const paged = await mp.evaluate(() => {
      /* 4 แถว = หมวดแรกครบ 3 + แบรนด์ดีอีก 1 จาก 3 ⇒ แถบแบรนด์ดีขึ้น แต่โชว์แค่ 1 ใน 4 */
      V.show = 4; draw();
      const b = [].slice.call(document.querySelectorAll('.brandrow'))
        .filter((r) => /แบรนด์ดี/.test(r.innerText))[0];
      const txt = b ? b.innerText.replace(/\s+/g, ' ').trim() : '';
      V.show = PAGE; draw();
      return txt;
    });
    t('⑧ ตัดหน้าแล้วเลขบนแถบแบรนด์ยังเป็นยอดจริงของกลุ่ม ⛔ ไม่ใช่จำนวนที่โชว์อยู่',
      /4 รายการ/.test(paged), paged || 'ไม่เจอแถบ');

    t('⑧ ตอนเรียงตามราคา ไม่ขึ้นแถบหมวด/แบรนด์ (รายการคละกันโดยตั้งใจ)',
      await (async () => {
        const th = await mp.$('.pl-tbl thead th[data-s="gain"]');
        if (th) await th.click().catch(() => {});
        await mp.waitForTimeout(120);
        const n = await mp.evaluate(() => document.querySelectorAll('.catrow,.brandrow').length);
        await open(mp);
        return n === 0;
      })(), 'ok');

    /* ======================================================================
     * ⑨  ชิปแบรนด์ — เห็นได้โดยไม่ต้องกดอะไรก่อน
     * ====================================================================*/
    const chips = await mp.evaluate(() => {
      const pan = document.querySelector('.bpan');
      const cs = [].map.call(document.querySelectorAll('#bChips .bchip'), (e) => ({
        txt: e.textContent.replace(/\s+/g, ' ').trim(), on: e.classList.contains('on'),
        all: !!e.dataset.all, more: !!e.dataset.more, b: e.dataset.b || '',
      }));
      return {
        panDisp: pan ? getComputedStyle(pan).display : 'missing',
        chips: cs,
        allNames: Object.keys(brandList()),
      };
    });
    t('⑨ ชิปแบรนด์เปิดค้างไว้ตั้งแต่แรก ⛔ ไม่ต้องกดปุ่มก่อน',
      chips.panDisp !== 'none' && chips.chips.length > 0,
      chips.panDisp + ' · ' + chips.chips.length + ' ชิป');
    t('⑨ มีชิป "ทุกแบรนด์" และติดไฟอยู่ตอนยังไม่ได้กรอง',
      chips.chips.length > 0 && chips.chips[0].all && chips.chips[0].on,
      (chips.chips[0] || {}).txt);
    const more = chips.chips.filter((c) => c.more)[0];
    t('⑨ แบรนด์เยอะเกิน ⇒ มีปุ่มกางเพิ่ม ⛔ ไม่ทิ้งเป็นกำแพงชิปหน้าตาราง (' +
      chips.allNames.length + ' แบรนด์)', !!more, more ? more.txt : 'ไม่มีปุ่ม');
    const shown = chips.chips.filter((c) => c.b).map((c) => c.b);
    const hidden = chips.allNames.filter((n) => shown.indexOf(n) < 0);
    t('⑨ ยังไม่กางก็เห็น ' + shown.length + ' แบรนด์ (ซ่อนอยู่ ' + hidden.length + ')',
      shown.length >= 8 && hidden.length > 0, shown.length + '/' + chips.allNames.length);
    const expanded = await mp.evaluate(() => {
      const m = [].slice.call(document.querySelectorAll('#bChips .bchip'))
        .filter((e) => e.dataset.more)[0];
      if (m) m.click();
      return [].slice.call(document.querySelectorAll('#bChips .bchip'))
        .filter((e) => e.dataset.b).length;
    });
    t('⑨ กดปุ่มกางแล้วเห็นครบทุกแบรนด์', expanded === chips.allNames.length,
      expanded + '/' + chips.allNames.length);

    /* แบรนด์ที่ติ๊กไว้ (มาจากลิงก์โลโก้หน้าใบสมัคร) ต้องอยู่ในชิปที่เห็นเสมอ แม้อันดับท้าย ๆ */
    const far = hidden[hidden.length - 1] || '';
    await open(mp, '#b=' + encodeURIComponent(far));
    const pick = await mp.evaluate(() => {
      const cs = [].slice.call(document.querySelectorAll('#bChips .bchip'));
      const on = cs.filter((e) => e.dataset.b && e.classList.contains('on'));
      return { on: on.map((e) => e.dataset.b), rows: document.querySelectorAll('tr.prow').length };
    });
    t('⑨ แบรนด์ที่ติ๊กไว้อยู่ในชิปที่เห็นเสมอ แม้จะอยู่อันดับท้าย (' + far + ')',
      pick.on.length === 1 && pick.on[0] === far, pick.on.join(',') || 'ไม่เห็นชิปที่ติ๊ก');
    t('⑨ และกรองรายการให้จริง', pick.rows === 1, pick.rows + ' รายการ');
    await open(mp);

    /* ======================================================================
     * ⑩  หัวตารางหนีบใต้แถบหัวเว็บตอนเลื่อน (วัดความสูงจริง ⛔ ไม่ใช่เลขตายตัว)
     * ====================================================================*/
    const stick = await mp.evaluate(async () => {
      window.scrollTo(0, 2000);
      await new Promise((r) => setTimeout(r, 180));
      const hd = document.querySelector('header');
      const th = document.querySelector('.pl-tbl thead th');
      if (!hd || !th) return { miss: true };
      const hb = hd.getBoundingClientRect(), tb = th.getBoundingClientRect();
      return { miss: false, hdH: Math.round(hb.height), hdBottom: Math.round(hb.bottom),
        thTop: Math.round(tb.top), thH: Math.round(tb.height),
        cssVar: getComputedStyle(document.documentElement).getPropertyValue('--hh').trim() };
    });
    t('⑩ --hh เท่ากับความสูงจริงของแถบหัวเว็บ ⛔ ไม่ใช่ 65px ตายตัว',
      !stick.miss && stick.cssVar === stick.hdH + 'px', stick.cssVar + ' vs ' + stick.hdH + 'px');
    t('⑩ เลื่อนหน้าแล้วหัวตารางยังอยู่ และไม่ถูกแถบหัวเว็บทับ',
      !stick.miss && stick.thTop >= stick.hdBottom - 2 && stick.thTop < stick.hdBottom + 6,
      stick.miss ? '-' : 'หัวตาราง top=' + stick.thTop + ' · ใต้แถบที่ ' + stick.hdBottom);
    await mp.evaluate(() => window.scrollTo(0, 0));

    /* ======================================================================
     * ⑦  จอคอม — หกคอลัมน์เหมือนเดิม และบรรทัดเล็กต้องไม่ขึ้นซ้ำ
     * ====================================================================*/
    const dp = await newPg(1280, 1000);
    await open(dp);
    const desk = await dp.evaluate(() => {
      const row = [].slice.call(document.querySelectorAll('tr.prow'))
        .filter((x) => (x.innerText || '').indexOf('99000012') >= 0)[0];
      const cells = row ? [].map.call(row.querySelectorAll('td'), (td) => ({
        cls: td.className, disp: getComputedStyle(td).display,
        left: Math.round(td.getBoundingClientRect().left),
        txt: td.innerText.replace(/\s+/g, ' ').trim() })) : [];
      const mini = row ? [].map.call(row.querySelectorAll('.pro-m'),
        (e) => getComputedStyle(e).display) : [];
      const th = [].map.call(document.querySelectorAll('.pl-tbl thead th'),
        (e) => ({ txt: e.innerText.replace(/\s+/g, ' ').trim(),
          disp: getComputedStyle(e).display, s: e.dataset.s || '' }));
      return { cells: cells, mini: mini, th: th,
        over: document.documentElement.scrollWidth > document.documentElement.clientWidth,
        sortSel: getComputedStyle(document.querySelector('.sortsel')).display };
    });
    t('⑦ 1280px: ยังเป็นหกคอลัมน์เต็มเหมือนเดิม',
      desk.cells.length === 6 && desk.cells.every((c) => c.disp === 'table-cell'),
      desk.cells.map((c) => c.disp).join(','));
    t('⑦ 1280px: คอลัมน์โปรยังขึ้นเป็นคอลัมน์จริง',
      /25\.50/.test((desk.cells[4] || {}).txt || ''), (desk.cells[4] || {}).txt);
    t('⑦ 1280px: ⛔ บรรทัดเล็ก 🎉 ต้องไม่ขึ้นซ้ำอีกที่ (ไม่งั้นเลขเดียวกันโผล่สองรอบ)',
      desk.mini.length === 2 && desk.mini.every((d) => d === 'none'), desk.mini.join(','));
    t('⑦ 1280px: หัวคอลัมน์กดเรียงได้ครบทั้งห้าช่องตัวเลข',
      desk.th.filter((x) => x.s).length === 5, desk.th.filter((x) => x.s).map((x) => x.s).join(','));
    t('⑦ 1280px: ไม่ล้นขอบจอ', !desk.over, 'ok');
    t('⑦ 1280px: ช่องเลือกการเรียงซ่อนไว้ (กดที่หัวคอลัมน์ได้ตรงกว่า)',
      desk.sortSel === 'none', desk.sortSel);

    /* ======================================================================
     * ⑫  440px (จอ iPhone 17 Pro Max ของเจ้าของ) — ⛔ ห้ามมีคอลัมน์ว่างหลงเหลือ
     *
     * เจ้าของถ่ายภาพมา 21 ธ.ค. 69: *"แก้การจัดวางในมือถือหน่อยไม่เป็นระเบียบเลย"*
     * วัดจากภาพนั้น (จอ 440px): ช่องชื่อสินค้าเหลือ **66px** (ชื่อตกสี่บรรทัด · `283.49`
     * แตกกลางตัวเลขเป็น `283.4`/`9` · ชิป BREEZE แตกเป็น BREE/ZE) และ **ท้ายตารางว่าง 132px**
     *   ⇒ 66 + 66×2 = 200px = ที่ว่างทั้งหมด ⇒ WebKit แบ่งให้คอลัมน์ชื่อกับคอลัมน์ที่ซ่อนอยู่
     *     **สามทางเท่า ๆ กัน** เพราะ `col.cwp{width:0}` ถูกอ่านเป็น auto
     *
     * ⛔⛔ **Chromium มองบั๊กนี้ไม่เห็น** — มันยกที่เหลือทั้งก้อนให้คอลัมน์ชื่อ และเครื่องนี้
     *    โหลด WebKit มาทดสอบไม่ได้ (พร็อกซีบล็อก cdn.playwright.dev) ⇒ ด่านด้านล่างจึง
     *    **ไม่ได้พิสูจน์พฤติกรรมของ WebKit** แต่พิสูจน์ *กฎที่ทำให้สองเอนจินตอบเหมือนกัน*:
     *    ทุกคอลัมน์ต้องประกาศความกว้าง ⇒ ไม่เหลืออะไรให้เบราว์เซอร์ไหนเกลี่ยตามใจ
     * ====================================================================*/
    const bp = await newPg(440, 1400);
    await open(bp);
    const big = await bp.evaluate(() => {
      const tbl = document.querySelector('.pl-tbl');
      const tb = tbl.getBoundingClientRect();
      const tr = tbl.querySelector('tr.prow');
      const cells = [].map.call(tr.querySelectorAll('td'), (td) => ({
        disp: getComputedStyle(td).display,
        w: Math.round(td.getBoundingClientRect().width),
        right: Math.round(td.getBoundingClientRect().right),
      }));
      const vis = cells.filter((c) => c.disp !== 'none');
      const last = vis[vis.length - 1];
      const rows = tbl.querySelectorAll('tr.prow');
      /* ความกว้างที่ **ประกาศ** ไว้ของคอลัมน์แรกและคอลัมน์ที่ซ่อน — อ่านจาก CSSOM
         ⛔ getComputedStyle(col).width ใช้ไม่ได้: <col> คืนความกว้างที่ *ใช้จริง* เสมอ
            (วัดแล้ว 21 ธ.ค. 69 — คอลัมน์ที่เป็น auto ก็คืนเป็น px ไม่เคยคืนคำว่า auto) */
      const decl = { cwn: '', cwp: '' };
      [].forEach.call(document.styleSheets, (ss) => {
        let rules; try { rules = ss.cssRules; } catch (e) { return; }
        [].forEach.call(rules, (r) => {
          const mq = r.conditionText || (r.media && r.media.mediaText) || '';
          if (!/760px/.test(mq) || !r.cssRules) return;
          [].forEach.call(r.cssRules, (x) => {
            const sel = x.selectorText || '';
            if (/col\.cwn/.test(sel)) decl.cwn = x.style.width;
            if (/col\.cwp/.test(sel)) decl.cwp = x.style.width;
          });
        });
      });
      const s = getComputedStyle(document.querySelector('.pl-tbl'));
      return {
        tbl: Math.round(tb.width), visN: vis.length,
        name: vis.length ? vis[0].w : 0,
        gap: Math.round(tb.right - (last ? last.right : tb.right)),
        perProduct: rows.length > 1
          ? Math.round(rows[1].getBoundingClientRect().top - rows[0].getBoundingClientRect().top) : 0,
        firstColCls: (document.querySelector('.pl-tbl col') || {}).className || '',
        decl: decl,
        hide: parseFloat(s.getPropertyValue('--whide')),
        over: document.documentElement.scrollWidth > document.documentElement.clientWidth,
      };
    });
    t('⑫ 440px: ⛔ ไม่มีคอลัมน์ว่างค้างท้ายตาราง (ของเจ้าของว่าง 132px)',
      big.gap <= 2, 'ว่าง ' + big.gap + 'px จากตาราง ' + big.tbl + 'px');
    t('⑫ 440px: ช่องชื่อสินค้าไม่ถูกบีบ (ของเจ้าของเหลือ 66px)',
      big.name >= 180, big.name + 'px');
    t('⑫ 440px: สินค้าหนึ่งตัวเตี้ยกว่าที่เจ้าของเจอมาก (ของเขา ~215px)',
      big.perProduct > 0 && big.perProduct < 130, big.perProduct + 'px/สินค้า');
    t('⑫ 440px: ยังเป็นสี่คอลัมน์ และไม่ล้นขอบจอ',
      big.visN === 4 && !big.over, big.visN + ' คอลัมน์');
    t('⑫ คอลัมน์แรกมีคลาส cwn ให้ CSS จับได้ ⛔ ไม่ใช่ <col> เปล่า',
      /\bcwn\b/.test(big.firstColCls), '"' + big.firstColCls + '"');
    t('⑫ คอลัมน์ชื่อสินค้าถูกประกาศความกว้างไว้ ⛔ ไม่ปล่อยเป็น auto',
      /^calc\(/.test(big.decl.cwn), '"' + big.decl.cwn + '"');
    t('⑫ คอลัมน์ที่ซ่อนกว้าง 1px ⛔ ไม่ใช่ 0 (WebKit อ่าน 0 เป็น auto)',
      big.decl.cwp !== '' && big.hide > 0, 'ประกาศ "' + big.decl.cwp + '" = ' + big.hide + 'px');
    t('⑫ 390px: ช่องชื่อสินค้ายังพอให้ชื่ออ่านได้',
      vis.length === 4 && vis[0].w >= 130, (vis[0] || {}).w + 'px');
    /* ⚠️ บรรทัดรายละเอียดใต้ชื่อต้องไม่ตัดกลางท่อน (`… · 6` / `ชิ้น/หีบ` อ่านผิดความหมาย)
       ⇒ ใช้ \u00A0 คั่นในท่อน แต่ยังตัดที่ ` · ` ได้ ⛔ ไม่ใช่ white-space:nowrap (จะล้นช่อง) */
    const nb = await bp.evaluate(() => {
      const e = document.querySelector('tr.prow .sz');
      return e ? e.textContent : '';
    });
    t('⑫ บรรทัดรหัส/ขนาดคั่นด้วยช่องว่างไม่ตัดบรรทัด ⛔ ไม่ตัดกลางท่อน',
      /รหัส\u00A0/.test(nb) && /\u00A0ชิ้น\/\u2060หีบ/.test(nb),
      nb.replace(/\u00A0/g, '␣').replace(/\u2060/g, '⁀').slice(0, 70));

    /* ======================================================================
     * ⑪  อ่านอย่างเดียว
     * ====================================================================*/
    t('⑪ ยิงแค่ /api/pricelist เท่านั้น ⛔ ไม่มี endpoint อื่น',
      hits.filter((h) => h.indexOf('/api/') >= 0)
        .every((h) => h === 'GET /api/pricelist'),
      [...new Set(hits.filter((h) => h.indexOf('/api/') >= 0))].join(' | '));
    t('⑪ ไม่มี POST/PUT/DELETE เลยสักคำขอ',
      hits.every((h) => h.indexOf('GET ') === 0), [...new Set(hits)].join(' | '));
  } catch (ex) {
    /* ด่านที่ถอดออกต้อง **รายงาน** ⛔ ไม่ใช่ทำให้ชุดทดสอบตายกลางทางจนด่านที่เหลือดูเหมือนไม่มีใครตรวจ */
    A.push([false, '⚠️ ชุดทดสอบหยุดกลางทาง', String(ex && ex.message || ex)]);
  }

  t('ไม่มี JavaScript error ทั้งจอคอมและมือถือ', errs.length === 0, errs.join(' | '));

  await b.close(); srv.close();
  let fail = 0;
  A.forEach(([ok, n, x]) => { if (!ok) fail++; console.log((ok ? '  ok  ' : '  FAIL') + '  ' + n + (x ? '   [' + x + ']' : '')); });
  console.log('\n' + A.length + ' checks · ' + (A.length - fail) + ' passed · ' + fail + ' failed');
  console.log(fail ? 'SOME FAILED' : 'ALL PASS (' + A.length + ' checks)');
  process.exit(fail ? 1 : 0);
})();
