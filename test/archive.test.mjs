/* ============================================================================
 * 🗄 ตู้เซฟตามวัน + "อ่านข้อมูลไม่ได้ ต้องไม่ส่งของเดือน ก.ค."
 *
 * เจ้าของ 8 ธ.ค. 69 (คนใช้งานจริงเกิน 5 คน): *"ช่วยวางระบบให้ข้อมูลไม่หาย / ข้อมูลไม่ผิดเพี้ยน
 *   เวปไม่ล่ม ข้อมูลไม่เต็ม หรือถ้าใกล้เต็มต้องแจ้งเตือนก่อน … และให้มั่นใจว่าถึงแม้จะโดนแฮค
 *   ระบบล่ม หรืออะไรก็ตามข้อมูลทั้งหมด จะสามารถกู้คืนเพื่อให้งานดำเนินการต่อไปได้"*
 *
 * §1 พิสูจน์ว่า "ปัญหามีจริง" ก่อน — สำรอง 8 ชุดของ bd-data-* คือ 8 "ครั้งที่เขียน" ไม่ใช่ 8 วัน
 * §2 ตู้เซฟหมุนตามวัน/สัปดาห์/เดือน จึงย้อนได้เป็นปี ด้วยไฟล์ไม่กี่สิบใบ
 * §3 การ์ดแต่ละข้อ (ย้อนออกแล้วชุดนี้ล้มจริง — ตัวเลขอยู่ใน CLAUDE.md)
 * §4 /api/data ต้องตอบ 503 ไม่ใช่ส่ง seed และหน้าเว็บต้องบอกแล้วหยุด ไม่ใช่วาดหน้าเปล่า
 *
 * รัน: node test/archive.test.mjs   ต้องขึ้น ALL PASS
 * ==========================================================================*/
import { readFileSync } from "fs";
import { newestReal, snapPut, KEEP, PREFIX, jrnWrite, jrnSnap, jrnDiff, JRN_PREFIX } from "../lib/snapshot.js";
import { ARCH_PREFIX, ARCH_DAILY, ARCH_WEEKLY, ARCH_MONTHLY,
         archDay, archWeek, archMonth, archList, archKeep, archPrune, archRun } from "../lib/archive.js";

let ok = 0, bad = 0;
const t = (name, cond, extra) => {
  if (cond) { ok++; console.log("  ✓ " + name + (extra ? "  [" + extra + "]" : "")); }
  else { bad++; console.log("  ✗ FAIL: " + name + (extra ? "  → " + extra : "")); }
};

/* ร้านเก็บไฟล์จำลอง — `lag` = จำนวน tick ที่ list() ยังไม่เห็นไฟล์ที่เพิ่งเขียน (CDN จริงเป็นแบบนี้) */
function store({ lag = 0, failList = null, failDel = null, failPut = null } = {}) {
  const m = new Map();
  let clock = Date.UTC(2026, 10, 1, 3, 0, 0);     /* 1 พ.ย. 69 10:00 เวลาไทย */
  const S = {
    now: () => clock,
    set: (ms) => { clock = ms; },
    tick: (ms = 1) => { clock += ms; },
    day: (n = 1) => { clock += n * 86400000; },
    put: async (name, bodyStr) => {
      if (failPut && failPut(name)) throw new Error("put ล้ม (จำลอง)");
      clock += 1;
      const url = "blob://" + name + "#" + m.size;
      m.set(url, { url, pathname: name, size: bodyStr.length, body: bodyStr,
                   uploadedAt: new Date(clock).toISOString(), vis: clock + lag });
      return { url };
    },
    list: async ({ prefix }) => {
      if (failList && failList(prefix)) throw new Error("list ล้ม (จำลอง)");
      return { blobs: [...m.values()].filter((b) => b.pathname.startsWith(prefix) && clock >= b.vis) };
    },
    del: async (url) => { if (failDel && failDel(url)) throw new Error("del ล้ม (จำลอง)"); m.delete(url); },
    fetch: async (url) => {
      const b = m.get(url);
      if (!b) return { ok: false, status: 404 };
      return { ok: true, json: async () => JSON.parse(b.body) };
    },
    all: (prefix) => [...m.values()].filter((b) => b.pathname.startsWith(prefix)),
    count: (prefix) => S.all(prefix).length,
  };
  S.io = { put: S.put, list: S.list, del: S.del, fetch: S.fetch };
  return S;
}
/* ต้องผ่าน looksEmpty ของจริง ไม่งั้น newestReal ตอบ fail แล้วเทสจะทดสอบทางที่ไม่เขียน */
const seed = (n = 1) => ({
  DATA: { lines: [{ k: "CT11" }], monthly: { "2026-12": { x: n } }, daily: {} },
  CSTOCK: { slips: { S1: { id: "S1" } }, key: {} },
});
const nth = (s, i) => JSON.stringify(Object.assign(seed(i), { pad: "x".repeat(i * 10) }));

