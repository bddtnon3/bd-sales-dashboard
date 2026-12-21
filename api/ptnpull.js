import { put, list, del } from "@vercel/blob";
import { verify, bearer } from "../lib/auth.js";
import { PTN_PREFIX, PTNMK_PREFIX, newestUnder } from "../lib/snapshot.js";
import { CONTRACT, nowBkk, YEAR_MIN, YEAR_MAX } from "./partner.js";
/* 🔑 เนื้อของ feed `sales` **ของบีดี** มีเจ้าของไฟล์เดียว — ดูคอมเมนต์ที่ `act === "sellin"` */
import { salesBody, dateOk, daysBetween, MAXDAYS } from "./ptnsal.js";

/* ============================================================================
 * 🤝 **ตัวดึงขาเข้า — บีดีไปดึง feed ของ Choice มาเก็บไว้เป็นกระจก**
 *
 * เจ้าของสั่ง 15 ธ.ค. 69: **"เริ่มเขียนตัวดึงเลย"**
 * แผนทั้งหมดอยู่ใน `tools/partner-choice/PLAN.md` (สถาปัตยกรรม · กฎข้อ 10–11 · 14 · 16–20 ·
 * 22–28 · 33–34 · 42–45 · 51–52 · 54) — **อ่านก่อนแก้ไฟล์นี้** ทุกข้อด้านล่างมาจากที่นั่น
 *
 * ── ทำไมเป็นไฟล์ของตัวเอง ──────────────────────────────────────────────────
 * กฎข้อ ① ของ `api/partner.js` คือ **ห้าม import `@vercel/blob` หรือ `lib/snapshot.js` เลย**
 * และชุดทดสอบ **อ่านซอร์สไฟล์นั้นเพื่อยืนยัน** ⇒ การอ่าน/เขียน blob ต้องอยู่ไฟล์อื่นเสมอ
 * (แบบเดียวกับ `api/ptnstock.js` / `api/ptnsal.js` / `api/ptnpromo.js`)
 * ⚠️ แต่ไฟล์นี้ **ไม่ใช่ประตูของคู่ค้า** — มันเป็นเส้นของ *เรา* ที่ยิง *ออก* ไปหาเขา
 *   ⇒ ด่านที่ต่างกันคนละชุด: ผู้เรียกคือ **บัญชีบีดีที่ล็อกอินอยู่** ไม่ใช่ `PARTNER_TOKEN_IN`
 *
 * ── ทิศทาง และชื่อ env ที่ห้ามสลับ (กฎข้อ 65) ───────────────────────────────
 *   `IN`  = รหัสที่ **ตัวเองยอมรับ** (ขาเข้า — `api/partner.js` ใช้)
 *   `OUT` = รหัสที่ **ตัวเองส่งออก** (ขาออก — ไฟล์นี้ใช้) ⇒ ค่าของ `PARTNER_TOKEN_OUT` ฝั่งบีดี
 *   ต้องเท่ากับ `PARTNER_TOKEN_IN` ฝั่ง Choice · สลับเมื่อไหร่ **ได้ 401 ทุกคำขอทั้งที่ตั้งค่าครบ**
 * 🔒 ค่า token และ base URL ของคู่ค้าอยู่ใน env เท่านั้น (repo นี้เป็นสาธารณะ)
 *   ⛔ **ห้ามใส่ลง response, log หรือข้อความใด ๆ** — คำตอบของเส้นนี้คืน *เส้นทาง* อย่างเดียว
 *
 * ── สิบเอ็ดกฎที่ไฟล์นี้ต้องบังคับตั้งแต่บรรทัดแรก ────────────────────────────
 * ① **GET เท่านั้น** 405 ทุก method อื่น · ผู้เรียกต้องล็อกอินบีดี (`verify`) —
 *    หน้าเว็บเรียกเองหลังวาดจอเสร็จแบบ `bdHealGo` ⇒ ใครเปิดเว็บก่อนก็ดึงให้ทุกคน
 *    (เหตุผลเดียวกับ `api/heal.js`: `/api/data` ส่ง state ทั้งก้อนให้ทุกคนที่ล็อกอินอยู่แล้ว)
 * ② **ไม่มี env = 501 `not_configured` ไม่ปล่อยผ่าน** (กฎ `CRON_SECRET`) และ **บอกชื่อตัวแปร
 *    ที่ขาด ⛔ ไม่บอกค่า**
 * ③ **token ไปใน header `Authorization: Bearer` เท่านั้น ⛔ ห้าม `?token=`** — URL ค้างใน log
 *    (ข้อนี้ฝั่ง Choice บังคับกับเส้นของเขาเหมือนกัน และเป็นเหตุผลเดียวกับกฎข้อ 19)
 * ④ **อ่าน `meta` ของเขาก่อนเสมอ แล้ว ⛔ ไม่เรียกเส้นที่ไม่ได้ `open`** (กฎข้อ 18) —
 *    เส้นที่เขายังไม่สร้างตอบ **404** และนั่น ⛔ **ไม่ใช่ "ระบบพัง"**
 * ⑤ **ดึงจริงถี่สุดทุก `PULL_EVERY` (10 นาที)** ด้วยใบบันทึกใบเดียว (กฎข้อ 10) — เพดานของเขาคือ
 *    60 ครั้ง/ชม. **ต่อ 1 เส้น** และ `stock` ขอไม่ถี่กว่า 1 ครั้ง/10 นาที ⇒ ⚠️ **ตัวนับนั้นอยู่ใน
 *    หน่วยความจำของแต่ละ instance ของเขา ⛔ ห้ามถือเป็นโควตา** รอบของเราตั้งจากกฎ 10 นาที
 * ⑥ **เจอ 429 ⇒ เคารพ `Retry-After` ของเส้นนั้น** ⛔ ไม่ลองซ้ำถี่ ๆ
 * ⑦ **รหัสสถานะของเขาแยกกันคนละเรื่อง ห้ามยุบ** (กฎข้อ 18 · 65): `401` = token ไม่ตรง (เช็ก
 *    `IN`/`OUT` สลับก่อนอย่างอื่น) · `404` = เขายังไม่ได้สร้างเส้นนั้น · `503` = **เขา**ยังไม่ได้
 *    ตั้ง env ของเขา หรือ token สั้นกว่า 20 ตัวอักษร ⇒ ⛔ "อย่าไปไล่หารหัสที่ถูกต้อง เพราะยังไม่มี
 *    ให้หา" (คำของเขาเอง) · ⚠️ **503 ของเรากับของเขาคนละความหมาย** — ของเราคือ "เส้นยังไม่เปิด"
 *    หรือ "ยังไม่มีข้อมูลเผยแพร่" ส่วน env ไม่ตั้งฝั่งเราคือ **501**
 * ⑧ ⛔⛔ **ห้ามคำนวณค่าใด ๆ ให้เขา** — เก็บสิ่งที่ feed ส่งมาตามตัวอักษร: ⛔ ไม่แปลง
 *    `qty_cases` จาก `pack_size` (มันเป็น **ตัวหาร** กฎข้อ 24) · ⛔ ไม่เอา `buy_qty` ดิบมาแทน
 *    `buy_pieces` ที่เป็น `null` (เคสจริงของเขา: 160 **ลัง** ถูกอ่านเป็น 160 **ชิ้น** ⇒ ใบสั่งซื้อ
 *    เกินจริง 13 เท่า) · ⛔ **ไม่ clamp ค่าติดลบเป็น 0** (กฎข้อ 11 — เขาขอมาเอง) ·
 *    ⛔ ไม่เติมค่าเริ่มต้นให้ช่องที่เป็น `null` (`null` = "ไม่รู้" เสมอ)
 *    🔑 **ด่านนี้พิสูจน์ด้วยพฤติกรรม ไม่ใช่ด้วยความตั้งใจ**: §④ ของชุดทดสอบเทียบ `rows` ที่เก็บไว้
 *    กับที่ feed ส่งมา **ตัวอักษรต่อตัวอักษร**
 * ⑨ 🔒 **ไม่รับข้อมูลส่วนบุคคลของลูกค้าปลายทางของ Choice** (ข้อตกลงข้ามฝั่งตั้งแต่รอบแรก:
 *    รับเฉพาะยอดรวมต่อวันต่อรหัสสินค้า) ⇒ `scrub()` **ตัดช่องชื่อ/เบอร์/ที่อยู่/อีเมลทิ้งทุกชั้น
 *    แล้วรายงานว่าตัดอะไรไป** ⛔ ไม่ตัดเงียบ ⚠️ สำคัญกว่าที่เห็น: **ทุก blob ของโปรเจกต์นี้เป็น
 *    `access:"public"`** ⇒ ของที่เก็บลง cache ก็อยู่ที่ URL สาธารณะ (เดาไม่ได้ แต่สาธารณะ)
 *    ⇒ ของส่วนบุคคลต้องไม่ถูก **เก็บ** ตั้งแต่แรก ไม่ใช่แค่ไม่ **แสดง**
 * ⑩ **เขียน cache เฉพาะเมื่อได้ 200 + ซองถูก** — 404/429/503/เน็ตล่ม **ห้ามทับของดีที่มีอยู่**
 *    (กฎเดียวกับ `newestReal` ที่ตอบ 503 แล้วไม่เขียนอะไรเลย: อ่านไม่ได้ ≠ ของหาย)
 * ⑪ ⛔⛔ **ไม่แตะ `bd-data-*` เลย แม้แค่อ่าน** และ **ไม่เข้า `mergeState`** (กฎข้อ 1 ของ `PLAN.md`)
 *    — cache อยู่ใต้ `PTN_PREFIX` ของตัวเอง เขียนทับทั้งก้อน ไม่ merge รายคีย์ (กฎข้อ 2)
 *
 * ⚠️ **ชื่อเส้นมีทั้งสองฝั่ง คนละความหมาย = 6 เส้น 3 ชื่อ (กฎข้อ 16)** — ที่ไฟล์นี้ดึงคือ
 *   **ของ Choice ทั้งหมด**: `stock` = สต็อกใน *ร้านเขา* (จาก Zort) · `promo` = ทะเบียนโปรที่
 *   *ทีมงานเขากรอก* (ตัวทานเท่านั้น กฎข้อ 20) · `sales` = **sell-out ของเขา** ⛔ ไม่ใช่ sell-in
 *   ของบีดี · ⛔ ห้ามพิมพ์ตารางความหมายซ้ำไว้ในโค้ดเรา — อ่านจาก `meta.same_name_both_sides`
 *   ของเขา (กฎ one rulebook ซึ่ง **เขา** เป็นคนขอเอง)
 * ==========================================================================*/

