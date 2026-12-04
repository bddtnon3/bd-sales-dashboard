import { put, list, del } from "@vercel/blob";
import { verify, bearer } from "../lib/auth.js";
import { PREFIX, looksEmpty } from "../lib/snapshot.js";

/* ============================================================================
 * 🛟 กู้ข้อมูลจากสำรอง — ผู้จัดการเท่านั้น
 *
 * เจ้าของ 4 ธ.ค. 69: ซุปตั้งเป้าวันที่ 7 ธ.ค. ไว้ 9 สาย 52 ลัง แล้วเหลือ 6 สาย 27 ลัง
 *   *"ผมเห็นกับตาว่ามันขึ้น 52 ลังฝั่งซุปวันที่ 7 เอาข้อมูล 52 ลังเดิมกลับมาด้วย
 *     มันจะหายไปได้ยังไง"*
 * สาเหตุคือทุกปุ่มบันทึกย่อย "อ่านทั้งก้อน → แก้คีย์เดียว → เขียนทับทั้งก้อน" โดยไม่ merge
 * (ดู lib/snapshot.js หมวด JOURNAL) — การบันทึกที่อ่านข้อมูลไม่ทันอัปเดต จะลบงานที่
 * เพิ่งบันทึกไปก่อนหน้าทิ้ง
 *
 * ของที่หายยังอยู่ใน **สำรอง 8 ชุด** (`bd-data-*`) ที่ api/save.js หมุนเก็บไว้
 * ไฟล์นี้คือทางเข้าไปดูและดึงกลับ — และมีกฎเหล็กสามข้อ:
 *
 *   ① **อ่านอย่างเดียวจนกว่าจะสั่งกู้** · GET ไม่เขียนอะไรเลย
 *   ② **กู้ได้เฉพาะคีย์ที่ "หายไปจริง ๆ"** — คีย์ที่ยังมีอยู่ในปัจจุบัน ไม่ว่าจะมีเนื้อหาหรือ
 *      ถูกยกเลิกไว้ (`it:{}`) จะไม่ถูกแตะเลย เพื่อให้การกู้ "ปลุกของที่คนตั้งใจลบ" ไม่ได้
 *      และ "ทับตัวเลขที่ใหม่กว่า" ไม่ได้ · ทุกคีย์ที่ข้ามจะถูกนับและบอกเหตุผล
 *   ③ **เขียนผ่านสมุดบันทึก (journal) เหมือนทางเขียนอื่น** จึงโดนคนอื่นเขียนทับไม่ได้
 *
 * GET  ?sec=key&sid=…&d=…     → สำรองทุกชุดถือกี่สาย กี่ลัง ของใบ/วันนั้น
 * POST {act:"restore",sec,sid,d,i} → ดึงคีย์ที่หายจากสำรองชุดที่ i กลับเข้าปัจจุบัน
 * ==========================================================================*/

const S = (v, max) => String(v == null ? "" : v).replace(/[\u0000-\u001F\u007F]/g, " ").trim().slice(0, max);
const YMD = (v) => (/^\d{4}-\d{2}-\d{2}$/.test(String(v || "")) ? String(v) : "");
const SID = (v) => (/^[A-Za-z0-9_-]{1,40}$/.test(String(v || "")) ? String(v) : "");
const IDX = (v) => { const n = parseInt(String(v == null ? "" : v), 10); return isFinite(n) && n >= 0 && n < 40 ? n : -1; };

/* ส่วนที่กู้ได้ — ทั้งหมดเป็น "แมพคีย์เดียว" ที่ขึ้นต้นด้วย sid| จึงตัดเฉพาะใบเดียวได้
   ⚠️ เพิ่มส่วนใหม่ที่นี่เท่านั้น ห้ามเปิดให้กู้ทั้ง state — การกู้ทั้งก้อนคือการย้อนเวลา
      ซึ่งจะลบงานของคนอื่นที่ทำหลังจากนั้นทิ้ง (ซึ่งคือบั๊กเดียวกับที่กำลังแก้อยู่) */
