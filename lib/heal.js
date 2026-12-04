import { PREFIX, looksEmpty } from "./snapshot.js";

/* ============================================================================
 * 🛟 กู้ข้อมูลที่หายไปแล้ว — ระบบทำเอง ไม่มีปุ่ม
 *
 * เจ้าของ 4 ธ.ค. 69 หลังเห็นกล่อง "กู้ข้อมูลจากสำรอง" ที่ทำไว้ให้กดเอง:
 *   *"คุณดึงให้เองเลย ไม่ต้องทำปุ่ม เอาปุ่มออกไปคนยิ่งงงกันไปใหญ่"*
 *
 * สมุดบันทึก (lib/snapshot.js หมวด JOURNAL) กันของ "ที่จะหายต่อจากนี้" ได้แล้ว
 * ไฟล์นี้ทำอีกเรื่องหนึ่ง — ตามเก็บของที่ **หายไปก่อนหน้านั้น** กลับมา
 * ของพวกนั้นยังอยู่ใน `bd-data-*` สำรอง 8 ชุด ที่ api/save.js หมุนเก็บไว้
 *
 * ──────────────────────────────────────────────────────────────────────────
 * 🔑 กฎที่ทำให้ "กู้เอง" ปลอดภัยพอจะไม่ต้องถามใคร
 *
 * ทั้งโปรเจกต์นี้ **ไม่เคยลบคีย์เพื่อยกเลิกงาน** — การยกเลิกเขียนทับเป็นร่องรอยไว้เสมอ
 * (`del:1` · `it:{}` · `ok:0` · `v:0`) เพราะแท็บที่เปิดค้างจะ union คีย์ที่ลบกลับมาเอง
 * กฎนั้นทำให้ประโยคนี้เป็นจริง:
 *
 *     คีย์ที่ "มีอยู่ในสำรองชุดเก่า" แต่ "ไม่มีในปัจจุบัน" = หายไป ไม่ใช่ถูกลบ
 *
 * จึงกู้คืนได้โดยไม่ต้องให้คนตัดสิน — แต่ยังต้องมีด่านครบทุกด่าน:
 *  ① **ห้ามทับของที่มีอยู่** · คีย์ที่ยังอยู่ (มีเนื้อหา หรือถูกยกเลิกไว้) ไม่ถูกแตะเลย
 *  ② **ห้ามปลุกของที่ถูกลบจริง** · ข้ามทุกคีย์ที่มี tombstone คุมอยู่
 *     (`CSTOCK.sdel` ลบทั้งใบ · `CSTOCK.del` ลบลอต · `CSTOCK.subdel` · `PLAN/PROMO/DTD/LEADS.del`)
 *     ⚠️ api/save.js กวาด `key/gin/rep/whq/ask` ของใบที่มี `sdel` ออกจริง ๆ (บรรทัด ~510)
 *        ถ้าไม่มีด่านนี้ ใบที่ลบแล้วจะกลับมาทุกครั้งที่กู้
 *  ③ **ห้ามแพ้ให้ของที่ใหม่กว่า** · เขียนผ่านสมุด ซึ่งใช้กฎ `at` ใหม่กว่าชนะ และเรคอร์ดที่กู้
 *     ถือ `at` **เดิมของมัน** ⇒ ถ้ามีใครบันทึกทับไปแล้ว ของใหม่ชนะอัตโนมัติ
 *  ④ **ห้ามกู้เรคอร์ดเปล่า** · `{it:{}}` คือ "ยกเลิกไว้" การกู้มันไม่ได้คืนงานอะไร
 *  ⑤ **มีเพดานต่อรอบ** (`HEAL_MAX`) และรายงานว่าเหลือเท่าไร — ไม่เงียบ
 *  ⑥ **อ่านไม่ได้ = ไม่ทำอะไร** · สแกนเป็นการอ่านล้วน เขียนทีเดียวตอนท้ายผ่านสมุด
 *
 * ──────────────────────────────────────────────────────────────────────────
 * 🚫 ที่ **ไม่** อยู่ในรายการนี้ และห้ามเพิ่ม
 *
 * **`REQUESTS.data.<วันที่>`** — api/request.js **ลบคีย์จริง** เมื่อเซลล์ล้างตะกร้าตัวเอง
 * (ไม่มี tombstone เพราะคำขอเป็นของรายวัน) ⇒ กู้อัตโนมัติจะ "ปลุกคำขอที่เซลล์ยกเลิกแล้ว"
 * กลับมา แล้วศูนย์จะสั่งของที่เขาไม่ได้ขอ นั่นคือทำข้อมูลเพี้ยน ไม่ใช่กู้ข้อมูล
 *
 * **ส่วนที่มาจากไฟล์ที่อัพโหลด** (DATA · STORE · STOCKD · ISL · PSI · KPI · POSTATUS ·
 * ANALYTICS · STOREPROD · PSTORE · MASTER · ORDERS · PJP.out/plan …) — พวกนี้ไม่ได้เขียน
 * ผ่าน 7 เส้นทางที่เป็นต้นเหตุ, api/save.js merge ให้ทีละคีย์อยู่แล้ว, และบางส่วนมี
 * tombstone เป็นของตัวเอง (`KPI.del` · `PSTORE.del` · `MINSTOCK`) ที่กฎข้อ ② ข้างบน
 * อ่านไม่ครบ ⇒ อัพไฟล์ใหม่ที่ตัดรายการออกจะถูกกู้ย้อนกลับ ซึ่งผิด
 * ⇒ รายการนี้คือ **แมพคีย์ที่คนกรอกมือ** เท่านั้น
 * ==========================================================================*/