export const PULL_EVERY = 10 * 60 * 1000;   /* ดึงจริงถี่สุดทุก 10 นาที (กฎข้อ 10) */
export const PULL_DAYS = 35;                /* ช่วงวันของ feed `sales` ที่ขอมาในแต่ละรอบ */
export const PULL_MAXDAYS = 400;            /* เพดานของเขา — ⛔ ห้ามขอเกินนี้ */
export const PULL_TIMEOUT = 25000;          /* ต่อหนึ่งเส้น — `stock` ของเขาใช้ ~10–20 วิ */
export const PULL_BUDGET = 45000;           /* รวมทั้งรอบ — เหลือไม่พอให้ยกยอดไปรอบหน้า */
export const KEEP = 2;                      /* สำเนาหมุนเวียนต่อเส้น (กระจก ไม่ใช่ประวัติ) */

/* เส้นที่บีดีรู้วิธีอ่าน — ⚠️ **ลำดับนี้มีเหตุผล**: `stock` ของเขาช้าที่สุด (ไล่แคตตาล็อกทั้งร้าน)
   จึงอยู่ท้ายสุด ⇒ ถ้าเวลาหมดก่อน เส้นที่เหลือถูก **ยกยอด** (`pending`) ไปเป็นคิวแรกของรอบหน้า
   ⛔ ไม่ใช่ปล่อยให้เส้นเดิมอดตลอดกาล */
export const PULL_FEEDS = ["sales", "promo", "stock"];

/* เส้นที่ **โหมดอ่าน** คืนให้หน้าจอ — มี `meta` ด้วย ทั้งที่มันไม่ได้อยู่ใน `PULL_FEEDS`
   (ตัวดึงหยิบ `meta` มาเองทุกรอบก่อนเส้นอื่นเสมอ จึงไม่ต้องอยู่ในคิว)
   ⚠️ **หน้าจอต้องอ่าน `meta` ให้ได้** เพราะกติกาการอ่านของแต่ละ feed อยู่ใน `meta.*_basis`
   ของ *เจ้าของตัวเลข* เท่านั้น (กฎข้อ 52) และตารางความหมายของชื่อเส้นที่ชนกันอยู่ที่
   `meta.same_name_both_sides` (กฎข้อ 16) ⛔ ห้ามพิมพ์ซ้ำลงในโค้ดเรา — ซึ่ง **เขา** ขอเอง */
export const READ_FEEDS = ["meta"].concat(PULL_FEEDS);

/* ----------------------------------------------------------------------------
 * 👤 ใครอ่าน **ข้อมูลฝั่ง Choice** ได้ — เจ้าของสั่ง 21 ธ.ค. 69: *"ข้อมูลในฝั่ง Choice ทั้งหมด
 * ให้ขึ้นในเวป manger , sup , admin ให้เข้าดูได้ทุกแอคเค้า แต่เซลล์ ไม่ให้เห็น"*
 *   • `manager` = เจ้าของ **และแอดมิน 1-4** (บัญชีแอดมินใช้ role นี้อยู่แล้ว — กฎ 🧑)
 *   • `sup` = หัวหน้าเซลล์ · ⛔ `sales` / `wh` / `ds` ไม่เห็น
 *
 * ⛔⛔ **ด่านนี้ต้องอยู่ที่เซิร์ฟเวอร์ ไม่ใช่แค่ซ่อนแท็บ** — กฎของโปรเจกต์นี้เองว่า
 *    *"ซ่อนหน้าทิ้งไว้แต่เบราว์เซอร์ยังได้รับข้อมูล คือละคร"* ⇒ บัญชีเซลล์เรียกเส้นนี้ตรง ๆ
 *    ก็ต้องไม่ได้อะไรกลับไป
 * ⚠️ **คุมเฉพาะสองโหมดที่พกข้อมูลจริง** (`act=read` กระจกของคู่ค้า · `act=sellin` ยอด sell-in
 *    ที่บีดีเผยแพร่) ⛔ **ไม่คุมโหมดดึง (`act=pull` ค่าเริ่มต้น)** ซึ่งเปิดให้ทุกบัญชีที่ล็อกอิน
 *    โดยตั้งใจ — "คนแรกที่เปิดเว็บดึงให้ทุกคน" แบบ `api/heal.js` และคำตอบของมันมีแต่
 *    รหัสสถานะ/จำนวนแถว **ไม่มีเนื้อข้อมูลเลย** (เนื้อลงก้อน ไม่ได้ส่งกลับ) ⇒ ปิดแล้วจะทำให้
 *    กระจกค้างเก่าเมื่อไม่มีผู้จัดการเปิดเว็บ โดยไม่ได้กันอะไรเพิ่ม
 * -------------------------------------------------------------------------- */
export const SEE_ROLES = ["manager", "sup"];
const canSee = (c) => SEE_ROLES.indexOf(String((c && c.role) || "")) >= 0;
/* ข้อความปฏิเสธพูดสั้น ๆ ⛔ ไม่เล่าว่าใครเปิดได้บ้าง (กฎ: UI ไม่บรรยายสิทธิ์) */
const DENY = { ok: false, error: "forbidden", why: "บัญชีนี้เปิดส่วนนี้ไม่ได้" };

