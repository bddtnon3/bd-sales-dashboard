/* ============================================================================
 * 🛟 กู้ข้อมูลที่หายกลับมาเอง — ทดสอบว่ามันคืนของจริง และ **ไม่ปลุกของที่คนตั้งใจลบ**
 *
 * เจ้าของ 4 ธ.ค. 69 หลังเห็นกล่องกู้ข้อมูลที่ทำไว้ให้กดเอง:
 *   *"คุณดึงให้เองเลย ไม่ต้องทำปุ่ม เอาปุ่มออกไปคนยิ่งงงกันไปใหญ่"*
 *
 * ชุดนี้ทำสองอย่าง:
 *   ① จำลองเหตุการณ์จริงของวันที่ 7 ธ.ค. — ซุปกด 💾 ทีละสาย 9 สาย 52 ลัง ด้วย
 *      **ทางเขียนแบบเดิมที่เป็นต้นเหตุ** (อ่านทั้งก้อน → แก้คีย์เดียว → เขียนทับทั้งก้อน)
 *      ขณะที่ list() ของ CDN ตามไม่ทัน ⇒ ของหายจริง แล้วให้ระบบกู้เอง ⇒ ต้องกลับมาครบ 52
 *   ② ไล่ด่านความปลอดภัยทุกด่านใน lib/heal.js ทีละด่าน
 *
 * รัน: node test/heal.test.mjs   ต้องขึ้น ALL PASS
 * ==========================================================================*/
import { readFileSync } from "fs";
import { newestReal, jrnPut, jrnRead, jrnApply } from "../lib/snapshot.js";
import {
  HEAL_MAPS, HEAL_EVERY, HEAL_SOON, healScan, healHas, healTomb,
  healDue, healBackups, healMark, healMarkPut, healMarkPrune, HEAL_PREFIX,
} from "../lib/heal.js";

let ok = 0, bad = 0;
const t = (name, cond, extra) => {
  if (cond) { ok++; console.log("  ✓ " + name + (extra ? "  [" + extra + "]" : "")); }
  else { bad++; console.log("  ✗ FAIL: " + name + (extra ? "  → " + extra : "")); }
};

/* ร้านเก็บไฟล์จำลอง — `lag` = จำนวน tick ที่ list() ยังมองไม่เห็นไฟล์ที่เพิ่งเขียน
   (พฤติกรรมจริงของ CDN ที่ทำให้ของหาย · เหมือน test/journal.test.mjs) */
function store({ lag = 0, keep = 8 } = {}) {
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
    /* หมุนเก็บ 8 ชุดเหมือน api/save.js */
    roll: async () => {
      const all = [...m.values()].filter((b) => b.pathname.startsWith("bd-data-"))
        .sort((a, b) => new Date(b.uploadedAt) - new Date(a.uploadedAt));
      for (const b of all.slice(keep)) m.delete(b.url);
    },
    count: (prefix) => [...m.values()].filter((b) => b.pathname.startsWith(prefix)).length,
  };
  return S;
}

/* ⚠️ ต้องผ่าน looksEmpty ของจริง ไม่งั้น newestReal/healBackups จะทิ้งก้อนนี้ */
const seed = () => ({
  DATA: { lines: [{ k: "CT11" }], monthly: { "2026-12": { x: 1 } }, daily: {} },
  CSTOCK: { slips: { S1: { id: "S1" } }, sdel: {}, lots: {}, del: {}, ex: {},
            sub: {}, subdel: {}, key: {}, gin: {}, rep: {}, whq: {}, ask: {} },
  PLAN: { items: {}, done: {}, del: {} },
  PROMO: { items: {}, res: {}, del: {}, sales: {} },
  DTD: { items: {}, del: {}, up: 0 },
  PJP: { out: {}, plan: {}, done: {}, cfg: {} },
  LEADS: { meta: {}, sales: {}, del: {} },
  REQUESTS: { data: {} },
  KPI: { months: ["2026-11"], lines: {}, data: {}, meta: {}, del: {} },
});
const rec = (cs, at) => ({ it: { "65676239": { sc: cs, sp: 0, fc: 0, fp: 0 } }, by: "sup", at });
const cases = (d, k) => {
  const r = d && d.CSTOCK && d.CSTOCK.key && d.CSTOCK.key[k];
  if (!r || !r.it) return 0;
  return Object.keys(r.it).reduce((s, c) => s + (+r.it[c].sc || 0), 0);
};
const lineN = (d) => Object.keys(((d || {}).CSTOCK || {}).key || {}).filter((k) => cases(d, k) > 0).length;
const total = (d) => Object.keys(((d || {}).CSTOCK || {}).key || {}).reduce((s, k) => s + cases(d, k), 0);