/* เขียนหนึ่งครั้งแบบที่ทั้ง 8 จุดทำ (ผ่าน snapPut) */
async function write(S, i) {
  const cur = await newestReal(S.list, S.fetch);
  return snapPut(S.io, nth(S, i), cur, S.now());
}

console.log("\n🗄 ตู้เซฟตามวัน — กู้ข้อมูลย้อนหลังได้จริง\n");

/* ===========================================================================
 * §1 ปัญหามีจริง: สำรอง 8 ชุด = 8 "ครั้งที่เขียน" ไม่ใช่ 8 วัน
 * ======================================================================== */
console.log("§1 เช้าวันที่งานยุ่ง — ซุปกด 💾 ไล่สายทีละสาย");
{
  const S = store();
  const first = JSON.stringify(Object.assign(seed(0), { marker: "ของดีเมื่อเช้า" }));
  const c0 = await newestReal(S.list, S.fetch);
  await snapPut(S.io, first, c0, S.now());
  t("บันทึกครั้งแรกของวัน → เข้าตู้เซฟ 1 ใบ", S.count(ARCH_PREFIX) === 1);

  for (let i = 1; i <= 20; i++) { S.tick(60000); await write(S, i); }   /* อีก 20 ครั้งในวันเดียว */

  t("สำรองหมุนเวียนเหลือ " + KEEP + " ชุดเท่านั้น", S.count(PREFIX) === KEEP, S.count(PREFIX) + " ชุด");
  const snaps = S.all(PREFIX).map((b) => b.body);
  t("🔴 ของดีเมื่อเช้าหลุดออกจากสำรองไปแล้ว", !snaps.some((x) => x.indexOf("ของดีเมื่อเช้า") >= 0),
    "นี่คือเหตุผลที่ต้องมีตู้เซฟ");
  const arch = S.all(ARCH_PREFIX).map((b) => b.body);
  t("✅ แต่ยังอยู่ในตู้เซฟ", arch.some((x) => x.indexOf("ของดีเมื่อเช้า") >= 0));
  t("เขียน 21 ครั้งในวันเดียว → ตู้เซฟยังมีใบเดียว", S.count(ARCH_PREFIX) === 1, S.count(ARCH_PREFIX) + " ใบ");
}

/* ===========================================================================
 * §2 หมุนตามวัน / สัปดาห์ / เดือน
 * ======================================================================== */