/* ----------------------------------------------------------------------------
 * ⚡ ใครกด "ดึงเดี๋ยวนี้" ได้ — **คนละคำถามกับ `SEE_ROLES` ⛔ ห้ามยุบสองลิสต์เข้าด้วยกัน**
 *    แม้วันนี้ค่าจะเท่ากัน: `SEE_ROLES` ถามว่า *"ใครดูข้อมูลคู่ค้าได้"* ส่วนอันนี้ถามว่า
 *    *"ใครข้ามรอบ 10 นาทีที่มีไว้เป็นมารยาทกับเครื่องของคู่ค้าได้"* ⇒ วันที่เปิดให้ใครดูเพิ่ม
 *    ไม่ได้แปลว่าเปิดให้กดเพิ่ม และกลับกัน — ยุบรวมเมื่อไหร่ การเปิดอย่างหนึ่งจะลากอีกอย่าง
 *    ไปด้วยเงียบ ๆ (กฎเดิมของโปรเจกต์: *วันที่ปลดกฎข้อหนึ่ง คือวันที่คนเผลอปลดกฎข้ออื่น*)
 *    เจ้าของสั่งเพิ่ม `sup` เอง 21 ธ.ค. 69: *"ให้ sup กดปุ่มดึงเดี๋ยวนี้ได้ด้วย"*
 * ⚠️ `manager` ครอบ **แอดมิน 1-4** ด้วย (กฎ 🧑) และเป็นแบบนี้มาตั้งแต่เส้นนี้ขึ้น
 *    ⛔ ไม่หดให้แคบลงเพราะไม่มีใครสั่ง — การหดก็คือการเปลี่ยนสิทธิ์เหมือนกัน
 * ⚠️ ด่านนี้ไม่ใช่เรื่องความปลอดภัย (คำตอบของโหมดดึงไม่มีเนื้อข้อมูล — ดู `SEE_ROLES` ข้างบน)
 *    มันคือ **มารยาทกับเครื่องของคู่ค้า** ⇒ กดไม่ได้ = รอรอบปกติ ไม่ใช่ถูกปฏิเสธข้อมูล
 * -------------------------------------------------------------------------- */
export const FORCE_ROLES = ["manager", "sup"];
const canForce = (c) => FORCE_ROLES.indexOf(String((c && c.role) || "")) >= 0;

/* ----------------------------------------------------------------------------
 * 🔒 ⑨ ช่องที่ **ห้ามเก็บ** — ข้อมูลส่วนบุคคลของลูกค้าปลายทาง
 * ⚠️ ชื่อที่กำกวมห้ามอยู่ในลิสต์นี้: **`name` คือชื่อสินค้า** ของทั้งสอง feed และ `promo_name`
 *   เป็นชื่อโปรที่ตกลงกันแล้ว ⇒ ใส่เข้าไปจะลบชื่อสินค้าทิ้งทุกแถว (กับดักตรงข้าม: ด่านที่
 *   ทำลายข้อมูลดี แย่กว่าไม่มีด่าน) ⇒ ลิสต์นี้จึงเป็น **ชื่อเต็มเป๊ะ ๆ** เท่านั้น
 * -------------------------------------------------------------------------- */
export const PII_KEYS = ["customer_name", "customer_phone", "customer_email", "customer_tel",
  "customer_address", "buyer", "buyer_name", "recipient", "recipient_name", "receiver",
  "receiver_name", "phone", "phone_number", "mobile", "tel", "email", "address", "address1",
  "address2", "address_line1", "address_line2", "postcode", "zipcode", "zip", "tax_id", "taxid",
  "citizen_id", "national_id", "shipping_address", "billing_address", "contact_name",
  "contact_phone", "contact_email", "line_id", "ship_to_name", "ship_to_address"];

/* ⚠️ ช่องที่ **เกินข้อตกลง แต่ไม่ใช่ข้อมูลส่วนบุคคล** — เลขออเดอร์ เลขบิล ชื่อร้านย่อย
   ⇒ **รายงานอย่างเดียว ไม่ตัด** เพราะการตัดของที่ไม่ได้เป็นอันตรายคือการดัดข้อมูลของเขา
   โดยไม่มีใครเห็น ⇒ ให้คนตัดสินแล้วคุยกับเขา (หลัก "ระบบรายงาน คนตัดสิน" ของโปรเจกต์นี้) */
export const ODD_KEYS = ["order_no", "order_number", "order_id", "invoice_no", "invoice_number",
  "customer_id", "customer_code", "shop_name", "store_name", "outlet_name", "branch_name"];

/* เดินทั้งก้อน ตัดช่องส่วนบุคคลทิ้ง และ **รายงานทุกชื่อที่เจอ** (ทั้งที่ตัดและที่แค่สังเกต)
   ⚠️ เดินทุกชั้น เพราะแถวอยู่ใน `rows[]`/`days[]`/`meta{}` ไม่ใช่ที่ระดับบนสุด
   ⚠️ จำกัดความลึกไว้กัน payload ที่ซ้อนลึกผิดปกติทำสแต็กล้น (JSON วนซ้ำไม่ได้ แต่ลึกได้) */
export function scrub(v, hit, depth) {
  const h = hit || { pii: {}, odd: {} };
  const d = depth || 0;
  if (d > 12 || v === null || typeof v !== "object") return { v, hit: h };
  if (Array.isArray(v)) {
    const out = v.map((x) => scrub(x, h, d + 1).v);
    return { v: out, hit: h };
  }
  const out = {};
  for (const k of Object.keys(v)) {
    const lk = String(k).toLowerCase();
    if (PII_KEYS.indexOf(lk) >= 0) { h.pii[lk] = (h.pii[lk] || 0) + 1; continue; }
    if (ODD_KEYS.indexOf(lk) >= 0) h.odd[lk] = (h.odd[lk] || 0) + 1;
    out[k] = scrub(v[k], h, d + 1).v;
  }
  return { v: out, hit: h };
}

/* วันตามปฏิทินของศูนย์ (UTC+7) — เลื่อนก่อนแล้วอ่านเป็น UTC (กฎ `ymdOf`)
   ⛔ `toISOString()` ตรง ๆ ของเวลาท้องถิ่นเพี้ยนไปหนึ่งวันทุกเช้าก่อน 07:00 */
export function ymdBkk(ms) {
  return new Date(ms + 7 * 3600 * 1000).toISOString().slice(0, 10);
}

/* ช่วงวันของ feed `sales` — **ถึงเมื่อวาน** เพราะแคชของเขาเขียนวันละครั้ง 08:00 และข้อมูล
   เป็น "ถึงเมื่อวาน" อยู่แล้ว (กฎข้อ 4 รอบ 3) ⇒ ขอวันนี้ไปก็ได้ความว่างซึ่งอ่านว่า "ขายได้ 0"
   ⚠️ `from`/`to` **บังคับ ไม่มีค่าเริ่มต้นฝั่งเขา** (กฎข้อ 22) ⇒ ฝั่งเราต้องคิดเองทุกครั้ง
   ⚠️ ย้อน `PULL_DAYS` วันเพื่อให้ครอบ **รอบซ่อมย้อนหลัง 7 วัน** ของเขาเสมอ */
export function pullRange(now, days) {
  const n = Math.max(1, Math.min(PULL_MAXDAYS, days || PULL_DAYS));
  return { from: ymdBkk(now - 86400000 * n), to: ymdBkk(now - 86400000) };
}

/* เส้นทางของแต่ละ feed (ไม่รวมโฮสต์ — โฮสต์อยู่ใน env เท่านั้น) */
export function feedPath(r, rng) {
  if (r === "sales") return "/api/partner/v1/sales?from=" + rng.from + "&to=" + rng.to;
  return "/api/partner/v1/" + r;
}