/* ทางเขียนแบบเดิมที่เป็นต้นเหตุ — ไม่มีสมุด ไม่มี merge */
async function writeOld(S, k, r) {
  const cur = await newestReal(S.list, S.fetch);
  const data = cur.data || seed();
  (data.CSTOCK.key || (data.CSTOCK.key = {}))[k] = r;
  await S.put("bd-data-" + S.now() + ".json", JSON.stringify(data));
  await S.roll();
}
/* รอบกวาดหนึ่งรอบ — ทำเหมือน api/heal.js เป๊ะ (สแกนอ่านล้วน → เขียนผ่านสมุดคีย์ละใบ) */
async function healRun(S, cap) {
  const cur = await newestReal(S.list, S.fetch);
  if (!cur || !cur.data) return { add: [], added: 0, skip: {}, cut: 0, kept: 0 };
  const backs = await healBackups(S.list, S.fetch, 0);
  const sc = healScan(cur.data, backs, cap);
  for (const e of sc.add) await jrnPut(S.put, { s: e.s, k: e.k, v: e.v, at: S.now(), by: "ระบบกู้อัตโนมัติ" });
  return Object.assign({ added: sc.add.length }, sc);
}

console.log("\n🛟 กู้ข้อมูลที่หายกลับมาเอง\n");

/* ===== ① เหตุการณ์จริง: ซุปตั้งเป้า 7 ธ.ค. 9 สาย 52 ลัง ด้วยทางเขียนแบบเดิม ===== */
{
  const LINES = [["CT11", 4], ["CT12", 4], ["CT13", 4], ["CT14", 4], ["CT15", 4],
                 ["CT16", 8], ["CT17", 8], ["CT19", 8], ["CT22", 8]];   /* รวม 52 ลัง */
  const S = store({ lag: 3 });
  await S.put("bd-data-" + S.now() + ".json", JSON.stringify(seed()));
  S.tick(10);
  for (const [ln, cs] of LINES) { await writeOld(S, "S1|2026-12-07|" + ln, rec(cs, S.now())); S.tick(1); }
  S.tick(10);

  const lost = await newestReal(S.list, S.fetch);
  console.log("① ทางเขียนแบบเดิม · list ตามช้า 3 จังหวะ");
  console.log("   ซุปตั้งเป้า 9 สาย 52 ลัง → เหลือ", lineN(lost.data), "สาย", total(lost.data), "ลัง");
  t("ของหายจริงก่อนกู้ (นี่คือบั๊กที่เจ้าของเจอ)", total(lost.data) < 52, total(lost.data) + " ลัง จาก 52");

  const sc = await healRun(S);
  S.tick(5);
  const back = await newestReal(S.list, S.fetch);
  console.log("   ระบบกู้เอง", sc.added, "รายการ → เหลือ", lineN(back.data), "สาย", total(back.data), "ลัง");
  t("กู้เองแล้วกลับมาครบ 9 สาย 52 ลัง",
    lineN(back.data) === 9 && total(back.data) === 52,
    lineN(back.data) + " สาย · " + total(back.data) + " ลัง");
  t("รายงานแยกตามชนิดงานให้เจ้าของอ่านได้", (sc.by || {})["เป้าที่ซุปตั้ง"] === sc.added,
    JSON.stringify(sc.by));

  /* กวาดรอบสองต้องไม่ทำอะไร — คีย์ที่กู้แล้วถือว่า "มีอยู่" เพราะ newestReal เล่นสมุดให้ */
  const sc2 = await healRun(S);
  t("กวาดรอบสองไม่กู้ซ้ำ (กวาดซ้ำซ้อนไม่เป็นไร)", sc2.added === 0, sc2.added + " รายการ");
}

