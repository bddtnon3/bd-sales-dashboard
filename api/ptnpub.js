import { createHash } from "node:crypto";
import { put, list, del } from "@vercel/blob";
import { verify, bearer } from "../lib/auth.js";
import { FORPTN_PREFIX, FORSAL_PREFIX, FORPRO_PREFIX, FORCAT_PREFIX, newestUnder } from "../lib/snapshot.js";
/* ⚠️ ตารางชื่อช่องเดิม/ใหม่ของทุก feed อยู่ใน `api/partner.js` ที่เดียว (one rulebook) */
import { stockField, promoField, ROW_CAPS, YEAR_MIN, YEAR_MAX } from "./partner.js";

/* ============================================================================
 * 📤 เผยแพร่ข้อมูลให้คู่ค้า (ขาออก) — สองก้อน: feed `stock` และ feed `sales` ของบีดี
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
export const ROWMAX = ROW_CAPS.stock_publish;  /* วัดจริง 2,141 แถว · ตัวเลขอยู่ที่ api/partner.js */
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

/* 🖥 ชุดแสดงผลของหน้าสต็อก (เพิ่ม 16 ธ.ค. 69) — ประกอบใหม่ทีละ field จาก allow-list
   ⛔ ไม่ spread ของจากไคลเอนต์ · ข้อความลัง/ชิ้นเก็บเป็นข้อความสั้น ๆ ตามที่หน้าจอบีดีพิมพ์ */
const VIEW_WH = ["sale", "gift", "damage"];
export function cleanView(src) {
  const r = src && typeof src === "object" ? src : {};
  const code = S(r.code, 40).trim();
  const wh = S(r.wh, 10).trim();
  if (!code || VIEW_WH.indexOf(wh) < 0) return null;
  const ps = N(r.pack_size);
  const money = v => { const n = N(v); return n !== null && n > 0 ? n : null; };
  const b3 = v => (v === true ? true : v === false ? false : null);
  return {
    wh, seq: N(r.seq), code, name: S(r.name, 120),
    pack_size: ps !== null && ps > 0 ? ps : null,
    closing_text: S(r.closing_text, 24), in_transit_text: S(r.in_transit_text, 24),
    allocated_text: S(r.allocated_text, 24), available_text: S(r.available_text, 24),
    balance_text: S(r.balance_text, 24), balance_raw: r.balance_raw === true,
    is_low: r.is_low === true,
    cost_per_case_baht: money(r.cost_per_case_baht), stock_value_baht: money(r.stock_value_baht),
    brand: S(r.brand, 60), category: S(r.category, 60),
    on_app: b3(r.on_app), is_posm: b3(r.is_posm),
  };
}

/* ============================================================================
 * 💰 feed `sales` ของบีดี — ยอดที่บีดีออกบิลให้ร้านของ H&C (sell-in)
 *
 * เจ้าของสั่ง 12 ธ.ค. 69: *"ไฟล์สต็อค เริ่มขั้น sales"*
 * ชื่อช่องและผลวัดทั้งหมดอยู่ใน `tools/partner-choice/FIELDS-SALES.md` — อ่านก่อนแก้
 * นิยามของยอดเงิน/ของแถมอยู่ใน `SALES_BASIS` ของ `api/partner.js` (ที่เดียว เครื่องอ่านได้)
 *
 * ⚠️⚠️ **การกรองด้วย `HC_OUTLETS` คือด่านความปลอดภัย และต้องอยู่ที่นี่** — เบราว์เซอร์ส่ง
 *   ยอด "ทุกร้าน" ของวันที่ไฟล์ครอบขึ้นมา แล้วไฟล์นี้เก็บเฉพาะร้านของ H&C ⇒ สองผลพร้อมกัน:
 *   ① ค่า env ไม่ต้องลงไปในเบราว์เซอร์เลย (รหัสร้านคือข้อมูลลูกค้า · รีโปนี้เป็น public)
 *   ② **ไคลเอนต์ที่ถูกแก้ไขเผยแพร่ยอดของร้านอื่นไม่ได้** — ถ้าให้ไคลเอนต์กรอง มันทำได้ทันที
 *   ⛔ ห้ามย้ายการกรองไปฝั่งเบราว์เซอร์ และ ⛔ ห้ามเขียนก้อนที่ยังไม่ได้กรองลงที่เก็บข้อมูล
 *   ⛔ **ไม่มี `HC_OUTLETS` = ปฏิเสธ (501) เขียนอะไรไม่ได้เลย** (กฎ `CRON_SECRET`: ไม่ปล่อยผ่าน)
 *
 * ⚠️ **แบ่งก้อนเป็นรายเดือน** แบบ `api/ordtrk.js`/`api/alloc.js` — เส้นนี้ตอบเป็นช่วงวันที่
 *   (`from`/`to`) และสะสมไปเรื่อย ๆ ก้อนเดียวจะโตเกินอ่านไหวในหนึ่งปี
 * ⚠️ **ทับเฉพาะวันที่ไฟล์ครอบ วันอื่นคงไว้** — กฎเดียวกับ `parseDailyDcode`: ไฟล์ dcode กรองมา
 *   ได้ ⇒ ล้างทั้งเดือนจะทำให้วันที่อัพไว้แล้วหายเงียบ ๆ
 * ⚠️ **อายุข้อมูลนับถอยจาก "วันที่ใหม่สุดที่เก็บไว้" ⛔ ไม่ใช่นาฬิกาวันนี้** — กฎข้อ ③ ของ
 *   `lib/archive.js`: ถ้านับจากนาฬิกา เดือนที่ไม่มีใครอัพจะถูกล้างทิ้งทั้งก้อน ซึ่งตรงข้ามกับงาน
 * ==========================================================================*/
export const SROWMAX = ROW_CAPS.sales_publish; /* วัดจริง ~976 ชุด (วัน·ร้าน·รหัส)/วัน ⇒ ~61 วัน/ไฟล์ */
export const SKEEP = 3;         /* สำเนาหมุนเวียน **ต่อเดือน** */
export const SMONTHS = 14;      /* เก็บกี่เดือน นับถอยจากเดือนใหม่สุดที่มีอยู่จริงในที่เก็บ */

/* รหัสร้านของ H&C — อยู่ใน env เท่านั้น ⛔ ห้ามคืนค่านี้ออกไปที่ไหนเลย (ดู `hcCount` ข้างล่าง) */
export function hcSet(env) {
  const raw = String(((env || process.env).HC_OUTLETS) || "");
  const s = new Set();
  raw.split(/[\s,;|]+/).forEach(x => { const t = x.trim(); if (t) s.add(t); });
  return s;
}
/* ⚠️ **จำนวนร้านส่งออกได้ ตัวรหัสส่งออกไม่ได้** — สองเรื่องนี้ต่างกันจริง: คำถามของคู่ค้าคือ
   "บีดีนับร้านของฉันครบไหม" ซึ่งตอบด้วยจำนวนได้ · ส่วนที่เป็นข้อมูลลูกค้าคือ **ตัวรหัส**
   ⛔ `meta.configured.HC_OUTLETS` ยังต้องเป็น boolean ล้วนเหมือนเดิม ห้ามเปลี่ยนเป็นจำนวน */
