import { put, list, del } from "@vercel/blob";
import { verify, bearer } from "../lib/auth.js";
import { FORPTN_PREFIX } from "../lib/snapshot.js";
/* ⚠️ ตารางชื่อช่องเดิม/ใหม่ของ feed `stock` อยู่ใน `api/partner.js` ที่เดียว (one rulebook) */
import { stockField } from "./partner.js";

/* ============================================================================
 * 📤 เผยแพร่ข้อมูลให้คู่ค้า (ขาออก) — ตอนนี้มีก้อนเดียว: feed `stock` ของบีดี
 *
 * เจ้าของสั่ง 12 ธ.ค. 69: *"เริ่มขั้น stock ของบีดีได้เลย"*
 * ชื่อช่องและผลวัดทั้งหมดอยู่ใน `tools/partner-choice/FIELDS-STOCK.md` — อ่านก่อนแก้
 *
 * ── ทำไมต้องมีไฟล์นี้ แทนที่จะให้เส้นคู่ค้าอ่านข้อมูลหลักเอง ──────────────────
 * กฎข้อ ① ของ `api/partner.js` คือ **เส้นที่คนนอกเรียกได้ห้ามแตะ `bd-data-*` แม้แค่อ่าน**
 * (`api/apply.js` เคยเกือบทำ seed เดือน ก.ค. ทับข้อมูลจริง) แต่สต็อกอยู่ในก้อนนั้น ⇒ ทำแบบ
 * **`api/pricelist.js`**: ก้อนข้อมูลที่คู่ค้าอ่านได้เป็น **blob แยกของตัวเอง** (`FORPTN_PREFIX`)
 * ⇒ **เอื้อมไม่ถึง ไม่ใช่การกรอง** — ถึงโค้ดเส้นคู่ค้าจะพลาด มันก็เห็นได้แค่สต็อก
 *
 * ── ทำไม payload มาจากเบราว์เซอร์ ไม่ใช่คำนวณในเซิร์ฟเวอร์ ─────────────────
 * จำนวน "ขายได้ตอนนี้" / "คงเหลือล่าสุด" / ขนาดบรรจุ / สั่งได้ไหมรอบนี้ คำนวณด้วย
 * `stkOf`/`stkBal`/`stkPs`/`poWhy` ซึ่งอยู่ในเทมเพลต — เขียนสูตรซ้ำฝั่งนี้ = **สองรูลบุ๊ก**
 * แล้ววันหนึ่งหน้าสต็อกกับ feed จะบอกเลขไม่ตรงกันเงียบ ๆ (กฎ *one rulebook, never two*)
 * ⇒ เบราว์เซอร์ของแอดมินสร้าง แล้วไฟล์นี้ **ประกอบ record ใหม่ทีละ field จาก allow-list**
 *   แบบเดียวกับ `api/promo.js`/`api/dtd.js` ⇒ ไคลเอนต์ที่ถูกแก้ไขส่งอะไรแปลกเข้ามาไม่ได้
 *
 * ── กฎของไฟล์นี้ ────────────────────────────────────────────────────────────
 * ① ⛔ **ไม่อ่านและไม่เขียน `bd-data-*`** — ไม่ import `newestReal`/`snapPut` เลย
 * ② **แอดมิน/ผู้จัดการเท่านั้น** (role `manager`) ตรวจจาก token ที่ verify แล้ว
 * ③ ⛔ **ประกอบทีละ field จาก allow-list** ห้าม spread ของที่ส่งมา — field ที่หลุดเข้ามา
 *    วันหนึ่งจะข้ามไปถึงคู่ค้าโดยไม่มีใครตั้งใจ
 * ④ **`null` ไม่ใช่ `0`** — ขนาดบรรจุไม่รู้ ⇒ จำนวนเป็น `null` + เหตุผล (วัดแล้ว 5.0% ของรหัส)
 *    ⛔ ห้ามแปลง `null` เป็น 0 ที่ชั้นไหนก็ตาม
 * ⑤ ⛔ **ห้าม clamp ยอดติดลบเป็น 0** — ไฟล์สต็อกเขียน `- 46/12` และเคยเจอจริง 24 แถว
 *    ติดลบคือสัญญาณว่าสต็อกคลาดเคลื่อน ต้องเห็น (กฎที่ฝั่ง Choice ขอมาเอง และใช้สองทิศ)
 * ⑥ **payload ว่างเปล่าถูกปฏิเสธ (409)** — เขียนทับของดีด้วยลิสต์ว่างคือการทำข้อมูลหาย
 *    (กฎเดียวกับ `api/save.js` ที่ปฏิเสธ save เปล่า)
 * ==========================================================================*/

