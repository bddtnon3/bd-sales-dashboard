/* 🤖 แท็บ "ทดลอง AI ตอบแชท" บนเว็บแอดมิน — หน้าจอของ api/aichat.js
 *
 * สิ่งที่ต้องพิสูจน์:
 *   • ทางเข้า: อยู่บนเว็บแอดมินเท่านั้น · เห็นเฉพาะบัญชีเจ้าของ (manager) — admin1–4 / ซุป / เซลล์ ไม่เห็น
 *   • เปิดตรง ๆ ด้วยบัญชีอื่น = "บัญชีนี้เปิดส่วนนี้ไม่ได้" และไม่ยิง API
 *   • ส่งข้อความ → ยิง /api/aichat ครั้งเดียว · โชว์คำตอบ/ส่งต่อแอดมิน/คำเตือนข้อมูลโหลดไม่ได้
 *   • ⛔ ไม่ sync / ไม่เขียน state (ไม่มี POST ไป /api/save หรือเส้นอื่น)
 *   • ข้อความจากเซิร์ฟเวอร์ถูก escape (ไม่ฝัง HTML)
 *   • ช่องพิมพ์ ≥ 16px
 * ข้อมูลในเทสเป็นของสมมุติทั้งหมด · รัน: node test/browser/aichat.test.cjs
 */
const fs = require('fs'); const path = require('path');
const { chromium } = require('playwright-core');
const ROOT = path.resolve(__dirname, '..', '..');
const BROWSER = require('./_chrome.cjs').chromePath();
const ORIGIN = 'https://bd-aichat.test/';

const REPLY = {
  ok: true, reply: 'ชิ้นละ 85.5 บาทค่ะ', bubbles: ['ชิ้นละ 85.5 บาทค่ะ', '<b>x</b>'], handoff: true, reason: 'ลูกค้าขอราคาต่อหีบ',
  source: 'ai', problems: [], draft: '',
  office: { open: true, nextOpenText: '', text: 'ตอนนี้อยู่ในเวลาทำการ', simulated: false },
  matched: [{ code: '90000001', name: 'ผงซักฟอกทดสอบ' }], dataText: '• ผงซักฟอกทดสอบ\n  ราคา: ชิ้นละ 85.5 บาท',
  health: { catalog: 2, stockBd: true, stockChoice: false, model: 'm', modelError: '', usage: { input: 1000, output: 100 }, ms: 5 },
};