export function hcCount(env) { return hcSet(env).size; }

const ymOfDay = d => (/^\d{4}-\d{2}-\d{2}$/.test(String(d || "")) ? String(d).slice(0, 7) : null);
const R2 = n => Math.round(n * 100) / 100;

/* ประกอบก้อนรายเดือนจาก payload ที่กรองแล้ว — คืน {ym: {days, prod}} */
export function salesGroup(body, hc) {
  const days = Array.isArray(body.days) ? body.days.filter(d => ymOfDay(d)) : [];
  const gk = body.gift_known === true;
  /* 🔻 ก้อนนี้แยกใบคืนของออกจากยอดขายแล้วหรือยัง
     ⚠️ **อ่านจากธงที่ไคลเอนต์ส่งมา ⛔ ไม่เดาจากความยาวแถว** — แท็บแอดมินที่เปิดค้างไว้ก่อน
        deploy ส่งแถว 6 ช่องแบบเก่า ซึ่งไม่ใช่แค่ "ไม่รู้ว่าคืนเท่าไหร่" แต่คือ **ตัวเลขนั้น
        รวมใบคืนของอยู่** ⇒ ประตูคู่ค้าต้องรายงานวันเหล่านั้นแยก (สามสถานะห้ามยุบเป็นสอง) */
  const rs = body.ret_split === true;
  const out = {};
  /* ④ วันที่ไฟล์ครอบทุกวัน ต้องมีเรคอร์ด **แม้ H&C ไม่ได้ซื้ออะไรเลย** — "ซื้อ 0 จริง"
     คนละเรื่องกับ "ไม่มีข้อมูล" (กฎข้อ 23 ที่บีดีขอจากฝั่ง Choice เอง ใช้กับตัวเองด้วย) */
  days.forEach(d => {
    const ym = ymOfDay(d), o = out[ym] || (out[ym] = { days: {}, prod: {} });
    o.days[d] = { gk, rs, sh: 0, p: {} };
  });
  const shops = {}, used = {};
  let kept = 0, skipped = 0, nodate = 0;
  const src = Array.isArray(body.rows) ? body.rows : [];
  for (const r of src) {
    if (!Array.isArray(r) || r.length < 6) continue;
    const d = String(r[0] || ""), ym = ymOfDay(d);
    if (!ym) { nodate++; continue; }
    const shop = String(r[1] || "").trim(), code = String(r[2] || "").trim();
    if (!code) continue;
    /* 🔒 นี่คือการกรอง — ร้านที่ไม่ใช่ของ H&C ไม่เคยถูกเขียนลงก้อนนี้เลย */
    if (!shop || !hc.has(shop)) { skipped++; continue; }
    const o = out[ym] || (out[ym] = { days: {}, prod: {} });
    const day = o.days[d] || (o.days[d] = { gk, rs, sh: 0, p: {} });
    const a = day.p[code] || (day.p[code] = [0, gk ? 0 : null, 0, 0, rs ? 0 : null, rs ? 0 : null]);
    a[0] = R2(a[0] + (Number(r[3]) || 0));
    /* ③ ไฟล์ไม่มีช่องของแถม ⇒ `null` ค้างไว้ ⛔ ห้ามกลายเป็น 0 (ไม่รู้ ≠ ศูนย์) */
    if (gk) a[1] = R2((a[1] || 0) + (Number(r[4]) || 0));
    a[2] = R2(a[2] + (Number(r[5]) || 0));
    /* 🔻 `a[4]`/`a[5]` = ใบคืนของ (ชิ้น / บาท) **แยกกอง ⛔ ไม่หักออกจาก a[0]/a[2] ที่นี่**
       — คู่ค้าหักเองได้ และกฎของเราเองคือ *สามสถานะห้ามยุบเป็นสอง* (ขาย / แถม / คืน)
       ⛔ แท็บเก่าที่ไม่ส่งธง `ret_split` ⇒ ค้างเป็น `null` = **ไม่รู้** ห้ามเป็น 0
          (ไม่รู้ ≠ ศูนย์ · และยอดของวันนั้นยังรวมใบคืนของอยู่ ซึ่งประตูคู่ค้ารายงานไว้) */
    if (rs) {
      a[4] = R2((a[4] || 0) + (Number(r[6]) || 0));
      a[5] = R2((a[5] || 0) + (Number(r[7]) || 0));
    }
    /* `a[3]` = จำนวนร้านของ H&C ที่ซื้อรหัสนี้ในวันนั้น — **เก็บไว้แต่ยังไม่ส่งออก**
       เพราะเป็น *จำนวน* (ส่งได้ ไม่ใช่ข้อมูลลูกค้า) และถ้าวันหนึ่งคู่ค้าขอ จะส่งได้ทันที
       โดยไม่ต้องให้แอดมินอัพไฟล์ย้อนหลังใหม่ทั้งหมด (เพิ่ม field ได้ ลบไม่ได้ — สัญญา /v1/) */
    const sk = d + "\u0001" + code + "\u0001" + shop;
    if (!used[sk]) { used[sk] = 1; a[3]++; }
    (shops[d] = shops[d] || {})[shop] = 1;
    o.prod[code] = 1;
    kept++;
  }
  Object.keys(out).forEach(ym => {
    const o = out[ym];
    Object.keys(o.days).forEach(d => { o.days[d].sh = Object.keys(shops[d] || {}).length; });
    /* ⑤ ชื่อ/ขนาดบรรจุต่อรหัส — ประกอบใหม่จาก allow-list · ขนาดบรรจุต้องเป็นจำนวนเต็มบวก
       ⛔ ไม่รู้ ⇒ `null` ห้ามเป็น 0 หรือ 1 (จำนวนชิ้นยังถูกเสมอ ขาดแต่ตัวหาร) */
    const p = {};
    Object.keys(o.prod).forEach(c => {
      const q = (body.prod && body.prod[c]) || [];
      const ps = Number(q[1]);
      const src2 = String(q[2] || "");
      p[c] = [String(q[0] == null ? "" : q[0]).slice(0, 120),
        Number.isInteger(ps) && ps > 0 ? ps : null,
        (src2 === "master" || src2 === "file") ? src2 : null];
    });
    o.prod = p;
  });
  return { months: out, kept, skipped, nodate, days: days.length };
}

