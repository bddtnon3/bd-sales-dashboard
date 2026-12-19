import { cleanView } from "./ptnpub.js";
import { list } from "@vercel/blob";
import { FORPTN_PREFIX, newestUnder } from "../lib/snapshot.js";
import { CONTRACT, FEEDS, UNIT_QTY, bearerOf, tokenOk, nowBkk, stockField } from "./partner.js";

/* ============================================================================
 * 📦 feed `stock` **ของบีดี** — ประตูข้อมูลของคู่ค้า (GET เท่านั้น อ่านเท่านั้น)
 *
 * ⚠️ ชื่อเส้นต้องระบุฝั่งทุกครั้ง (กฎข้อ 16): นี่คือ **สต็อกในคลังของบีดี**
 *    ⛔ ไม่ใช่ `stock` ของ Choice ซึ่งเป็นสต็อกในร้านเขาจาก Zort
 * ชื่อช่องและผลวัดทั้งหมดอยู่ใน `tools/partner-choice/FIELDS-STOCK.md` — อ่านก่อนแก้
 *
 * ── ทำไมแยกไฟล์ออกจาก `api/partner.js` ─────────────────────────────────────
 * กฎข้อ ① ของ `api/partner.js` คือ **ไม่ import `lib/snapshot.js` และไม่ import
 * `@vercel/blob` เลย** และชุดทดสอบ **อ่านซอร์สไฟล์นั้นเพื่อยืนยัน**. ถ้าเอาการอ่าน blob
 * ไปใส่ในไฟล์นั้น กฎที่ตั้งใจกันไว้จะถูกปลดทิ้งไปทั้งข้อ ⇒ **แยกเป็นไฟล์เล็ก ๆ ไฟล์นี้**
 * ซึ่งเป็นไฟล์เดียวในเส้นทางคู่ค้าที่อ่าน blob ได้ และมันลิสต์ **`FORPTN_PREFIX` เส้นเดียว**
 * — แบบเดียวกับที่ `api/pricelist.js` ลิสต์ `PRICEHS_PREFIX` เส้นเดียว
 * ⇒ ⛔ **ยังไม่แตะ `bd-data-*` เลย แม้แค่อ่าน** · 🔑 **เอื้อมไม่ถึง ไม่ใช่การกรอง**
 *
 * ⚠️ **การตรวจ token/วิธี/เวอร์ชันสัญญา import มาจาก `api/partner.js` ทั้งหมด**
 *    ⛔ ห้ามเขียนซ้ำที่นี่ — สองประตูที่ตรวจ token ด้วยโค้ดคนละชุดจะเพี้ยนจากกันวันหนึ่ง
 *
 * ── กฎของไฟล์นี้ ────────────────────────────────────────────────────────────
 * ① **GET เท่านั้น** 405 ทุก method อื่น (รวม POST — กฎข้อ 19: ไม่มีเส้นไหนให้เขียน)
 * ② ⛔ **ไม่ส่ง header CORS** · `Cache-Control: no-store` (server-to-server เท่านั้น)
 * ③ **ไม่มี `PARTNER_TOKEN_IN` = 501** ไม่ปล่อยผ่าน (กฎ `CRON_SECRET`) · ผิดอย่างไรก็ **401
 *    เหมือนกันหมด** ไม่บอกใบ้
 * ④ **`FEEDS` เป็นสวิตช์เดียว** — ยังไม่เปิด ⇒ 503 พร้อมเหตุผล ⛔ ห้ามตอบ 200 พร้อม rows ว่าง
 *    เพราะลิสต์ว่างอ่านว่า "ไม่มีของ" ซึ่งคนละเรื่องกับ "ยังไม่เปิด"
 * ⑤ **อ่านก้อนไม่ได้ ⇒ 503** · **ยังไม่เคยเผยแพร่ ⇒ 503 พร้อมบอกว่าต้องทำอะไร**
 *    ⛔ ทั้งสองกรณีห้ามตอบ 200 พร้อมลิสต์ว่าง (กฎ ไม่รู้ ≠ ศูนย์)
 *    ⚠️ **ด่าน `cur.fail` กับ try/catch รอบนอกกันกันเอง** — ถอดอันใดอันหนึ่งออก เส้นนี้ยังตอบ
 *    503 เหมือนเดิม (ชุดทดสอบจึงยังผ่าน) แต่ **ถอดทั้งคู่แล้วอ่าน `d.rows` ของ undefined**
 *    ⇒ ห้ามถอดอันไหนโดยคิดว่า "อีกอันก็มีอยู่" (กับดักเดียวกับ `tokenOk` ที่เช็กความยาว
 *    คู่กับ try/catch) · §⑩ ของชุดทดสอบครอบ try ไว้ จึง **รายงาน** ไม่ใช่ตายกลางทาง
 * ⑥ ⛔ **ประกอบคำตอบทีละ field จาก allow-list** ไม่ spread ของที่เก็บไว้ — field ที่หลุดเข้า
 *    ก้อนวันหลังจะข้ามไปถึงคู่ค้าเองโดยไม่มีใครตั้งใจ (กฎของ `api/pricelist.js`)
 * ==========================================================================*/