export const HEAL_PREFIX = "bd-heal-";      /* ใบบันทึกว่ากวาดครั้งล่าสุดเมื่อไร */
export const HEAL_EVERY = 6 * 3600 * 1000;  /* ปกติกวาดถี่สุดทุก 6 ชม. */
export const HEAL_SOON = 20 * 60 * 1000;    /* ถ้ารอบก่อนเจอของ กลับมาดูอีกใน 20 นาที */
export const HEAL_BACKUPS = 8;              /* สำรองมี 8 ชุด (api/save.js KEEP) */
export const HEAL_MAX = 400;                /* กู้ได้สูงสุดต่อรอบ */

/* แมพคีย์ที่คนกรอกมือ — ทั้งหมดคือที่ 7 เส้นทางบันทึกย่อยเขียน
 *   tomb: ร่องรอยการลบที่ต้องเช็กก่อนกู้ (ดูกฎข้อ ② ข้างบน)
 *     slip   คีย์เป็น "sid|…"  → CSTOCK.sdel[sid]
 *     slipid คีย์เป็น sid เอง   → CSTOCK.sdel[key]
 *     sub    CSTOCK.subdel[key] หรือ sdel ของใบ
 *     lot    CSTOCK.del[key] หรือ sdel ของใบที่ลอตนั้นสังกัด (rec.sl)
 *     del    <หมวด>.del[key]
 *     delpfx <หมวด>.del[ส่วนหน้าก่อน "|"]
 *     none   ไม่มีการลบคีย์ในเส้นทางนี้เลย (ยกเลิกเขียน v:0 ทับ) */
export const HEAL_MAPS = [
  { s: "CSTOCK.key",   th: "เป้าที่ซุปตั้ง",              tomb: "slip" },
  { s: "CSTOCK.rep",   th: "เลขออเดอร์ที่เซลล์คีย์",        tomb: "slip" },
  { s: "CSTOCK.gin",   th: "ผลตรวจของแอดมิน",             tomb: "slip" },
  { s: "CSTOCK.whq",   th: "คลังจัดจริงที่แอดมินยืนยัน",    tomb: "slip" },
  { s: "CSTOCK.ask",   th: "คำสั่งให้คีย์ของแอดมิน",        tomb: "slip" },
  { s: "CSTOCK.sub",   th: "เลขออเดอร์ (ของเดิม)",         tomb: "sub" },
  { s: "CSTOCK.lots",  th: "รายการในใบตัดบิล",             tomb: "lot" },
  { s: "CSTOCK.slips", th: "ใบตัดบิล",                    tomb: "slipid" },
  { s: "CSTOCK.ex",    th: "ไฟล์ร้านที่แนบกับใบ",          tomb: "slipid" },
  { s: "PLAN.items",   th: "งานในปฏิทิน",                 tomb: "del" },
  { s: "PLAN.done",    th: "การติ๊กงานในปฏิทิน",           tomb: "delpfx" },
  { s: "PROMO.items",  th: "โปรโมชั่น",                   tomb: "del" },
  { s: "PROMO.res",    th: "ผลงานรายสายของโปรโมชั่น",      tomb: "delpfx" },
  { s: "DTD.items",    th: "โปร DT Discount",             tomb: "del" },
  { s: "PJP.done",     th: "งานค้างที่ร้าน",               tomb: "none" },
  { s: "LEADS.meta",   th: "ร้านใหม่ (ฝั่งผู้จัดการ)",      tomb: "del" },
  { s: "LEADS.sales",  th: "ร้านใหม่ (ฝั่งเซลล์)",          tomb: "del" },
];