/* รวมเดือนใหม่เข้ากับก้อนเดิมของเดือนนั้น — ทับเฉพาะวันที่มี ส่วน `prod` **โตได้ ไม่หายไป**
   (ไฟล์ที่ไม่ได้พูดถึงรหัสหนึ่ง ต้องลบชื่อ/ขนาดบรรจุที่อีกไฟล์ให้มาไม่ได้ — กฎของ `api/alloc.js`) */
export function salesMerge(old, add, ym) {
  const o = (old && typeof old === "object") ? old : {};
  const days = Object.assign({}, o.days || {});
  Object.keys(add.days).forEach(d => { days[d] = add.days[d]; });
  const prod = Object.assign({}, o.prod || {});
  Object.keys(add.prod).forEach(c => {
    const n = add.prod[c], p = prod[c];
    /* ชื่อว่าง/ขนาดบรรจุ null ของไฟล์ใหม่ ห้ามลบของเดิมที่รู้แล้ว (ไม่รู้ ≠ ไม่มี) */
    prod[c] = [n[0] || (p && p[0]) || "", (n[1] != null ? n[1] : (p ? p[1] : null)),
      (n[1] != null ? n[2] : (p ? p[2] : null))];
  });
  return { feed: "sales", ym, days, prod };
}

/* ตัดวันที่เก่ากว่า `SMONTHS` เดือน **นับถอยจากเดือนใหม่สุดที่มีอยู่จริง** ⛔ ไม่ใช่จากนาฬิกา */
export function salesOldMonths(names, keep) {
  const ms = [];
  const bad = [];
  names.forEach(n => {
    const m = String(n).match(/(\d{4}-\d{2})-/);
    if (m) ms.push(m[1]); else bad.push(n);        /* ④ อ่านชื่อไม่ออก = เก็บไว้ ⛔ ไม่ลบ */
  });
  if (!ms.length) return { drop: [], bad };
  const newest = ms.sort().slice(-1)[0];
  const [y, mo] = newest.split("-").map(Number);
  const cut = new Date(Date.UTC(y, mo - 1 - (keep - 1), 1));
  const cutYm = cut.getUTCFullYear() + "-" + String(cut.getUTCMonth() + 1).padStart(2, "0");
  const drop = [...new Set(ms)].filter(x => x < cutYm && x !== newest);  /* ② ใหม่สุดไม่ลบเด็ดขาด */
  return { drop, bad, newest, cut: cutYm };
}

async function runSales(req, res, io, claims, body) {
  /* ⛔ ไม่มี env = ปฏิเสธ ไม่เขียนอะไรเลย — ถ้าปล่อยผ่าน ก้อนที่ได้จะเป็นยอดของทุกร้าน */
  const hc = hcSet();
  if (!hc.size) {
    return res.status(501).json({ ok: false, error: "not_configured",
      why: "ยังไม่ได้ตั้ง env HC_OUTLETS (รหัสร้านของ H&C) — ยังเผยแพร่ยอดขายให้คู่ค้าไม่ได้ และระบบไม่เขียนอะไรลงไปเลย" });
  }
  const src = Array.isArray(body.rows) ? body.rows : null;
  if (!src) return res.status(400).json({ ok: false, error: "ต้องมี rows เป็น array" });
  if (src.length > SROWMAX)
    return res.status(413).json({ ok: false, error: "แถวเกิน " + SROWMAX + " — แบ่งไฟล์เป็นช่วงสั้นลง" });
  if (!Array.isArray(body.days) || !body.days.length)
    return res.status(400).json({ ok: false, error: "ต้องมี days (วันที่ไฟล์ครอบ) — ถ้าไม่มี วันที่ H&C ไม่ได้ซื้อจะอ่านว่าไม่มีข้อมูล" });

  const g = salesGroup(body, hc);
  const yms = Object.keys(g.months);
  if (!yms.length)
    return res.status(409).json({ ok: false, error: "ไม่มีวันที่อ่านได้ — ไม่เขียนทับข้อมูลเดิม" });

  const fetchFn = io.fetch || fetch;
  const wrote = [];
  for (const ym of yms.sort()) {
    const pre = FORSAL_PREFIX + ym + "-";
    let old = null;
    try {
      const cur = await newestUnder(pre, io.list, fetchFn);
      /* ⛔ **อ่านก้อนเดิมไม่ได้ = ไม่เขียน** — เขียนทับด้วยเดือนที่มีแต่วันใหม่ จะลบวันเก่าทิ้ง
         (กฎ "อ่านข้อมูลไม่ได้ ไม่ใช่ข้อมูลหาย" ⇒ ตอบ 503 แล้วไม่เขียนอะไร) */
      if (cur.fail) {
        return res.status(503).json({ ok: false, error: "read_failed", ym,
          why: "อ่านยอดที่เผยแพร่ไว้ของเดือน " + ym + " ไม่ได้ — ยังไม่เขียนอะไรทับ ลองอัพไฟล์นี้ซ้ำอีกครั้ง" });
      }
      if (cur.data) old = cur.data;
    } catch (e) {
      return res.status(503).json({ ok: false, error: "read_failed", ym,
        why: "อ่านยอดที่เผยแพร่ไว้ของเดือน " + ym + " ไม่ได้ — ยังไม่เขียนอะไรทับ ลองอัพไฟล์นี้ซ้ำอีกครั้ง" });
    }
    const rec = salesMerge(old, g.months[ym], ym);
    rec.up = Date.now();
    rec.by = String((claims && claims.name) || "").slice(0, 60);
    rec.file = String(body.file || "").slice(0, 120);
    try {
      await io.put(pre + Date.now() + ".json", JSON.stringify(rec),
        { access: "public", contentType: "application/json", addRandomSuffix: true });
      wrote.push(ym);
    } catch (e) {
      return res.status(500).json({ ok: false, error: String((e && e.message) || e), ym });
    }
    try {
      const { blobs } = await io.list({ prefix: pre });
      blobs.sort((a, b) => new Date(b.uploadedAt) - new Date(a.uploadedAt));
      for (const b of blobs.slice(SKEEP)) await io.del(b.url);
    } catch { /* เก็บกวาด best-effort — ห้ามทำให้การเผยแพร่ล้มเพราะเรื่องนี้ */ }
  }
  /* ตัดเดือนที่เก่าเกิน — best-effort และ **ไม่แตะ `bd-forptn-*`** เพราะลิสต์ด้วย prefix ของตัวเอง */
  let dropped = 0;
  try {
    const { blobs } = await io.list({ prefix: FORSAL_PREFIX });
    const names = blobs.map(b => String(b.pathname || b.url || ""));
    const { drop } = salesOldMonths(names.map(n => n.slice(n.lastIndexOf(FORSAL_PREFIX) + FORSAL_PREFIX.length)), SMONTHS);
    const dset = new Set(drop);
    for (const b of blobs) {
      const n = String(b.pathname || b.url || "");
      const m = n.match(/(\d{4}-\d{2})-\d+/);
      if (m && dset.has(m[1])) { await io.del(b.url); dropped++; }
    }
  } catch { /* best-effort */ }

  let nRows = 0, maxSh = 0;
  yms.forEach(ym => Object.keys(g.months[ym].days).forEach(d => {
    const dd = g.months[ym].days[d];
    nRows += Object.keys(dd.p).length;
    if (dd.sh > maxSh) maxSh = dd.sh;
  }));
  /* ⚠️ `shops` ที่ตอบกลับคือ **จำนวนร้านของ H&C ที่ซื้อในวันที่มากสุด** ไม่ใช่รายชื่อ
     ⛔ ไม่มีรหัสหรือชื่อร้านใดอยู่ในคำตอบนี้ และไม่มีอยู่ในก้อนที่เขียนลงที่เก็บข้อมูลด้วย */
  return res.json({ ok: true, feed: "sales", n: nRows, days: g.days, months: wrote,
    shops: maxSh, shops_configured: hc.size, skipped: g.skipped, dropped_months: dropped,
    no_date: g.nodate, kept_rows: g.kept });
}