/* ===== ② ของที่ใหม่กว่าต้องชนะของที่กู้มาเสมอ ===== */
{
  const S = store();
  const d0 = seed();
  d0.CSTOCK.key["S1|2026-12-07|CT11"] = rec(4, 1000);
  await S.put("bd-data-" + S.now() + ".json", JSON.stringify(d0));
  S.tick(5);
  /* คีย์หายจาก snapshot ล่าสุด แต่ยังอยู่ในสำรองชุดก่อน */
  const d1 = seed();
  await S.put("bd-data-" + S.now() + ".json", JSON.stringify(d1));
  S.tick(5);
  /* ก่อนกวาด ซุปบันทึกตัวเลขใหม่กว่า (ผ่านสมุด) */
  await jrnPut(S.put, { s: "CSTOCK.key", k: "S1|2026-12-07|CT11", v: rec(9, 9000), at: S.now(), by: "sup" });
  S.tick(5);
  const sc = await healRun(S);
  S.tick(5);
  const out = await newestReal(S.list, S.fetch);
  t("ของที่ใหม่กว่าชนะ — การกู้ไม่ลากตัวเลขเก่ากลับมาทับ",
    cases(out.data, "S1|2026-12-07|CT11") === 9, cases(out.data, "S1|2026-12-07|CT11") + " ลัง");
  t("คีย์ที่มีอยู่แล้วไม่ถูกเสนอให้กู้", sc.added === 0 && sc.kept >= 1,
    "added=" + sc.added + " kept=" + sc.kept);
}