/* ช่องที่ส่งออกได้ — ตรงกับตารางใน FIELDS-STOCK.md ข้อ 1 เป๊ะ ๆ
   ⚠️ เพิ่มช่องได้ ⛔ ห้ามลบหรือเปลี่ยนความหมายของช่องที่มีอยู่ (สัญญา /v1/) */
export const OUT = ["uni_code", "name", "pack_size", "in_warehouse",
  "available_pieces", "in_transit_pieces", "available_plus_transit_pieces",
  "qty_unknown_reason", "bd_can_restock", "bd_can_restock_reason", "as_of_order_round"];

/* ⚠️ อ่านผ่าน `stockField` เพราะ **ก้อนที่เผยแพร่ไว้ก่อน 12 ธ.ค. 69 ยังใช้ชื่อเก่า** —
   ถ้าอ่านตรง ๆ สามช่องนั้นจะเป็น `null` ทุกแถวเงียบ ๆ ซึ่งคู่ค้าอ่านว่า "บีดีไม่รู้อะไรเลย"
   ⛔ ลิสต์ชื่อเก่าอยู่ใน `api/partner.js` ที่เดียว ห้ามเขียนซ้ำที่นี่ (one rulebook) */
export function pickRow(r) {
  const o = {};
  for (const k of OUT) {
    const v = stockField(r, k);
    o[k] = v === undefined ? null : v;
  }
  return o;
}

/* ⚠️ `run` รับ listFn/fetchFn เข้ามา **เพื่อให้ชุดทดสอบขับได้ทุกกิ่ง** (แบบเดียวกับ
   `lib/heal.js`/`lib/snapshot.js` ที่เป็นฟังก์ชันบริสุทธิ์ฉีดของปลอมเข้าไปได้)
   ⛔ ห้ามเปลี่ยนให้ `run` ไปเรียก `list` ตรง ๆ — กิ่ง "ยังไม่เผยแพร่ / อ่านไม่ได้ / ก้อนว่าง"
   จะกลายเป็นโค้ดที่ไม่มีด่านไหนพิสูจน์ได้เลย ซึ่งคือกิ่งที่ห้ามพลาดที่สุดในไฟล์นี้ */
export default function handler(req, res) { return run(req, res, list, fetch); }