export const KEEP = 4;                 /* สำเนาหมุนเวียน — ก้อนละ ~50 KB gzip เท่านั้น */
export const ROWMAX = 20000;           /* วัดจริง 2,141 แถว — เพดานกันไคลเอนต์เพี้ยน */
export const MIN_ROWS = 1;             /* ว่าง = ปฏิเสธ ไม่ใช่เขียนทับ */

/* ค่าที่ยอมรับใน bd_can_restock_reason — คำศัพท์มาจาก `poWhy` ของเทมเพลตเอง (one rulebook)
   ⚠️ ค่าที่ไม่รู้จัก **เก็บไว้แล้วนับ** ไม่ยัดเข้าค่าที่ใกล้เคียงที่สุด (กฎ `poClosedKind`) */
export const REASONS = ["out_of_stock_this_round", "not_open_this_round",
  "discontinued", "not_in_order_round", "no_order_round_uploaded"];
/* ⚠️ `not_in_order_round` (ใบสั่งซื้อรอบนี้ไม่ได้ลิสต์รหัสนี้) กับ `no_order_round_uploaded`
   (ยังไม่เคยอัพใบสั่งซื้อเลย) เป็นสองข้อเท็จจริงคนละเรื่อง ⛔ ห้ามยุบเป็นค่าเดียว —
   ข้อแรกคือใบมีอยู่แล้วไม่มีรหัสนี้ · ข้อสองคือยังไม่มีใบให้ตัดสิน (ไม่รู้ ≠ ไม่ใช่) */

const S = (v, n) => String(v == null ? "" : v).slice(0, n);
/* จำนวนชิ้น: null = ไม่รู้ · ตัวเลขติดลบผ่านได้ · ไม่ใช่ตัวเลข = ไม่รู้ (ไม่ใช่ 0) */
const N = v => {
  if (v == null || v === "") return null;
  const n = Number(v);
  return Number.isFinite(n) ? Math.round(n) : null;
};
const B3 = v => (v === true ? true : v === false ? false : null);   /* true/false/null สามสถานะ */

/* ประกอบหนึ่งแถวใหม่จาก allow-list — คืน null ถ้าไม่มีรหัสสินค้า (แถวนั้นไร้ความหมาย) */
export function cleanRow(src) {
  const r = src && typeof src === "object" ? src : {};
  const code = S(r.uni_code, 40).trim();
  if (!code) return null;
  const ps = N(r.pack_size);
  /* ⚠️ สามช่องนี้เปลี่ยนชื่อ 12 ธ.ค. 69 ⇒ อ่านผ่าน `stockField` ซึ่งรับชื่อเก่าด้วย
     **แท็บแอดมินที่เปิดค้างไว้ก่อน deploy ยังส่งชื่อเก่าขึ้นมา** และถ้าไม่รับ payload ทั้งก้อน
     จะกลายเป็น null ทุกแถวเงียบ ๆ (เคส "แท็บเก่าที่ไม่รู้จักช่องใหม่ ต้องไม่ลบของที่มีอยู่")
     ⛔ ห้ามเขียนลิสต์ชื่อเก่าซ้ำที่นี่ — ตารางอยู่ใน `api/partner.js` ที่เดียว */
  const reason = S(stockField(r, "bd_can_restock_reason"), 60).trim();
  const out = {
    uni_code: code,
    name: S(r.name, 120),
    pack_size: ps !== null && ps > 0 ? ps : null,
    in_warehouse: r.in_warehouse === true,
    available_pieces: N(r.available_pieces),
    in_transit_pieces: N(r.in_transit_pieces),
    available_plus_transit_pieces: N(stockField(r, "available_plus_transit_pieces")),
    qty_unknown_reason: S(r.qty_unknown_reason, 60).trim() || null,
    bd_can_restock: B3(stockField(r, "bd_can_restock")),
    bd_can_restock_reason: reason || null,
    as_of_order_round: S(r.as_of_order_round, 10).trim() || null,
  };
  /* ④ ขนาดบรรจุไม่รู้ ⇒ จำนวนต้องเป็น null พร้อมเหตุผล — บังคับที่ฝั่งเซิร์ฟเวอร์ด้วย
     เพื่อให้ไคลเอนต์เก่าหรือเพี้ยนส่ง 0 มาแทน null ไม่ได้ */
  if (out.pack_size === null) {
    out.available_pieces = null; out.in_transit_pieces = null;
    out.available_plus_transit_pieces = null;
    if (!out.qty_unknown_reason) out.qty_unknown_reason = "pack_size_unknown";
  }
  /* 🔢 **ต้องเท่ากับผลบวกเสมอ** (ข้อที่ฝั่ง Choice ขอให้ยืนยัน 12 ธ.ค. 69) — บังคับที่นี่ด้วย
     ไม่ใช่เชื่อไคลเอนต์: ชื่อช่องประกาศส่วนประกอบของตัวเองไว้แล้ว ถ้าค่าที่ส่งมาไม่ตรงผลบวก
     มันคือบั๊ก และ **คำตอบที่ถูกคือผลบวก** ⛔ ไม่ใช่ปล่อยค่าที่ขัดกับชื่อตัวเองออกไป
     ⚠️ ติดลบผ่านได้ (วัดแล้วสต็อกติดลบมีจริง) · null ข้างใดข้างหนึ่ง ⇒ null (ไม่รู้ ≠ ศูนย์) */
  if (out.available_pieces === null || out.in_transit_pieces === null)
    out.available_plus_transit_pieces = null;
  else out.available_plus_transit_pieces = out.available_pieces + out.in_transit_pieces;
  return out;
}