/* ===== ③ ด่านความปลอดภัยทีละด่าน (healScan อ่านล้วน) ===== */
{
  const cur = seed();
  const old = seed();
  const K = "S1|2026-12-07|CT11";

  /* ห้ามทับของที่มีอยู่ — ทั้งแบบมีเนื้อหา และแบบยกเลิกไว้ */
  cur.CSTOCK.key[K] = rec(3, 5000);
  old.CSTOCK.key[K] = rec(9, 1000);
  t("ห้ามทับคีย์ที่ยังมีอยู่ (มีเนื้อหา)", healScan(cur, [old]).add.length === 0);
  cur.CSTOCK.key[K] = { it: {}, by: "sup", at: 5000 };          /* ยกเลิกไว้ */
  t("ห้ามปลุกเป้าที่ถูกยกเลิกไว้ (it:{})", healScan(cur, [old]).add.length === 0);
  delete cur.CSTOCK.key[K];
  t("คีย์ที่หายไปจริง ๆ ถูกเสนอให้กู้", healScan(cur, [old]).add.length === 1);

  /* ใบถูกลบ = ทิ้งงานทุกฝั่งของใบนั้น (api/save.js กวาดจริง ~บรรทัด 510) */
  cur.CSTOCK.sdel["S1"] = 6000;
  const sc = healScan(cur, [old]);
  t("ใบที่ถูกลบแล้วต้องไม่กลับมา (CSTOCK.sdel)", sc.add.length === 0 && sc.skip["ใบนี้ถูกลบแล้ว"] === 1,
    JSON.stringify(sc.skip));
  delete cur.CSTOCK.sdel["S1"];

  /* การยกเลิกที่ "ใหม่กว่า" ในสำรอง ต้องไม่ถูกย้อนด้วยของชุดเก่ากว่า */
  const mid = seed(); mid.CSTOCK.key[K] = { it: {}, by: "sup", at: 3000 };
  const sc2 = healScan(cur, [mid, old]);
  t("สำรองชุดใหม่สุดที่มีคีย์นี้เป็นผู้ตัดสิน (ยกเลิกใหม่กว่าชนะ)",
    sc2.add.length === 0 && sc2.skip["ถูกยกเลิกไว้"] === 1, JSON.stringify(sc2.skip));

  /* สองชุดมีเนื้อหาทั้งคู่ → ชุดที่ใหม่กว่าชนะ */
  const mid2 = seed(); mid2.CSTOCK.key[K] = rec(7, 3000);
  const sc3 = healScan(cur, [mid2, old]);
  t("สองชุดมีเนื้อหา — ชุดที่ใหม่กว่าชนะ", sc3.add.length === 1 && sc3.add[0].v.at === 3000,
    "at=" + sc3.add[0].v.at);

  /* tombstone ของหมวดอื่น */
  const c2 = seed(), o2 = seed();
  o2.PLAN.items["p1"] = { tx: "ประชุม", by: "manager", at: 1000 };
  t("งานในปฏิทินที่หายไปถูกกู้", healScan(c2, [o2]).add.length === 1);
  c2.PLAN.del["p1"] = 5000;
  t("งานในปฏิทินที่ถูกลบต้องไม่กลับมา (PLAN.del)", healScan(c2, [o2]).add.length === 0);

  const c3 = seed(), o3 = seed();
  o3.PLAN.done["p1|2026-12-07"] = { v: 1, by: "CT11", at: 1000 };
  t("การติ๊กงานที่หายไปถูกกู้", healScan(c3, [o3]).add.length === 1);
  c3.PLAN.del["p1"] = 5000;
  t("ติ๊กของงานที่ถูกลบต้องไม่กลับมา (del แบบดูส่วนหน้าคีย์)", healScan(c3, [o3]).add.length === 0);

  const c4 = seed(), o4 = seed();
  o4.CSTOCK.sub["S1|1034715426"] = { ok: 1, by: "CT11", at: 1000 };
  t("เลขออเดอร์ (ของเดิม) ที่หายไปถูกกู้", healScan(c4, [o4]).add.length === 1);
  c4.CSTOCK.subdel["S1|1034715426"] = 5000;
  t("เลขที่ถูกลบต้องไม่กลับมา (CSTOCK.subdel)", healScan(c4, [o4]).add.length === 0);

  const c5 = seed(), o5 = seed();
  o5.CSTOCK.lots["L1"] = { id: "L1", sl: "S1", cs: 10, at: 1000 };
  t("ลอตในใบตัดบิลที่หายไปถูกกู้", healScan(c5, [o5]).add.length === 1);
  c5.CSTOCK.del["L1"] = 5000;
  t("ลอตที่ถูกลบต้องไม่กลับมา (CSTOCK.del)", healScan(c5, [o5]).add.length === 0);
  delete c5.CSTOCK.del["L1"];
  c5.CSTOCK.sdel["S1"] = 5000;
  t("ลอตของใบที่ถูกลบต้องไม่กลับมา (sdel ผ่าน rec.sl)", healScan(c5, [o5]).add.length === 0);

  const c6 = seed(), o6 = seed();
  o6.PROMO.items["pm1"] = { nm: "บรีส", at: 1000 };
  o6.PROMO.res["pm1|CT11|209611"] = { tgt: 77, at: 1000 };
  t("โปรโมชั่นและผลงานรายสายที่หายไปถูกกู้", healScan(c6, [o6]).add.length === 2);
  c6.PROMO.del["pm1"] = 5000;
  t("โปรที่ถูกลบ — ทั้งใบและผลรายสายต้องไม่กลับมา", healScan(c6, [o6]).add.length === 0);

  const c7 = seed(), o7 = seed();
  o7.DTD.items["d1"] = { nm: "โอโม", up: 1000 };
  t("โปร DT Discount ที่หายไปถูกกู้", healScan(c7, [o7]).add.length === 1);
  c7.DTD.del["d1"] = 5000;
  t("โปร DT Discount ที่ถูกลบต้องไม่กลับมา", healScan(c7, [o7]).add.length === 0);

  /* PJP.done — ติ๊กออกเขียน v:0 ทับ ไม่ใช่ลบคีย์ */
  const c8 = seed(), o8 = seed();
  o8.PJP.done["2096110|2026-12-07"] = { v: 1, tx: "ของค้าง 3 ลัง", by: "CT11", at: 1000 };
  t("งานค้างที่ร้านที่หายไปถูกกู้", healScan(c8, [o8]).add.length === 1);
  o8.PJP.done["2096110|2026-12-07"] = { v: 0, by: "CT11", at: 1000 };
  t("งานค้างที่ลบไปแล้ว (v:0) ไม่ถูกกู้", healScan(c8, [o8]).add.length === 0);

  /* ไม่รู้ ≠ หาย — หมวดที่ไม่มีใน state ปัจจุบันเลย ห้ามเดา */
  const c9 = seed(), o9 = seed();
  delete c9.PLAN;
  o9.PLAN.items["p1"] = { tx: "ประชุม", at: 1000 };
  t("หมวดที่ไม่มีใน state ปัจจุบันเลย — ไม่เดาว่าหาย", healScan(c9, [o9]).add.length === 0);
}