export async function run(req, res, listFn, fetchFn) {
  res.setHeader("Cache-Control", "no-store");
  if (req.method !== "GET") {
    res.setHeader("Allow", "GET");
    return res.status(405).json({ ok: false, error: "method_not_allowed",
      why: "เส้นของคู่ค้าเป็น GET เท่านั้น — ไม่มีเส้นไหนให้เขียนข้อมูลเข้ามา" });
  }

  const want = process.env.PARTNER_TOKEN_IN;
  if (!want) {
    return res.status(501).json({ ok: false, error: "not_configured",
      why: "ยังไม่ได้ตั้ง PARTNER_TOKEN_IN ในระบบของบีดี — เจ้าของต้องตั้งก่อน เส้นนี้จึงจะทำงาน",
      contract: CONTRACT });
  }
  if (!tokenOk(bearerOf(req), want))
    return res.status(401).json({ ok: false, error: "unauthorized" });

  /* ④ สวิตช์เดียวอยู่ที่ตาราง FEEDS ของ api/partner.js — เปิดเส้นนี้คือแก้ open ที่นั่นที่เดียว */
  const f = FEEDS.filter(x => x.r === "stock")[0];
  if (!f || !f.open) {
    return res.status(503).json({ ok: false, error: "feed_not_open", route: "stock",
      why: (f && f.needs) || "ยังไม่เปิดเส้นนี้", contract: CONTRACT, as_of: nowBkk() });
  }

  if (!process.env.BLOB_READ_WRITE_TOKEN) {
    return res.status(503).json({ ok: false, error: "store_unavailable", route: "stock",
      why: "ระบบของบีดียังอ่านที่เก็บข้อมูลไม่ได้ — ลองใหม่อีกครั้ง", contract: CONTRACT });
  }

  try {
    const cur = await newestUnder(FORPTN_PREFIX, listFn, fetchFn);
    /* ⑤ ยังไม่เคยเผยแพร่ — ไม่ใช่ "ไม่มีของ" */
    if (cur.first) {
      return res.status(503).json({ ok: false, error: "not_published_yet", route: "stock",
        why: "ฝั่งบีดียังไม่ได้เผยแพร่สต็อกรอบแรก — แอดมินต้องเปิดหน้าเว็บหนึ่งครั้งหลังอัพไฟล์สต็อก",
        contract: CONTRACT, as_of: nowBkk() });
    }
    if (cur.fail || !cur.data) {
      return res.status(503).json({ ok: false, error: "read_failed", route: "stock",
        why: "อ่านข้อมูลสต็อกที่เผยแพร่ไว้ไม่ได้ — ข้อมูลไม่ได้หาย ลองใหม่อีกครั้ง",
        contract: CONTRACT, as_of: nowBkk() });
    }

    const d = cur.data;
    const rows = Array.isArray(d.rows) ? d.rows.map(pickRow) : [];
    /* ก้อนที่อ่านได้แต่ไม่มีแถว = อ่านว่า "ไม่มีของ" ซึ่งไม่จริง ⇒ 503 เหมือนกัน */
    if (!rows.length) {
      return res.status(503).json({ ok: false, error: "published_empty", route: "stock",
        why: "ก้อนที่เผยแพร่ไว้ไม่มีแถว — ไม่ได้หมายความว่าสต็อกเป็นศูนย์ แจ้งฝั่งบีดี",
        contract: CONTRACT, as_of: nowBkk() });
    }

    return res.status(200).json({
      ok: true,
      as_of: nowBkk(),
      contract: CONTRACT,
      route: "stock",
      service: "bd-distribution",
      /* หน่วยอยู่ต่อแถว ไม่ใช่ต่อไฟล์ — ทุกแถวมี pack_size ของตัวเอง
         (เคสจริงของฝั่ง Choice: 160 ลัง ถูกอ่านเป็น 160 ชิ้น ⇒ ใบสั่งซื้อเกินจริง 13 เท่า) */
      /* ⚠️⚠️ `unit` เป็น **ข้อความค่าเดียว ⛔ ไม่ใช่ object** (แก้ 13 ธ.ค. 69) และมาจาก `UNIT_QTY`
         ที่ `api/partner.js` ที่เดียว — เหตุผลทั้งหมดอยู่ที่คอมเมนต์ของค่านั้น (กฎข้อ 30/54)
         ⛔ หน่วยไม่ซ้ำอยู่สองที่: `unit` คือคำตอบเดียวของ "หน่วยคืออะไร" ส่วน `unit_rules` มีแต่ *กฎ* */
      unit: UNIT_QTY,
      unit_rules: { primary: "available_pieces",
              note: "ทุกจำนวนเป็นชิ้น · ทุกแถวมี pack_size ของตัวเอง · pack_size null = บีดียังไม่รู้ ⛔ ไม่ใช่ 1",
              /* 🔑 ยืนยันกับฝั่ง Choice 12 ธ.ค. 69 — "ซื้อจากบีดีได้ตอนนี้ไหม" ตอบด้วยช่องนี้เสมอ
                 ⛔ ไม่ใช่ `bd_can_restock` ซึ่งเป็นคำถามของอีกฝั่ง (บีดีสั่งเติมได้ไหม) */
              buy_now_rule: "ซื้อจากบีดีได้ตอนนี้ไหม = available_pieces > 0 เท่านั้น ⛔ ไม่ใช่ bd_can_restock · ค่าติดลบมีจริง · null = ไม่รู้ขนาดบรรจุ ⛔ ไม่ใช่ 0",
              sum_rule: "available_plus_transit_pieces = available_pieces + in_transit_pieces เสมอ · null ข้างใดข้างหนึ่ง ⇒ null" },
      warehouse: "01-Sound",
      warehouse_note: "คลังขายเท่านั้น ⛔ ไม่รวมคลังของแถม (Free) และของเสีย (Damaged) ซึ่งขายไม่ได้",
      /* 🔑 สถานะที่ 5 ที่ฝั่ง Choice ถามถึง 12 ธ.ค. 69: "รหัสที่ไม่มีใน feed เลย" — ประกาศไว้ที่นี่
         ให้เครื่องอ่าน ไม่ใช่เขียนไว้แต่ในเอกสาร (บทเรียนรอบ 4) · ⛔ ไม่อ่านว่าของหมด และไม่ใช่
         การตกหล่น · ⚠️ ไม่ใช่คำพูดถาวร — รหัสกลับมาอยู่ใน feed รอบหน้าได้ถ้าใบสั่งซื้อลิสต์มันอีก */
      scope: "stock_rows_union_current_order_round",
      scope_note: "ขอบเขต = รหัสที่มีแถวในไฟล์สต็อกของบีดี ∪ รหัสในใบสั่งซื้อรอบนี้ · รหัสที่ไม่อยู่ใน feed = บีดีไม่ได้ถือของและสั่งเติมรอบนี้ไม่ได้ ⇒ ตอนนี้ไม่ได้ขายรหัสนั้น ⛔ ไม่ใช่ของหมด ⛔ ไม่ใช่ข้อมูลตกหล่น · feed นี้ไม่มีการแบ่งหน้า row_count คือทั้งหมด",
      /* complete_through มาคู่กับคำตอบของ feed นี้เอง ⛔ ไม่ใช่จาก meta (กฎข้อ 17)
         ⚠️⚠️ **เป็นข้อความวันที่หรือ `null` เท่านั้น ⛔ ไม่ใช่ object** (แก้ 12 ธ.ค. 69 ตามที่ฝั่ง
         Choice ทักมา และเขาถูก): ซองของทุก feed ทั้งสองฝั่งต้องมีรูปเดียว ไม่งั้นตัวอ่านของสองฝ่าย
         ตีความคนละแบบ · ที่เคยเป็น object เพราะรอบ 2 **เราเองขอให้ค่านี้มีได้หลายค่า** แต่กฎข้อ 17
         (รอบ 4) ตอบเรื่องนั้นไปแล้วด้วยวิธีที่ถูกกว่า: **map หลายค่าอยู่ใน `meta`** ซึ่งตอบคำถาม
         "บีดีมีข้อมูลถึงวันไหนต่อแหล่ง" ส่วนคำตอบของ feed ตอบ "feed นี้ครบถึงวันไหน" ⇒ ค่าเดียว
         🔑 ค่าเดียวนั้นคือ **วันของไฟล์สต็อก** เพราะมันเป็นวันที่ผูกกับ *จำนวน* ซึ่งเป็นเนื้อของ feed นี้
         ส่วนรอบใบสั่งซื้อผูกกับ `bd_can_restock` และมีช่องชื่อตรงตัวของตัวเองอยู่แล้ว
         ⇒ **ไม่มีข้อเท็จจริงไหนหายไป** มีแต่ชื่อที่ไม่กำกวมขึ้น */
      complete_through: d.stock_file_date || null,
      complete_through_note: "วันของไฟล์สต็อกที่ payload นี้สร้างจาก (ค่าเดียว เป็นข้อความวันที่หรือ null) · รอบใบสั่งซื้ออยู่ที่ order_round_date และในทุกแถวที่ as_of_order_round · ⚠️ สองวันคนละไฟล์กัน",
      /* รอบใบสั่งซื้อที่ตัดสิน bd_can_restock — ค่าเดียวกับ `as_of_order_round` ของทุกแถว
         (เก็บไว้ที่ระดับบนด้วยเพื่อให้อ่านได้โดยไม่ต้องแกะแถวแรก) */
      order_round_date: d.order_round || null,
      row_count: rows.length,
      published_at: d.up || null,
      /* 🕒 เวลาที่แอดมินอัพไฟล์สต็อกเข้าเว็บบีดี — ค่าเดียวกับ "อัปเดตล่าสุด" บนหน้าสต็อกของบีดี
         ⛔ คนละค่ากับ published_at (เวลาเผยแพร่ ซึ่งอาจช้ากว่า) · ก้อนรุ่นก่อน 16 ธ.ค. 69 = null */
      stock_uploaded_at: d.stock_uploaded_at || null,
      stock_source: d.stock_source || null,
      isl_loaded: d.isl_loaded === true,
      rows,
      /* 🖥 ชุดแสดงผลทุกคลังตามลำดับไฟล์ (เพิ่ม 16 ธ.ค. 69 — ช่องที่เพิ่มเข้ามา ไม่แตะ rows)
         ประกอบทีละ field อีกชั้นที่นี่ ⛔ ไม่ส่งของที่ก้อนเก็บมาเกินไป · ก้อนรุ่นเก่า = [] */
      display_rows: Array.isArray(d.display_rows) ? d.display_rows.map(cleanView).filter(Boolean) : [],
    });
  } catch (e) {
    return res.status(503).json({ ok: false, error: "read_failed", route: "stock",
      why: "อ่านข้อมูลสต็อกที่เผยแพร่ไว้ไม่ได้ — ข้อมูลไม่ได้หาย ลองใหม่อีกครั้ง",
      contract: CONTRACT, as_of: nowBkk() });
  }
}