const SECS = {
  key:  { sec: "CSTOCK", field: "key",  th: "เป้าที่ซุปตั้ง" },
  rep:  { sec: "CSTOCK", field: "rep",  th: "เลขออเดอร์ที่เซลล์คีย์" },
  gin:  { sec: "CSTOCK", field: "gin",  th: "ผลตรวจของแอดมิน" },
  ask:  { sec: "CSTOCK", field: "ask",  th: "คำสั่งให้คีย์ของแอดมิน" },
  whq:  { sec: "CSTOCK", field: "whq",  th: "คลังจัดจริงที่แอดมินยืนยัน" },
};

function mapOf(data, s) {
  const S1 = data && data[s.sec];
  const M = S1 && S1[s.field];
  return (M && typeof M === "object") ? M : {};
}
/* คีย์ของใบนี้ (และวันนี้ ถ้าระบุ) — รูปคีย์คือ sid|YYYY-MM-DD|… หรือ sid|… */
function pick(M, sid, d) {
  const out = {};
  for (const k of Object.keys(M)) {
    const p = String(k).split("|");
    if (p[0] !== sid) continue;
    if (d && p[1] !== d) continue;
    out[k] = M[k];
  }
  return out;
}
/* จำนวนลัง/ชิ้นของเรคอร์ดเป้า — ใช้โชว์ให้คนตัดสินใจว่าสำรองชุดไหนคือชุดที่ต้องการ */
function qtyOf(rec) {
  const it = rec && rec.it;
  let cs = 0, pc = 0, n = 0;
  if (it && typeof it === "object") {
    for (const c of Object.keys(it)) {
      const v = it[c] || {};
      cs += (+v.sc || 0) + (+v.fc || 0);
      pc += (+v.sp || 0) + (+v.fp || 0);
      n++;
    }
  }
  return { cs, pc, n };
}
function sumOf(M) {
  let cs = 0, pc = 0, live = 0;
  const lines = [];
  for (const k of Object.keys(M)) {
    const q = qtyOf(M[k]);
    const p = String(k).split("|");
    if (q.n) { live++; cs += q.cs; pc += q.pc; lines.push({ k, ln: p[2] || "", d: p[1] || "", cs: q.cs, pc: q.pc }); }
  }
  lines.sort((a, b) => String(a.d + a.ln).localeCompare(String(b.d + b.ln)));
  return { n: Object.keys(M).length, live, cs, pc, lines };
}