/* ===== ④ สิ่งที่ห้ามกู้เด็ดขาด ===== */
{
  const paths = HEAL_MAPS.map((m) => m.s);
  t("REQUESTS ไม่อยู่ในรายการกู้ (เซลล์ล้างตะกร้า = ลบคีย์จริง ไม่มี tombstone)",
    !paths.some((p) => p.indexOf("REQUESTS") === 0), paths.filter((p) => p.indexOf("REQUESTS") === 0).join(","));
  const FILE_SECS = ["DATA", "STORE", "STOCKD", "ISL", "PSI", "KPI", "POSTATUS", "ORDERS",
                     "ANALYTICS", "STOREPROD", "STOREDAILY", "PSTORE", "MASTER", "EB2B", "DCI", "MINSTOCK"];
  const leak = paths.filter((p) => FILE_SECS.indexOf(p.split(".")[0]) >= 0);
  t("ส่วนที่มาจากไฟล์อัพโหลดไม่อยู่ในรายการกู้", leak.length === 0, leak.join(",") || "ไม่มี");
  t("PJP ที่อยู่ในรายการมีแค่ done ไม่ใช่ out/plan ที่มาจากไฟล์",
    paths.filter((p) => p.indexOf("PJP.") === 0).join(",") === "PJP.done");

  /* ของจริง: คีย์ที่หายในหมวดพวกนั้นต้องไม่ถูกกู้ */
  const cur = seed(), old = seed();
  old.REQUESTS.data["2026-12-07"] = { "209611": { items: { "65676239": { cs: 3, pc: 0 } }, at: 1000 } };
  old.KPI.data["2026-11-30"] = { "209611": { orders: 10 } };
  const sc = healScan(cur, [old]);
  t("คำขอของเซลล์ที่ล้างตะกร้าไปแล้วไม่ถูกปลุกกลับมา", sc.add.length === 0,
    sc.add.map((a) => a.s).join(","));
}

/* ===== ⑤ เพดานต่อรอบ · ไม่เงียบ · สแกนไม่แก้อะไร ===== */
{
  const cur = seed(), old = seed();
  for (let i = 0; i < 7; i++) old.CSTOCK.key["S1|2026-12-07|CT1" + i] = rec(4, 1000 + i);
  const before = [JSON.stringify(cur), JSON.stringify(old)];
  const sc = healScan(cur, [old], 3);
  t("มีเพดานต่อรอบ", sc.add.length === 3, sc.add.length + " รายการ");
  t("ส่วนที่เกินเพดานถูกนับและบอก (ไม่เงียบ)", sc.cut === 4, "cut=" + sc.cut);
  t("สแกนเป็นการอ่านล้วน — ทั้ง state ปัจจุบันและสำรองไม่ถูกแก้แม้ไบต์เดียว",
    before[0] === JSON.stringify(cur) && before[1] === JSON.stringify(old));
}