/* เดินเส้นทางแบบอ่านล้วน — **ห้ามสร้างคีย์ใหม่** (ต่างจาก jrnApply ที่สร้างได้)
   เพราะการสแกนต้องไม่เปลี่ยน state ที่ส่งกลับไปให้หน้าเว็บแม้แต่คีย์เปล่า */
function mapAt(o, path) {
  for (const seg of String(path).split(".")) {
    if (!o || typeof o !== "object") return null;
    o = o[seg];
  }
  return (o && typeof o === "object" && !Array.isArray(o)) ? o : null;
}

/* เรคอร์ดนี้มี "งานที่คนกรอก" อยู่จริงไหม (กฎข้อ ④)
   ฟิลด์ประกอบ (ใคร/เมื่อไร/โควตา/ประวัติ) ไม่ถือเป็นเนื้องาน — เรคอร์ดที่เหลือแค่พวกนี้
   คือร่องรอยการยกเลิก กู้กลับมาก็ไม่ได้คืนอะไร */
const META = { at: 1, by: 1, byName: 1, up: 1, n: 1, h: 1, del: 1, cat: 1, sl: 1, ln: 1 };
export function healHas(rec) {
  if (!rec || typeof rec !== "object" || Array.isArray(rec)) return false;
  if (rec.del) return false;                     /* ยกเลิกไว้ */
  if (rec.v === 0 || rec.ok === 0) return false;  /* ติ๊กออก / ยืนยันออก */
  for (const k of Object.keys(rec)) {
    if (META[k]) continue;
    const v = rec[k];
    if (v == null || v === "" || v === false || v === 0) continue;
    if (Array.isArray(v)) { if (v.length) return true; continue; }
    if (typeof v === "object") { if (Object.keys(v).length) return true; continue; }
    return true;
  }
  return false;
}

/* มีร่องรอยการลบคุมคีย์นี้อยู่ไหม (กฎข้อ ②) — คืนเหตุผลเป็นข้อความถ้ามี */
export function healTomb(cur, m, k, rec) {
  const SEC = mapAt(cur, String(m.s).split(".")[0]) || {};
  const sd = (SEC.sdel && typeof SEC.sdel === "object") ? SEC.sdel : {};
  const dl = (SEC.del && typeof SEC.del === "object") ? SEC.del : {};
  const sb = (SEC.subdel && typeof SEC.subdel === "object") ? SEC.subdel : {};
  const head = String(k).split("|")[0];
  switch (m.tomb) {
    case "slip":   return sd[head] ? "ใบนี้ถูกลบแล้ว" : "";
    case "slipid": return sd[k] ? "ใบนี้ถูกลบแล้ว" : "";
    case "sub":    return sb[k] ? "เลขนี้ถูกลบแล้ว" : (sd[head] ? "ใบนี้ถูกลบแล้ว" : "");
    case "lot":    return dl[k] ? "รายการนี้ถูกลบแล้ว"
      : ((rec && rec.sl && sd[rec.sl]) ? "ใบนี้ถูกลบแล้ว" : "");
    case "del":    return dl[k] ? "ถูกลบแล้ว" : "";
    case "delpfx": return dl[head] ? "ถูกลบแล้ว" : "";
    default:       return "";
  }
}

/* ----------------------------------------------------------------------------
 * สแกน — อ่านล้วน ไม่แก้อะไรทั้ง cur และ backups
 *   cur      = state ปัจจุบัน (ผ่าน newestReal แล้ว จึงรวมสมุดบันทึกด้วย)
 *   backups  = สำรองที่อ่านได้ เรียง **ใหม่→เก่า** (ชุดที่ใหม่กว่าชนะ)
 * คืน { add:[{s,k,v,th}], by:{ชื่อไทย:จำนวน}, skip:{เหตุผล:จำนวน}, cut, kept }
 * -------------------------------------------------------------------------- */
