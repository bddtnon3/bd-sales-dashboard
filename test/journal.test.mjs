/* ============================================================================
 * 📒 สมุดบันทึก — ทดสอบว่า "คนหลายคนบันทึกพร้อมกันแล้วไม่ลบงานกันเอง"
 *
 * เจ้าของ 4 ธ.ค. 69 หลังเป้าของซุป 9 สาย 52 ลัง เหลือ 6 สาย 27 ลัง:
 *   *"ต่อจากนี้คนทำงานผ่านเวปนี้มีหลายภาคส่วน ปัญหานี้ผมเจอเยอะมาก ให้แก้ไขให้ทุกคน
 *     ทำงานแล้วเห็นข้อมูลตรงกัน แล้วข้อมูลไม่หายผิดเพี้ยนแบบนี้อีก เจาะระบบอย่างละเอียด
 *     เพราะเราจะใช้เวปนี้อย่างจริงจังมากๆแล้ว"*
 *
 * ชุดนี้จำลอง Vercel Blob ของจริงรวมถึงข้อที่ทำให้เกิดบั๊ก: **list() เห็นไฟล์ที่เพิ่งเขียนช้า**
 * (อ่านผ่าน CDN) แล้วพิสูจน์สองอย่าง:
 *   ① วิธีเดิม (อ่านทั้งก้อน → แก้คีย์เดียว → เขียนทับทั้งก้อน) **ทำข้อมูลหายจริง**
 *   ② วิธีใหม่ (ลงสมุดก่อน แล้ว newestReal เล่นสมุดทับ) **ไม่หาย แม้แต่กรณีเดียว**
 *
 * รัน: node test/journal.test.mjs   ต้องขึ้น ALL PASS
 * ==========================================================================*/
import { newestReal, jrnWrite, jrnRead, jrnApply, jrnPrune, jrnSnap, jrnDiff, JRN_PREFIX } from "../lib/snapshot.js";

let ok = 0, bad = 0;
const t = (name, cond, extra) => {
  if (cond) { ok++; console.log("  ✓ " + name + (extra ? "  [" + extra + "]" : "")); }
  else { bad++; console.log("  ✗ FAIL: " + name + (extra ? "  → " + extra : "")); }
};

/* ---------------------------------------------------------------------------
 * ร้านเก็บไฟล์จำลอง — `lag` คือจำนวน tick ที่ list() ยังมองไม่เห็นไฟล์ที่เพิ่งเขียน
 * นี่คือพฤติกรรมจริงของ CDN ที่ทำให้ของหาย ไม่ใช่สมมติขึ้นเอง
 * ------------------------------------------------------------------------ */
function store({ lag = 0 } = {}) {
  const m = new Map();
  let clock = 1_700_000_000_000;
  const S = {
    now: () => clock,
    tick: (n = 1) => { clock += n; },
    put: async (name, bodyStr) => {
      clock += 1;
      const url = "blob://" + name + "#" + m.size;
      m.set(url, { url, pathname: name, size: bodyStr.length, body: bodyStr,
                   uploadedAt: new Date(clock).toISOString(), vis: clock + lag });
      return { url };
    },
    list: async ({ prefix }) => ({
      blobs: [...m.values()].filter((b) => b.pathname.startsWith(prefix) && clock >= b.vis),
    }),
    del: async (url) => { m.delete(url); },
    fetch: async (url) => {
      const b = m.get(url);
      if (!b) return { ok: false, status: 404 };
      return { ok: true, json: async () => JSON.parse(b.body) };
    },
    count: (prefix) => [...m.values()].filter((b) => b.pathname.startsWith(prefix)).length,
  };
  return S;
}
/* ⚠️ ต้องผ่าน looksEmpty ของจริง (ต้องมี monthly/daily/stock/… อย่างน้อยหนึ่งอย่าง)
   ไม่งั้น newestReal จะตอบ fail แล้วเทสจะทดสอบ "ทางที่ไม่เขียน" แทน ซึ่งพิสูจน์อะไรไม่ได้ */