/* ===== ⑥ จังหวะการกวาด (ไม่ให้เปลืองค่าอ่าน และไม่ให้ค้างคูลดาวน์) ===== */
{
  const now = 1_700_000_000_000;
  t("ยังไม่เคยกวาด → กวาดเลย", healDue(null, now) === true);
  t("เพิ่งกวาดและไม่เจอของ → ยังไม่กวาดซ้ำ", healDue({ at: now - 1000, added: 0, cut: 0 }, now) === false);
  t("กวาดรอบก่อนนานแล้ว → กวาดใหม่", healDue({ at: now - HEAL_EVERY - 1, added: 0, cut: 0 }, now) === true);
  t("รอบก่อนเจอของ → กลับมาดูเร็วขึ้น (เผื่อมีอีก)",
    healDue({ at: now - HEAL_SOON - 1, added: 5 }, now) === true &&
    healDue({ at: now - 1000, added: 5 }, now) === false);
  t("รอบก่อนติดเพดาน → ก็กลับมาเร็วขึ้นเหมือนกัน",
    healDue({ at: now - HEAL_SOON - 1, added: 0, cut: 9 }, now) === true);
}

/* ===== ⑦ ใบบันทึกรอบกวาด: เก็บใบเดียว อ่านกลับได้ ===== */
{
  const S = store();
  t("ยังไม่มีใบบันทึก → อ่านได้เป็น null", (await healMark(S.list, S.fetch)) === null);
  await healMarkPut(S.put, { at: S.now(), added: 3, by: { "เป้าที่ซุปตั้ง": 3 } });
  S.tick(5);
  await healMarkPut(S.put, { at: S.now(), added: 0, by: {} });
  S.tick(5);
  const m = await healMark(S.list, S.fetch);
  t("อ่านใบล่าสุดได้ (ไม่ใช่ใบเก่า)", m && m.added === 0, JSON.stringify(m && m.added));
  await healMarkPrune(S.list, S.del, 1);
  t("เก็บใบบันทึกไว้ใบเดียว", S.count(HEAL_PREFIX) === 1, S.count(HEAL_PREFIX) + " ใบ");
}

/* ===== ⑧ สำรองที่อ่านไม่ได้/ว่างเปล่า ต้องถูกข้าม ไม่ทำให้ล้ม ===== */
{
  const S = store();
  await S.put("bd-data-1.json", "{ ไม่ใช่ JSON");
  await S.put("bd-data-2.json", JSON.stringify({ DATA: { monthly: {}, daily: {} } }));  /* ว่าง */
  await S.put("bd-data-3.json", JSON.stringify(seed()));
  S.tick(5);
  const b = await healBackups(S.list, S.fetch, 0);
  t("ข้ามสำรองที่อ่านไม่ได้และที่ว่างเปล่า", b.length === 1, b.length + " ชุดที่ใช้ได้");
  const S2 = store();
  t("ไม่มีสำรองเลย → คืนรายการเปล่า ไม่ล้ม", (await healBackups(S2.list, S2.fetch, 0)).length === 0);
}