/* ============================================================================
 * 🎁 feed `promo` ของบีดี — เงื่อนไขโปรที่ **บีดีซื้อจากยูนิลีเวอร์** ต่อรหัสต่อรอบใบสั่งซื้อ
 *
 * เจ้าของสั่ง 13 ธ.ค. 69: *"เริ่มทำ promo ของบีดีต่อเลย"*
 * ชื่อช่องและผลวัดทั้งหมดอยู่ใน `tools/partner-choice/FIELDS-PROMO.md` — อ่านก่อนแก้
 * นิยามอยู่ที่ `PROMO_BASIS` ของ `api/partner.js` ที่เดียว และส่งไปในคำตอบของ feed ด้วย
 *
 * ⚠️⚠️ **แบ่งก้อน "รายรอบ" ⛔ ไม่ใช่รายเดือนแบบ `sales`** — และนั่นเปลี่ยนกฎหนึ่งข้อ:
 *   • ก้อนของ `sales` เก็บ **หลายวัน** ⇒ อ่านก้อนเดิมไม่ได้ **ต้องไม่เขียน** (ไม่งั้นวันเก่าหาย)
 *   • ก้อนนี้เก็บ **รอบเดียว** ⇒ เขียนรอบใหม่ไม่ทับรอบเก่าเลย **จึงเขียนต่อได้**
 *     แล้วรายงานความไม่รู้ที่ `same_as_previous_round: null` (ไม่รู้ ⛔ ไม่ใช่ "เหมือนเดิม")
 *   ⇒ **กฎตระกูลเดียวกัน คำตอบตรงข้าม เพราะโครงก้อนไม่เหมือนกัน** ⛔ ห้ามลอกกฎข้ามมาเฉย ๆ
 *
 * ⚠️ **รอบต้องเป็น `YYYY-MM-DD` เท่านั้น ⛔ ไม่เดาเป็นวันนี้** — ชื่อก้อนคือ
 *   `bd-forpro-<รอบ>-<ts>.json` และการหมุนสำเนาลิสต์ด้วย `prefix + รอบ + "-"`
 *   ⇒ รูปแบบเพี้ยนแม้ตัวเดียวจะทำให้ prefix ของรอบหนึ่งกลืนอีกรอบ (กับดัก `LEADIMG_PREFIX`)
 *
 * ⚠️ **ลายนิ้วมือ (`fp`) ไม่นับ `name`/`pack_size`/`terms_text`/`bbf_*`** เพราะค่าพวกนั้นมาจาก
 *   ไฟล์อื่น (มาสเตอร์ / สต็อก / BUM) และเปลี่ยนเองได้โดยที่เงื่อนไขของยูนิลีเวอร์ไม่ได้เปลี่ยน
 *   ⇒ `same_as_previous_round` ต้องตอบว่า **"เงื่อนไขเปลี่ยนไหม"** ⛔ ไม่ใช่ "ไฟล์ของเราเปลี่ยนไหม"
 * ==========================================================================*/
export const PROWMAX = ROW_CAPS.promo_publish; /* วัดจริง 1,254 แถว/รอบ · ประกาศใน meta ด้วย */
export const PKEEP = 2;         /* สำเนาหมุนเวียน **ต่อรอบ** */
export const PROUNDS = 40;      /* เก็บกี่รอบ นับถอยจากรอบใหม่สุดที่มีอยู่จริง ⛔ ไม่ใช่นาฬิกา */

/* ⚠️⚠️ **ต้องเป็นวันที่จริง ไม่ใช่แค่รูปร่างถูก** — `2026-13-40` ผ่านการเช็กรูปแบบได้สบาย
   แล้วจะกลายเป็น **ชื่อก้อนและชื่อรอบที่ไม่มีใครขอได้** (ข้อมูลถูกเก็บ แต่เก็บใต้วันที่ไม่มีจริง)
   🔑 นี่คือบั๊กตัวเดียวกับที่ `parseDrop` เคยเจอและแก้ด้วย `ymdReal` ของเทมเพลต (3 ธ.ค. 69):
      "ไฟล์ถูกบันทึก แต่บันทึกใต้วันที่ไม่มีใครไปดู ส่วนวันจริงอ่านว่ายังไม่มีผลตลอดไป"
   ⇒ กฎเดียวกัน เขียนไว้ฝั่งเซิร์ฟเวอร์ด้วย ⛔ ห้ามถอยกลับไปเช็กแค่รูปแบบ
   ⚠️ ด่านนี้ถูกพบโดย **ชุดทดสอบ** ไม่ใช่จากการอ่านโค้ด — เคสนี้ชุดทดสอบจึงต้องมีทุกตัว */
const ymd = v => {
  const s = String(v || "");
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(s);
  if (!m) return null;
  const y = +m[1], mo = +m[2], d = +m[3];
  if (y < YEAR_MIN || y > YEAR_MAX || mo < 1 || mo > 12 || d < 1 || d > 31) return null;
  const t = new Date(Date.UTC(y, mo - 1, d));
  return (t.getUTCFullYear() === y && t.getUTCMonth() === mo - 1 && t.getUTCDate() === d) ? s : null;
};
/* จำนวนเต็มบวก: null = ไม่รู้ ⛔ ไม่ใช่ 0 */
const NP = v => { const n = Number(v); return Number.isFinite(n) && n > 0 ? n : null; };
/* จำนวนเงิน: บวกเท่านั้น ปัดสตางค์ · null = ใบไม่ได้เขียนจำนวนมา ⛔ ไม่ใช่ 0 */
const NM = v => { const n = Number(v); return Number.isFinite(n) && n > 0 ? Math.round(n * 100) / 100 : null; };
const PS_SRC = ["master", "price_file", "picking_file", "isl_file"];
const BBF_SRC = ["bum_file", "assumed_self"];