console.log("\n§2 หมุนตามวัน ไม่ใช่ตามจำนวนครั้ง");
{
  const S = store();
  for (let d = 0; d < 40; d++) { await write(S, d + 1); S.day(1); }
  const keep = S.count(ARCH_PREFIX);
  t("40 วัน → ตู้เซฟเก็บไว้ " + keep + " ใบ (ไม่ใช่ 40)", keep > 10 && keep < 25, keep + " ใบ");
  const days = archList(S.all(ARCH_PREFIX)).map((r) => r.day);
  t("มีของวันล่าสุดอยู่", days.indexOf(archDay(S.now() - 86400000)) >= 0, days[0]);
  t("ย้อนได้เกิน 30 วัน", (new Date(days[0]) - new Date(days[days.length - 1])) / 86400000 >= 30,
    days[days.length - 1] + " → " + days[0]);
  t("สำรองหมุนเวียนก็ยังมี " + KEEP + " ชุด", S.count(PREFIX) === KEEP);
}
{
  const S = store();
  for (let d = 0; d < 400; d++) { await write(S, d + 1); S.day(1); }
  const n = S.count(ARCH_PREFIX);
  const days = archList(S.all(ARCH_PREFIX)).map((r) => r.day);
  const span = (new Date(days[0]) - new Date(days[days.length - 1])) / 86400000;
  t("400 วัน → เก็บ " + n + " ใบ ครอบคลุม " + Math.round(span) + " วัน", n < 40 && span >= 300,
    days[days.length - 1] + " → " + days[0]);
  t("ไม่โตไม่หยุด (น้อยกว่า วัน+สัปดาห์+เดือน+1)", n <= ARCH_DAILY + ARCH_WEEKLY + ARCH_MONTHLY + 1);
}

/* ===========================================================================
 * §3 การ์ด
 * ======================================================================== */
console.log("\n§3 การ์ดแต่ละข้อ");