/* ⑦ แปลรหัสสถานะเป็นเหตุผลที่คนอ่านรู้ว่าต้องทำอะไรต่อ — ⛔ ห้ามยุบรหัสเข้าหากัน */
export function pullWhy(http) {
  if (http === 200) return "";
  if (http === 401) return "รหัสผ่านข้ามฝั่งไม่ตรงกัน — เช็ก PARTNER_TOKEN_OUT ของบีดี กับ PARTNER_TOKEN_IN ของ Choice ว่าสลับกันหรือเปล่า ก่อนอย่างอื่น";
  if (http === 403) return "ปลายทางปฏิเสธคำขอ (อาจเป็นพร็อกซีหรือไฟร์วอลล์ระหว่างทาง) ⛔ ไม่ใช่เรื่อง token";
  if (http === 404) return "ฝั่ง Choice ยังไม่ได้สร้างเส้นนี้ ⛔ ไม่ใช่ระบบพัง และ ⛔ ไม่ใช่ที่อยู่ผิด";
  if (http === 429) return "ยิงถี่เกินเพดานของเขา — รอจนถึงเวลาที่เขาบอกแล้วค่อยดึงใหม่";
  if (http === 503) return "ฝั่ง Choice ยังไม่ได้ตั้งค่า env ของเขา หรือรหัสสั้นกว่า 20 ตัวอักษร ⛔ อย่าไปไล่หารหัสที่ถูกต้อง เพราะยังไม่มีให้หา";
  if (http === 0) return "ยิงไม่ถึงปลายทาง (เน็ต หมดเวลา หรือโฮสต์ปฏิเสธการเชื่อมต่อ)";
  if (http >= 500) return "ฝั่ง Choice ขัดข้องชั่วคราว — ลองใหม่รอบหน้า";
  return "ปลายทางตอบรหัส " + http;
}

/* ยิงหนึ่งเส้น — ③ token อยู่ใน header เท่านั้น
   ⚠️ **ห้าม `r.json()` ตรง ๆ**: วัดมาแล้วรอบ 3 ว่าเส้นที่ยังไม่มีของเขาตอบ **หน้า 404 ของ
   Next.js ซึ่งเป็น HTML** ⇒ `json()` จะ throw แล้วกลายเป็น "เน็ตล่ม" ทั้งที่เป็นคนละเรื่อง
   ⇒ อ่านเป็นข้อความก่อน แล้วค่อยลอง parse และ **รายงานว่าไม่ใช่ JSON** ⛔ ไม่เก็บเนื้อ HTML ไว้ */
export async function fetchFeed(io, base, tok, path, ms) {
  /* base ที่ตั้งไว้ใน env อาจลงท้ายด้วย /api/partner/v1 อยู่แล้ว (จดหมายฝั่ง Choice เคยบอกแบบนั้น)
     ⇒ ตัดออกก่อนต่อ path ไม่งั้นที่อยู่ซ้อนสองชั้นแล้วได้ 404 (เกิดจริง 16 ธ.ค. 69) */
  const url = String(base).replace(/\/+$/, "").replace(/\/api\/partner\/v1$/i, "") + path;
  let ctl = null, timer = null;
  try { if (typeof AbortController === "function") ctl = new AbortController(); } catch { ctl = null; }
  if (ctl) timer = setTimeout(() => { try { ctl.abort(); } catch { /* ไม่เป็นไร */ } }, ms || PULL_TIMEOUT);
  try {
    const r = await io.fetch(url, {
      method: "GET",
      cache: "no-store",
      headers: { authorization: "Bearer " + tok, accept: "application/json" },
      signal: ctl ? ctl.signal : undefined,
    });
    const http = +r.status || 0;
    const ra = r.headers && typeof r.headers.get === "function" ? r.headers.get("retry-after") : null;
    let txt = "";
    try { txt = await r.text(); } catch { txt = ""; }
    let body = null, notJson = false;
    try { body = JSON.parse(txt); } catch { notJson = txt.length > 0; }
    if (body !== null && typeof body !== "object") { body = null; notJson = true; }
    return { http, body, not_json: notJson, retry_after: ra ? +ra || 0 : 0 };
  } catch (e) {
    /* หมดเวลา/เน็ตล่ม/โฮสต์ปฏิเสธ = http 0 ⛔ ไม่ใช่ 404 และ ⛔ ไม่ใช่ 503 */
    return { http: 0, body: null, not_json: false, retry_after: 0,
      err: String((e && e.name === "AbortError") ? "timeout" : ((e && e.message) || e)).slice(0, 120) };
  }
}

/* ④ สถานะของเส้นหนึ่งตามที่ **meta ของเขา** บอก — ⛔ ไม่เดาจากชื่อ และ ⛔ ไม่ถือว่า
   "ไม่มีในลิสต์" = เปิด · รับทั้ง `r` และ `route` เพราะซองของสองฝั่งตั้งชื่อคีย์ไม่เหมือนกัน */
export function feedStatus(meta, r) {
  const rows = (meta && (meta.rows || meta.feeds)) || [];
  if (!Array.isArray(rows)) return null;
  for (const x of rows) {
    if (!x || typeof x !== "object") continue;
    const name = String(x.r || x.route || x.feed || "");
    if (name !== r) continue;
    if (typeof x.status === "string") return x.status;
    if (typeof x.open === "boolean") return x.open ? "open" : "planned";
    return null;
  }
  return null;
}

/* 🔢 **จำนวนจริงของธงสุขภาพหนึ่งช่อง — ⛔ ห้ามอ่านความยาวลิสต์** (เพิ่ม 15 ธ.ค. 69)
   ลำดับการอ่าน: ช่องคู่ **`<k>_count`** (กติกาของ feed `sales` ฝั่งเขา และของบีดีเอง — ตัวเดียวกับที่
   `ptnMissOf` ในเทมเพลตอ่าน) → **`n` ของทรง `{n,list}`** (กติกาที่เขาประกาศเองในรอบที่ 18 สำหรับ
   `meta.health` ของ feed `stock` ทั้ง 11 ช่อง) → ค่อยถอยไปใช้ความยาว/จำนวนคีย์
   ⚠️ การถอยไปใช้ความยาว **ยังจำเป็น** เพราะถ้าไม่มีช่องจำนวนเลย มันคือสิ่งเดียวที่มี (ไม่รู้ ≠ ศูนย์)
      — แต่ feed ที่เปิดอยู่จริงทั้งสองเส้นมีช่องจำนวนครบทุกธง ⇒ ทางนี้ไว้รับทรงที่ยังไม่มีใครประกาศ
   🔑 กฎเดียวกับ `ptnMissOf` แต่คนละ runtime (เทมเพลต import จาก `api/` ไม่ได้) ⇒ **แก้ที่ไหน
      ต้องแก้อีกที่ด้วย** แบบเดียวกับสูตรราคาที่ถูกคัดลอกไว้ใน `src/pricelist.html` */
function flagN(H, k, v) {
  const sib = H ? +H[k + "_count"] : NaN;
  if (Number.isFinite(sib)) return sib;
  if (typeof v === "number") return Number.isFinite(v) ? v : null;
  if (Array.isArray(v)) return v.length;
  if (v && typeof v === "object") return Number.isFinite(+v.n) ? +v.n : Object.keys(v).length;
  return null;
}

/* ตรวจซองของสิ่งที่ดึงมาได้ — **รายงานอย่างเดียว ไม่ซ่อม** (กฎ `poClosedKind`: ไม่เดา ไม่บล็อก
   แต่บอก) ⚠️ `unit` ต้องเป็น **ข้อความหรือ null ⛔ ไม่ใช่ object** (กฎข้อ 54) — ตัวอ่านที่เดาว่า
   เป็นข้อความจะได้ `[object Object]` ซึ่ง **ดูเหมือนค่าจริง** จึงไม่มีใครเห็นว่าพลาด */