export function healScan(cur, backups, max) {
  const cap = (max == null) ? HEAL_MAX : max;
  const add = [], by = {}, skip = {};
  let kept = 0, cut = 0;
  for (const m of HEAL_MAPS) {
    /* หมวดนี้ไม่มีใน state ปัจจุบันเลย = ไม่รู้ ≠ หาย — อย่าเดา */
    if (!mapAt(cur, String(m.s).split(".")[0])) continue;
    const now = mapAt(cur, m.s) || {};
    const seen = {};
    for (const b of backups || []) {
      const old = mapAt(b, m.s);
      if (!old) continue;
      for (const k of Object.keys(old)) {
        if (seen[k]) continue;                                  /* ชุดที่ใหม่กว่าตัดสินไปแล้ว */
        if (Object.prototype.hasOwnProperty.call(now, k)) { seen[k] = 1; kept++; continue; }
        const rec = old[k];
        seen[k] = 1;                 /* สำรองชุดที่ใหม่สุดที่ "มีคีย์นี้" เป็นผู้ตัดสิน */
        /* เปล่า = ถูกยกเลิกไว้ตอนนั้น · ห้ามข้ามไปหยิบของชุดเก่ากว่า ไม่งั้นการยกเลิก
           ที่ใหม่กว่าจะถูกย้อน แล้วเป้าที่คนสั่งยกเลิกไปแล้วจะกลับมา (กฎข้อ ④) */
        if (!healHas(rec)) { skip["ถูกยกเลิกไว้"] = (skip["ถูกยกเลิกไว้"] || 0) + 1; continue; }
        const why = healTomb(cur, m, k, rec);
        if (why) { skip[why] = (skip[why] || 0) + 1; continue; }
        if (add.length >= cap) { cut++; continue; }
        add.push({ s: m.s, k, v: rec, th: m.th });
        by[m.th] = (by[m.th] || 0) + 1;
      }
    }
  }
  return { add, by, skip, cut, kept };
}

/* ----------------------------------------------------------------------------
 * ใบบันทึกรอบกวาด — เก็บไว้ใบเดียว เพื่อให้ยี่สิบแท็บที่เปิดพร้อมกันกวาดครั้งเดียว
 * (อ่านใบนี้ = list หนึ่งครั้ง + ไฟล์เล็กหนึ่งใบ ถูกกว่าการอ่านสำรอง 8 ชุดมาก)
 * -------------------------------------------------------------------------- */
export async function healMark(listFn, fetchFn) {
  let blobs;
  try { const r = await listFn({ prefix: HEAL_PREFIX }); blobs = (r && r.blobs) || []; }
  catch { return null; }
  if (!blobs.length) return null;
  blobs.sort((a, b) => new Date(b.uploadedAt) - new Date(a.uploadedAt));
  try {
    const r = await fetchFn(blobs[0].url, { cache: "no-store" });
    if (!r.ok) return null;
    const j = await r.json();
    return (j && typeof j === "object") ? j : null;
  } catch { return null; }
}

/* ถึงเวลากวาดรอบใหม่หรือยัง — รอบก่อนเจอของ ⇒ กลับมาดูเร็วขึ้น (อาจมีอีก) */
export function healDue(mark, now) {
  if (!mark || !(+mark.at > 0)) return true;                 /* ยังไม่เคยกวาด */
  const wait = (+mark.added > 0 || +mark.cut > 0) ? HEAL_SOON : HEAL_EVERY;
  return ((now || Date.now()) - +mark.at) >= wait;
}

export async function healMarkPut(putFn, rec) {
  const at = (rec && +rec.at) || Date.now();
  const body = JSON.stringify(Object.assign({}, rec, { at }));
  return putFn(HEAL_PREFIX + at + ".json", body, {
    access: "public", contentType: "application/json", addRandomSuffix: true,
  });
}

/* เก็บใบบันทึกไว้ใบล่าสุดใบเดียว — best-effort เหมือน jrnPrune */
export async function healMarkPrune(listFn, delFn, keep) {
  let blobs;
  try { const r = await listFn({ prefix: HEAL_PREFIX }); blobs = (r && r.blobs) || []; }
  catch { return 0; }
  blobs.sort((a, b) => new Date(b.uploadedAt) - new Date(a.uploadedAt));
  let n = 0;
  for (const b of blobs.slice(Math.max(1, keep || 1))) {
    try { await delFn(b.url); n++; } catch { /* ไว้คราวหน้า */ }
  }
  return n;
}

/* อ่านสำรองที่อ่านได้และไม่ว่าง เรียงใหม่→เก่า (กฎข้อ ⑥: อ่านล้วน) */
export async function healBackups(listFn, fetchFn, keep) {
  let blobs;
  try { const r = await listFn({ prefix: PREFIX }); blobs = (r && r.blobs) || []; }
  catch { return []; }
  blobs.sort((a, b) => new Date(b.uploadedAt) - new Date(a.uploadedAt));
  const out = [];
  for (const b of blobs.slice(0, keep || HEAL_BACKUPS)) {
    try {
      const r = await fetchFn(b.url, { cache: "no-store" });
      if (!r.ok) continue;
      const d = await r.json();
      if (d && d.DATA && !looksEmpty(d)) out.push(d);
    } catch { /* อ่านไม่ได้ = ข้าม */ }
  }
  return out;
}