/* ประกอบหนึ่งแถวใหม่จาก allow-list — คืน null ถ้าไม่มีรหัสสินค้า (แถวนั้นไร้ความหมาย) */
export function cleanPromoRow(src, round) {
  const r = src && typeof src === "object" ? src : {};
  const code = S(r.uni_code, 40).trim();
  if (!code) return null;
  const ps = NP(r.pack_size);
  const psrc = S(r.pack_size_src, 20).trim();
  const bsrc = S(r.bbf_free_code_source, 20).trim();
  const out = {
    uni_code: code,
    name: S(r.name, 120),
    pack_size: ps,
    /* ⛔ ไม่รู้ขนาดบรรจุ ⇒ ที่มาต้องเป็น null ด้วย — ที่มาของค่าที่ไม่มีอยู่ ไม่มีความหมาย */
    pack_size_src: ps !== null && PS_SRC.indexOf(psrc) >= 0 ? psrc : null,
    has_promo: r.has_promo === true,
    on_invoice_free_buy: NP(r.on_invoice_free_buy),
    on_invoice_free_get: NP(r.on_invoice_free_get),
    on_invoice_discount_baht_per_case: NM(r.on_invoice_discount_baht_per_case),
    off_invoice_rebate_baht_per_case: NM(r.off_invoice_rebate_baht_per_case),
    off_invoice_free_buy: NP(r.off_invoice_free_buy),
    off_invoice_free_get: NP(r.off_invoice_free_get),
    has_rebate: r.has_rebate === true,
    has_free_price: r.has_free_price === true,
    is_fighting_rate: r.is_fighting_rate === true,
    /* 🔤 ชื่อใหม่ (14 ธ.ค. 69) · `promoField` รับชื่อเดิม `is_twin_pack` ด้วย เพราะแท็บแอดมินที่
       เปิดค้างไว้ก่อน deploy ยังส่งชื่อเดิม ⇒ ไม่รับ = ธงเป็น false ทุกแถวเงียบ ๆ */
    promo_is_twin_pack: promoField(r, "promo_is_twin_pack") === true,
    promo_window_text: S(r.promo_window_text, 40).trim() || null,
    promo_window_start: ymd(r.promo_window_start),
    promo_window_end: ymd(r.promo_window_end),
    extra_terms: Math.max(0, Math.round(Number(r.extra_terms) || 0)),
    terms_text: S(r.terms_text, 200).trim() || null,
    terms_unreadable: r.terms_unreadable === true,
    bbf_buy_cases: NP(r.bbf_buy_cases),
    bbf_free_cases: NP(r.bbf_free_cases),
    bbf_free_code: S(r.bbf_free_code, 40).trim() || null,
    bbf_free_code_source: BBF_SRC.indexOf(bsrc) >= 0 ? bsrc : null,
    /* ⚠️ รอบมาจาก **เซิร์ฟเวอร์** ไม่ใช่จากแถว — ทุกแถวของก้อนเดียวต้องเป็นรอบเดียวกันเสมอ
       ⇒ ไคลเอนต์เพี้ยนปนรอบอื่นเข้ามาในก้อนเดียวไม่ได้ */
    as_of_order_round: round,
  };
  /* ⛔ **"ซื้อเท่าไหร่ แถมเท่าไหร่" ต้องมาเป็นคู่** — ข้างเดียวคืออัตราส่วนที่อ่านไม่ได้
     ⇒ ขาดข้างใดข้างหนึ่ง ⇒ null ทั้งคู่ (ไม่รู้ ⛔ ไม่ใช่ครึ่งเดียว) */
  if (out.on_invoice_free_buy === null || out.on_invoice_free_get === null) {
    out.on_invoice_free_buy = null; out.on_invoice_free_get = null;
  }
  if (out.off_invoice_free_buy === null || out.off_invoice_free_get === null) {
    out.off_invoice_free_buy = null; out.off_invoice_free_get = null;
  }
  /* ⛔ ไม่มีบล็อก BBF ⇒ ที่มาต้องเป็น null · มีที่มา ⇒ ต้องมีรหัส (ไม่งั้นที่มาไม่มีความหมาย) */
  if (out.bbf_buy_cases === null && out.bbf_free_cases === null) {
    out.bbf_free_code = null; out.bbf_free_code_source = null;
  }
  if (!out.bbf_free_code) out.bbf_free_code_source = null;
  /* ⛔ **ไม่มีโปร ⇒ ทุกช่อง "เงื่อนไขโปร" ต้องว่าง** — บังคับที่เซิร์ฟเวอร์ เพราะแถวที่บอกว่า
     "ไม่มีโปร" แต่พาตัวเลขมาด้วย คือสัญญาที่ขัดกับตัวเอง และคู่ค้าจะอ่านตัวเลขนั้น
     🔴 **แต่สามอย่างนี้ไม่ใช่เงื่อนไขโปร มันคือ "ใบเขียนอะไรไว้" ⇒ ห้ามล้าง** (แก้ 14 ธ.ค. 69):
        ① `terms_text` + `terms_unreadable` — ตาข่ายนิรภัยที่มีอยู่เพื่อกรณีนี้พอดี ล้างแล้วเงียบ
        ② `promo_is_twin_pack` — ใบเขียนคำว่า Twin Pack ได้โดยไม่มีเงื่อนไขโปรเลย
        ③ `promo_window_*` — ใบเขียนช่วงวันในวงเล็บได้โดยไม่มีเงื่อนไขโปรเลย
        ⇒ ทั้งสามอ่านคู่กับ `terms_unreadable` แล้วได้ความจริงครบ: *ใบเขียนไว้ แต่เราแปลไม่ออก* */
  if (!out.has_promo) {
    out.on_invoice_free_buy = null; out.on_invoice_free_get = null;
    out.on_invoice_discount_baht_per_case = null;
    out.off_invoice_rebate_baht_per_case = null;
    out.off_invoice_free_buy = null; out.off_invoice_free_get = null;
    out.has_rebate = false; out.has_free_price = false;
    out.is_fighting_rate = false;
    out.extra_terms = 0;
  }
  /* ⛔ ปลายช่วงอยู่ก่อนต้นช่วง = ช่วงกลับหัว ⇒ **คืน null ทั้งคู่** (ไม่รู้ ≠ ช่วงกลับหัว)
     ⚠️ ไคลเอนต์กันไว้แล้วชั้นหนึ่ง (`pmFlags`) — ชั้นนี้กันไคลเอนต์เพี้ยน/แท็บเก่า */
  if (out.promo_window_start && out.promo_window_end &&
      out.promo_window_end < out.promo_window_start) {
    out.promo_window_start = null; out.promo_window_end = null;
  }
  return out;
}

