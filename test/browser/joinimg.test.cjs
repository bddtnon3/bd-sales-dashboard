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
/* 📏 เกณฑ์แถบล่าง 40 วัดมาสองแบบ ⛔ ไม่ใช่ตัวเลขลอย ๆ:
     ม่านปัจจุบัน (.44–.59) = 48–68 · ทำม่านทึบ 100% ที่ก้นจอ = 19–33 */
const BOT_MIN = 40;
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
        /* 📏 เกณฑ์ 55 มาจากการวัดสี่แบบ ⛔ ไม่ใช่ตัวเลขที่ตั้งลอย ๆ
             (วัดซ้ำ 22 ธ.ค. 69 รอบที่เจ้าของบอกว่า "ยังจางไปหน่อย" — เลขชุดนี้คือชุดใหม่):
             opacity .84 + ม่าน .44–.59  = 77–89   ← ของจริงตอนนี้
             ถอด opacity อย่างเดียว      = 28–33
             ถอดม่านอย่างเดียว           = 40–47
             ของเดิมทั้งคู่ (.30/.70–.83) = 15–17   ← ที่เจ้าของบอกว่ายังจางไป
           ⇒ ตั้ง 55 แล้วการถอด **อันใดอันหนึ่ง** พังทั้งคู่ ⛔ ตั้งต่ำกว่า 47 จะเหลือด่านครึ่งเดียว
           ⚠️ รอบก่อนตั้งไว้ 8 แล้ว "ถอด opacity อย่างเดียว" ยังผ่าน — ด่านหลวมไป ไม่ใช่
              ด่านไม่มีใครตรวจ (กฎ "0 พัง ⇒ ตรวจการถอดด่านก่อน")
           🔑 และสัดส่วนของสองคันโยกกลับกันไปแล้วที่ค่าชุดนี้: ตอนม่านยังทึบเกือบสุด
              **ม่านคือตัวการหลัก**, แต่พอม่านเบาลงมาที่ .44–.59 **opacity กลายเป็นตัวหลัก**
              (ถอด opacity เหลือ 28 · ถอดม่านเหลือ 40) ⇒ ยังต้องแก้คู่กันเหมือนเดิม */
        t(`③ ${LAB} · ${VN}: พื้นหลังโกดังเห็นจริง (ของเดิมวัดได้ 15–17 ระดับ = เจ้าของบอกว่ายังจาง)`,
          maxDiff >= 55, 'ต่างจากพื้นเปล่ามากสุด ' + maxDiff + ' ระดับ');

        /* ---------- ③.5 รูปต้องอยู่ "ตลอดความสูงจอ" ⛔ ไม่ใช่แค่ครึ่งบน ----------
           🔻 ด่านนี้เพิ่ม 22 ธ.ค. 69 เพราะหัวไฟล์เขียนไว้ตั้งแต่รอบก่อนว่าเฝ้าเรื่องนี้อยู่
              **แต่ไม่เคยมีโค้ดจริง** — พิสูจน์ด้วยการถอด: ทำม่านทึบ 100% ที่ก้นจอ แล้วชุดทดสอบ
              **ผ่านหมด** เพราะ ③ วัด "ค่ามากสุดทั้งจอ" ซึ่งอยู่ครึ่งบนเสมอ
              ⇒ นี่คือกฎที่เจ้าของทักมาเองรอบก่อน (ครึ่งล่างของทุกจอไม่มีรูปอยู่เลย)
                 และเกือบหลุดกลับมาเงียบ ๆ ⇒ ต้องวัด "เฉพาะแถบล่าง" แยกต่างหาก */
        let botDiff = -1;
        try {
          botDiff = parseInt(execSync(
            `convert ${JSON.stringify(d1)} ${JSON.stringify(d2)} -compose difference -composite` +
            ` -colorspace Gray -gravity south -crop 100%x25%+0+0 +repage` +
            ` -format "%[fx:int(maxima*255)]" info:`).toString().trim(), 10);
        } catch (e) { botDiff = -1; }
        t(`③ ${LAB} · ${VN}: รูปอยู่ถึงก้นจอด้วย ⛔ ม่านต้องไม่ทึบที่ขอบล่าง`,
          botDiff >= BOT_MIN, 'แถบล่างต่างจากพื้นเปล่ามากสุด ' + botDiff + ' ระดับ');
        fs.unlinkSync(d1); fs.unlinkSync(d2);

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
              และไม่เกี่ยวกับรูปพื้นหลัง (พื้นหลังมันคือการ์ดขาว 255,255,255)

           🔺 ยกเครื่องการวัด 22 ธ.ค. 69 (รอบที่พื้นหลังเข้มขึ้นเป็น .84) — ห้าบทเรียน
              ทุกข้อเคยทำให้ "อ่านผลผิด" มาแล้วจริง ๆ ระหว่างทำรอบนี้:
              ① ตัวที่ซ่อนตัวหนังสือต้องเป็น **inline style** ⛔ ไม่ใช่ `*{color:transparent!important}`
                 เพราะกฎในสไตล์ชีตที่ specificity สูงกว่าและมี !important จะชนะ ⇒ เราไปวัด
                 "สีของตัวหนังสือเอง" แล้วรายงานว่าคอนทราสต์ 2.82 ทั้งที่หน้าเว็บไม่ผิด
              ② **อิโมจิเป็นสีจริง ทำให้โปร่งใสไม่ได้** ⇒ เป็นจุดมืดสุดเสมอ (วัดได้ 1.29 ทุกตัว
                 ขณะที่ข้อความเดียวกันอ่านได้ 8.6–8.7) ⇒ ตัดอิโมจิหัวบรรทัดทิ้งก่อนวัด
              ③ **กรอบขององค์ประกอบรวม padding + เส้นขอบ** — เส้นใต้แท็บหนา 3px สีน้ำเงิน
                 อยู่ในกรอบของ <a> ⇒ วัดเส้นขอบ ไม่ได้วัดพื้นหลัง ⇒ ใช้กรอบของตัวหนังสือเอง
                 จาก Range และวัด **ทีละบรรทัด** (ได้ผลพลอยได้: ไม่กินช่องว่างระหว่างบรรทัด)
              ④ **หัวเว็บเป็น position:sticky ⇒ ทับเนื้อหาที่เลื่อนผ่านใต้มัน** ⇒ ต้องตัด
                 บรรทัดที่ขอบบนยังอยู่ใต้แถบนั้นทิ้ง (elementFromPoint กลางบรรทัดไม่พอ —
                 แถบกินแค่ 3–4px บนสุด ซึ่งพอดีกับเส้นใต้แท็บ)
              ⑤ **พื้นหลังเป็น position:fixed ⇒ ต้องเลื่อนจอวัด** — ตัวหนังสือเลื่อนไปทับรูป
                 คนละส่วนในแต่ละตำแหน่ง ⇒ วัดแค่จอแรกคือวัดไม่ครบ และจุดแย่ที่สุดอยู่กลางหน้า
           🔑 เกณฑ์ตรวจเครื่องมือเอง: ถ้าวัดแล้ว **หน้าเว็บที่ commit อยู่** ตก แปลว่าเครื่องมือผิด
              ⛔ ไม่ใช่หน้าเว็บผิด — ให้ไปไล่ห้าข้อข้างบนก่อนเสมอ */
        const docH = await pg.evaluate(() => document.documentElement.scrollHeight);
        const bad = [];
        let measured = 0;
        for (const frac of [0, 0.34, 0.67, 1]) {
          const sy = Math.round(Math.max(0, docH - H) * frac);
          await pg.evaluate(v => scrollTo(0, v), sy);
          await pg.waitForTimeout(180);
          const items = await pg.evaluate(() => {
            const EM = /^[\u2190-\u21FF\u2300-\u27BF\u2B00-\u2BFF\uFE0F\u{1F000}-\u{1FAFF}\s]+/u;
            /* ขอบล่างของแถบที่ปักอยู่หัวจอ (ดูบทเรียน ④) */
            let hb = 0;
            document.querySelectorAll('*').forEach(e => {
              const c = getComputedStyle(e);
              if (c.position !== 'fixed' && c.position !== 'sticky') return;
              const r = e.getBoundingClientRect();
              if (r.top <= 0.5 && r.bottom > hb && r.bottom < innerHeight * 0.5) hb = r.bottom;
            });
            const out = [];
            document.querySelectorAll('h1,h2,h3,p,span,b,em,i,label,div,a,figcaption').forEach(e => {
              /* ⚠️ ⛔ ห้ามข้ามองค์ประกอบที่มีลูก — <label>ข้อความ <span class="hint">…</span></label>
                 มีอยู่ทั่วฟอร์ม ถ้าข้าม จะวัดหน้าใบสมัครได้แค่ 31 บรรทัด (น้อยเกินจะเรียกว่าตรวจ)
                 ⇒ รับได้ถ้า "ลูกคนแรกเป็นข้อความ" แล้ววัดเฉพาะข้อความก้อนนั้น
                    (<span> ข้างในเป็นใบของตัวเอง เดี๋ยวก็ถูกวัดแยกอยู่แล้ว) */
              const nd = e.firstChild; if (!nd || nd.nodeType !== 3) return;
              const tx = (nd.nodeValue || '').trim(); if (tx.length < 2) return;
              const cs = getComputedStyle(e);
              if (cs.visibility === 'hidden' || cs.display === 'none' || +cs.opacity < 0.3) return;
              const raw = nd.nodeValue;
              const lead = raw.length - raw.trimStart().length;
              const m = EM.exec(raw.trimStart());
              const from = lead + (m ? m[0].length : 0);
              const to = raw.trimEnd().length; if (from >= to) return;
              let rects; try {
                const rg = document.createRange(); rg.setStart(nd, from); rg.setEnd(nd, to);
                rects = [...rg.getClientRects()];
              } catch (_) { return; }
              const keep = [];
              for (const r of rects) {
                if (r.width < 8 || r.height < 6) continue;
                if (r.top < hb || r.bottom > innerHeight || r.left < 0 || r.right > innerWidth) continue;
                let vis = true;
                for (const fx of [0.08, 0.5, 0.92]) { for (const fy of [0.3, 0.7]) {
                  const el = document.elementFromPoint(r.left + r.width * fx, r.top + r.height * fy);
                  if (el !== e && !e.contains(el)) { vis = false; break; }
                } if (!vis) break; }
                if (!vis) continue;
                keep.push([Math.round(r.left), Math.round(r.top), Math.round(r.width), Math.round(r.height)]);
              }
              if (!keep.length) return;
              out.push({ txt: tx.slice(0, 18), color: cs.color, fs: parseFloat(cs.fontSize),
                fw: +cs.fontWeight || 400, r: keep });
            });
            return out;
          });
          if (!items.length) continue;
          /* ⚠️ inline style ชนะ !important ของทุกสไตล์ชีต ไม่ว่า specificity เท่าไหร่ (บทเรียน ①) */
          await pg.evaluate(() => { document.querySelectorAll('*').forEach(e => {
            e.style.setProperty('color', 'transparent', 'important');
            e.style.setProperty('-webkit-text-fill-color', 'transparent', 'important'); }); });
          await pg.waitForTimeout(150);
          const bare = path.join(require('os').tmpdir(), `ji-bare-${W}-${VN}-${frac}.png`);
          fs.writeFileSync(bare, await pg.screenshot());
          let grey = null;
          try {
            grey = new Uint8Array(W * H);
            execSync(`convert ${JSON.stringify(bare)} -colorspace Gray -depth 8 txt:-`,
              { maxBuffer: 1 << 29 }).toString().split('\n').forEach(l => {
                const m = l.match(/^(\d+),(\d+):\s+\((\d+)/);
                if (m) { const x = +m[1], y = +m[2]; if (x < W && y < H) grey[y * W + x] = +m[3]; }
              });
          } catch (e) { grey = null; }
          fs.unlinkSync(bare);
          await pg.evaluate(() => { document.querySelectorAll('*').forEach(e => {
            e.style.removeProperty('color'); e.style.removeProperty('-webkit-text-fill-color'); }); });
          if (!grey) continue;
          for (const i of items) {
            if (i.txt === '*') continue;                     // ของเดิม ไม่เกี่ยวกับรอบนี้
            const m = i.color.match(/(\d+),\s*(\d+),\s*(\d+)/); if (!m) continue;
            const need = (i.fs >= 24 || (i.fs >= 18.66 && i.fw >= 700)) ? 3 : 4.5;
            for (const [x, y, bw, bh] of i.r) {
              let mn = 255;
              for (let yy = y; yy < y + bh && yy < H; yy++)
                for (let xx = x; xx < x + bw && xx < W; xx++) { const v = grey[yy * W + xx]; if (v < mn) mn = v; }
              measured++;
              const cr = ratio([+m[1], +m[2], +m[3]], [mn, mn, mn]);
              if (cr < need) bad.push(`${JSON.stringify(i.txt)} ${cr.toFixed(2)}/${need}`);
            }
          }
        }
        await pg.evaluate(() => scrollTo(0, 0));
        await pg.waitForTimeout(150);
        t(`⑥ ${LAB} · ${VN}: ตัวหนังสือทุกบรรทัดผ่านเกณฑ์อ่านง่าย ทั้งหน้าแบบเลื่อนจอ (วัด ${measured} บรรทัด)`,
          measured > 40 && bad.length === 0, bad.slice(0, 4).join(' · '));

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

    /* ============ ⑩ รอบที่สอง 22 ธ.ค. 69 — "background มันจางไปหน่อย ปรับให้ชัดขึ้นหน่อย"
       เจ้าของส่งภาพจอคอมมาสามใบ แล้วสั่งสี่ข้อในข้อความเดียว:
         ① พื้นหลังจางไป  ② รูปหน้าคลังที่ติดป้ายบริษัท "ขาด ๆ เห็นไม่เต็มคลัง"
         ③ ขนาดบนมือถือไม่เหมาะสม  ④ ข้อความส่วนบริการ "ดูโรบอท เหมือน scammer แปลก ๆ"
       ============================================================================ */
    {
      const ctx = await br.newContext({ viewport: { width: 1280, height: 900 }, deviceScaleFactor: 1 });
      const pg = await ctx.newPage();
      await pg.goto(`http://127.0.0.1:${PORT}/join.html`, { waitUntil: 'networkidle' });
      await pg.waitForTimeout(300);

      /* ---------- ⑩ ตัวหนังสือที่วางบนรูปต้องเข้มกว่าตัวหนังสือรองทั่วไป ----------
         🔑 นี่คือคันโยกที่ทำให้พื้นหลังเข้มได้ถึง .84 โดยยังผ่าน AA — วัดแล้วว่าถ้าทำ --muted
            เข้มทั้งเว็บแทน จะดันได้แค่ .52 (เห็นรูปน้อยกว่าครึ่ง) และคำบรรยายในการ์ดขาว
            ก็จะถูกลากไปเข้มด้วยทั้งที่ไม่จำเป็น ⇒ ⛔ ห้ามยุบสองตัวแปรนี้เป็นตัวเดียว */
      const col = await pg.evaluate(() => {
        const rs = getComputedStyle(document.documentElement);
        const grab = s => { const e = document.querySelector(s); return e ? getComputedStyle(e).color : ''; };
        return { muted: rs.getPropertyValue('--muted').trim(), onp: rs.getPropertyValue('--on-photo').trim(),
          hero: grab('.hero p'), sub: grab('#why .sub'), bsub: grab('.brands>.bsub'),
          cardSpan: grab('#why .card span') };
      });
      const toL = (s) => { const m = (s || '').match(/(\d+),\s*(\d+),\s*(\d+)/); return m ? lum([+m[1], +m[2], +m[3]]) : null; };
      const hx = (s) => { const m = (s || '').match(/^#?([0-9a-f]{6})$/i); return m ? [0, 2, 4].map(i => parseInt(m[1].substr(i, 2), 16)) : null; };
      const lm = hx(col.muted), lo = hx(col.onp);
      t('⑩ มีตัวแปร --on-photo แยกจาก --muted', !!lo && !!lm, `muted=${col.muted} on-photo=${col.onp}`);
      t('⑩ --on-photo เข้มกว่า --muted จริง ⛔ ยุบเป็นตัวเดียวไม่ได้',
        !!lo && !!lm && lum(lo) < lum(lm) * 0.75, lo && lm ? `L ${lum(lo).toFixed(4)} vs ${lum(lm).toFixed(4)}` : 'อ่านค่าไม่ได้');
      /* ข้อความสามชิ้นที่วางบนรูปโดยตรง ต้องใช้ค่านั้นจริง ⛔ ไม่ใช่ประกาศตัวแปรไว้เฉย ๆ */
      const onL = lo ? lum(lo) : 1;
      for (const [k, lab] of [['hero', 'ย่อหน้าใต้หัวเรื่องหน้าแรก'], ['sub', 'คำโปรยหมวดบริการ'], ['bsub', 'คำโปรยหมวดแบรนด์']])
        t(`⑩ ${lab} ใช้สี --on-photo`, Math.abs((toL(col[k]) ?? 1) - onL) < 0.0005, col[k]);
      /* ⛔ และคำบรรยายในการ์ดขาวต้อง **ไม่** ถูกลากไปเข้มด้วย — มันอยู่บนพื้นขาว ไม่ได้อยู่บนรูป */
      t('⑩ คำบรรยายในการ์ดขาวยังเป็น --muted ตามดีไซน์เดิม',
        Math.abs((toL(col.cardSpan) ?? 0) - (lm ? lum(lm) : -1)) < 0.0005, col.cardSpan);

      /* ---------- ⑪ แถบรูปหน้าคลังต้องเห็น "เต็มไฟล์" ----------
         📏 ของเดิมถูกครอปสองชั้น: ไฟล์เองเป็นการครอปจาก 1200×900 เหลือ 1200×448
            แล้ว height:152px + cover ยังครอปซ้ำ ⇒ จอคอมเห็นแค่ 45% ของไฟล์ = ~22% ของรูปเต็ม
         ⇒ ด่านนี้วัด "สัดส่วนที่แสดง เทียบกับสัดส่วนจริงของไฟล์" ⛔ ไม่ใช่เช็กว่า height เท่าไหร่
            (เช็ก height เป็นตัวเลขจะพังทุกครั้งที่เปลี่ยนไฟล์ และไม่ได้ตรวจสิ่งที่เจ้าของทักเลย) */
      for (const [W2, H2, LB] of [[390, 844, 'มือถือ 390'], [1280, 900, 'คอม 1280']]) {
        const c2 = await br.newContext({ viewport: { width: W2, height: H2 }, deviceScaleFactor: 1 });
        const p2 = await c2.newPage();
        await p2.goto(`http://127.0.0.1:${PORT}/join.html`, { waitUntil: 'networkidle' });
        await p2.evaluate(() => { location.hash = '#/apply'; });
        await p2.waitForTimeout(450);
        const bb = await p2.evaluate(() => {
          const im = document.querySelector('#vApply .dcmini img');
          if (!im) return null;
          const r = im.getBoundingClientRect();
          return { w: r.width, h: r.height, nw: im.naturalWidth, nh: im.naturalHeight };
        });
        const shown = bb && bb.h > 0 && bb.nh > 0 ? (bb.w / bb.h) / (bb.nw / bb.nh) : 0;
        t(`⑪ ${LB}: แถบรูปคลังเห็นเกือบเต็มไฟล์ (ของเดิมจอคอมเห็น 45%)`,
          !!bb && shown > 0.92 && shown < 1.09,
          bb ? `${Math.round(bb.w)}x${Math.round(bb.h)} จากไฟล์ ${bb.nw}x${bb.nh} ⇒ ${(shown * 100).toFixed(0)}%` : 'ไม่มีแถบ');
        /* ⑫ ช่องกรอกต้องเป็นฟอนต์ของหน้าเว็บ และไม่ต่ำกว่า 16px
           📏 วัดก่อนแก้: ทุกช่องขึ้นเป็น **Arial 13.33px** ไม่ใช่ Sarabun 15px ที่เขียนไว้
              ต้นเหตุคือ `font:15px/1.5 inherit` ซึ่งผิดไวยากรณ์ CSS ⇒ เบราว์เซอร์ทิ้งทั้งบรรทัด
              (28 จุดในหน้านี้ — input 21 · textarea 2 · select 2 · button 3)
           📱 และต่ำกว่า 16px จะทำให้ Safari บนไอโฟนซูมทั้งหน้าทุกครั้งที่แตะช่องกรอก
           ⚠️ ยกเว้นช่อง honeypot ที่ซ่อนไว้ดักบอท (อยู่นอกจอ ผู้ใช้ไม่มีวันเห็น) */
        const ff = await p2.evaluate(() => {
          const want = getComputedStyle(document.body).fontFamily;
          const vis = [...document.querySelectorAll('input,select,textarea')]
            .filter(e => { const r = e.getBoundingClientRect(); return r.left > -1000 && r.width > 2; });
          return { want,
            wrong: vis.filter(e => getComputedStyle(e).fontFamily !== want)
              .map(e => (e.id || e.name || e.tagName) + ' ' + getComputedStyle(e).fontFamily.slice(0, 14)),
            small: vis.filter(e => e.type !== 'radio' && e.type !== 'checkbox'
              && parseFloat(getComputedStyle(e).fontSize) < 16)
              .map(e => (e.id || e.name || e.tagName) + ' ' + getComputedStyle(e).fontSize),
            n: vis.length };
        });
        t(`⑫ ${LB}: ช่องกรอกใช้ฟอนต์ของหน้าเว็บ (${ff.n} ช่อง) ⛔ ไม่ใช่ฟอนต์ตั้งต้นของเบราว์เซอร์`,
          ff.wrong.length === 0, ff.wrong.slice(0, 3).join(' · '));
        t(`⑫ ${LB}: ช่องกรอกไม่ต่ำกว่า 16px (ไอโฟนจะได้ไม่ซูมทั้งหน้า)`,
          ff.small.length === 0, ff.small.slice(0, 3).join(' · '));
        await c2.close();
      }

      /* ---------- ⑪.5 ตัวไฟล์เองต้องครอบคลุมตัวอาคารพอ ----------
         🔻 ด่านนี้เพิ่มหลังถอดด่านแล้ว "พัง 0": ⑪ วัดว่า **กรอบ** ไม่ครอปไฟล์ซ้ำ ซึ่งยังผ่าน
            ถึงแม้จะเอาไฟล์กลับไปเป็นครอปบาง ๆ 1200×448 — เพราะกรอบก็แค่เตี้ยลงตามไฟล์
            ⇒ "เห็นไม่เต็มคลัง" มีสองสาเหตุ และ ⑪ จับได้สาเหตุเดียว
         ⇒ วัดเทียบกับ **รูปเต็มที่เป็นต้นฉบับ** (warehouse-door.jpg) ⛔ ไม่ใช่ตัวเลขตายตัว
            ของเดิม 448/900 = 50% · ของใหม่ 640/900 = 71% ⇒ เกณฑ์ 65% แยกสองอย่างนี้ออกจากกัน */
      {
        const dim = f => {
          const o = execSync(`identify -format "%w %h" ${JSON.stringify(path.join(PUB, 'img', f))}`).toString().trim().split(/\s+/);
          return { w: +o[0], h: +o[1] };
        };
        let cover = 0, info = '';
        try {
          const a = dim('dc-front.jpg'), b = dim('warehouse-door.jpg');
          cover = (a.h / a.w) / (b.h / b.w);
          info = `${a.w}x${a.h} เทียบรูปเต็ม ${b.w}x${b.h} ⇒ ${(cover * 100).toFixed(0)}%`;
        } catch (e) { info = String(e && e.message); }
        t('⑪ ไฟล์รูปหน้าคลังครอบคลุมตัวอาคารพอ (ของเดิมครอปเหลือ 50% ของรูปเต็ม)',
          cover >= 0.65, info);
      }

      /* ---------- ⑬ ข้อความส่วนบริการต้องอ่านเหมือนคนเขียน ----------
         เจ้าของ: "ดูโรบอท เหมือน scammer แปลก ๆ"
         📏 ของเดิมเสียตรงไหน: อวดด้วยคำที่ผู้อ่านตรวจไม่ได้ ซึ่งเป็นสำนวนของโฆษณาหลอกลวง
         ⇒ ด่านนี้บังคับสองทาง: ⛔ ห้ามมีคำอวดลอย ๆ และ ✅ ต้องมีข้อเท็จจริงที่ตรวจเองได้จากหน้านี้ */
      const why = await pg.evaluate(() => {
        const s = document.querySelector('#why');
        const cards = [...document.querySelectorAll('#why .card span')].map(e => e.textContent.trim());
        return { all: s ? s.textContent : '', cards,
          proof: (document.querySelector('.proof .sub') || {}).textContent || '',
          dc: (document.querySelector('.dc .ov span') || {}).textContent || '' };
      });
      const SCAM = ['ไม่ผ่านคนกลาง', 'ราคาสำหรับร้านค้าจริง', 'ดีที่สุด', 'ถูกที่สุด', 'รับประกัน', 'โอกาสสุดท้าย'];
      t('⑬ หมวดบริการไม่มีคำอวดที่ตรวจไม่ได้',
        SCAM.every(w => !why.all.includes(w)), SCAM.filter(w => why.all.includes(w)).join(' · '));
      t('⑬ หมวดบริการบอกที่ตั้งคลังและวันทำการจริง (ตรวจกับท้ายหน้าได้)',
        /บางบัวทอง/.test(why.all) && /จันทร์.*เสาร์/.test(why.all), why.all.slice(0, 80));
      t('⑬ การ์ดบริการครบ 4 ใบ และไม่มีใบไหนสั้นจนเป็นแค่วลี',
        why.cards.length === 4 && why.cards.every(c => c.length >= 45),
        why.cards.map(c => c.length).join(','));
      t('⑬ คำโปรยแกลเลอรีตอบเรื่อง "เป็นรูปจริงไหม" ตรง ๆ',
        /คลังของเราเอง/.test(why.proof) && /ไม่ใช่รูปจาก/.test(why.proof), why.proof.trim().slice(0, 60));
      t('⑬ แถบคลังหน้าแรกเล่าว่าทำงานยังไง ⛔ ไม่ใช่วลีสามท่อนเรียงกัน',
        /ทุกเช้า/.test(why.dc) && /ตามสาย/.test(why.dc), why.dc.trim().slice(0, 60));
      /* ⛔⛔ เจ้าของสั่ง 21 ธ.ค. 69 ให้เอาเรื่อง "รอบตัดราคา" ออกจากหน้าลูกค้า
             ("มันขึ้น text บางอย่างที่ลูกค้าไม่จำเป็นต้องรู้ เช่นรอบตัดราคาต่าง ๆ")
             ⇒ หน้าสมัครก็เป็นหน้าลูกค้าเหมือนกัน ห้ามเผลอเอากลับเข้ามาตอนเขียนข้อความใหม่ */
      const pageTxt = await pg.evaluate(() => document.body.innerText);
      t('⑬ ไม่มีเรื่องรอบตัดราคาโผล่บนหน้าลูกค้า',
        !/รอบตัดราคา|ตัดรอบ|วันที่ 25/.test(pageTxt),
        (pageTxt.match(/.{0,20}(รอบตัดราคา|ตัดรอบ|วันที่ 25).{0,20}/) || [''])[0]);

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
