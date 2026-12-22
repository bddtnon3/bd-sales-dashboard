#!/usr/bin/env node
/* ========================================================================
 * รูปคลังสินค้าบนหน้าสมัครคู่ค้า  —  node test/browser/joinimg.test.cjs
 *
 * เจ้าของสั่ง 22 ธ.ค. 69 พร้อมส่งรูปจากคลังมา 6 รูป:
 *   "ในหน้าเวปสมัครเป็นคู่ค้า และหน้าเราคืออะไร ช่วยใส่รูปคลังของร้านเพื่อเป็น background
 *    จาง ๆ ให้เห็นว่าเรามีตัวตนจริง ... รูปสินค้าใหญ่ ๆ เอาไว้ประกอบเป็นรูปชัด ๆ เลยก็ได้
 *    ว่าเราขายจริง มีออเดอร์จริง"
 *
 * 📏 วัดก่อนแตะอะไร แล้วคำตอบกลับทิศกับที่คิด:
 *    รูปหน้าโกดัง (42.jpg) และรูปในคลัง (46.jpg) ที่เขาส่งมา **เป็นไฟล์เดียวกันเป๊ะ**
 *    กับ warehouse-door.jpg / warehouse-inside.jpg ที่อยู่ในเว็บอยู่แล้ว ⇒ ใหม่จริง 4 รูป
 *    และพื้นหลังโกดังก็ "อยู่ในโค้ดแล้ว" แต่ตามองไม่เห็นเลย — เทียบภาพจอที่มีรูปกับที่ถอด
 *    รูปออก ต่างกันมากสุด **3 ระดับจาก 255** (เฉลี่ย 0.1) ทั้งจอ 390px และ 1280px
 *    ⇒ งานคือ "ทำให้เห็น" ไม่ใช่ "เพิ่มรูป"
 *
 * สิ่งที่ชุดนี้เฝ้าไว้:
 *   ① พื้นหลังโกดังเห็นจริง ทั้งหน้าแรกและหน้าใบสมัคร (วัดเป็นพิกเซล ไม่ใช่เช็กว่ามี url)
 *   ② ม่านชั้นล่างต้องไม่ทึบ 100% — ของเดิมทึบที่ก้นจอ ⇒ ครึ่งล่างไม่มีรูปอยู่เลย
 *   ③ แกลเลอรี "ของจริงจากคลัง" ครบ 4 รูป และทุกรูปโหลดได้จริง (ไม่ใช่ 404)
 *   ④ หน้าใบสมัครมีแถบคลังของตัวเอง และรูปนั้นชัด ⛔ ไม่ได้อยู่ใต้ม่านขาว
 *   ⑤ คอนทราสต์ตัวหนังสือยังผ่านเกณฑ์ WCAG AA หลังพื้นหลังเข้มขึ้น
 *   ⑥ ไม่ล้นขอบจอที่ 390px และรูปทุกใบมีขนาดไฟล์ที่มือถือรับไหว
 *   ⑦ ไม่มีข้อมูลภายในหลุดลงรีโปสาธารณะ (ป้ายโรงงานยูนิลีเวอร์ถูกเบลอ / ไม่มี EXIF)
 *
 * ⚠️ ชุดนี้ "ไม่ต้องใช้ไฟล์จริงของเจ้าของ" — รูปอยู่ใน public/img/ ซึ่ง commit แล้ว
 *    (เป็นรูปสินค้าในคลังของบีดีเอง ไม่มีชื่อ/รหัสลูกค้า และเจ้าของสั่งให้ขึ้นเว็บสาธารณะเอง)
 * ====================================================================== */
const path = require('path');
const http = require('http');
const fs = require('fs');
const { execSync } = require('child_process');

const ROOT = path.join(__dirname, '..', '..');
const PUB = path.join(ROOT, 'public');
const BROWSER = require('./_chrome.cjs').chromePath();

let pass = 0, fail = 0;
const A = [];
function t(name, ok, got) {
  if (ok) { pass++; A.push('  ✅ ' + name); }
  else { fail++; A.push('  ❌ ' + name + (got === undefined ? '' : '  → ' + got)); }
}