const seed = () => ({ DATA: { lines: [{ k: "CT11" }], monthly: { "2026-12": { x: 1 } }, daily: {} },
                      CSTOCK: { slips: { S1: { id: "S1" } }, key: {} } });
const rec = (cs, at) => ({ it: { "65676239": { sc: cs, sp: 0, fc: 0, fp: 0 } }, by: "sup", at });
const cases = (data, k) => {
  const r = data && data.CSTOCK && data.CSTOCK.key && data.CSTOCK.key[k];
  if (!r || !r.it) return 0;
  return Object.keys(r.it).reduce((s, c) => s + (+r.it[c].sc || 0), 0);
};
const lines = (data) => Object.keys(((data || {}).CSTOCK || {}).key || {}).filter((k) => cases(data, k) > 0).length;
const total = (data) => Object.keys(((data || {}).CSTOCK || {}).key || {}).reduce((s, k) => s + cases(data, k), 0);

/* วิธีเดิม: อ่านทั้งก้อน → แก้คีย์เดียว → เขียนทับทั้งก้อน (ไม่มีสมุด) */
async function writeOld(S, k, r) {
  const cur = await newestReal(S.list, S.fetch);
  const data = cur.data || seed();
  (data.CSTOCK.key || (data.CSTOCK.key = {}))[k] = r;
  await S.put("bd-data-" + S.now() + ".json", JSON.stringify(data));
}
/* วิธีใหม่: ลงสมุดก่อน แล้วค่อยเขียน snapshot (เหมือน api/spord.js หลังแก้) */
async function writeNew(S, k, r) {
  const cur = await newestReal(S.list, S.fetch);
  const data = cur.data || seed();
  const C = data.CSTOCK || (data.CSTOCK = {});
  if (!C.key) C.key = {};
  const JF = ["key"];
  const jb = jrnSnap(C, JF);
  C.key[k] = r;
  const jrn = jrnDiff("CSTOCK", C, JF, jb);
  await jrnWrite(S.put, jrn, "sup");
  await S.put("bd-data-" + S.now() + ".json", JSON.stringify(data));
  return { jrnAt: cur.jrnAt || 0, n: jrn.length };
}

console.log("\n📒 สมุดบันทึก — คนหลายคนบันทึกพร้อมกัน\n");

/* ===== ① จำลองเหตุการณ์จริง: ซุปกด 💾 ทีละสาย 9 สาย ขณะที่ list() ตามไม่ทัน ===== */
{
  const LINES = [["CT11", 4], ["CT12", 4], ["CT13", 4], ["CT14", 4], ["CT15", 4],
                 ["CT16", 8], ["CT17", 8], ["CT19", 8], ["CT22", 8]];   /* รวม 52 ลัง */
  const A = store({ lag: 3 });
  await A.put("bd-data-" + A.now() + ".json", JSON.stringify(seed()));
  A.tick(10);
  for (const [ln, cs] of LINES) { await writeOld(A, "S1|2026-12-07|" + ln, rec(cs, A.now())); A.tick(1); }
  A.tick(10);
  const oldRes = await newestReal(A.list, A.fetch);
  console.log("① วิธีเดิม (ไม่มีสมุด) · list ตามช้า 3 จังหวะ");
  console.log("   ซุปตั้งเป้า 9 สาย 52 ลัง → เหลือ", lines(oldRes.data), "สาย", total(oldRes.data), "ลัง");
  t("วิธีเดิมทำข้อมูลหายจริง (นี่คือบั๊กที่เจ้าของเจอ)",
    total(oldRes.data) < 52, total(oldRes.data) + " ลัง จาก 52");

  const B = store({ lag: 3 });
  await B.put("bd-data-" + B.now() + ".json", JSON.stringify(seed()));
  B.tick(10);
  for (const [ln, cs] of LINES) { await writeNew(B, "S1|2026-12-07|" + ln, rec(cs, B.now())); B.tick(1); }
  B.tick(10);
  const newRes = await newestReal(B.list, B.fetch);
  console.log("② วิธีใหม่ (ลงสมุดก่อน) → เหลือ", lines(newRes.data), "สาย", total(newRes.data), "ลัง");
  t("วิธีใหม่: ครบ 9 สาย 52 ลัง ไม่หายสักสาย",
    lines(newRes.data) === 9 && total(newRes.data) === 52,
    lines(newRes.data) + " สาย · " + total(newRes.data) + " ลัง");
}