/* ⚠️ `run` รับ put/list/del เข้ามาเพื่อให้ชุดทดสอบขับได้ทุกกิ่ง รวมทั้งการหมุนสำเนา
   ⛔ ห้ามเปลี่ยนให้เรียกของจริงตรง ๆ — กิ่ง "ว่าง = ปฏิเสธ" และการหมุนเหลือ KEEP ใบ
   จะไม่มีด่านไหนพิสูจน์ได้ (แบบเดียวกับ `api/ptnstock.js`) */
export default function handler(req, res) { return run(req, res, { put, list, del }); }

export async function run(req, res, io) {
  if (req.method !== "POST") return res.status(405).json({ error: "method not allowed" });

  const claims = verify(bearer(req));
  if (!claims) return res.status(401).json({ error: "unauthorized" });
  /* ② แอดมิน/ผู้จัดการเท่านั้น — role `manager` ครอบ manager + admin1..4 (กฎ 🧑 ของโปรเจกต์)
        ⚠️ ไม่ใช้ bdOwner ที่นี่: การอัพไฟล์สต็อกเป็นงานประจำของแอดมิน ไม่ใช่งานของเจ้าของคนเดียว */
  if ((claims.role || "") !== "manager")
    return res.status(403).json({ error: "บัญชีนี้แก้ส่วนนี้ไม่ได้" });

  if (!process.env.BLOB_READ_WRITE_TOKEN)
    return res.status(500).json({ error: "ยังไม่ได้ตั้งค่าที่เก็บข้อมูล" });

  let body = req.body;
  if (typeof body === "string") { try { body = JSON.parse(body); } catch { body = null; } }
  if (!body || typeof body !== "object") return res.status(400).json({ error: "bad body" });

  const src = Array.isArray(body.rows) ? body.rows : null;
  if (!src) return res.status(400).json({ error: "ต้องมี rows เป็น array" });
  if (src.length > ROWMAX)
    return res.status(413).json({ error: "แถวเกิน " + ROWMAX + " — ตรวจตัวสร้าง payload" });

  const rows = [];
  for (const r of src) { const c = cleanRow(r); if (c) rows.push(c); }
  /* ⑥ ว่าง = ปฏิเสธ ห้ามเขียนทับของดี */
  if (rows.length < MIN_ROWS)
    return res.status(409).json({ error: "ไม่มีแถวที่อ่านได้ — ไม่เขียนทับข้อมูลเดิม" });

  const bad = rows.filter(r => r.bd_can_restock_reason && REASONS.indexOf(r.bd_can_restock_reason) < 0).length;

  const rec = {
    feed: "stock",
    rows,
    n: rows.length,
    /* วันของไฟล์สต็อกที่ payload นี้สร้างจาก — คู่ค้าอ่านเป็น complete_through.stock
       ⚠️ คนละวันกับ as_of_order_round ของแต่ละแถว (ไฟล์สองใบ) */
    stock_file_date: S(body.stock_file_date, 10).trim() || null,
    order_round: S(body.order_round, 10).trim() || null,
    unknown_reasons: bad,          /* นับค่าที่ยังไม่รู้จัก ไม่ทิ้งเงียบ ๆ */
    by: S(claims.name, 60),
    up: Date.now(),
  };

  try {
    const blob = await io.put(FORPTN_PREFIX + "stock-" + Date.now() + ".json",
      JSON.stringify(rec), { access: "public", contentType: "application/json", addRandomSuffix: true });
    try {
      const { blobs } = await io.list({ prefix: FORPTN_PREFIX });
      blobs.sort((a, b) => new Date(b.uploadedAt) - new Date(a.uploadedAt));
      for (const b of blobs.slice(KEEP)) await io.del(b.url);
    } catch { /* เก็บกวาดแบบ best-effort — ห้ามทำให้การเผยแพร่ล้มเพราะเรื่องนี้ */ }
    res.json({ ok: true, n: rows.length, unknown_reasons: bad, url: blob.url });
  } catch (e) {
    res.status(500).json({ error: String((e && e.message) || e) });
  }
}