/* ---------- คอนทราสต์ตามสูตร WCAG ---------- */
const lin = (c) => { c /= 255; return c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4); };
const lum = ([r, g, b]) => 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b);
const ratio = (a, b) => { const x = lum(a), y = lum(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); };

const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css',
  '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.webp': 'image/webp', '.svg': 'image/svg+xml' };

/* รูปที่หน้านี้ต้องมี — ชื่อไฟล์เขียนไว้ตรง ๆ เพราะถ้าใครลบไฟล์ทิ้ง เทสต้องฟ้อง */
const SHOTS = ['stock-breeze-pail.jpg', 'stock-breeze-case.jpg', 'stock-sunlight.jpg', 'stock-vaseline.jpg'];
/* เพดานขนาดไฟล์ — คนละตัวเลขโดยตั้งใจ ⛔ อย่ายุบเป็นค่าเดียว
   รูปแกลเลอรี/แถบ เป็นของที่ทำใหม่รอบนี้ คุมได้เต็มที่ (วัดของจริง 80–155 KB)
   ส่วนสองรูปพื้นหลังเป็นของเดิมที่ย่อแล้ว (484→324 · 212→166 KB) ยังใหญ่กว่าเพราะเป็น
   ภาพคลังเต็มใบที่ถูกครอปด้วย object-fit ⇒ ให้เพดานกว้างกว่า แต่ต้องมีเพดาน */
const MAXKB = 200;      // รูปที่ทำใหม่รอบนี้
const MAXKB_BG = 340;   // รูปพื้นหลังของเดิม