/* ① เขียนของวันนี้ก่อน แล้วค่อยหมุนทิ้ง */
{
  const S = store({ failDel: (u) => u.indexOf("bd-data-") >= 0 });
  const cur = await newestReal(S.list, S.fetch);
  const r = await snapPut(S.io, nth(S, 1), cur, S.now());
  t("① หมุนสำรองล้ม → การบันทึกยังสำเร็จ และของเข้าตู้แล้ว",
    !!r.url && S.count(ARCH_PREFIX) === 1);
}
/* ⑥ เขียนตู้ล้ม ต้องไม่ทำให้การบันทึกล้ม แต่ต้องรายงาน */
{
  const S = store({ failPut: (n) => n.startsWith(ARCH_PREFIX) });
  const cur = await newestReal(S.list, S.fetch);
  const r = await snapPut(S.io, nth(S, 1), cur, S.now());
  t("⑥ เขียนตู้เซฟล้ม → บันทึกยังสำเร็จ", !!r.url && S.count(PREFIX) === 1);
  t("⑥ และรายงานว่าล้ม ไม่เงียบ", !!(r.arch && r.arch.fail && r.arch.why), JSON.stringify(r.arch));
}
/* ② ห้ามลบใบใหม่สุด — ③ นับย้อนจากใบใหม่สุด ไม่ใช่จากนาฬิกา */
{
  const B = (day, at) => ({ url: "u/" + day, pathname: "bd-arch-" + day + "-" + at + ".json",
                            size: 10, uploadedAt: new Date(at).toISOString() });
  const old = Date.UTC(2025, 0, 15, 3);
  const k1 = archKeep([B(archDay(old), old)]);
  t("② ใบเดียวที่เก่ามาก ก็ยังเก็บไว้", k1.keep.length === 1 && !k1.drop.length);
  /* ② เคสที่มีแต่กฎนี้ช่วยไว้: นาฬิกาเพี้ยน ใบที่ "ใหม่สุดจริง" ดันมีวันที่เก่ากว่าทุกใบ
     ⇒ กฎรายวัน/สัปดาห์/เดือนเอื้อมไม่ถึง ถ้าไม่มีกฎนี้ ของที่เพิ่งเขียนจะถูกลบทันที */
  const skew = [];
  const base = Date.UTC(2026, 0, 2, 3);
  /* 420 วัน = เกิน 12 เดือน จึงกินโควต้ารายเดือนเต็ม ⇒ กฎรายวัน/สัปดาห์/เดือนเอื้อมไม่ถึง 2015 */
  for (let i = 0; i < 420; i++) { const at = base + i * 86400000; skew.push(B(archDay(at), at)); }
  const newestAt = base + 430 * 86400000;
  skew.push({ url: "u/skew", pathname: "bd-arch-2015-01-01-" + newestAt + ".json",
              size: 10, uploadedAt: new Date(newestAt).toISOString() });
  const k1b = archKeep(skew);
  t("② นาฬิกาเพี้ยน: ใบที่เขียนล่าสุดไม่ถูกลบ แม้วันที่ในชื่อจะเก่ากว่าทุกใบ",
    k1b.keep.indexOf("u/skew") >= 0 && !k1b.drop.some((r) => r.url === "u/skew"),
    "เก็บ " + k1b.keep.length + " ใบ");
  const bs = [];
  for (let i = 0; i < 30; i++) { const at = old + i * 86400000; bs.push(B(archDay(at), at)); }
  const k2 = archKeep(bs);
  t("③ ของเก่าทั้งชุด (ไม่มีใครใช้งานมาเป็นปี) ไม่ถูกล้างทั้งตู้",
    k2.keep.length >= 14, "เก็บ " + k2.keep.length + " ใบ");
  t("③ กฎไม่รับนาฬิกาเข้ามาเลย", archKeep.length === 1, "archKeep(blobs) รับอาร์กิวเมนต์เดียว");
}
/* ④ ชื่อไฟล์อ่านไม่ออก = เก็บไว้ ไม่ลบ */
{
  const S = store();
  await write(S, 1);
  await S.put(ARCH_PREFIX + "ไฟล์แปลก.json", "{}");
  const before = S.count(ARCH_PREFIX);
  const p = await archPrune(S.io);
  t("④ ไฟล์ชื่อแปลกไม่ถูกลบ", S.count(ARCH_PREFIX) === before, S.count(ARCH_PREFIX) + " ใบ");
  t("④ และถูกนับรายงาน", p.bad === 1, "bad=" + p.bad);
}
/* ⑤ วันตามปฏิทินไทย (UTC+7) */
{
  t("⑤ 18:30 UTC ของวันที่ 7 = เช้าวันที่ 8 ที่ไทย", archDay(Date.UTC(2026, 11, 7, 18, 30)) === "2026-12-08",
    archDay(Date.UTC(2026, 11, 7, 18, 30)));
  t("⑤ 16:59 UTC ของวันที่ 7 = ยังเป็นวันที่ 7", archDay(Date.UTC(2026, 11, 7, 16, 59)) === "2026-12-07");
  t("⑤ ต้นสัปดาห์คือวันจันทร์", archWeek("2026-12-08") === "2026-12-07", archWeek("2026-12-08"));
  t("⑤ คีย์เดือน", archMonth("2026-12-08") === "2026-12");
}
/* ⑦ list เห็นช้า → เขียนซ้ำวันเดียวกัน แล้วถูกเก็บกวาดเอง */
{
  const S = store({ lag: 5000 });
  const c1 = await newestReal(S.list, S.fetch);
  await snapPut(S.io, nth(S, 1), c1, S.now());
  const c2 = await newestReal(S.list, S.fetch);
  await snapPut(S.io, nth(S, 2), c2, S.now());             /* ยังไม่เห็นใบแรก */
  S.tick(10000);                                            /* ตอนนี้เห็นหมดแล้ว */
  const dup = archList(S.all(ARCH_PREFIX)).filter((r) => r.day === archDay(S.now())).length;
  const p = await archPrune(S.io);
  t("⑦ CDN เห็นช้า → เขียนซ้ำวันเดียวกันได้ (" + dup + " ใบ) แล้วเก็บกวาดเหลือใบเดียว",
    dup >= 1 && archList(S.all(ARCH_PREFIX)).filter((r) => r.day === archDay(S.now())).length === 1,
    "ลบ " + p.n + " ใบ");
}
/* การล้างตู้ต้องไม่แตะสำรองหลัก */
{
  const S = store();
  for (let d = 0; d < 30; d++) { await write(S, d + 1); S.day(1); }
  const snapBefore = S.count(PREFIX);
  await archPrune(S.io);
  t("ล้างตู้เซฟแล้วสำรองหลักไม่หายไปแม้แต่ชุดเดียว", S.count(PREFIX) === snapBefore,
    snapBefore + " → " + S.count(PREFIX));
}
/* snapPut ยังลบสมุดเฉพาะรายการที่ snapshot นี้ดูดเข้าไปแล้ว */
{
  const S = store();
  const c1 = await newestReal(S.list, S.fetch);
  await snapPut(S.io, JSON.stringify(seed(1)), c1, S.now());
  const cur = await newestReal(S.list, S.fetch);           /* jrnAt = 0 (สมุดว่าง) */
  const data = cur.data;
  const jb = jrnSnap(data.CSTOCK, ["key"]);
  data.CSTOCK.key["S1|2026-12-07|CT11"] = { it: { a: 1 }, at: S.now() };
  await jrnWrite(S.put, jrnDiff("CSTOCK", data.CSTOCK, ["key"], jb), "sup", S.now());
  const before = S.count(JRN_PREFIX);
  await snapPut(S.io, JSON.stringify(data), cur, S.now());
  t("สมุด: รายการที่มาหลัง cur.jrnAt ไม่ถูกลบ", S.count(JRN_PREFIX) === before,
    before + " → " + S.count(JRN_PREFIX));
  const back = await newestReal(S.list, S.fetch);
  t("และอ่านกลับมาได้ครบ", !!(back.data && back.data.CSTOCK.key["S1|2026-12-07|CT11"]));
}
/* ทุกจุดที่เขียนต้องผ่าน snapPut — ไม่ใช่เฉพาะ api/save.js */
{
  /* ⚠️ เพิ่มประตูเขียนใหม่ที่ไหน ต้องมาต่อชื่อไว้ในลิสต์นี้ด้วย ไม่งั้นด่านนี้ไม่ได้เฝ้าประตูนั้นเลย
     wplan = แปลนคลังพาเลท (ทีมคลัง role wh เขียนผ่านประตูนี้ เพราะ api/save.js รับแต่ manager) */
  const files = ["save", "plan", "spord", "request", "promo", "dtd", "pjpvisit", "leadstatus", "wplan"];
  const miss = [], own = [];
  for (const f of files) {
    const s = readFileSync(new URL("../api/" + f + ".js", import.meta.url), "utf8");
    if (s.indexOf("snapPut(io,") < 0) miss.push(f);
    if (/const KEEP\s*=/.test(s) || /put\("bd-data-/.test(s)) own.push(f);
  }
  t("ทุกจุดที่เขียนข้อมูลเรียก snapPut (ตู้เซฟจึงทำงานทุกจุด)", !miss.length, miss.join(", ") || "ครบ");
  t("ไม่มีจุดไหนเขียน snapshot เองอีก (หนังสือเล่มเดียว)", !own.length, own.join(", ") || "ไม่มี");
}

/* ===========================================================================
 * §4 อ่านข้อมูลไม่ได้ ≠ ไม่มีข้อมูล
 * ======================================================================== */
console.log("\n§4 อ่านข้อมูลไม่ได้ ต้องบอก ไม่ใช่ส่งของเดือน ก.ค. หรือวาดหน้าเปล่า");
{
  const S = store();
  await write(S, 1);
  const bodies = new Map(S.all(PREFIX).map((b) => [b.url, b.body]));
  const io2 = Object.assign({}, S.io, { fetch: async () => ({ ok: false, status: 500 }) });
  const cur = await newestReal(io2.list, io2.fetch);
  t("มีไฟล์อยู่ แต่อ่านไม่ได้เลย → newestReal ตอบ fail", cur.fail === true && !cur.data);
  t("ไม่ใช่ first (ซึ่งหมายถึง 'ยังไม่เคยมีข้อมูล')", !cur.first, JSON.stringify(cur));
  t("ไฟล์ยังอยู่ครบ ไม่มีอะไรถูกลบ", bodies.size === S.count(PREFIX));

  const d = readFileSync(new URL("../api/data.js", import.meta.url), "utf8");
  t("api/data.js: cur.fail → 503", /cur\.fail\)\s*return res\.status\(503\)/.test(d));
  t("api/data.js: catch ก็ตอบ 503 ไม่ใช่ seed",
    /catch\s*\(e\)\s*\{[\s\S]{0,400}?status\(503\)/.test(d) && !/catch\s*\(e\)\s*\{\s*res\.json\(seed\(\)\)/.test(d));
  t("api/data.js: ส่ง seed เฉพาะร้านว่างจริง", (d.match(/res\.json\(seed\(\)\)/g) || []).length === 2,
    (d.match(/res\.json\(seed\(\)\)/g) || []).length + " แห่ง (no-blob + first)");
}
{
  const p = readFileSync(new URL("../public/index.html", import.meta.url), "utf8");
  t("หน้าเว็บ: ไม่ ok → เรียก bdLoadFail แล้วหยุด",
    /if\(!r\.ok\)\{const e=await r\.json\(\)\.catch\(\(\)=>\(\{\}\)\);bdLoadFail\([^;]*\);return;\}/.test(p));
  t("หน้าเว็บ: ไม่มี DATA ก็หยุด ไม่วาดหน้าเปล่า", /if\(!d\|\|!d\.DATA\)\{bdLoadFail/.test(p));
  t("หน้าเว็บ: มีปุ่มลองใหม่", p.indexOf("bdLoadRetry") > 0 && p.indexOf("🔄 ลองใหม่") > 0);
  t("หน้าเว็บ: บอกว่าข้อมูลไม่ได้หาย", p.indexOf("ข้อมูลไม่ได้หาย") > 0);
  t("หน้าเว็บ: ไม่ล็อกเอาท์ตอนอ่านไม่ได้", !/bdLoadFail[^]*?logout\(\)/.test(p.slice(p.indexOf("function bdLoadFail"), p.indexOf("function bdLoadFail") + 900)));
  /* 🛡 หน้าความปลอดภัยข้อมูล */
  t("🛡 มีหมวด ความปลอดภัยข้อมูล ในตารางแท็บ", /k:"safe"/.test(p) && p.indexOf("🛡 ความปลอดภัยข้อมูล") > 0);
  /* ⚠️ อย่าปักหมุดว่า "safe" เป็นตัวสุดท้ายของลิสต์ — กฎจริงคือ *อยู่ในลิสต์* เฉย ๆ
     ไม่งั้นการเพิ่มหมวดใหม่ต่อท้ายจะทำให้ด่านนี้พังทั้งที่ไม่มีอะไรผิด (15 ธ.ค. 69 เพิ่ม "ptn") */
  t("🛡 อยู่ในปุ่มใหญ่ อื่น ๆ", /g:\[(?:"[a-z]+",)*"safe"(?:,"[a-z]+")*\]/.test(p));
  t("🛡 เว็บแอดมินเห็นด้วย", /ADMIN_SITE_GROUPS=\[[^\]]*"safe"[^\]]*\]/.test(p));
  t("🛡 ปุ่มดาวน์โหลด/นำเข้า ตรวจ bdOwner ในฟังก์ชัน ไม่ใช่ซ่อนปุ่ม",
    /function bkDown\(\)\{\s*if\(!bdOwner\(\)\)/.test(p) && /function bkUpPick\(\)\{\s*if\(!bdOwner\(\)\)/.test(p));
  t("🛡 นำเข้าส่งทีละส่วนผ่าน /api/save (merge จึงลบของไม่ได้)",
    /bkPost\(\{DATA:obj\.DATA,\[k\]:obj\[k\]\}\)/.test(p) && /fetch\("\/api\/save"/.test(p));
  t("🛡 ดาวน์โหลดดึงสดจาก /api/data ไม่ใช่จากหน่วยความจำ",
    /bdPost\("\/api\/data",null,"GET"\)/.test(p));
  t("🛡 ชื่อไฟล์เป็น ASCII", /fnAscii\("BD-backup-/.test(p));
  t("🛡 /api/status ไม่เขียนอะไรเลย",
    !/put\(|del\(/.test(readFileSync(new URL("../api/status.js", import.meta.url), "utf8")
      .replace(/\/\*[\s\S]*?\*\//g, "")));
  t("🛡 /api/status เปิดได้เฉพาะ manager", /claims\.role !== "manager"/.test(
    readFileSync(new URL("../api/status.js", import.meta.url), "utf8")));
  t("🛡 จำขนาดการบันทึกครั้งล่าสุดไว้บอกว่าใกล้เพดานแค่ไหน",
    /localStorage\.setItem\("bdsv:mb",String\(n\)\)/.test(p) && /bdLs\("bdsv:mb"\)/.test(p));
}

/* ===========================================================================
 * §5 📧 สำเนาที่ออกไปอยู่นอกระบบ — อีเมลอัตโนมัติ
 *   เจ้าของเลือกวิธีนี้เอง 8 ธ.ค. 69 หลังผมบอกว่าสำเนาทุกชุดอยู่ในบัญชีเดียวกันหมด
 * ======================================================================== */
console.log("\n§5 ส่งสำรองเข้าอีเมล — สำเนาเดียวที่อยู่นอกบัญชี Vercel");
{
  const M = await import("../api/mailbk.js");
  t("ปิดอีเมลบางส่วน ไม่เก็บตัวเต็มลงใบบันทึก (บล็อบเป็น public)",
    M.maskMail("somebody.name@example.com") === "som***@example.com" &&
    M.maskMail("") === "" && M.maskMail("ab@c.d") === "ab***@c.d",
    M.maskMail("somebody.name@example.com"));
  t("กันส่งซ้ำ 6 วัน (cron ตั้งไว้ 7 วัน)", M.MAIL_EVERY === 6 * 86400000,
    M.MAIL_EVERY / 86400000 + " วัน");

  const src = readFileSync(new URL("../api/mailbk.js", import.meta.url), "utf8");
  t("② ไม่มี CRON_SECRET = ปฏิเสธ ไม่ใช่ปล่อยผ่าน",
    /const byCron = !!\(secret && tok === secret\)/.test(src) &&
    /if \(!byCron && !byOwner\) return res\.status\(401\)/.test(src));
  t("② กดเองได้เฉพาะเจ้าของ (role manager + id manager) ไม่ใช่ admin1-4",
    /claims\.role === "manager" && uid === "manager"/.test(src));
  t("③ อ่านข้อมูลไม่ได้ = ไม่ส่ง และไม่ประทับใบบันทึก",
    /if \(!cur \|\| !cur\.data\) \{[\s\S]{0,260}?return res/.test(src) &&
    src.indexOf("mailMarkPut(put, rec)") > src.indexOf("if (!cur || !cur.data)"));
  /* ⚠️ ต้องเทียบบนโค้ดที่ตัดคอมเมนต์ออกแล้ว ไม่งั้นคำว่า seed ในคำอธิบายทำให้ผ่าน/ไม่ผ่านมั่ว */
  const srcNC = src.replace(/\/\*[\s\S]*?\*\//g, "").replace(/^\s*\/\/.*$/gm, "");
  t("③ ไม่มีทางส่งข้อมูลตั้งต้นของโปรแกรมออกไป (โค้ดไม่รู้จัก seed เลย)",
    srcNC.indexOf("seed") < 0);
  t("⑦ ส่งไม่สำเร็จคืนเหตุผลจริง ไม่เงียบ",
    /if \(!r\.ok\) \{[\s\S]{0,320}?out\.message/.test(src));
  t("🔒 ไม่มีอีเมลหรือ key อยู่ในโค้ด (repo เป็นสาธารณะ)",
    !/@gmail|@hotmail|@outlook|re_[A-Za-z0-9]{8}/.test(srcNC) &&
    /process\.env\.RESEND_API_KEY/.test(src) && /process\.env\.BACKUP_EMAIL/.test(src));
  /* ⑥ วัดจริง ไม่ใช่เชื่อตัวเลขในคอมเมนต์ — บีบอัดข้อมูลตั้งต้นของโปรแกรม (9 MB) ดูว่าเหลือเท่าไร */
  const sd = readFileSync(new URL("../api/seed-data.json", import.meta.url));
  const sz = (await import("zlib")).gzipSync(sd, { level: 9 }).length;
  t("⑥ ไฟล์แนบบีบอัด .json.gz — วัดแล้วเหลือ " + (sz / 1048576).toFixed(2) + " MB จาก " +
    (sd.length / 1048576).toFixed(2) + " MB",
    /gzipSync\(Buffer\.from\(raw/.test(src) && /\.json\.gz/.test(src) && sz < 3 * 1048576,
    "เพดานไฟล์แนบของ Resend คือ 40 MB หลัง base64");
  t("① อ่านอย่างเดียว — เขียนแค่ใบบันทึกของตัวเอง",
    (src.match(/await put\(/g) || []).length === 0 && /mailMarkPut\(put, rec\)/.test(src));

  const v = JSON.parse(readFileSync(new URL("../vercel.json", import.meta.url), "utf8"));
  t("ตั้งเวลายิงไว้ทุกเช้าวันจันทร์ (เวลาไทย 08:00)",
    (v.crons || []).some((c) => c.path === "/api/mailbk" && c.schedule === "0 1 * * 1"),
    JSON.stringify(v.crons));
  t("vercel.json ยังไม่มี builds/routes (ไม่งั้น zero-config ของ api/* พัง)",
    !v.builds && !v.routes, Object.keys(v).join(","));

  const st = readFileSync(new URL("../api/status.js", import.meta.url), "utf8");
  t("หน้าปัดบอกได้ว่าตั้งค่าอีเมลครบไหม แต่ไม่คืนอีเมลเต็ม/ไม่คืน key",
    /hasKey: !!process\.env\.RESEND_API_KEY/.test(st) &&
    /to: \(mk && mk\.to\) \|\| ""/.test(st) &&
    !/BACKUP_EMAIL \|\|/.test(st));
  t("ยังไม่ตั้งค่า = ขึ้นคำเตือน ไม่ใช่เงียบ",
    /ยังไม่ได้ตั้งค่าส่งสำรองเข้าอีเมล/.test(st));

  const pg = readFileSync(new URL("../public/index.html", import.meta.url), "utf8");
  t("🛡 ปุ่มส่งเดี๋ยวนี้ ตรวจ bdOwner ในฟังก์ชัน",
    /function bkMailNow\(\)\{\s*if\(!bdOwner\(\)\)/.test(pg));
  t("🛡 หน้าเว็บบอก 3 ขั้นตอนตั้งค่า ตอนที่ยังไม่ได้ตั้ง",
    pg.indexOf("resend.com") > 0 && pg.indexOf("RESEND_API_KEY") > 0 && pg.indexOf("CRON_SECRET") > 0);
  t("🛡 ปุ่มนำเข้ารับไฟล์ .gz จากอีเมลได้",
    /accept="\.json,\.gz/.test(pg) && /DecompressionStream\("gzip"\)/.test(pg));
  t("🛡 เบราว์เซอร์ที่คลาย .gz ไม่ได้ ต้องบอกว่าทำอะไรต่อ",
    /typeof DecompressionStream==="undefined"/.test(pg) && pg.indexOf("ดับเบิลคลิกไฟล์ที่เครื่องก่อน") > 0);
}

console.log("\n" + (bad ? "✗ " + bad + " FAILED of " + (ok + bad) : "ALL PASS (" + ok + " checks)") +
  " — กู้ข้อมูลย้อนหลังได้จริง\n");
process.exit(bad ? 1 : 0);