/* ===== ② สองคนบันทึกพร้อมกันจริง ๆ (อ่านก้อนเดียวกัน เขียนทีหลังทั้งคู่) ===== */
{
  const S = store({ lag: 0 });
  await S.put("bd-data-" + S.now() + ".json", JSON.stringify(seed()));
  S.tick(5);
  /* ทั้งคู่อ่าน state เดียวกัน แล้วค่อยเขียน — คลาสสิกของ lost update */
  const c1 = await newestReal(S.list, S.fetch);
  const c2 = await newestReal(S.list, S.fetch);
  const d1 = c1.data, d2 = c2.data;
  d1.CSTOCK.key["S1|2026-12-07|CT11"] = rec(7, S.now());
  d2.CSTOCK.key["S1|2026-12-07|CT12"] = rec(5, S.now());
  await jrnWrite(S.put, [{ s: "CSTOCK.key", k: "S1|2026-12-07|CT11", v: d1.CSTOCK.key["S1|2026-12-07|CT11"] }], "sup");
  await S.put("bd-data-" + S.now() + ".json", JSON.stringify(d1));
  await jrnWrite(S.put, [{ s: "CSTOCK.key", k: "S1|2026-12-07|CT12", v: d2.CSTOCK.key["S1|2026-12-07|CT12"] }], "mgr");
  await S.put("bd-data-" + S.now() + ".json", JSON.stringify(d2));   /* เขียนทับ d1 */
  S.tick(5);
  const r = await newestReal(S.list, S.fetch);
  console.log("\n③ สองคนอ่านก้อนเดียวกันแล้วเขียนทับกัน");
  console.log("   คนหลังเขียนทับ snapshot ของคนแรก → สมุดดึงกลับมาได้ไหม:",
    cases(r.data, "S1|2026-12-07|CT11") + " + " + cases(r.data, "S1|2026-12-07|CT12"));
  t("งานของทั้งสองคนอยู่ครบ (7 + 5)",
    cases(r.data, "S1|2026-12-07|CT11") === 7 && cases(r.data, "S1|2026-12-07|CT12") === 5);
}

/* ===== ③ เล่นสมุดซ้ำกี่รอบก็ได้ค่าเดิม (idempotent) ===== */
{
  const d = seed();
  const ent = [{ s: "CSTOCK.key", k: "S1|2026-12-07|CT11", v: rec(4, 100), at: 100 }];
  jrnApply(d, ent); const a = JSON.stringify(d);
  jrnApply(d, ent); jrnApply(d, ent);
  t("เล่นสมุดซ้ำแล้วค่าไม่เพี้ยน", JSON.stringify(d) === a);
}

/* ===== ④ ของใหม่กว่าชนะเสมอ และของเก่ากว่าทับของใหม่ไม่ได้ ===== */
{
  const d = seed();
  jrnApply(d, [{ s: "CSTOCK.key", k: "K", v: rec(9, 200), at: 200 }]);
  jrnApply(d, [{ s: "CSTOCK.key", k: "K", v: rec(1, 100), at: 100 }]);
  t("รายการเก่ากว่าทับของใหม่ไม่ได้", cases(d, "K") === 9, cases(d, "K"));
  jrnApply(d, [{ s: "CSTOCK.key", k: "K", v: rec(3, 300), at: 300 }]);
  t("รายการใหม่กว่าทับได้", cases(d, "K") === 3, cases(d, "K"));
}