(async () => {
  const { chromium } = require(path.join(ROOT, 'node_modules', 'playwright-core'));

  /* ---------- ๑ ไฟล์รูปอยู่ครบและขนาดเหมาะกับมือถือ (ไม่ต้องเปิดเบราว์เซอร์) ---------- */
  for (const [f, cap] of SHOTS.concat(['dc-front.jpg']).map(x => [x, MAXKB])
      .concat([['warehouse-door.jpg', MAXKB_BG], ['warehouse-inside.jpg', MAXKB_BG]])) {
    const p = path.join(PUB, 'img', f);
    const ok = fs.existsSync(p);
    const kb = ok ? Math.round(fs.statSync(p).size / 1024) : -1;
    t(`① มีไฟล์ ${f} และไม่ใหญ่เกิน ${cap} KB`, ok && kb <= cap, ok ? kb + ' KB' : 'ไม่มีไฟล์');
  }

  /* ---------- ๒ ไม่มีข้อมูลภายในติดไปกับรูป ---------- */
  // EXIF (รวมพิกัด GPS ของคลัง) ต้องถูกล้างทิ้งทั้งหมด — รีโปนี้เป็นสาธารณะ
  let exif = '';
  try {
    exif = SHOTS.concat(['dc-front.jpg']).map(f =>
      execSync(`identify -format "%[EXIF:*]" ${JSON.stringify(path.join(PUB, 'img', f))} 2>/dev/null || true`).toString()
    ).join('');
  } catch (e) { exif = 'ERR:' + e.message; }
  t('② รูปทุกใบไม่มี EXIF ติดมา (กันพิกัด GPS ของคลังหลุด)', exif.trim() === '', JSON.stringify(exif.slice(0, 80)));

  /* ป้ายโรงงานของยูนิลีเวอร์บนลังวาสลีน (Batch · Process Order · QR · บาร์โค้ด) ต้องถูกเบลอ
     — เป็นข้อมูลภายในของยูนิลีเวอร์ ไม่ใช่ของบีดี และทั้งเว็บและรีโปนี้เป็นสาธารณะ
     ⚠️ วัดด้วย "พลังงานความถี่สูง" (ต่างจากตัวเองที่ถูกเบลอซ้ำ) ⛔ ไม่ใช่ stddev —
        📏 คาลิเบรตกับไฟล์จริงแล้ว: กรอบป้ายที่เบลอ 98 · ตัวเลขรหัสที่ยังคม 1202 ·
           กระดาษลังเปล่า 1198 ⇒ ห่างกัน 12 เท่า มีช่องว่างให้ตั้งเกณฑ์ชัดเจน
           ส่วน stddev ได้ 21.8 / 55.6 / 54.3 ⇒ ห่างแค่ 2.5 เท่า และกระดาษเปล่ากับตัวหนังสือ
           แยกกันไม่ออก (รอบแรกใช้ stddev แล้วด่านฟ้องผิด ทั้งที่รูปเบลอถูกต้องแล้ว) */
  const LBL = '103x144+587+663';   // ตำแหน่งป้ายในไฟล์ 720px (ของจริงเบลอที่ 215x300+1222+1382 ของ 1500px)
  const hiFreq = (box) => parseFloat(execSync(
    `convert ${JSON.stringify(path.join(PUB, 'img', 'stock-vaseline.jpg'))} -crop ${box} +repage` +
    ` -colorspace Gray \\( +clone -blur 0x2 \\) -compose difference -composite -format "%[fx:mean*255*100]" info:`
  ).toString().trim());
  let hf = -1, hfSharp = -1;
  try { hf = hiFreq(LBL); hfSharp = hiFreq('120x34+170+700'); } catch (e) { hf = -1; }
  t('② ป้ายโรงงานยูนิลีเวอร์บนลังวาสลีนถูกเบลอจนอ่านไม่ออก',
    hf >= 0 && hf < 300, 'ความคมในกรอบป้าย = ' + hf);
  /* ⚠️ ด่านคู่กัน: พิสูจน์ว่าตัววัดยังจับ "ของคม" ได้จริง ⛔ ไม่ใช่ตัววัดที่ตอบต่ำตลอดเวลา
        (โค้ดตายที่หน้าตาเหมือนด่าน แย่กว่าไม่มีด่าน) */
  t('② ตัววัดความเบลอยังจับตัวหนังสือที่คมได้ (ไม่ใช่ตัววัดที่ตอบต่ำตลอด)',
    hfSharp > 600, 'ความคมของรหัสที่ไม่ได้เบลอ = ' + hfSharp);

  /* ---------- เสิร์ฟหน้าเว็บจริงจาก public/ ---------- */
  const srv = http.createServer((rq, rs) => {
    let p = rq.url.split('?')[0].split('#')[0];
    if (p === '/' || p === '/join') p = '/join.html';
    const f = path.join(PUB, p);
    if (!f.startsWith(PUB) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { rs.writeHead(404); rs.end('no'); return; }
    rs.writeHead(200, { 'Content-Type': MIME[path.extname(f)] || 'application/octet-stream' });
    fs.createReadStream(f).pipe(rs);
  });
  await new Promise(r => srv.listen(0, r));
  const PORT = srv.address().port;
  const br = await chromium.launch({ executablePath: BROWSER, args: ['--no-sandbox'] });

  try {
    /* ============ วัดทีละความกว้างจอ ============ */
    for (const [W, H, LAB] of [[390, 844, 'มือถือ 390'], [1280, 900, 'คอม 1280']]) {
      for (const [hash, VN] of [['#/', 'หน้าแรก'], ['#/apply', 'ใบสมัคร']]) {
        const ctx = await br.newContext({ viewport: { width: W, height: H }, deviceScaleFactor: 1 });
        const pg = await ctx.newPage();
        const missed = [];
        pg.on('response', r => { if (r.status() >= 400) missed.push(r.url().replace(/^.*?\/\/[^/]+/, '')); });
        await pg.goto(`http://127.0.0.1:${PORT}/join.html`, { waitUntil: 'networkidle' });
        await pg.evaluate(x => { location.hash = x; }, hash);
        await pg.waitForTimeout(350);

        /* ---------- ③ พื้นหลังโกดังต้อง "เห็น" จริง วัดเป็นพิกเซล ----------
           ⚠️ ด่านนี้ต้องวัดภาพจอจริง ⛔ ไม่ใช่เช็กว่า CSS มี url(...) อยู่ —
              ของเดิมมี url ครบทุกตัวอักษร แต่ผลบนจอต่างแค่ 3/255 คือมองไม่เห็น */
        const on = await pg.screenshot();
        await pg.addStyleTag({ content: 'body::before{background-image:none!important}' });
        await pg.waitForTimeout(200);
        const off = await pg.screenshot();
        const d1 = path.join(require('os').tmpdir(), `ji-on-${W}-${VN}.png`);
        const d2 = path.join(require('os').tmpdir(), `ji-off-${W}-${VN}.png`);
        fs.writeFileSync(d1, on); fs.writeFileSync(d2, off);
        let maxDiff = -1;
        try {
          maxDiff = parseInt(execSync(
            `convert ${JSON.stringify(d1)} ${JSON.stringify(d2)} -compose difference -composite` +
            ` -colorspace Gray -format "%[fx:int(maxima*255)]" info:`).toString().trim(), 10);
        } catch (e) { maxDiff = -1; }
        fs.unlinkSync(d1); fs.unlinkSync(d2);
        /* 📏 เกณฑ์ 12 มาจากการวัดสี่แบบ ⛔ ไม่ใช่ตัวเลขที่ตั้งลอย ๆ:
             opacity ใหม่ + ม่านใหม่  = 14–16   ← ของจริงตอนนี้
             ถอด opacity อย่างเดียว   =  9–10
             ถอดม่านอย่างเดียว        =  4
             ของเดิมทั้งคู่           =  2–3    ← ที่เจ้าของมองไม่เห็น
           ⚠️ รอบแรกตั้งไว้ 8 แล้ว "ถอด opacity อย่างเดียว" ยังผ่าน — ด่านหลวมไป ไม่ใช่
              ด่านไม่มีใครตรวจ (กฎ "0 พัง ⇒ ตรวจการถอดด่านก่อน")
           🔑 และการวัดนั้นเองคือข้อค้นพบ: **ม่านชั้นล่างคือตัวการหลัก ไม่ใช่ opacity** —
              ของเดิมจบ gradient ที่ #F7F9FE ซึ่งทึบ 100% ⇒ ต่อให้ดัน opacity ขึ้นเท่าไหร่
              ครึ่งล่างของจอก็ยังไม่มีรูปอยู่เลย ⇒ สองค่านี้ต้องแก้คู่กัน ⛔ แก้อันเดียวไม่พอ */
        t(`③ ${LAB} · ${VN}: พื้นหลังโกดังเห็นจริง (ของเดิมวัดได้ 3 ระดับ = มองไม่เห็น)`,
          maxDiff >= 12, 'ต่างจากพื้นเปล่ามากสุด ' + maxDiff + ' ระดับ');

        await pg.reload({ waitUntil: 'networkidle' });
        await pg.evaluate(x => { location.hash = x; }, hash);
        await pg.waitForTimeout(350);

        /* ---------- ④ ไม่มีรูปไหน 404 ---------- */
        t(`④ ${LAB} · ${VN}: ไม่มีไฟล์ไหนโหลดไม่ขึ้น`, missed.length === 0, missed.join(', '));

        /* ---------- ⑤ ไม่ล้นขอบจอ ---------- */
        const over = await pg.evaluate(() =>
          document.documentElement.scrollWidth - document.documentElement.clientWidth);
        t(`⑤ ${LAB} · ${VN}: ไม่มีการเลื่อนซ้ายขวา`, over <= 1, 'ล้น ' + over + 'px');

        /* ---------- ⑥ คอนทราสต์ตัวหนังสือยังผ่าน WCAG AA ----------
           ⚠️ วัดกับ "สีพื้นที่เรนเดอร์จริงหลังตัวหนังสือ" โดยถ่ายจอซ้ำแบบซ่อนตัวหนังสือ
              ⛔ ไม่ใช่เทียบกับ --bg ที่ประกาศไว้ ซึ่งไม่รู้ว่ารูปพื้นหลังทับลงไปเท่าไหร่
           ⚠️ ยกเว้นดอกจัน * สีแดงบนพื้นขาวล้วน (4.38:1) — เป็นของเดิมก่อนรอบนี้
              และไม่เกี่ยวกับรูปพื้นหลัง (พื้นหลังมันคือการ์ดขาว 255,255,255) */
        const items = await pg.evaluate(() => {
          const out = [];
          document.querySelectorAll('body *').forEach(el => {
            let txt = ''; el.childNodes.forEach(n => { if (n.nodeType === 3) txt += n.textContent; });
            txt = txt.trim(); if (!txt) return;
            const r = el.getBoundingClientRect();
            if (r.width < 6 || r.height < 6) return;
            if (r.top < 0 || r.bottom > window.innerHeight) return;
            const cs = getComputedStyle(el);
            if (cs.visibility === 'hidden' || cs.display === 'none' || !el.offsetParent) return;
            out.push({ txt: txt.slice(0, 18), color: cs.color, fs: parseFloat(cs.fontSize), fw: +cs.fontWeight || 400,
              x: Math.round(r.left + Math.min(r.width / 2, 50)), y: Math.round(r.top + r.height / 2) });
          });
          return out;
        });
        await pg.addStyleTag({ content: '*{color:transparent!important;text-shadow:none!important}' });
        await pg.waitForTimeout(200);
        const bare = path.join(require('os').tmpdir(), `ji-bare-${W}-${VN}.png`);
        fs.writeFileSync(bare, await pg.screenshot());
        const px = new Map();
        try {
          execSync(`convert ${JSON.stringify(bare)} -depth 8 txt:-`, { maxBuffer: 1 << 29 })
            .toString().split('\n').forEach(l => {
              const m = l.match(/^(\d+),(\d+):\s+\((\d+),(\d+),(\d+)/);
              if (m) px.set(m[1] + ',' + m[2], [+m[3], +m[4], +m[5]]);
            });
        } catch (e) { /* ปล่อยให้ px ว่าง แล้วด่านล่างจะฟ้องเองว่าวัดไม่ได้ */ }
        fs.unlinkSync(bare);
        const bad = [];
        items.forEach(i => {
          const bg = px.get(`${i.x},${i.y}`); if (!bg) return;
          const m = i.color.match(/(\d+),\s*(\d+),\s*(\d+)/); if (!m) return;
          if (i.txt === '*') return;                       // ของเดิม ไม่เกี่ยวกับรอบนี้
          const big = i.fs >= 24 || (i.fs >= 18.66 && i.fw >= 700);
          const cr = ratio([+m[1], +m[2], +m[3]], bg);
          if (cr < (big ? 3 : 4.5)) bad.push(`${JSON.stringify(i.txt)} ${cr.toFixed(2)}`);
        });
        t(`⑥ ${LAB} · ${VN}: ตัวหนังสือทุกชิ้นผ่านเกณฑ์อ่านง่าย (วัดได้ ${px.size ? items.length : 0} ชิ้น)`,
          px.size > 0 && bad.length === 0, bad.slice(0, 4).join(' · '));

        await ctx.close();
      }
    }

    /* ============ แกลเลอรี "ของจริงจากคลัง" ============ */
    for (const [W, H, LAB, COLS] of [[390, 844, 'มือถือ 390', 2], [1280, 900, 'คอม 1280', 4]]) {
      const ctx = await br.newContext({ viewport: { width: W, height: H }, deviceScaleFactor: 1 });
      const pg = await ctx.newPage();
      await pg.goto(`http://127.0.0.1:${PORT}/join.html`, { waitUntil: 'networkidle' });
      await pg.evaluate(() => { location.hash = '#/'; });
      await pg.waitForTimeout(300);
      await pg.evaluate(() => { const s = document.querySelector('.proof'); s && s.scrollIntoView(); });
      await pg.waitForTimeout(600);

      const g = await pg.evaluate(() => {
        const sec = document.querySelector('.proof');
        if (!sec) return null;
        const figs = [...sec.querySelectorAll('.pshot')];
        const boxes = figs.map(f => { const r = f.getBoundingClientRect(); return { x: Math.round(r.left), y: Math.round(r.top), w: Math.round(r.width), h: Math.round(r.height) }; });
        const imgs = figs.map(f => {
          const im = f.querySelector('img');
          const r = im.getBoundingClientRect();
          return { src: (im.getAttribute('src') || ''), ok: im.naturalWidth > 0, nw: im.naturalWidth,
                   w: Math.round(r.width), h: Math.round(r.height), lazy: im.getAttribute('loading'),
                   alt: (im.getAttribute('alt') || '').length };
        });
        const caps = figs.map(f => (f.querySelector('figcaption') || {}).textContent || '');
        return { n: figs.length, boxes, imgs, caps,
          head: (sec.querySelector('h2') || {}).textContent || '',
          sub: (sec.querySelector('.sub') || {}).textContent || '' };
      });

      t(`⑦ ${LAB}: มีแกลเลอรีของจริงจากคลัง 4 รูป`, !!g && g.n === 4, g ? g.n + ' รูป' : 'ไม่มีส่วนนี้เลย');
      if (g) {
        t(`⑦ ${LAB}: ทุกรูปโหลดขึ้นจริง ⛔ ไม่ใช่กรอบเปล่า`,
          g.imgs.every(i => i.ok && i.nw >= 600), g.imgs.map(i => i.src.split('/').pop() + ':' + i.nw).join(' '));
        t(`⑦ ${LAB}: ทุกรูปมีคำบรรยาย alt ให้คนตาบอด/เครื่องอ่าน`,
          g.imgs.every(i => i.alt >= 15), g.imgs.map(i => i.alt).join(','));
        t(`⑦ ${LAB}: ทุกรูปโหลดแบบ lazy (ไม่ถ่วงหน้าแรก)`,
          g.imgs.every(i => i.lazy === 'lazy'), g.imgs.map(i => i.lazy).join(','));
        // เรียงเป็นกี่คอลัมน์ — นับจากจำนวนการ์ดที่อยู่แถวบนสุด
        const top = Math.min(...g.boxes.map(b => b.y));
        const row1 = g.boxes.filter(b => Math.abs(b.y - top) < 8).length;
        t(`⑦ ${LAB}: เรียง ${COLS} คอลัมน์`, row1 === COLS, 'ได้ ' + row1);
        // ⚠️ รูปต้อง "ชัด" ไม่ใช่จาง — ด่านนี้คือหัวใจของสิ่งที่เจ้าของขอ
        const faint = await pg.evaluate(() =>
          [...document.querySelectorAll('.proof .pshot img')].map(im => {
            const cs = getComputedStyle(im);
            return { op: parseFloat(cs.opacity), fil: cs.filter };
          }));
        t(`⑦ ${LAB}: รูปในแกลเลอรีชัด ⛔ ไม่ถูกทำให้จางแบบพื้นหลัง`,
          faint.every(f => f.op >= 0.98 && (f.fil === 'none' || !f.fil)),
          JSON.stringify(faint[0]));
        // กว้างพอที่จะดูออกว่าเป็นอะไร
        t(`⑦ ${LAB}: รูปกว้างพอจะดูออก (≥ 150px)`,
          g.imgs.every(i => i.w >= 150), g.imgs.map(i => i.w).join(','));
        // ความละเอียดไฟล์ต้องมากกว่าที่แสดงจริง อย่างน้อย 1.8 เท่า (จอ retina)
        t(`⑦ ${LAB}: ไฟล์ละเอียดพอสำหรับจอ retina (≥ 1.8 เท่าของขนาดที่แสดง)`,
          g.imgs.every(i => i.nw >= i.w * 1.8), g.imgs.map(i => i.nw + '/' + i.w).join(' '));
        t(`⑦ ${LAB}: หัวข้อบอกว่าเป็นของจริงจากคลัง`,
          /ของจริง/.test(g.head) && /คลัง/.test(g.head), JSON.stringify(g.head));
        t(`⑦ ${LAB}: ทุกรูปมีคำบรรยายใต้ภาพ`,
          g.caps.every(c => c.trim().length >= 8), JSON.stringify(g.caps.map(c => c.length)));
      }
      await ctx.close();
    }

    /* ============ แถบคลังบนหน้าใบสมัคร ============ */
    for (const [W, H, LAB] of [[390, 844, 'มือถือ 390'], [1280, 900, 'คอม 1280']]) {
      const ctx = await br.newContext({ viewport: { width: W, height: H }, deviceScaleFactor: 1 });
      const pg = await ctx.newPage();
      await pg.goto(`http://127.0.0.1:${PORT}/join.html`, { waitUntil: 'networkidle' });
      await pg.evaluate(() => { location.hash = '#/apply'; });
      await pg.waitForTimeout(400);

      const b = await pg.evaluate(() => {
        const el = document.querySelector('#vApply .dcmini');
        if (!el) return null;
        const im = el.querySelector('img');
        const cs = im ? getComputedStyle(im) : {};
        const r = im ? im.getBoundingClientRect() : { width: 0, height: 0, top: 0 };
        const form = document.querySelector('#vApply .formwrap');
        const fr = form ? form.getBoundingClientRect() : null;
        return { src: im ? im.getAttribute('src') : '', ok: im ? im.naturalWidth > 0 : false,
          op: parseFloat(cs.opacity || '0'), fil: cs.filter || '',
          w: Math.round(r.width), h: Math.round(r.height), top: Math.round(r.top),
          aboveForm: fr ? r.top < fr.top : false,
          cap: (el.querySelector('.cap') || {}).textContent || '' };
      });

      t(`⑧ ${LAB}: หน้าใบสมัครมีแถบคลังของตัวเอง`, !!b, b ? '' : 'ไม่มี .dcmini');
      if (b) {
        t(`⑧ ${LAB}: แถบใช้ dc-front.jpg (รูปหน้าโกดังที่ครอปแนวนอนไว้แล้ว)`,
          /dc-front\.jpg$/.test(b.src), b.src);
        t(`⑧ ${LAB}: รูปโหลดขึ้นจริง`, b.ok === true, String(b.ok));
        // ⚠️ ด่านสำคัญ: รูปนี้ต้องชัด ⛔ ไม่ใช่ซ่อนใต้ม่านขาวแบบ .dc
        //    วัดแล้วแบบ .dc เหลือผลจริง 5–11% ⇒ บนมือถือกลายเป็นกล่องเทาที่ดูไม่ออกว่าอะไร
        t(`⑧ ${LAB}: รูปคลังชัด ⛔ ไม่ถูกม่านขาวกลบ`,
          b.op >= 0.98 && (b.fil === 'none' || !b.fil), `opacity ${b.op} filter ${b.fil}`);
        t(`⑧ ${LAB}: แถบอยู่เหนือฟอร์ม (เห็นก่อนเริ่มกรอก)`, b.aboveForm === true, 'top ' + b.top);
        t(`⑧ ${LAB}: แถบสูงพอจะดูออกว่าเป็นคลัง (≥ 100px)`, b.h >= 100, b.h + 'px');
        t(`⑧ ${LAB}: ใต้รูปบอกว่าเป็นคลังของเราที่ไหน`,
          /คลัง/.test(b.cap) && /นนทบุรี|บางบัวทอง/.test(b.cap), JSON.stringify(b.cap.trim().slice(0, 60)));
      }
      await ctx.close();
    }

    /* ============ ๙ ไม่มีโน้ตภายในหลุดลงไฟล์ที่เสิร์ฟจริง ============ */
    const served = fs.readFileSync(path.join(PUB, 'join.html'), 'utf8');
    t('⑨ public/join.html ไม่มีคอมเมนต์/คำพูดเจ้าของหลุดไปกับไฟล์ที่เสิร์ฟ',
      !/<!--/.test(served) && !/เจ้าของสั่ง|บทเรียน|⛔ ห้าม/.test(served),
      (served.match(/<!--[^]{0,40}/) || [''])[0]);
    t('⑨ public/join.html อ้างถึงรูปใหม่ครบทุกใบ',
      SHOTS.concat(['dc-front.jpg']).every(f => served.includes('/img/' + f)),
      SHOTS.concat(['dc-front.jpg']).filter(f => !served.includes('/img/' + f)).join(','));

  } catch (e) {
    /* ⚠️ ด่านที่ถอดออกต้อง "รายงาน" ไม่ใช่ทำให้ชุดทดสอบตายกลางทางแล้วด่านที่เหลือดู
          เหมือนไม่มีใครตรวจ (บทเรียน borrow/butgt — ต้องใส่ตั้งแต่ตอนเขียน ไม่ใช่ตอนถอดด่าน) */
    fail++; A.push('  ❌ ⚠️ ชุดทดสอบหยุดกลางทาง: ' + (e && e.message));
  } finally {
    await br.close();
    srv.close();
  }

  console.log('\n🏭 รูปคลังสินค้าบนหน้าสมัครคู่ค้า\n');
  A.forEach(l => console.log(l));
  console.log(`\n${fail === 0 ? 'ALL PASS' : 'FAIL'} — ผ่าน ${pass} · ไม่ผ่าน ${fail}\n`);
  process.exit(fail === 0 ? 0 : 1);
})();