(async () => {
  const b = await chromium.launch({ executablePath: BROWSER, args: ['--no-sandbox'] });
  const ctx = await b.newContext({ viewport: { width: 1280, height: 1000 }, timezoneId: 'Asia/Bangkok' });
  const pg = await ctx.newPage();
  const errs = []; pg.on('pageerror', (e) => errs.push(String(e)));
  const A = []; const t = (n, c, x) => A.push([!!c, n, x === undefined ? '' : String(x)]);
  const ev = (f, a) => pg.evaluate(f, a);
  let SERVE = 'admin.html';
  await pg.route(ORIGIN + '**', (rq) => rq.fulfill({ status: 200, contentType: 'text/html; charset=utf-8',
    body: fs.readFileSync(path.join(ROOT, 'public', SERVE), 'utf8') }));
  const boot = async (f, user) => {
    SERVE = f; await pg.goto(ORIGIN);
    await ev(([u, rep]) => {
      document.getElementById('login').classList.add('hidden');
      document.getElementById('app').classList.remove('hidden');
      window.Chart = function () { return { destroy() {} }; };
      window.__posts = [];
      window.fetch = (u2, o) => { window.__posts.push('fetch|' + String(u2)); return Promise.resolve({ ok: true, status: 200, json: () => Promise.resolve({}) }); };
      window.bdPost = (u2, body) => { window.__posts.push(String(u2) + '|' + JSON.stringify(body)); return Promise.resolve({ ok: true, status: 200, json: () => Promise.resolve(rep) }); };
      S.user = u; window.tabSupOn = () => true; renderTabs();
    }, [user, REPLY]);
  };
  const groups = () => ev(() => tabVisible().map((x) => x.g.k));

  /* ① ทางเข้า */
  await boot('admin.html', { id: 'manager', role: 'manager', name: 'ผู้จัดการ' });
  t('① เว็บแอดมิน + บัญชีเจ้าของ เห็นหมวด 🤖', (await groups()).includes('aichat'), (await groups()).join(','));
  for (const u of [{ id: 'admin1', role: 'manager' }, { id: 'admin4', role: 'manager' }, { id: 'sup1', role: 'sup' }, { id: 'ct11', role: 'sales', code: '209611' }]) {
    await ev((x) => { S.user = x; renderTabs(); }, u);
    t('① ⛔ ' + u.id + ' ไม่เห็นหมวด 🤖', !(await groups()).includes('aichat'), (await groups()).join(','));
  }
  await boot('index.html', { id: 'manager', role: 'manager', name: 'ผู้จัดการ' });
  t('① ⛔ เว็บทีมขาย (ไม่ใช่แอดมิน) ไม่มีหมวด 🤖 แม้เป็นเจ้าของ', !(await groups()).includes('aichat'), (await groups()).join(','));

  /* ② เปิดตรง ๆ ด้วยบัญชีอื่น */
  await boot('admin.html', { id: 'admin1', role: 'manager', name: 'แอดมิน 1' });
  const deny = await ev(() => { _switchTab('aichat'); return { h: document.getElementById('aichatBody').textContent, p: window.__posts.length }; });
  t('② ⛔ admin1 เปิดตรง ๆ = บัญชีนี้เปิดส่วนนี้ไม่ได้ · ไม่ยิง API', /บัญชีนี้เปิดส่วนนี้ไม่ได้/.test(deny.h) && deny.p === 0, JSON.stringify(deny));

  /* ③ เจ้าของใช้งาน */
  await boot('admin.html', { id: 'manager', role: 'manager', name: 'ผู้จัดการ' });
  await ev(() => { _switchTab('aichat'); });
  t('③ เปิดแท็บแล้วเห็นช่องพิมพ์', await ev(() => !!document.getElementById('aicIn') && !document.getElementById('aichatView').classList.contains('hidden')));
  const fs16 = await ev(() => ['aicIn', 'aicAt'].map((id) => parseFloat(getComputedStyle(document.getElementById(id)).fontSize)));
  t('③ ช่องพิมพ์/ตัวเลือก ≥ 16px', fs16.every((v) => v >= 16), fs16.join(','));
  await ev(() => { document.getElementById('aicIn').value = 'ผงซักฟอกทดสอบ ราคาเท่าไร'; document.getElementById('aicAt').value = 'after'; document.getElementById('aicAt').onchange(); });
  await ev(() => aicSend());
  await pg.waitForTimeout(100);
  const r = await ev(() => ({ posts: window.__posts.slice(), html: document.getElementById('aichatBody').innerHTML, txt: document.getElementById('aichatBody').textContent }));
  t('③ ยิง /api/aichat ครั้งเดียว พร้อมข้อความ + โหมดนอกเวลา', r.posts.length === 1 && r.posts[0].startsWith('/api/aichat|') && /"at":"after"/.test(r.posts[0]), r.posts.join(' ; '));
  t('③ โชว์คำตอบเป็นฟองแชท', (r.html.match(/class="aic-bot"/g) || []).length === 2 && r.txt.includes('ชิ้นละ 85.5 บาทค่ะ'));
  t('③ ⛔ ข้อความจากเซิร์ฟเวอร์ไม่ถูกฝังเป็น HTML', !/<b>x<\/b>/.test(r.html) && r.html.includes('&lt;b&gt;x&lt;/b&gt;'));
  t('③ บอกว่าส่งต่อแอดมิน + เหตุผล', r.txt.includes('ส่งต่อแอดมิน: ลูกค้าขอราคาต่อหีบ'));
  t('③ เตือนว่าสต็อกร้าน Choice โหลดไม่ได้', r.txt.includes('สต็อกร้าน Choice โหลดไม่ได้รอบนี้'));
  t('③ ⛔ ไม่เล่ากลไกภายใน / ไม่มี ผม-คุณ', !/ผม|คุณ|api\/|blob|token/i.test(r.txt), r.txt.slice(0, 200));
  const open = await ev(() => { AIC.open = 0; renderAichat(); return document.querySelector('.aic-data').textContent; });
  t('③ กดดูข้อมูลที่ระบบหาให้ = เห็นสินค้าที่เจอ + ข้อมูล', open.includes('เจอ: ผงซักฟอกทดสอบ') && open.includes('ชิ้นละ 85.5 บาท'), open);
  const err = await ev(async () => {
    window.bdPost = () => Promise.resolve({ ok: false, status: 401, json: () => Promise.resolve({ ok: false, error: 'บัญชีนี้เปิดส่วนนี้ไม่ได้' }) });
    document.getElementById('aicIn').value = 'ทดสอบ'; await aicSend();
    return document.getElementById('aichatBody').textContent;
  });
  t('③ เซิร์ฟเวอร์ปฏิเสธ = ขึ้นข้อความสั้น ๆ ไม่พัง', err.includes('บัญชีนี้เปิดส่วนนี้ไม่ได้'), err.slice(-120));
  t('③ ⛔ ไม่ sync / ไม่ยิงเส้นอื่น', r.posts.every((p) => p.startsWith('/api/aichat|')), r.posts.join(' ; '));
  t('④ ไม่มี error ในหน้า', errs.length === 0, errs.join(' | '));

  await b.close();
  let f = 0; for (const [ok, n, x] of A) { if (!ok) { f++; console.log('✗ ' + n + (x ? '  → ' + x : '')); } }
  console.log(`${A.length} checks · ${A.length - f} pass · ${f} fail`);
  console.log(f ? 'FAIL' : 'ALL PASS');
  process.exit(f ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