/* ลายนิ้วมือของ "เงื่อนไขทั้งรอบ" — ใช้ตอบ `same_as_previous_round` เท่านั้น
   ⚠️ จงใจไม่นับ name/pack_size/terms_text/bbf_* (ดูหัวบล็อก) · เรียงตามรหัสก่อนเสมอ
      ⇒ ลำดับแถวที่ไคลเอนต์ส่งมาเปลี่ยนไม่ทำให้ลายนิ้วมือเปลี่ยน */
export function promoFp(rows) {
  const h = createHash("sha1");
  rows.map(r => [r.uni_code, r.has_promo ? 1 : 0,
    r.on_invoice_free_buy, r.on_invoice_free_get, r.on_invoice_discount_baht_per_case,
    r.off_invoice_rebate_baht_per_case, r.off_invoice_free_buy, r.off_invoice_free_get,
    r.has_rebate ? 1 : 0, r.has_free_price ? 1 : 0, r.is_fighting_rate ? 1 : 0,
    /* ⛔ **ไม่นับ `terms_unreadable`** ด้วยเหตุผลเดียวกับ `terms_text`: วันที่เราปรับตัวแปลให้
       อ่านคำเพิ่มได้ ธงนี้จะพลิกทั้งรอบ ทั้งที่ยูนิลีเวอร์ไม่ได้เปลี่ยนเงื่อนไขอะไรเลย
       ⇒ ช่องนี้ต้องตอบว่า "เงื่อนไขเปลี่ยนไหม" ⛔ ไม่ใช่ "ตัวแปลของเราเปลี่ยนไหม" */
    r.promo_is_twin_pack ? 1 : 0,
    r.promo_window_start, r.promo_window_end].join("\u0001"))
    .sort().forEach(line => h.update(line + "\n"));
  return h.digest("hex").slice(0, 16);
}

/* รอบที่เก่าเกิน `keep` รอบ **นับถอยจากรอบใหม่สุดที่มีอยู่จริง ⛔ ไม่ใช่จากนาฬิกา**
   ④ ชื่อก้อนที่อ่านไม่ออก = **เก็บไว้และนับ ⛔ ไม่ลบ** (ไม่รู้ ≠ ทิ้งได้)
   ② **รอบใหม่สุดไม่ถูกลบไม่ว่ากฎจะว่าอะไร** — และสิ่งที่รับประกันข้อนี้คือ `Math.max(1, keep)`
      เพียงอย่างเดียว: `slice(-n)` ที่ `n >= 1` กินตัวท้ายของอาร์เรย์ที่เรียงแล้วเสมอ
      ⚠️ เคยเขียน `keepSet.add(newest)` ไว้ด้วยเป็นเข็มขัดนิรภัย **แต่ถอดออกแล้ว** เพราะ
         พิสูจน์ด้วยการถอดแล้วไม่มีด่านไหนพัง = มันเป็นโค้ดที่ไม่ทำอะไรเลย และ
         **โค้ดตายที่หน้าตาเหมือนด่าน แย่กว่าไม่มีด่าน** — คนอ่านจะคิดว่ามีกันไว้สองชั้น
      ⇒ ⛔ ถ้าวันหนึ่งแก้ `Math.max(1, keep)` ต้องเอาด่านนั้นกลับมาพร้อมกัน
      (ต่างจาก `lib/archive.js` ข้อ ② ที่ "ใบใหม่สุด" คิดจาก **เวลาอัพ** ส่วนการตัดคิดจาก
       **วันในชื่อไฟล์** ⇒ นาฬิกาเพี้ยนทำให้สองอย่างไม่ตรงกันได้ ด่านนั้นจึงจำเป็นจริง) */
export function promoOldRounds(names, keep) {
  const rs = [], bad = [];
  names.forEach(n => {
    const m = String(n).match(/(\d{4}-\d{2}-\d{2})-/);
    if (m) rs.push(m[1]); else bad.push(n);
  });
  if (!rs.length) return { drop: [], bad };
  const uniq = [...new Set(rs)].sort();
  const keepSet = new Set(uniq.slice(-Math.max(1, keep)));
  return { drop: uniq.filter(x => !keepSet.has(x)), bad, newest: uniq[uniq.length - 1] };
}