export function pullChecks(r, body) {
  const b = body || {};
  const rows = Array.isArray(b.rows) ? b.rows : null;
  const c = {
    envelope_ok: b.ok === true,
    rows: rows ? rows.length : null,
    complete_through: typeof b.complete_through === "undefined" ? null : b.complete_through,
    unit_shape: b.unit === null ? "null" : (typeof b.unit === "undefined" ? "missing" : (Array.isArray(b.unit) ? "array" : typeof b.unit)),
  };
  if (r === "sales") {
    /* ⑤ **ตัวตรวจตัวเองของ feed `sales` ฝั่งเขา — เปลี่ยนรอบที่ 17 (15 ธ.ค. 69)**
       🔻 เดิมตรวจสมการ `totals.order_lines + unjoinable.order_lines = ทุกรายการ` (กฎข้อ 25)
          **แต่เขาแจ้งเองว่า "ทุกรายการ" ⛔ ไม่ใช่ช่องบนสาย** — เป็นหมุดในชุดทดสอบของเขา
          นับจากข้อมูลตั้งต้นซึ่งมีอยู่แต่ในเทส ⇒ โค้ดเดิมจึงไล่หาชื่อช่องที่ **ไม่มีวันเจอ**
          และตอบ `cannot_check` ตลอดกาล ⇒ 🔑 **โค้ดตายที่หน้าตาเหมือนด่าน แย่กว่าไม่มีด่าน**
       ✅ สองตัวที่เขายืนยันว่าใช้ได้ "ตั้งแต่วันนี้" โดยเขาไม่ต้องแก้อะไรเลย — ทั้งคู่จับเรื่อง
          เดียวกันคนละมุม: **ลิสต์ถูกตัดระหว่างทางหรือเปล่า** (`rows` ของเขาไม่เคยถูกตัด และ
          `totals.order_lines` คิดจากผลบวกของ `rows` ตรง ๆ)
       ⚠️⚠️ **⛔ ห้ามบวก `unjoinable.list[].order_lines`** — `list` **ถูกตัดที่เพดาน** ส่วน
          `unjoinable.skus`/`unjoinable.order_lines` เป็นจำนวนจริง (กับดักเดียวกับ `DAYLIST`
          ของบีดีเอง และกับ `PSI_QMAX` 300 / `PM_SHOPMAX` 60)
       ⚠️ ไม่มีช่องให้ตรวจ ⇒ **`cannot_check` ⛔ ไม่ใช่ `ok`** (ไม่รู้ ≠ ผ่าน) */
    const T = b.totals || (b.meta && b.meta.totals) || {};
    const U = b.unjoinable || (b.meta && b.meta.unjoinable) || {};
    const a = +T.order_lines, u = +U.order_lines;
    const rc = Number.isFinite(+b.row_count) ? +b.row_count
      : (b.meta && Number.isFinite(+b.meta.row_count) ? +b.meta.row_count : null);
    let sum = null;
    if (rows) { sum = 0; for (const x of rows) sum += Number.isFinite(+(x && x.order_lines)) ? +x.order_lines : 0; }
    c.line_sum_check = (!Number.isFinite(a) || sum === null) ? "cannot_check" : (sum === a ? "ok" : "mismatch");
    c.row_count_check = (rc === null || !rows) ? "cannot_check" : (rc === rows.length ? "ok" : "mismatch");
    c.lines = Number.isFinite(a) ? a : null;
    c.lines_rows = sum;
    c.row_count_said = rc;
    c.lines_unjoinable = Number.isFinite(u) ? u : null;
    c.skus_unjoinable = Number.isFinite(+U.skus) ? +U.skus : null;
    /* ⑥ `meta.products.ok:false` = **อ่านชีทของเขาไม่ได้** ⛔ ไม่ใช่ "ชีทไม่ได้กรอก" (กฎข้อ 26)
       ⇒ รอบนั้น `pack_size`/`*_pieces` เชื่อไม่ได้ และหน้าจอต้องขึ้นคนละข้อความ */
    const P = (b.meta && b.meta.products) || null;
    c.products_ok = P && typeof P.ok === "boolean" ? P.ok : null;
    c.columns_locked = P && typeof P.columns_locked === "boolean" ? P.columns_locked : null;
    c.sell_out_scope = (b.meta && typeof b.meta.sell_out_scope === "string") ? b.meta.sell_out_scope : null;
  }
  /* ธงสุขภาพที่ "ไม่ว่าง" — เก็บแค่ชื่อกับจำนวน พอให้หน้าจอรู้ว่าต้องเตือนอะไร ⛔ ไม่สรุปแทน
     🔻 **แก้ 15 ธ.ค. 69 — บรรทัดนี้เคยอ่านความยาวลิสต์ตรง ๆ** เจอตอนกวาดฝั่งเราเองตามบั๊กที่
        ฝั่ง Choice แจ้งมาในรอบที่ 19 (หน้าจอเขานับ `days.length` แทน `days_count`) ⇒ ผิดสองแบบ:
        ① ลิสต์ที่ **ถูกตัดที่เพดาน** จะขึ้น `60` **ข้าง ๆ** หัวข้อที่ขึ้น `70` ⇒ ตัวนับสองตัว
           บนจอเดียวกันไม่ตรงกัน (กับดักเดียวกับ `DAYLIST` / `PSI_QMAX` 300 / `PM_SHOPMAX` 60 —
           และเป็นกฎที่บีดียกไปเตือนเขาในจดหมายฉบับเดียวกันนั้นเอง)
        ② ธงทรง **`{n,list}`** ได้ `Object.keys(v).length` = **2 เสมอ** ไม่ว่าจะมีกี่รายการ —
           และ `meta.health` ของ feed `stock` ฝั่งเขา **ใช้ทรงนี้ทั้ง 11 ช่อง**
        ⚠️ ยังไม่มีใครเห็นตัวเลขผิด (ธงวาดอยู่หน้าเดียว และยังไม่มี feed ไหนมีข้อมูลจริง)
           **แต่ค่าผิดถูกเขียนลงกระจกไปแล้ว** ⇒ แก้ก่อนข้อมูลไหล ไม่ใช่หลัง */
  const H = b.health && typeof b.health === "object" ? b.health : null;
  if (H) {
    const flag = {};
    for (const k of Object.keys(H)) {
      /* ช่องคู่ `<k>_count` เป็น **ตัวนับของ `k`** ⛔ ไม่ใช่ธงของตัวเอง — ติดทั้งสองชื่อ
         = เลขเดียวกันขึ้นสองที่ แล้วคนอ่านนับซ้ำ (ธงต้องชื่อสิ่งที่ผิด ไม่ใช่ชื่อตัวนับ) */
      if (/_count$/.test(k) && Object.prototype.hasOwnProperty.call(H, k.replace(/_count$/, ""))) continue;
      const v = H[k];
      if (typeof v === "boolean") { if (!v) flag[k] = false; continue; }
      const n = flagN(H, k, v);
      if (n) flag[k] = n;
    }
    c.health = flag;
  }
  return c;
}

/* ----------------------------------------------------------------------------
 * ⏱ ใบบันทึกรอบดึง — ใบเดียว (แบบ `healMark`/`healDue`/`healMarkPut`)
 * -------------------------------------------------------------------------- */