export default async function handler(req, res) {
  const claims = verify(bearer(req));
  if (!claims) return res.status(401).json({ error: "unauthorized" });
  if (claims.role !== "manager") return res.status(403).json({ error: "บัญชีนี้เปิดส่วนนี้ไม่ได้" });

  const q = req.method === "POST" ? (req.body && typeof req.body === "object" ? req.body : {}) : (req.query || {});
  const secK = S(q.sec || "key", 10);
  const S1 = SECS[secK];
  if (!S1) return res.status(400).json({ error: "ไม่รู้จักส่วนที่จะกู้" });
  const sid = SID(q.sid);
  if (!sid) return res.status(400).json({ error: "ไม่ได้ระบุใบออเดอร์" });
  const d = YMD(q.d);

  let blobs;
  try {
    const r = await list({ prefix: PREFIX });
    blobs = (r.blobs || []).slice().sort((a, b) => new Date(b.uploadedAt) - new Date(a.uploadedAt));
  } catch (e) {
    return res.status(503).json({ error: "อ่านรายการสำรองไม่ได้ — ลองใหม่อีกครั้ง" });
  }
  if (!blobs.length) return res.status(409).json({ error: "ยังไม่มีข้อมูลสำรองในระบบ" });

  const read = async (b) => {
    const r = await fetch(b.url, { cache: "no-store" });
    if (!r.ok) throw new Error("HTTP " + r.status);
    const data = await r.json();
    if (!data || !data.DATA || looksEmpty(data)) throw new Error("ว่างเปล่า");
    return data;
  };

  /* ---------- ดู: สำรองแต่ละชุดถืออะไรของใบนี้ ---------- */
  if (req.method !== "POST") {
    const out = [];
    for (let i = 0; i < blobs.length; i++) {
      const b = blobs[i];
      try {
        const data = await read(b);
        const sum = sumOf(pick(mapOf(data, S1), sid, d));
        out.push({ i, at: b.uploadedAt, size: b.size, ok: true,
          n: sum.n, live: sum.live, cs: sum.cs, pc: sum.pc, lines: sum.lines.slice(0, 40) });
      } catch (e) {
        out.push({ i, at: b.uploadedAt, size: b.size, ok: false, why: String((e && e.message) || e) });
      }
    }
    return res.status(200).json({ ok: true, sec: secK, th: S1.th, sid, d, backups: out });
  }

  /* ---------- กู้: เติมเฉพาะคีย์ที่หายไปจริง ๆ ---------- */
  if (S(q.act, 20) !== "restore") return res.status(400).json({ error: "คำสั่งไม่ถูกต้อง" });
  const i = IDX(q.i);
  if (i < 0 || i >= blobs.length) return res.status(400).json({ error: "ไม่ได้ระบุสำรองที่จะกู้" });

  let from, cur;
  try { from = await read(blobs[i]); } catch (e) { return res.status(409).json({ error: "สำรองชุดนี้อ่านไม่ได้" }); }
  /* ปัจจุบัน = สำรองชุดที่ 0 (ชุดล่าสุด) — อ่านชุดเดียวกับที่ทุกหน้าอ่านอยู่ */
  for (const b of blobs) { try { cur = await read(b); break; } catch { /* ถัดไป */ } }
  if (!cur) return res.status(503).json({ error: "อ่านข้อมูลปัจจุบันไม่ได้ ยังไม่ได้กู้อะไร — ลองใหม่" });

  const src = pick(mapOf(from, S1), sid, d);
  const now = mapOf(cur, S1);
  const add = [], skip = [];
  for (const k of Object.keys(src)) {
    const q0 = qtyOf(src[k]);
    if (!q0.n) continue;                                   /* เรคอร์ดเปล่าในสำรอง ไม่ต้องกู้ */
    if (Object.prototype.hasOwnProperty.call(now, k)) {
      const q1 = qtyOf(now[k]);
      skip.push({ k, why: q1.n ? "มีอยู่แล้ว" : "ถูกยกเลิกไว้", cs: q0.cs });
      continue;
    }
    add.push({ k, rec: src[k], cs: q0.cs, pc: q0.pc });
  }
  if (!add.length)
    return res.status(200).json({ ok: true, added: 0, skip, msg: "ไม่มีคีย์ที่หายไป — ของในสำรองชุดนี้มีอยู่ในปัจจุบันครบแล้ว" });

  /* 🛟 เขียนผ่านสมุดบันทึก: แต่ละคีย์เป็นไฟล์ของตัวเอง ใครเขียนพร้อมกันก็ทับกันไม่ได้
     (กฎเดียวกับทางเขียนอื่นทั้งหมด — ดู lib/snapshot.js หมวด JOURNAL) */
  const { jrnPut } = await import("../lib/snapshot.js");
  let done = 0;
  for (const a of add) {
    try { await jrnPut(put, { s: S1.sec + "." + S1.field, k: a.k, v: a.rec, at: Date.now(), by: S(claims.name, 60) }); done++; }
    catch (e) { /* ตัวที่เขียนไม่สำเร็จจะถูกรายงาน ไม่เงียบ */ }
  }
  return res.status(200).json({
    ok: true, added: done, want: add.length, skip,
    cs: add.slice(0, done).reduce((s, x) => s + x.cs, 0),
    lines: add.slice(0, done).map((x) => x.k),
  });
}