/* ===== ⑨ api/heal.js ต้องเขียนผ่านสมุดเท่านั้น และต้องมีด่าน token ===== */
{
  const src = readFileSync(new URL("../api/heal.js", import.meta.url), "utf8");
  t("api/heal.js เขียนผ่าน jrnPut (สมุดบันทึก)", /jrnPut\s*\(/.test(src));
  t("api/heal.js ไม่เขียน snapshot ทับทั้งก้อน", !/put\s*\(\s*["'`]bd-data-/.test(src));
  t("api/heal.js ต้องล็อกอินก่อน", /verify\s*\(\s*bearer\s*\(\s*req\s*\)\s*\)/.test(src));
  t("api/heal.js อ่าน state ด้วย newestReal (เล่นสมุดแล้ว)", /newestReal\s*\(/.test(src));
  t("อ่านไม่ได้ = ไม่ประทับใบบันทึก (รอบหน้าลองใหม่ได้เลย)",
    src.indexOf("unreadable") > 0 && src.indexOf("unreadable") < src.indexOf("await healMarkPut("));
  t("บังคับกวาดได้เฉพาะผู้จัดการ", /claims\.role\s*===\s*["']manager["']/.test(src));

  const tpl = readFileSync(new URL("../dashboard_template.html", import.meta.url), "utf8");
  t("ไม่มีปุ่มกู้ข้อมูลบนหน้าจอแล้ว (ถอด spRstHtml ออกจากจุดเรียก)",
    !/\$\{spRstHtml\(/.test(tpl));
  t("ฟังก์ชันเดิมยังอยู่ครบ (ปิดหมวด ไม่ใช่ลบโค้ด)",
    /function spRstHtml\(/.test(tpl) && /async function spRstScan\(/.test(tpl) && /async function spRstGo\(/.test(tpl));
  t("หน้าเว็บเรียก /api/heal เองโดยไม่มีปุ่ม", /function bdHealGo\(/.test(tpl) && /\/api\/heal/.test(tpl));
  t("เรียกด้วย fetch ธรรมดา ไม่ใช่ bdPost (ห้ามเด้งกล่องรหัสผ่านตอนเปิดหน้า)",
    !/bdPost\(["']\/api\/heal/.test(tpl));
  const built = readFileSync(new URL("../public/index.html", import.meta.url), "utf8");
  /* ⚠️ อย่าเทส /bdHealGo\(\)/ เฉย ๆ — มันไปแมตช์ "function bdHealGo(){" ที่ประกาศตัวเอง
     แล้วเทสจะผ่านทั้งที่ไม่มีใครเรียก (เจอตอนถอดกฎออกแล้วเทสยังเขียว) */
  t("ไฟล์ที่เสิร์ฟจริงเรียก bdHealGo() ท้าย loadData", built.indexOf("try{bdHealGo();}catch") > 0);
  /* ในไฟล์ที่เสิร์ฟจริง spRstHtml ต้องเหลือแค่ "ที่ประกาศตัวมันเอง" ที่เดียว = ไม่มีใครเรียก */
  const nRst = (built.match(/spRstHtml\(/g) || []).length;
  t("ไฟล์ที่เสิร์ฟจริงไม่มีจุดเรียกกล่องกู้ข้อมูล", nRst === 1, "เจอ " + nRst + " แห่ง");
}

/* ===== ⑩ healHas: อะไรคือ "มีงานอยู่จริง" ===== */
{
  t("เรคอร์ดเปล่า = ไม่มีงาน", healHas({ it: {}, by: "sup", at: 1 }) === false);
  t("เรคอร์ดที่มีแต่ฟิลด์ประกอบ = ไม่มีงาน", healHas({ by: "sup", at: 1, n: 3, h: [] }) === false);
  t("del:1 = ยกเลิกไว้", healHas({ it: { a: { sc: 5 } }, del: 1, at: 1 }) === false);
  t("ok:0 = ยืนยันออก", healHas({ ok: 0, by: "a", at: 1 }) === false);
  t("มีจำนวน = มีงาน", healHas({ it: { a: { sc: 5 } }, at: 1 }) === true);
  t("มีเลขออเดอร์ = มีงาน", healHas({ it: {}, no: ["1034715426"], at: 1 }) === true);
  t("ไม่ใช่ออบเจกต์ = ไม่มีงาน", healHas(null) === false && healHas([1]) === false && healHas(5) === false);
}

console.log("\n" + (bad === 0 ? "ALL PASS" : "FAILED") + "  (" + ok + " ผ่าน · " + bad + " ไม่ผ่าน)\n");
process.exit(bad === 0 ? 0 : 1);