export async function pullMark(listFn, fetchFn) {
  let blobs;
  try { const r = await listFn({ prefix: PTNMK_PREFIX }); blobs = (r && r.blobs) || []; }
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

/* ⑤ ถึงเวลาดึงรอบใหม่หรือยัง
   ⚠️ **ต่างจาก `healDue` ที่รอบก่อนเจอของแล้วกลับมาเร็วขึ้น** — ที่นี่ไม่มี "เร็วขึ้น" เลย
   เพราะปลายทางเป็น **เครื่องของคนอื่นที่มีเพดาน** (กฎข้อ 10) และกลไก ping-นัดจ์ถูกถอนทิ้งแล้ว
   โดยวัดว่าไม่ได้อะไร (กฎข้อ 19) ⇒ ⛔ ห้ามใส่ `PULL_SOON` กลับมา */
export function pullDue(mark, now) {
  if (!mark || !(+mark.at > 0)) return true;
  return ((now || Date.now()) - +mark.at) >= PULL_EVERY;
}

export async function pullMarkPut(putFn, rec) {
  const at = (rec && +rec.at) || Date.now();
  const body = JSON.stringify(Object.assign({}, rec, { at }));
  return putFn(PTNMK_PREFIX + at + ".json", body, {
    access: "public", contentType: "application/json", addRandomSuffix: true,
  });
}

export async function pullMarkPrune(listFn, delFn, keep) {
  let blobs;
  try { const r = await listFn({ prefix: PTNMK_PREFIX }); blobs = (r && r.blobs) || []; }
  catch { return 0; }
  blobs.sort((a, b) => new Date(b.uploadedAt) - new Date(a.uploadedAt));
  let n = 0;
  for (const b of blobs.slice(Math.max(1, keep || 1))) {
    try { await delFn(b.url); n++; } catch { /* ไว้คราวหน้า */ }
  }
  return n;
}

/* ⑩ เก็บกระจกหนึ่งบาน — เขียนทับทั้งก้อน แล้วหมุนเหลือ `KEEP` ใบต่อเส้น
   ⚠️ หมุนด้วย **prefix ของเส้นนั้นเส้นเดียว** ⛔ ไม่ใช่ `PTN_PREFIX` รวม ไม่งั้นการเก็บ `sales`
   จะไปลบก้อน `stock` ทิ้ง (กับดัก `LEADIMG_PREFIX` / `FORSAL_PREFIX` ข้อเดียวกันเป๊ะ ๆ) */
export async function pullSave(io, r, rec) {
  const pre = PTN_PREFIX + r + "-";
  const blob = await io.put(pre + Date.now() + ".json", JSON.stringify(rec),
    { access: "public", contentType: "application/json", addRandomSuffix: true });
  try {
    const { blobs } = await io.list({ prefix: pre });
    blobs.sort((a, b) => new Date(b.uploadedAt) - new Date(a.uploadedAt));
    for (const b of blobs.slice(KEEP)) await io.del(b.url);
  } catch { /* เก็บกวาดแบบ best-effort — ห้ามทำให้การเก็บล้มเพราะเรื่องนี้ */ }
  return blob;
}

export async function pullRead(io, r) {
  return newestUnder(PTN_PREFIX + r + "-", io.list, io.fetch);
}

/* ⚠️ `run` รับ io เข้ามาเพื่อให้ชุดทดสอบขับได้ทุกกิ่ง (แบบ `api/ptnpub.js`/`lib/heal.js`)
   ⛔ ห้ามเปลี่ยนให้เรียก `list`/`fetch` ตรง ๆ — กิ่ง "ยังไม่ถึงเวลา / 404 / 429 / เน็ตล่ม"
   จะกลายเป็นโค้ดที่ไม่มีด่านไหนพิสูจน์ได้เลย ซึ่งคือกิ่งที่ห้ามพลาดที่สุดในไฟล์นี้ */
export default function handler(req, res) { return run(req, res, { put, list, del, fetch }); }

export async function run(req, res, io, nowIn) {
  res.setHeader("Cache-Control", "no-store");

  /* ① GET เท่านั้น — หน้าเว็บเรียกแบบ fire-and-forget ไม่มีอะไรให้เขียนเข้ามา */
  if (req.method !== "GET") {
    res.setHeader("Allow", "GET");
    return res.status(405).json({ ok: false, error: "method_not_allowed",
      why: "เส้นนี้เป็น GET เท่านั้น" });
  }

  /* ① ผู้เรียกต้องล็อกอินบีดี (ใครก็ได้ — คนแรกที่เปิดเว็บดึงให้ทุกคน เหมือน /api/heal) */
  const claims = verify(bearer(req));
  if (!claims) return res.status(401).json({ ok: false, error: "unauthorized" });

  const q = req.query || {};
  const act = String(q.act || "pull");
  const now = +nowIn || Date.now();

  /* ── โหมดอ่านกระจก: ไม่ยิงออกไปไหนเลย ───────────────────────────────────── */
  if (act === "read") {
    if (!canSee(claims)) return res.status(403).json(DENY);
    if (!process.env.BLOB_READ_WRITE_TOKEN)
      return res.status(200).json({ ok: true, skipped: "no-blob", feeds: {} });
    const want = String(q.feed || "").trim();
    const fs = want ? READ_FEEDS.filter((x) => x === want) : READ_FEEDS;
    const out = {};
    for (const r of fs) {
      try {
        const cur = await pullRead(io, r);
        /* ⛔ "ยังไม่เคยดึงสำเร็จ" กับ "อ่านก้อนไม่ได้" คนละเรื่อง ห้ามยุบเป็น `null` เฉย ๆ */
        out[r] = cur.first ? { state: "never" }
          : (cur.fail || !cur.data) ? { state: "unreadable" }
            : { state: "ok", rec: cur.data };
      } catch { out[r] = { state: "unreadable" }; }
    }
    let mark = null;
    try { mark = await pullMark(io.list, io.fetch); } catch { mark = null; }
    /* 🔒 **boolean ล้วน ⛔ ห้ามคืนค่า env** (กฎเดียวกับ `configured` ของ `api/partner.js`) —
       แต่ต้องคืน เพราะไม่งั้นหน้าจอตอบไม่ได้ว่า "ตัวดึงยิงออกได้หรือยัง" และจะต้องเดาแทน
       ⇒ ซึ่งเป็นกับดักเดียวกับที่เราเพิ่งเจอตอนเขียนว่า `HC_OUTLETS` ตั้งแล้วทั้งที่วัดไม่ได้ */
    const env = { PARTNER_BASE_CHOICE: !!process.env.PARTNER_BASE_CHOICE,
      PARTNER_TOKEN_OUT: !!process.env.PARTNER_TOKEN_OUT };
    return res.status(200).json({ ok: true, as_of: nowBkk(), contract: CONTRACT, env,
      last: mark ? { at: +mark.at || 0, by: String(mark.by || ""), feeds: mark.feeds || {},
        meta: mark.meta || null, pending: mark.pending || [] } : null, feeds: out });
  }

  /* ── โหมดอ่าน **ยอด sell-in ของบีดีเอง** ที่เผยแพร่ไว้: ไม่ยิงออกไปไหนเลยเหมือนกัน ──────
   * เจ้าของสั่ง 15 ธ.ค. 69: *"ทำหน้าเทียบ sell-in กับ sell-out ต่อเลย"*
   * อีกครึ่งของการเทียบคือ **ยอดที่บีดีออกบิลขายให้ร้านของ H&C** ซึ่งเผยแพร่ไว้ใต้
   * `FORSAL_PREFIX` และก่อนหน้านี้ **อ่านได้เฉพาะจากประตูของคู่ค้า** ⇒ หน้าจอของบีดีเอง
   * เข้าไม่ถึง ⛔ และจะเอา `PARTNER_TOKEN_IN` มาวางหน้าเว็บก็ไม่ได้ (repo สาธารณะ และ
   * เบราว์เซอร์ไม่แนบ `Authorization` ให้) ⇒ เส้นนี้คือทางเข้าของ **บัญชีบีดีที่ล็อกอินอยู่**
   *
   * 🔑 **เนื้อคำตอบมาจาก `salesBody` ของ `api/ptnsal.js` ตัวเดียวกับที่ประตูคู่ค้าใช้**
   *    ⛔ ห้ามเขียนตัวอ่านก้อนชุดที่สองที่นี่ — โครงของก้อนที่เก็บไว้มีเจ้าของอยู่ไฟล์เดียว
   *    (one rulebook, never two) ไม่งั้นวันหนึ่งหน้าจอกับคู่ค้าจะได้ตัวเลขไม่ตรงกันเงียบ ๆ
   * ⚠️ ด่านคนละชุดกับประตูโดยตั้งใจ: ที่นี่ **ไม่เช็ก `PARTNER_TOKEN_IN` และไม่เช็กสวิตช์
   *    `FEEDS.sales.open`** เพราะนี่คือบีดีดู**ข้อมูลของตัวเอง** ⇒ สวิตช์นั้นคุมแค่ว่า
   *    *คู่ค้าดึงได้หรือยัง* ⇒ หน้าเทียบใช้งานได้แม้เส้นยังปิด (และหน้าจอเขียนบอกไว้)
   * ⛔ **from/to บังคับ ไม่มีค่าเริ่มต้น** — กฎข้อ 22 ที่บีดีขอจากฝั่ง Choice เอง ใช้กับ
   *    หน้าจอของบีดีด้วย: เดาช่วงแล้วตอบ = ตัวเลขของช่วงที่ไม่มีใครถาม ซึ่งแยกไม่ออกจาก
   *    คำตอบที่ถูก · และ **หน้าจอต้องส่งช่วงเดียวกับที่ดึง sell-out มา** ไม่งั้นเทียบคนละช่วง
   * -------------------------------------------------------------------------- */
  if (act === "sellin") {
    if (!canSee(claims)) return res.status(403).json(DENY);
    if (!process.env.BLOB_READ_WRITE_TOKEN)
      return res.status(200).json({ ok: true, skipped: "no-blob" });
    const one = v => Array.isArray(v) ? String(v[0] || "") : String(v == null ? "" : v);
    const from = one(q.from).trim(), to = one(q.to).trim();
    if (!from || !to || !dateOk(from) || !dateOk(to) || from > to) {
      return res.status(400).json({ ok: false, error: "range_required", route: "bd_sell_in",
        why: "ต้องส่ง from และ to เป็นวันที่ที่มีอยู่จริง (YYYY-MM-DD) ปี ค.ศ. ระหว่าง " + YEAR_MIN + "–" + YEAR_MAX + " (พ.ศ. เช่น 2569-11-25 ไม่ผ่าน — ปีไทยคลาดไป 543 ปี) และ from ต้องไม่หลัง to — เส้นนี้ไม่มีช่วงเริ่มต้นให้ เพราะการเดาช่วงแล้วตอบ จะได้ตัวเลขของช่วงที่ไม่มีใครถาม ซึ่งแยกไม่ออกจากคำตอบที่ถูก",
        year_min: YEAR_MIN, year_max: YEAR_MAX, contract: CONTRACT, as_of: nowBkk() });
    }
    if (daysBetween(from, to).length > MAXDAYS) {
      return res.status(400).json({ ok: false, error: "range_too_long", route: "bd_sell_in",
        why: "ช่วงยาวเกิน " + MAXDAYS + " วัน — แบ่งดูเป็นช่วงสั้นลง",
        max_days: MAXDAYS, contract: CONTRACT, as_of: nowBkk() });
    }
    const out = await salesBody(from, to, io.list, io.fetch);
    return res.status(out.status).json(out.body);
  }

  if (!process.env.BLOB_READ_WRITE_TOKEN)
    return res.status(200).json({ ok: true, skipped: "no-blob" });

  /* ② env ของขาออก — ⛔ ไม่ปล่อยผ่าน และ ⛔ ไม่บอกค่า บอกแค่ชื่อที่ขาด */
  const base = process.env.PARTNER_BASE_CHOICE;
  const tok = process.env.PARTNER_TOKEN_OUT;
  const miss = [];
  if (!base) miss.push("PARTNER_BASE_CHOICE");
  if (!tok) miss.push("PARTNER_TOKEN_OUT");
  if (miss.length) {
    return res.status(501).json({ ok: false, error: "not_configured", missing: miss,
      why: "ยังไม่ได้ตั้งค่าขาออกของบีดี (" + miss.join(" และ ") + ") — เจ้าของต้องตั้งใน Vercel ก่อน เส้นนี้จึงจะยิงออกไปหา Choice ได้",
      contract: CONTRACT, as_of: nowBkk() });
  }

  const force = String(q.force || "") === "1" && canForce(claims);
  let mark = null;
  try { mark = await pullMark(io.list, io.fetch); } catch { mark = null; }

  /* ⑤ ยังไม่ถึงเวลา ⇒ **ไม่ยิงออกไปเลยแม้แต่เส้นเดียว** (ยี่สิบแท็บ = ดึงจริงครั้งเดียว) */
  if (!force && !pullDue(mark, now)) {
    return res.status(200).json({ ok: true, skipped: "not_due",
      last: (mark && +mark.at) || 0, next_at: ((mark && +mark.at) || 0) + PULL_EVERY });
  }

  /* ⚠️⚠️ **งบเวลาต้องวัดด้วยนาฬิกาจริง ⛔ ไม่ใช่ `now` ที่ฉีดเข้ามา** — `now` เป็นเวลา *เชิงตรรกะ*
     (ใช้ตั้งวันที่, ใบบันทึก, เวลา `retry_at`) ส่วนงบเวลาถามว่า "ผ่านไปกี่วินาทีจริง"
     🔻 รอบแรกเขียนเป็น `t0 = now` แล้วเทียบกับ `Date.now()` ⇒ ทุกเส้นออกที่กิ่ง `out_of_time`
     ทันทีในชุดทดสอบ (31 checks พังจากต้นเหตุเดียว) — **ชุดทดสอบเป็นคนจับ ไม่ใช่การอ่านโค้ด**
     🔑 กฎตระกูลเดียวกับ `ymdOf`/`lib/archive.js` ข้อ ③: **นับจากสิ่งที่ถาม ไม่ใช่จากนาฬิกาที่บังเอิญ
     อยู่ใกล้มือ** ⇒ แยกสองนาฬิกาออกจากกัน และ `io.now` มีไว้ให้ชุดทดสอบขับกิ่งนี้ได้จริง */
  const clk = (io && typeof io.now === "function") ? io.now : Date.now;
  const t0 = clk();
  const out = {};
  const rng = pullRange(now, PULL_DAYS);

  /* ④ อ่าน `meta` ของเขาก่อนเสมอ */
  const m = await fetchFeed(io, base, tok, "/api/partner/v1/meta", PULL_TIMEOUT);
  let meta = (m.http === 200 && m.body && m.body.ok === true) ? m.body : null;
  let metaFrom = meta ? "live" : "";
  out.meta = { http: m.http, path: "/api/partner/v1/meta",
    why: pullWhy(m.http) || (m.body && m.body.ok !== true ? "ปลายทางตอบ 200 แต่ซองไม่ใช่ ok:true" : ""),
    not_json: !!m.not_json, err: m.err || "" };

  if (meta) {
    const sc = scrub(meta);
    meta = sc.v;
    out.meta.pii = Object.keys(sc.hit.pii);
    try { await pullSave(io, "meta", { feed: "meta", at: now, as_of: nowBkk(), http: 200, body: meta }); }
    catch (e) { out.meta.save_failed = String((e && e.message) || e).slice(0, 120); }
  } else {
    /* ⚠️ ไม่มี `meta` สด ⇒ ใช้ของที่เคยดึงไว้ **และบอกว่าใช้ของเก่า** ⛔ ไม่ใช่เดาว่าเปิดหมด
       (ไม่รู้ ≠ เปิด) · ถ้าไม่มีเลยก็หยุด — เรียกเส้นที่ไม่รู้สถานะคือการเดา */
    try {
      const cur = await pullRead(io, "meta");
      if (cur && cur.data && cur.data.body) { meta = cur.data.body; metaFrom = "cache"; }
    } catch { /* ไม่มีก็ไม่มี */ }
  }
  out.meta.source = metaFrom || "none";

  const feeds = {};
  if (!meta) {
    for (const r of PULL_FEEDS) feeds[r] = { skipped: "meta_unknown", why: "ยังอ่านสัญญา (meta) ของ Choice ไม่ได้ ⇒ ไม่รู้ว่าเส้นไหนเปิด ⛔ จึงไม่เดาแล้วยิงไปทุกเส้น" };
  } else {
    /* ยกยอดเส้นที่รอบก่อนเวลาหมดก่อนมาเป็นคิวแรก ⇒ ไม่มีเส้นไหนอดตลอดกาล */
    const pend = (mark && Array.isArray(mark.pending)) ? mark.pending.filter((x) => PULL_FEEDS.indexOf(x) >= 0) : [];
    const order = pend.concat(PULL_FEEDS.filter((x) => pend.indexOf(x) < 0));
    for (const r of order) {
      const st = feedStatus(meta, r);
      if (st !== "open") {
        feeds[r] = { skipped: st === null ? "not_listed" : st,
          why: st === null
            ? "สัญญาของ Choice ไม่ได้ลิสต์เส้นนี้ไว้ ⇒ ไม่เรียก (ไม่รู้ ≠ เปิด)"
            : "ฝั่ง Choice ยังไม่เปิดเส้นนี้ (" + st + ") ⇒ ไม่เรียก ⛔ ไม่ใช่ความผิดพลาด" };
        continue;
      }
      /* ⑥ ยังติดเวลาที่เขาบอกให้รอจากรอบก่อน (429) */
      const prev = (mark && mark.feeds && mark.feeds[r]) || null;
      if (!force && prev && +prev.retry_at > now) {
        feeds[r] = { skipped: "retry_after", retry_at: +prev.retry_at,
          why: "รอบก่อนได้ 429 — เคารพเวลาที่ Choice บอกให้รอ ⛔ ไม่ยิงซ้ำก่อนถึงเวลา" };
        continue;
      }
      if (clk() - t0 > PULL_BUDGET) {
        feeds[r] = { skipped: "out_of_time", why: "เวลาของรอบนี้หมดก่อน — ยกยอดไปเป็นคิวแรกของรอบหน้า ⛔ ข้อมูลไม่ได้หาย" };
        continue;
      }

      const path = feedPath(r, rng);
      const g = await fetchFeed(io, base, tok, path, PULL_TIMEOUT);
      const rec = { http: g.http, path: feedPath(r, { from: rng.from, to: rng.to }).split("?")[0],
        why: pullWhy(g.http), not_json: !!g.not_json };
      if (g.err) rec.err = g.err;
      if (r === "sales") { rec.from = rng.from; rec.to = rng.to; }

      if (g.http === 429) {
        /* ⑥ `Retry-After` เป็นวินาที — ไม่มีมาก็ถอยเท่ารอบปกติ */
        rec.retry_at = now + (g.retry_after > 0 ? g.retry_after * 1000 : PULL_EVERY);
        feeds[r] = rec;
        continue;
      }
      /* ⑩ ไม่ใช่ 200 หรือซองไม่ถูก ⇒ **ไม่เขียนทับกระจกบานเดิม** */
      if (g.http !== 200 || !g.body || g.body.ok !== true) {
        if (g.http === 200) rec.why = rec.why || "ปลายทางตอบ 200 แต่ซองไม่ใช่ ok:true ⇒ ไม่เก็บ";
        rec.kept_old = true;
        feeds[r] = rec;
        continue;
      }

      /* ⑨ ตัดข้อมูลส่วนบุคคลทิ้งก่อนเก็บ แล้วรายงานว่าตัดอะไร */
      const sc = scrub(g.body);
      rec.pii = Object.keys(sc.hit.pii);
      rec.odd = Object.keys(sc.hit.odd);
      /* ⑧ ตรวจซองแล้ว **เก็บเนื้อตามตัวอักษร** — ⛔ ไม่คำนวณ ไม่เติม ไม่ clamp อะไรทั้งสิ้น */
      rec.checks = pullChecks(r, sc.v);
      try {
        await pullSave(io, r, { feed: r, at: now, as_of: nowBkk(), http: 200,
          params: r === "sales" ? { from: rng.from, to: rng.to } : null,
          pii_stripped: rec.pii, odd_keys: rec.odd, checks: rec.checks, body: sc.v });
        rec.saved = true;
      } catch (e) {
        rec.saved = false;
        rec.save_failed = String((e && e.message) || e).slice(0, 120);
      }
      feeds[r] = rec;
    }
  }

  /* ⑤ ประทับใบบันทึกเสมอ แม้รอบนี้ล้มเหลว
     ⚠️ **ต่างจาก `api/heal.js` ที่อ่านไม่ได้แล้วไม่ประทับ** เพราะที่นั่นปลายทางคือที่เก็บของเราเอง
     (ลองใหม่ถี่ ๆ ไม่กระทบใคร) ส่วนที่นี่ปลายทางคือ **เครื่องของคนอื่นที่มีเพดาน** ⇒ ถ้าไม่ประทับ
     ยี่สิบแท็บจะยิงซ้ำทุกครั้งที่ใครเปิดหน้าเว็บ ซึ่งชนเพดานของเขาและเป็นมารยาทที่ไม่ดี
     ⇒ ล้มเหลวก็รออีก 10 นาทีเท่ากัน (กฎข้อ 10) */
  const pending = Object.keys(feeds).filter((r) => feeds[r].skipped === "out_of_time");
  /* ⚠️ `(claims||{})` ทั้งที่ด่าน 401 ข้างบนกันไว้แล้ว — เพราะตอน **ถอดด่านนั้นออกเพื่อพิสูจน์**
     โค้ดนี้จะอ่าน `null.name` แล้ว **ชุดทดสอบตายกลางทาง** แทนที่จะ *รายงาน* ว่าด่านหาย
     (บทเรียน `borrow`/`butgt` — ซ้ำเป็นรอบที่สี่) ⇒ กันไว้ให้ด่านพิสูจน์ตัวเองได้ */
  const who = claims || {};
  const rec = { at: now, by: String(who.name || who.u || ""), ver: 1, pending,
    meta: { http: out.meta.http, source: out.meta.source },
    feeds: Object.keys(feeds).reduce((a, r) => {
      const f = feeds[r];
      /* ⚠️ เก็บ **เหตุผลที่คนอ่านรู้ว่าต้องทำอะไรต่อ** ลงใบบันทึกด้วย — ไม่ใช่แค่รหัสสถานะ
         เพราะไม่งั้น **หน้าจอจะต้องเขียนตัวแปลรหัสของตัวเองขึ้นมาอีกชุด** แล้ววันหนึ่งสองที่
         จะพูดไม่ตรงกัน (กฎ one rulebook, never two) ⇒ `pullWhy` เป็นเจ้าของข้อความนี้ที่เดียว */
      a[r] = { http: f.http || 0, skipped: f.skipped || "", saved: !!f.saved,
        rows: (f.checks && f.checks.rows) || null, retry_at: +f.retry_at || 0,
        why: String(f.why || ""), kept_old: !!f.kept_old };
      return a;
    }, {}) };
  try { await pullMarkPut(io.put, rec); await pullMarkPrune(io.list, io.del, 1); }
  catch { /* ไว้คราวหน้า — ⛔ ห้ามทำให้ทั้งรอบล้มเพราะใบบันทึก */ }

  return res.status(200).json({ ok: true, at: now, as_of: nowBkk(), contract: CONTRACT,
    range: rng, meta: out.meta, feeds, pending });
}