async function runPromo(req, res, io, claims, body) {
  const round = ymd(body.order_round);
  /* ⛔ ไม่มีรอบ = ปฏิเสธ ไม่เดาเป็นวันนี้ — รอบผิดหนึ่งวันทำให้เงื่อนไขไปอยู่รอบที่ไม่มีใครถาม
     ซึ่ง **แยกไม่ออกจากคำตอบที่ถูก** (เหตุผลเดียวกับกฎข้อ 22 ที่บีดีขอจากฝั่ง Choice เอง) */
  if (!round)
    return res.status(400).json({ ok: false, error: "bad_order_round",
      why: "ต้องมี order_round เป็น YYYY-MM-DD (รอบใบสั่งซื้อ) — ระบบไม่เดาวันให้" });
  const src = Array.isArray(body.rows) ? body.rows : null;
  if (!src) return res.status(400).json({ ok: false, error: "ต้องมี rows เป็น array" });
  if (src.length > PROWMAX)
    return res.status(413).json({ ok: false, error: "แถวเกิน " + PROWMAX + " — ตรวจตัวสร้าง payload" });

  const rows = [];
  for (const r of src) { const c = cleanPromoRow(r, round); if (c) rows.push(c); }
  /* ⑥ ว่าง = ปฏิเสธ ห้ามเขียนทับของดี */
  if (!rows.length)
    return res.status(409).json({ ok: false, error: "ไม่มีแถวที่อ่านได้ — ไม่เขียนทับข้อมูลเดิม" });
  rows.sort((a, b) => a.uni_code.localeCompare(b.uni_code));
  const fp = promoFp(rows);

  /* เทียบกับ **รอบก่อนหน้าที่คนละวันกับรอบนี้** ⛔ ไม่ใช่ก้อนใหม่สุดเฉย ๆ — เผยแพร่รอบเดิมซ้ำ
     (ซึ่งเกิดได้ทุกครั้งที่อัพใบเดิมใหม่) จะกลายเป็นการเทียบรอบกับตัวเอง = "เหมือนเดิม" เสมอ
     ⚠️ อ่านไม่ได้ ⇒ `null` **แต่ยังเขียนต่อ** (ดูหัวบล็อก: ก้อนนี้เป็นรอบเดียว ไม่มีอะไรเสี่ยง) */
  let same = null, prevRound = null;
  try {
    const { blobs } = await io.list({ prefix: FORPRO_PREFIX });
    const prev = (blobs || []).map(b => {
      const n = String(b.pathname || b.url || "");
      const m = n.match(/(\d{4}-\d{2}-\d{2})-/);
      return m ? { d: m[1], b } : null;
    }).filter(x => x && x.d < round).sort((a, b) => (a.d < b.d ? 1 : -1))[0];
    if (prev) {
      prevRound = prev.d;
      const cur = await newestUnder(FORPRO_PREFIX + prev.d + "-", io.list, io.fetch || fetch);
      if (cur && cur.data && cur.data.fp) same = cur.data.fp === fp;
    }
  } catch { /* อ่านรอบก่อนไม่ได้ ⇒ same คงเป็น null = ไม่รู้ */ }

  const h = (body.health && typeof body.health === "object") ? body.health : {};
  const k = (body.kinds && typeof body.kinds === "object") ? body.kinds : {};
  const NI = v => Math.max(0, Math.round(Number(v) || 0));
  const rec = {
    feed: "promo",
    order_round: round,
    rows,
    n: rows.length,
    promo_rows: rows.filter(r => r.has_promo).length,
    fp,
    same_as_previous_round: same,
    previous_round: prevRound,
    /* ⚠️ `bum_loaded:false` = ตอนสร้าง payload ยังไม่ได้โหลดไฟล์ BUM ⇒ ช่อง `bbf_*` เป็น
       **"ไม่รู้" ⛔ ไม่ใช่ "ไม่มีโปรแถมนอกบิล"** — ประตูคู่ค้าต้องบอกความต่างนี้ */
    bum_loaded: body.bum_loaded === true,
    /* 🏷 รอบนี้อ่านด้วยกฎที่ **เก็บข้อความโปรที่แปลไม่ออกไว้ด้วย** หรือยัง (`POSTATUS.data[d].pmr`)
       ⚠️ แท็บเก่าไม่ส่งช่องนี้มา ⇒ `false` = **ไม่รู้ว่ามีคำที่แปลไม่ออกกี่รหัส** ซึ่งถูกแล้ว
          ⛔ ไม่ใช่ "รอบนี้ไม่มีคำที่แปลไม่ออก" — ถ้าไม่แยกสองอย่างนี้ รอบเก่าจะรายงาน 0
             แล้วคู่ค้าอ่านว่า "ใบสะอาดทั้งใบ" (กฎ `peHasPm` เป๊ะ ๆ) */
    terms_kept: body.terms_kept === true,
    health: {
      multi_term_rows: NI(h.multi_term_rows),
      no_name_rows: NI(h.no_name_rows),
      no_pack_size_rows: NI(h.no_pack_size_rows),
      bbf_rows: NI(h.bbf_rows),
      bbf_assumed_rows: NI(h.bbf_assumed_rows),
      /* ⚠️ **นับจากแถวที่เซิร์ฟเวอร์ประกอบเองจริง ๆ ⛔ ไม่เชื่อตัวเลขจากไคลเอนต์**
         (หลักเดียวกับ `promo_rows` ข้างบน) */
      terms_unreadable_rows: rows.filter(r => r.terms_unreadable).length,
      /* 🟨 แถวที่ **ใบระบายสีเองว่าแถมในบิล** แต่บีดีผลิตเงื่อนไขไม่ได้ (14 ธ.ค. 69)
         ⚠️ **นับที่ไคลเอนต์ไม่ได้นับที่นี่ โดยตั้งใจ** — แถบสีอยู่บน `POSTATUS` ของเบราว์เซอร์
            ⛔ ไม่ได้อยู่ในแถวที่ส่งขึ้นมา (ไม่มีช่องรายแถว เพราะใบไม่ได้ระบายทุกแถวที่มีของแถม
            ⇒ ธง `false` รายแถวจะอ่านว่า "ไม่มีของแถม" ซึ่งไม่จริง) ⇒ เป็นตัวเลขจากไคลเอนต์
            แบบเดียวกับ `multi_term_rows`/`bbf_rows` ข้างบน ⛔ ไม่ใช่ตัวเลขที่ใครคิดเงินจากมัน */
      form_marked_unexplained_rows: NI(h.form_marked_unexplained_rows),
    },
    kinds: {
      on_free: NI(k.on_free), on_discount: NI(k.on_discount),
      off_rebate: NI(k.off_rebate), off_free: NI(k.off_free),
      rebate_flag: NI(k.rebate_flag), free_price: NI(k.free_price),
      fighting_rate: NI(k.fighting_rate), twin_pack: NI(k.twin_pack),
    },
    by: S(claims && claims.name, 60),
    file: S(body.file, 120),
    up: Date.now(),
  };

  const pre = FORPRO_PREFIX + round + "-";
  try {
    await io.put(pre + Date.now() + ".json", JSON.stringify(rec),
      { access: "public", contentType: "application/json", addRandomSuffix: true });
  } catch (e) {
    return res.status(500).json({ ok: false, error: String((e && e.message) || e) });
  }
  /* หมุนสำเนา **ภายในรอบนี้** — ลิสต์ด้วย prefix ของรอบเอง ⇒ รอบอื่นไม่ถูกแตะ */
  try {
    const { blobs } = await io.list({ prefix: pre });
    blobs.sort((a, b) => new Date(b.uploadedAt) - new Date(a.uploadedAt));
    for (const b of blobs.slice(PKEEP)) await io.del(b.url);
  } catch { /* เก็บกวาด best-effort — ห้ามทำให้การเผยแพร่ล้มเพราะเรื่องนี้ */ }
  /* ตัดรอบที่เก่าเกิน — best-effort และ **ไม่แตะ prefix ของ feed อื่น** */
  let dropped = 0;
  try {
    const { blobs } = await io.list({ prefix: FORPRO_PREFIX });
    const names = blobs.map(b => String(b.pathname || b.url || ""));
    const { drop } = promoOldRounds(
      names.map(n => n.slice(n.lastIndexOf(FORPRO_PREFIX) + FORPRO_PREFIX.length)), PROUNDS);
    const dset = new Set(drop);
    for (const b of blobs) {
      const n = String(b.pathname || b.url || "");
      const m = n.match(/(\d{4}-\d{2}-\d{2})-/);
      if (m && dset.has(m[1])) { await io.del(b.url); dropped++; }
    }
  } catch { /* best-effort */ }

  return res.json({ ok: true, feed: "promo", round, n: rows.length,
    promo_rows: rec.promo_rows, same_as_previous_round: same, previous_round: prevRound,
    bum_loaded: rec.bum_loaded, dropped_rounds: dropped });
}