/* ===== ⑤ การลบ (v:null) ลบได้ แต่ลบของที่สร้างใหม่ทีหลังไม่ได้ ===== */
{
  const d = seed();
  d.CSTOCK.sub = { "S1|BDD01": { at: 100 } };
  jrnApply(d, [{ s: "CSTOCK.sub", k: "S1|BDD01", v: null, at: 200 }]);
  t("ลบคีย์ได้จริง", !("S1|BDD01" in d.CSTOCK.sub));
  d.CSTOCK.sub["S1|BDD01"] = { at: 300 };                 /* สร้างใหม่ทีหลัง */
  jrnApply(d, [{ s: "CSTOCK.sub", k: "S1|BDD01", v: null, at: 200 }]);
  t("เล่นรายการลบเก่าซ้ำ ต้องไม่ลบของที่สร้างใหม่ทีหลัง", "S1|BDD01" in d.CSTOCK.sub);
}

/* ===== ⑥ คำขอของเซลล์ (REQUESTS.data.<วันที่>) ลึกสามชั้นก็ต้องเล่นได้ ===== */
{
  const d = seed();
  jrnApply(d, [{ s: "REQUESTS.data.2026-12-04", k: "209611", v: { items: { A: 2 }, at: 10 }, at: 10 }]);
  t("เส้นทางลึกสามชั้นเขียนถูกที่", (((d.REQUESTS || {}).data || {})["2026-12-04"] || {})["209611"] !== undefined);
}

/* ===== ⑦ ตัดสมุดทิ้งได้เฉพาะที่ snapshot ดูดไปแล้ว ===== */
{
  const S = store({ lag: 0 });
  await jrnWrite(S.put, [{ s: "CSTOCK.key", k: "A", v: rec(1, 100) }], "x", S.now());
  const mid = S.now();
  S.tick(5);
  await jrnWrite(S.put, [{ s: "CSTOCK.key", k: "B", v: rec(2, 200) }], "x", S.now());
  const before = S.count(JRN_PREFIX);
  await jrnPrune(S.list, S.del, mid);
  const after = S.count(JRN_PREFIX);
  t("ตัดเฉพาะรายการเก่าที่ยุบไปแล้ว", before === 2 && after === 1, before + " → " + after);
  const left = await jrnRead(S.list, S.fetch);
  t("…และรายการที่มาทีหลังยังอยู่", left.length === 1 && left[0].k === "B", left.map((x) => x.k).join(","));
  await jrnPrune(S.list, S.del, 0);
  t("upto 0 = ไม่ตัดอะไรเลย (กันเผลอล้างทั้งเล่ม)", S.count(JRN_PREFIX) === 1);
}

/* ===== ⑧ ยังไม่มี snapshot เลย แต่สมุดมีของ — ห้ามบอกว่าว่าง ===== */
{
  const S = store({ lag: 0 });
  await jrnWrite(S.put, [{ s: "CSTOCK.key", k: "S1|2026-12-07|CT11", v: rec(4, 100) }], "sup");
  const r = await newestReal(S.list, S.fetch);
  t("สมุดมีของ แต่ snapshot ยังไม่มี → ต้องคืนของในสมุด ไม่ใช่ first/ว่าง",
    !r.first && cases(r.data, "S1|2026-12-07|CT11") === 4);
}

/* ===== ⑨ สมุดอ่านไม่ได้ ต้องไม่ล้มทั้งคำขอ ===== */
{
  const S = store({ lag: 0 });
  await S.put("bd-data-" + S.now() + ".json", JSON.stringify(seed()));
  S.tick(2);
  const brokenList = async ({ prefix }) => {
    if (prefix === JRN_PREFIX) throw new Error("CDN ล่ม");
    return S.list({ prefix });
  };
  const r = await newestReal(brokenList, S.fetch);
  t("สมุดอ่านไม่ได้ → ยังอ่าน snapshot ได้ตามปกติ", !!(r.data && r.data.DATA));
}

console.log("\n" + (bad ? bad + " FAILED of " + (ok + bad) : "ALL PASS (" + ok + " checks)"));
process.exit(bad ? 1 : 0);