/* 📚 เส้นที่สี่ — `feed:"catalog"` รายชื่อสินค้าจากไฟล์ Product Master (21 ธ.ค. 69)
   แถวที่รับ: [รหัส, ชื่อ, แบรนด์, หมวด, ขนาดบรรจุ, สถานะ] ⛔ ไม่มีช่องราคาหรือทุนให้ส่งเลย
   เก็บแบบย่อ: แบรนด์/หมวด เป็นเลขลำดับใน brands[]/categories[] (34k แถวซ้ำชื่อเดิมเยอะมาก) */
export const CROWMAX = ROW_CAPS.catalog_publish;
export const CKEEP = 3;
export const CMIN = 100;   /* น้อยกว่านี้ = ไม่ใช่ Product Master ทั้งไฟล์ ⇒ ไม่เขียนทับของดี */
export const CAT_COLS = ["code", "name", "brand", "category", "pack_size", "status", "lead_base_pack"];
// ⛔ ช่องที่ 7 (Lead Base Pack) = กลุ่มตระกูลสินค้าจาก Product Master · ใช้ "แนะนำ" รหัสปัจจุบันให้คนยืนยัน ห้ามจับคู่เอง
export function lbpOf(v) { const t = S(v, 20).trim(); return /^[A-Za-z0-9]{4,20}$/.test(t) && /[A-Za-z]/.test(t) ? t : ""; }
export function cleanCatRows(src) {
  const brands = [], cats = [], bi = new Map(), ci = new Map(), rows = [], seen = new Set();
  const ix = (v, arr, m) => { const k = S(v, 60).trim(); if (!k) return -1;
    if (!m.has(k)) { m.set(k, arr.length); arr.push(k); } return m.get(k); };
  for (const r of src) {
    if (!Array.isArray(r)) continue;
    const code = S(r[0], 20).trim();
    if (!/^[A-Za-z0-9]{4,20}$/.test(code) || seen.has(code)) continue;
    seen.add(code);
    const ps = Number(r[4]);
    rows.push([code, S(r[1], 160).trim(), ix(r[2], brands, bi), ix(r[3], cats, ci),
      Number.isInteger(ps) && ps > 1 && ps < 100000 ? ps : null, S(r[5], 12).trim(), lbpOf(r[6])]);
  }
  return { rows, brands, categories: cats };
}
async function runCatalog(req, res, io, claims, body) {
  const src = Array.isArray(body.rows) ? body.rows : null;
  if (!src) return res.status(400).json({ ok: false, error: "ต้องมี rows เป็น array" });
  if (src.length > CROWMAX)
    return res.status(413).json({ ok: false, error: "แถวเกิน " + CROWMAX });
  const c = cleanCatRows(src);
  if (c.rows.length < CMIN)
    return res.status(409).json({ ok: false, error: "แถวที่อ่านได้น้อยเกินไป — ไม่เขียนทับข้อมูลเดิม", n: c.rows.length });
  const fd = ymd(body.file_date);
  const rec = { feed: "catalog", cols: CAT_COLS, brands: c.brands, categories: c.categories,
    rows: c.rows, n: c.rows.length, file: S(body.file, 120), file_date: fd || null,
    master_total: (() => { const t = N(body.master_total); return t !== null && t >= 0 ? t : null; })(),
    mode: S(body.mode, 20), by: S(claims && claims.name, 60), up: Date.now() };
  try {
    await io.put(FORCAT_PREFIX + "cat-" + Date.now() + ".json", JSON.stringify(rec),
      { access: "public", contentType: "application/json", addRandomSuffix: true });
  } catch (e) {
    return res.status(500).json({ ok: false, error: String((e && e.message) || e) });
  }
  try {
    const { blobs } = await io.list({ prefix: FORCAT_PREFIX });
    blobs.sort((a, b) => new Date(b.uploadedAt) - new Date(a.uploadedAt));
    for (const b of blobs.slice(CKEEP)) await io.del(b.url);
  } catch { /* best-effort */ }
  return res.status(200).json({ ok: true, feed: "catalog", n: rec.n, brands: c.brands.length });
}

/* ⚠️ `run` รับ put/list/del เข้ามาเพื่อให้ชุดทดสอบขับได้ทุกกิ่ง รวมทั้งการหมุนสำเนา
   ⛔ ห้ามเปลี่ยนให้เรียกของจริงตรง ๆ — กิ่ง "ว่าง = ปฏิเสธ" และการหมุนเหลือ KEEP ใบ
   จะไม่มีด่านไหนพิสูจน์ได้ (แบบเดียวกับ `api/ptnstock.js`) */
export default function handler(req, res) { return run(req, res, { put, list, del, fetch }); }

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

  /* 💰 เส้นที่สอง — ต้องระบุ `feed:"sales"` มาตรง ๆ ⛔ ไม่เดาจากรูปของ payload
     (payload ที่ไม่บอกชื่อ feed = ของเส้นสต็อก ซึ่งเป็นพฤติกรรมเดิมทุกตัวอักษร
     ⇒ แท็บแอดมินที่เปิดค้างไว้ก่อน deploy ยังเผยแพร่สต็อกได้เหมือนเดิม) */
  if (String(body.feed || "") === "sales") return runSales(req, res, io, claims, body);
  /* 🎁 เส้นที่สาม — ต้องระบุ `feed:"promo"` มาตรง ๆ ⛔ ไม่เดาจากรูปของ payload ด้วยเหตุผล
     เดียวกับเส้นยอดขาย: payload ที่ไม่บอกชื่อ feed = ของเส้นสต็อก ซึ่งเป็นพฤติกรรมเดิม
     ทุกตัวอักษร ⇒ แท็บแอดมินที่เปิดค้างไว้ก่อน deploy ยังเผยแพร่สต็อกได้เหมือนเดิม */
  if (String(body.feed || "") === "promo") return runPromo(req, res, io, claims, body);
  if (String(body.feed || "") === "catalog") return runCatalog(req, res, io, claims, body);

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
    /* 🕒 เวลาที่อัพไฟล์สต็อกเข้าเว็บบีดี (STOCKD.up) — ⛔ คนละค่ากับ `up` ข้างล่างซึ่งคือเวลาเผยแพร่ */
    stock_uploaded_at: (() => { const t = N(body.stock_uploaded_at); return t !== null && t > 0 ? t : null; })(),
    stock_source: S(body.stock_source, 10).trim() || null,
    isl_loaded: body.isl_loaded === true,
    display_rows: Array.isArray(body.display_rows) ? body.display_rows.slice(0, ROWMAX).map(cleanView).filter(Boolean) : [],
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
